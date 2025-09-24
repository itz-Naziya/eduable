from fastapi import APIRouter, Depends, HTTPException
from app.auth import get_current_user
from app.models import User
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/users", tags=["Users"])

class UpdateAccessibilitySettings(BaseModel):
    dyslexic_mode: bool
    line_spacing: float
    word_spacing: int
    overlay_color: str
    high_contrast: bool

@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me/accessibility")
async def update_accessibility_settings(
    settings: UpdateAccessibilitySettings,
    current_user: User = Depends(get_current_user)
):
    current_user.accessibility_settings = settings.dict()
    current_user.updated_at = datetime.utcnow()
    await current_user.save()
    return {"message": "Accessibility settings updated", "settings": current_user.accessibility_settings}

@router.delete("/me")
async def delete_account(current_user: User = Depends(get_current_user)):
    await current_user.delete()
    return {"message": "Account deleted successfully"}