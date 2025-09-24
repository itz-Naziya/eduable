from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse
from app.auth import create_access_token, get_google_auth_url, get_google_user_info
from app.models import User
from app.config import settings
from datetime import datetime

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/google")
async def google_login():
    auth_url = get_google_auth_url()
    return {"auth_url": auth_url}

@router.get("/google/callback")
async def google_callback(code: str = Query(...)):
    try:
        # Get user info from Google
        google_user = await get_google_user_info(code)

        # Check if user exists
        user = await User.find_one(User.google_id == google_user["id"])

        if not user:
            # Create new user
            user = User(
                email=google_user["email"],
                full_name=google_user["name"],
                picture=google_user.get("picture"),
                google_id=google_user["id"],
                is_verified=google_user.get("verified_email", False)
            )
            await user.save()
        else:
            # Update user info
            user.full_name = google_user["name"]
            user.picture = google_user.get("picture")
            user.updated_at = datetime.utcnow()
            await user.save()

        # Create JWT token
        access_token = create_access_token(data={"sub": user.email})

        # Redirect to frontend with token
        redirect_url = f"{settings.FRONTEND_URL}/auth/callback?token={access_token}"
        return RedirectResponse(url=redirect_url)

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/logout")
async def logout():
    return {"message": "Logged out successfully"}