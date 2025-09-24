from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from typing import List, Optional
from app.auth import get_current_user
from app.models import User, Notebook, Document as DocModel, ChatMessage
from app.services import LLMService
from app.services.rag_service import rag_service
from app.services.tts_service import tts_service
from pydantic import BaseModel
from datetime import datetime
import uuid

router = APIRouter(prefix="/notebooks", tags=["Notebooks"])

import logging
logger = logging.getLogger(__name__)

class CreateNotebook(BaseModel):
    title: str
    description: Optional[str] = None
    subject: Optional[str] = None

class UpdateNotebook(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    subject: Optional[str] = None
    is_starred: Optional[bool] = None

class AddMessage(BaseModel):
    content: str

@router.get("/", response_model=List[Notebook])
async def get_notebooks(current_user: User = Depends(get_current_user)):
    notebooks = await Notebook.find(Notebook.owner_id == str(current_user.id)).to_list()
    return notebooks

@router.post("/", response_model=Notebook)
async def create_notebook(
    notebook_data: CreateNotebook,
    current_user: User = Depends(get_current_user)
):
    notebook = Notebook(
        **notebook_data.dict(),
        owner_id=str(current_user.id)
    )
    await notebook.save()

    # Add notebook to user's notebook list
    current_user.notebook_ids.append(str(notebook.id))
    await current_user.save()

    return notebook

@router.get("/{notebook_id}", response_model=Notebook)
async def get_notebook(
    notebook_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id) and str(current_user.id) not in notebook.shared_with:
        raise HTTPException(status_code=403, detail="Access denied")

    return notebook

@router.put("/{notebook_id}", response_model=Notebook)
async def update_notebook(
    notebook_id: str,
    update_data: UpdateNotebook,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")

    for field, value in update_data.dict(exclude_unset=True).items():
        setattr(notebook, field, value)

    notebook.last_modified = datetime.utcnow()
    await notebook.save()
    return notebook

@router.delete("/{notebook_id}")
async def delete_notebook(
    notebook_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")

    await notebook.delete()

    # Remove from user's notebook list
    current_user.notebook_ids.remove(str(notebook_id))
    await current_user.save()

    return {"message": "Notebook deleted successfully"}

@router.post("/{notebook_id}/documents")
async def upload_document(
    notebook_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")

    # Determine document type
    file_ext = file.filename.split('.')[-1].lower()
    doc_type = "txt"
    if file_ext == "pdf":
        doc_type = "pdf"
    elif file_ext in ["ppt", "pptx"]:
        doc_type = "ppt"
    elif file_ext in ["doc", "docx"]:
        doc_type = "doc"

    # Read file content
    import base64
    file_content = await file.read()
    file_data_base64 = base64.b64encode(file_content).decode('utf-8')

    # Create data URL for the document
    mime_type = "application/pdf" if doc_type == "pdf" else "text/plain"
    if doc_type == "pdf":
        mime_type = "application/pdf"
    elif doc_type in ["doc", "docx"]:
        mime_type = "application/msword"
    elif doc_type in ["ppt", "pptx"]:
        mime_type = "application/vnd.ms-powerpoint"

    data_url = f"data:{mime_type};base64,{file_data_base64}"

    # Upload file to Gemini for processing (PDF, images, etc)
    gemini_file_uri = None
    text_content = None

    # For PDFs and images, use Gemini's document understanding
    if doc_type in ["pdf"]:
        try:
            import google.generativeai as genai
            from app.config import settings

            genai.configure(api_key=settings.GEMINI_API_KEY)

            # Upload file to Gemini
            logger.info(f"Uploading {file.filename} to Gemini for processing...")

            # Create a temporary file-like object
            import io
            import tempfile

            # Save to temporary file (Gemini API needs actual file)
            with tempfile.NamedTemporaryFile(delete=False, suffix=f".{doc_type}") as tmp_file:
                tmp_file.write(file_content)
                tmp_file_path = tmp_file.name

            try:
                # Upload to Gemini File API
                uploaded_file = genai.upload_file(
                    path=tmp_file_path,
                    display_name=file.filename
                )

                # Store the name for later use (format: "files/xxxxx")
                gemini_file_uri = uploaded_file.name
                logger.info(f"File uploaded to Gemini: {gemini_file_uri}")
                logger.info(f"File state: {uploaded_file.state if hasattr(uploaded_file, 'state') else 'unknown'}")

                # Wait for file to be processed
                import time
                max_wait = 30  # seconds
                wait_time = 0
                while wait_time < max_wait:
                    file_info = genai.get_file(name=gemini_file_uri)
                    if hasattr(file_info, 'state') and file_info.state.name == 'ACTIVE':
                        logger.info(f"File {gemini_file_uri} is ready")
                        break
                    logger.info(f"Waiting for file to be processed... ({wait_time}s)")
                    time.sleep(2)
                    wait_time += 2

                # Extract text content using Gemini for RAG
                model = genai.GenerativeModel('gemini-1.5-flash')
                try:
                    response = model.generate_content([
                        "Extract and return ALL the text content from this document. Include all paragraphs, headings, lists, tables, and any other text. Return only the extracted text, no commentary.",
                        uploaded_file
                    ])
                    text_content = response.text
                    logger.info(f"Gemini extracted {len(text_content)} characters from {file.filename}")
                except Exception as extract_error:
                    logger.error(f"Text extraction failed: {extract_error}")
                    text_content = f"Document: {file.filename}"

                # Clean up temp file
                import os
                os.unlink(tmp_file_path)

            except Exception as gemini_error:
                logger.error(f"Gemini processing failed: {gemini_error}")
                # Clean up temp file
                import os
                try:
                    os.unlink(tmp_file_path)
                except:
                    pass

        except Exception as e:
            logger.error(f"Document upload to Gemini failed: {e}", exc_info=True)

    elif doc_type == "txt":
        try:
            text_content = file_content.decode('utf-8')
            logger.info(f"Text file decoded: {len(text_content)} characters")
        except Exception as e:
            logger.error(f"Text file decoding failed: {e}")

    # Create document
    document = DocModel(
        id=str(uuid.uuid4()),
        name=file.filename,
        type=doc_type,
        url=data_url,  # Store the data URL for frontend display
        gemini_file_uri=gemini_file_uri if 'gemini_file_uri' in locals() else None,  # Store Gemini file URI
        content=text_content,  # Store extracted text for RAG
        file_size=file.size
    )

    notebook.documents.append(document)
    notebook.last_modified = datetime.utcnow()
    await notebook.save()

    # Add document to RAG system
    if text_content:
        logger.info(f"Adding document {document.name} to RAG with {len(text_content)} characters")
        try:
            rag_service.add_document(
                notebook_id=str(notebook.id),
                document_id=document.id,
                document_name=document.name,
                content=text_content
            )
            logger.info(f"Successfully added document to RAG")
        except Exception as e:
            logger.error(f"Failed to add document to RAG: {e}", exc_info=True)
            # Continue even if RAG fails
    else:
        logger.warning(f"No text content extracted from {file.filename}")

    return {"message": "Document uploaded successfully", "document": document}

@router.delete("/{notebook_id}/documents/{document_id}")
async def delete_document(
    notebook_id: str,
    document_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")

    # Remove from RAG system
    try:
        rag_service.remove_document(
            notebook_id=str(notebook.id),
            document_id=document_id
        )
    except Exception as e:
        logger.error(f"Failed to remove document from RAG: {e}")

    notebook.documents = [doc for doc in notebook.documents if doc.id != document_id]
    notebook.last_modified = datetime.utcnow()
    await notebook.save()

    return {"message": "Document deleted successfully"}

@router.post("/{notebook_id}/chat")
async def add_chat_message(
    notebook_id: str,
    message: AddMessage,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id) and str(current_user.id) not in notebook.shared_with:
        raise HTTPException(status_code=403, detail="Access denied")

    # Initialize LLM service
    llm_service = LLMService()

    # Add user message
    user_message = ChatMessage(role="user", content=message.content)
    notebook.chat_history.append(user_message)

    # Get relevant context from RAG
    document_context = None
    if notebook.documents:
        logger.info(f"Found {len(notebook.documents)} documents in notebook")
        try:
            document_context = rag_service.get_context_for_query(
                notebook_id=str(notebook.id),
                query=message.content
            )
            if document_context:
                logger.info(f"RAG returned context of length: {len(document_context)}")
            else:
                logger.info("RAG returned no context")
        except Exception as e:
            logger.error(f"Failed to get RAG context: {e}", exc_info=True)
            # Fall back to simple document content
            for doc in notebook.documents:
                if doc.content:
                    document_context = doc.content[:3000]  # Limit context
                    logger.info(f"Using fallback document content from {doc.name}")
                    break

    # Get Gemini file URIs if available
    gemini_file_uris = []
    for doc in notebook.documents:
        if doc.gemini_file_uri:
            gemini_file_uris.append(doc.gemini_file_uri)
            logger.info(f"Using Gemini file URI for {doc.name}")

    # Generate AI response using Gemini
    try:
        # Use LLM service consistently for all responses
        if gemini_file_uris:
            logger.info(f"Using LLM service with {len(gemini_file_uris)} Gemini file(s)")
            ai_response_text = await llm_service.generate_response(
                message=message.content,
                chat_history=notebook.chat_history[:-1],  # Exclude the just-added user message
                document_context=document_context,
                gemini_files=gemini_file_uris
            )
        else:
            # Fall back to text-based context
            logger.info("No Gemini files available, using text context")
            ai_response_text = await llm_service.generate_response(
                message=message.content,
                chat_history=notebook.chat_history[:-1],  # Exclude the just-added user message
                document_context=document_context
            )

        ai_response = ChatMessage(
            role="assistant",
            content=ai_response_text
        )
    except Exception as e:
        # Fallback response if LLM fails
        ai_response = ChatMessage(
            role="assistant",
            content="I apologize, but I'm having trouble processing your request. Please try again."
        )

    notebook.chat_history.append(ai_response)
    notebook.last_modified = datetime.utcnow()
    await notebook.save()

    return {"user_message": user_message, "ai_response": ai_response}

@router.get("/{notebook_id}/chat")
async def get_chat_history(
    notebook_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id) and str(current_user.id) not in notebook.shared_with:
        raise HTTPException(status_code=403, detail="Access denied")

    return notebook.chat_history

@router.post("/{notebook_id}/summarize")
async def summarize_notebook(
    notebook_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id) and str(current_user.id) not in notebook.shared_with:
        raise HTTPException(status_code=403, detail="Access denied")

    if not notebook.documents:
        raise HTTPException(status_code=400, detail="No documents to summarize")

    # Combine document contents
    combined_content = ""
    for doc in notebook.documents:
        if doc.content:
            combined_content += f"\n\n--- {doc.name} ---\n{doc.content}"

    if not combined_content:
        raise HTTPException(status_code=400, detail="No document content available")

    # Generate summary
    llm_service = LLMService()
    summary = await llm_service.summarize_document(combined_content)

    return {"summary": summary}

@router.post("/tts")
async def text_to_speech(
    text: str = Form(...),
    language: str = Form("en-IN"),
    voice: str = Form("arvind"),
    speed: float = Form(1.0),
    current_user: User = Depends(get_current_user)
):
    """Generate speech from text using Sarvam AI"""
    from fastapi.responses import Response

    audio_data = await tts_service.text_to_speech(
        text=text,
        language=language,
        voice=voice,
        speed=speed
    )

    if audio_data:
        return Response(
            content=audio_data,
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": "inline; filename=speech.mp3"
            }
        )
    else:
        raise HTTPException(status_code=500, detail="Failed to generate speech")

@router.post("/{notebook_id}/study-questions")
async def generate_study_questions(
    notebook_id: str,
    current_user: User = Depends(get_current_user)
):
    notebook = await Notebook.get(notebook_id)
    if not notebook:
        raise HTTPException(status_code=404, detail="Notebook not found")

    if notebook.owner_id != str(current_user.id) and str(current_user.id) not in notebook.shared_with:
        raise HTTPException(status_code=403, detail="Access denied")

    if not notebook.documents:
        raise HTTPException(status_code=400, detail="No documents to generate questions from")

    # Combine document contents
    combined_content = ""
    for doc in notebook.documents:
        if doc.content:
            combined_content += f"\n\n{doc.content}"

    if not combined_content:
        raise HTTPException(status_code=400, detail="No document content available")

    # Generate study questions
    llm_service = LLMService()
    questions = await llm_service.generate_study_questions(combined_content)

    return {"questions": questions}