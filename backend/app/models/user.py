from datetime import datetime
from typing import Optional, List
from beanie import Document
from pydantic import EmailStr, Field

class User(Document):
    email: EmailStr
    full_name: str
    picture: Optional[str] = None
    google_id: Optional[str] = None

    is_active: bool = True
    is_verified: bool = False

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    accessibility_settings: dict = Field(default_factory=lambda: {
        "dyslexic_mode": False,
        "line_spacing": 1.5,
        "word_spacing": 1,
        "overlay_color": "none",
        "high_contrast": False
    })

    notebook_ids: List[str] = Field(default_factory=list)

    class Settings:
        name = "users"

    class Config:
        json_schema_extra = {
            "example": {
                "email": "user@example.com",
                "full_name": "John Doe",
                "picture": "https://example.com/picture.jpg",
                "google_id": "123456789"
            }
        }