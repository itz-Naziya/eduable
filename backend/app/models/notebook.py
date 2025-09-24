from datetime import datetime
from typing import Optional, List
from beanie import Document as BeanieDocument
from pydantic import Field, BaseModel
from enum import Enum

class DocumentType(str, Enum):
    PDF = "pdf"
    PPT = "ppt"
    DOC = "doc"
    TXT = "txt"

class Document(BaseModel):
    id: str
    name: str
    type: DocumentType
    url: Optional[str] = None  # Data URL for frontend display
    gemini_file_uri: Optional[str] = None  # Gemini File API URI
    content: Optional[str] = None  # Extracted text for RAG
    file_size: Optional[int] = None
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class Notebook(BeanieDocument):
    title: str
    description: Optional[str] = None
    subject: Optional[str] = None

    owner_id: str
    shared_with: List[str] = Field(default_factory=list)

    documents: List[Document] = Field(default_factory=list)
    chat_history: List[ChatMessage] = Field(default_factory=list)

    is_starred: bool = False
    is_shared: bool = False

    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_modified: datetime = Field(default_factory=datetime.utcnow)

    class Settings:
        name = "notebooks"

    class Config:
        json_schema_extra = {
            "example": {
                "title": "Biology Chapter 5",
                "description": "Cell structure and function",
                "subject": "Science",
                "owner_id": "user_id_here",
                "documents": [],
                "chat_history": []
            }
        }