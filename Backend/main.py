from fastapi import FastAPI, File, UploadFile, HTTPException, Depends, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy import create_engine, Column, String, DateTime, LargeBinary
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from datetime import datetime
import hashlib
import os
import uuid
from typing import Optional
import boto3
from botocore.exceptions import ClientError
from pydantic import BaseModel

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost/cloudtech")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# S3 setup
S3_BUCKET = os.getenv("S3_BUCKET", "cloudtech-file-storage")
s3_client = boto3.client('s3',
    aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
    aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
    region_name=os.getenv("AWS_REGION", "us-east-1")
)

# Database Models
class FileRecord(Base):
    __tablename__ = "files"
    
    id = Column(String, primary_key=True)
    filename = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    upload_date = Column(DateTime, default=datetime.utcnow)
    s3_key = Column(String, nullable=False)
    file_size = Column(String, nullable=False)
    mime_type = Column(String, nullable=False)

Base.metadata.create_all(bind=engine)

# FastAPI app
app = FastAPI(title="CloudTech File Service API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Request/Response models
class DownloadRequest(BaseModel):
    file_id: str
    password: str

# Helper functions
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, password_hash: str) -> bool:
    return hash_password(password) == password_hash

# Upload endpoint
@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    password: str = Form(...),
    db: Session = Depends(get_db)
):
    try:
        # Generate unique file ID
        file_id = str(uuid.uuid4())
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Upload to S3
        s3_key = f"uploads/{file_id}/{file.filename}"
        s3_client.put_object(
            Bucket=S3_BUCKET,
            Key=s3_key,
            Body=file_content,
            ContentType=file.content_type
        )
        
        # Store metadata in database
        file_record = FileRecord(
            id=file_id,
            filename=file.filename,
            password_hash=hash_password(password),
            s3_key=s3_key,
            file_size=str(file_size),
            mime_type=file.content_type or "application/octet-stream"
        )
        db.add(file_record)
        db.commit()
        db.refresh(file_record)
        
        return {
            "success": True,
            "file_id": file_id,
            "message": "File uploaded successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

# Download endpoint
@app.post("/api/download")
async def download_file(
    request: DownloadRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get file record
        file_record = db.query(FileRecord).filter(FileRecord.id == request.file_id).first()
        if not file_record:
            raise HTTPException(status_code=404, detail="File not found")
        
        # Verify password
        if not verify_password(request.password, file_record.password_hash):
            raise HTTPException(status_code=401, detail="Incorrect password")
        
        # Download from S3
        try:
            s3_response = s3_client.get_object(Bucket=S3_BUCKET, Key=file_record.s3_key)
            file_content = s3_response['Body'].read()
            
            return StreamingResponse(
                iter([file_content]),
                media_type=file_record.mime_type,
                headers={
                    "Content-Disposition": f'attachment; filename="{file_record.filename}"'
                }
            )
        except ClientError as e:
            raise HTTPException(status_code=404, detail=f"File not found in storage: {str(e)}")
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

# Get file info (without password)
@app.get("/api/file/{file_id}")
async def get_file_info(file_id: str, db: Session = Depends(get_db)):
    file_record = db.query(FileRecord).filter(FileRecord.id == file_id).first()
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")
    
    return {
        "file_id": file_record.id,
        "filename": file_record.filename,
        "upload_date": file_record.upload_date.isoformat(),
        "file_size": file_record.file_size
    }

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "CloudTech File Service"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
