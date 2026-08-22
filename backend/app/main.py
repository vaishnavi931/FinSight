from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routes import upload, documents, dashboard, validation, profiles, files, auth
import os

app = FastAPI(title="FinSight API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

# Auto-seed admin user on startup
from app.core.database import SessionLocal
from app.models.user import User
from app.core.auth_utils import hash_password

db = SessionLocal()
try:
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        print("Seeding admin user...")
        hashed = hash_password("admin123")
        admin_user = User(
            username="admin",
            password_hash=hashed,
            role="admin"
        )
        db.add(admin_user)
        db.commit()
        print("Admin user seeded successfully.")
finally:
    db.close()

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(upload.router, prefix="/api/documents", tags=["documents"])
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(files.router, prefix="/api/documents", tags=["Files"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
app.include_router(validation.router, prefix="/api/validation", tags=["validation"])
app.include_router(profiles.router, prefix="/api/profiles", tags=["profiles"])

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "FinSight Backend"}
