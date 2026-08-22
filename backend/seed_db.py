import sys
import os

# Ensure the backend directory is in the Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.models.document import Document
from app.services.pipeline import process_document_pipeline

def seed_db():
    db = SessionLocal()
    
    # Seed admin user if missing
    from app.models.user import User
    from app.core.auth_utils import hash_password
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        print("Seeding admin user...")
        hashed = hash_password("admin123")
        admin_user = User(username="admin", password_hash=hashed, role="admin")
        db.add(admin_user)
        db.commit()
        
    # Check if we already have documents in the DB
    if db.query(Document).count() > 0:
        print("Database already contains documents. Skipping seed.")
        db.close()
        return

    uploads_dir = "../uploads"
    if not os.path.exists(uploads_dir):
        print(f"Uploads directory {uploads_dir} does not exist. Skipping seed.")
        db.close()
        return

    files = os.listdir(uploads_dir)
    print(f"Found {len(files)} files in uploads folder.")

    for f in files:
        file_path = os.path.join(uploads_dir, f)
        if not os.path.isfile(file_path):
            continue

        ext = os.path.splitext(f)[1].lower()
        if ext == '.pdf':
            mime_type = 'application/pdf'
        elif ext in ['.jpg', '.jpeg']:
            mime_type = 'image/jpeg'
        elif ext == '.png':
            mime_type = 'image/png'
        else:
            print(f"Unsupported file type: {f}")
            continue

        file_size = os.path.getsize(file_path)
        
        doc = Document(
            original_filename=f"Sample_{f}",
            stored_filename=f,
            file_path=f"../uploads/{f}", # Relative path from backend
            mime_type=mime_type,
            file_size=file_size,
            processing_status="UPLOADED",
            validation_status="NOT_PROCESSED"
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        
        print(f"Seeded document ID {doc.id} ({doc.original_filename})")
        
        # Process the seeded document through the pipeline
        try:
            print(f"Processing document ID {doc.id}...")
            process_document_pipeline(doc.id)
            print(f"Completed processing document ID {doc.id}")
        except Exception as e:
            print(f"Failed processing document ID {doc.id}: {e}")

    db.close()

if __name__ == "__main__":
    seed_db()
