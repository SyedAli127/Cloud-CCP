# CloudTech - Secure File Sharing Platform

A secure file sharing application with password protection, built using Next.js and FastAPI.

## Features

- ✅ Password-protected file uploads
- ✅ Secure file downloads with password verification
- ✅ Modern, responsive UI
- ✅ RESTful API backend
- ✅ File metadata storage (filename, size, upload date)

## Project Structure

```
.
├── frontend/          # Next.js frontend application
│   ├── app/          # Next.js app directory
│   ├── package.json
│   └── ...
├── backend/          # FastAPI backend application
│   ├── main.py       # Main API code
│   └── requirements.txt
└── README.md
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- PostgreSQL (for database)
- AWS Account (for S3 file storage) - Optional, can use local storage

## Local Development Setup

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python3.11 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. **Set up PostgreSQL database** (see [DATABASE_SETUP.md](backend/DATABASE_SETUP.md) for detailed guide):
   - Install PostgreSQL if not already installed
   - Create database: `CREATE DATABASE cloudtech;`
   - Or follow the detailed guide in `backend/DATABASE_SETUP.md`

5. Configure environment variables:
   ```bash
   # Copy the example file
   cp env.example .env
   
   # Edit .env with your actual values
   ```
   
   Required variables:
   - `DATABASE_URL`: PostgreSQL connection string
   - `S3_BUCKET`: AWS S3 bucket name
   - `AWS_ACCESS_KEY_ID`: Your AWS access key
   - `AWS_SECRET_ACCESS_KEY`: Your AWS secret key
   - `AWS_REGION`: AWS region (e.g., us-east-1)

6. Run the backend:
```bash
python main.py
# or
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

API Documentation (Swagger UI): `http://localhost:8000/docs`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set environment variable (create `.env.local`):
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

4. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## How to Use

### Upload a File

1. Open the application in your browser
2. Click "Select File" and choose a file
3. Enter a password to protect the file
4. Click "Upload File"
5. Copy the File ID that is returned (you'll need this to download the file later)

### Download a File

1. Enter the File ID you received when uploading
2. Enter the password you set during upload
3. Click "Download File"

## API Endpoints

### Upload File
```
POST /api/upload
Content-Type: multipart/form-data
- file: File to upload
- password: Password for the file

Response: 
{
  "file_id": "uuid-here",
  "success": true,
  "message": "File uploaded successfully"
}
```

### Download File
```
POST /api/download
Content-Type: application/json
Body: 
{
  "file_id": "uuid-here",
  "password": "your-password"
}

Response: File download (binary stream)
```

### Get File Info
```
GET /api/file/{file_id}

Response: 
{
  "file_id": "uuid-here",
  "filename": "example.pdf",
  "file_size": "12345",
  "upload_date": "2024-01-01T12:00:00"
}
```

### Health Check
```
GET /health

Response: 
{
  "status": "healthy",
  "service": "CloudTech File Service"
}
```

## Technology Stack

### Frontend
- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe JavaScript
- **Axios**: HTTP client for API calls
- **Modern CSS**: Gradient design with responsive layout

### Backend
- **FastAPI**: Modern Python web framework
- **SQLAlchemy**: ORM for database operations
- **PostgreSQL**: Relational database
- **AWS S3**: Object storage for files
- **boto3**: AWS SDK for Python
- **Uvicorn**: ASGI server

## Security Features

- Password hashing using SHA-256
- Secure file storage in AWS S3
- Database encryption (via PostgreSQL)
- CORS protection
- Input validation

## Database Schema

The application uses a single table `files` with the following structure:

```sql
CREATE TABLE files (
    id VARCHAR PRIMARY KEY,
    filename VARCHAR NOT NULL,
    password_hash VARCHAR NOT NULL,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    s3_key VARCHAR NOT NULL,
    file_size VARCHAR NOT NULL,
    mime_type VARCHAR NOT NULL
);
```

The table is automatically created when you first run the application.

## Troubleshooting

### Backend Issues

**Database connection error:**
- Verify PostgreSQL is running
- Check DATABASE_URL environment variable
- Ensure database exists

**S3 upload error:**
- Verify AWS credentials are correct
- Check S3 bucket exists and is accessible
- Verify IAM permissions include S3 PutObject and GetObject

**Port already in use:**
- Change the port in `main.py`: `uvicorn.run(app, host="0.0.0.0", port=8001)`

### Frontend Issues

**API connection error:**
- Verify backend is running
- Check NEXT_PUBLIC_API_URL environment variable
- Verify CORS settings in backend

**Build errors:**
- Clear `.next` folder: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`

## Development Notes

- The backend runs on port 8000 by default
- The frontend runs on port 3000 by default
- File IDs are UUIDs that are unique for each upload
- Passwords are hashed before storage (never stored in plain text)
- Files are stored in S3 with the path: `uploads/{file_id}/{filename}`

## License

This project is created for educational purposes as part of a Cloud Computing course assignment.

## Authors

CloudTech Development Team
