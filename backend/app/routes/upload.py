import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.models.document import Document
from app.schemas.document import DocumentResponse
from app.services.pipeline import process_document_pipeline
from app.routes.auth import get_current_user

router = APIRouter()

SUPPORTED_MIME_TYPES = {
    "application/pdf": "pdf",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg"
}

@router.post("/upload", response_model=dict)
async def upload_documents(
    background_tasks: BackgroundTasks,
    files: list[UploadFile] = File(...), 
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    uploaded_docs = []
    
    for file in files:
        if file.content_type not in SUPPORTED_MIME_TYPES:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}")
            
        ext = SUPPORTED_MIME_TYPES[file.content_type]
        unique_id = str(uuid.uuid4())
        stored_filename = f"{unique_id}.{ext}"
        file_path = os.path.join(settings.UPLOAD_DIR, stored_filename)
        
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
            
        file_size = os.path.getsize(file_path)
        
        # Check size limit
        if file_size > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
            os.remove(file_path)
            raise HTTPException(status_code=400, detail=f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB}MB")
            
        db_doc = Document(
            original_filename=file.filename,
            stored_filename=stored_filename,
            file_path=file_path,
            mime_type=file.content_type,
            file_size=file_size,
            processing_status="UPLOADED"
        )
        db.add(db_doc)
        db.commit()
        db.refresh(db_doc)
        
        # Trigger processing sequentially in a background task for MVP
        background_tasks.add_task(process_document_pipeline, db_doc.id)
        
        uploaded_docs.append({
            "id": db_doc.id,
            "filename": db_doc.original_filename,
            "status": "UPLOADED"
        })
        
    return {"documents": uploaded_docs}
