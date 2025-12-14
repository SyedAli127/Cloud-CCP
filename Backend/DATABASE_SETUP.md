# Database Setup Guide

This guide will help you set up the PostgreSQL database for the CloudTech File Sharing application.

## Prerequisites

- PostgreSQL installed and running on your system
- Python 3.11+ installed
- Access to create databases and tables

## Step 1: Install PostgreSQL

### Windows
1. Download PostgreSQL from [postgresql.org](https://www.postgresql.org/download/windows/)
2. Run the installer and follow the setup wizard
3. Remember the password you set for the `postgres` user
4. PostgreSQL will start automatically as a service

### macOS
```bash
# Using Homebrew
brew install postgresql@15
brew services start postgresql@15
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

## Step 2: Create Database

### Method 1: Using psql Command Line

1. Open a terminal/command prompt

2. Connect to PostgreSQL (use your postgres user password):
   ```bash
   # Windows (if PostgreSQL bin is in PATH)
   psql -U postgres
   
   # macOS/Linux
   sudo -u postgres psql
   ```

3. Create the database:
   ```sql
   CREATE DATABASE cloudtech;
   ```

4. Create a user for the application (optional but recommended):
   ```sql
   CREATE USER cloudtechuser WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE cloudtech TO cloudtechuser;
   ```

5. Exit psql:
   ```sql
   \q
   ```

### Method 2: Using pgAdmin (GUI)

1. Open pgAdmin
2. Connect to your PostgreSQL server
3. Right-click on "Databases" → "Create" → "Database"
4. Enter database name: `cloudtech`
5. Click "Save"

## Step 3: Configure Environment Variables

1. Copy the example environment file:
   ```bash
   cp env.example .env
   ```

2. Edit the `.env` file with your database credentials:
   ```env
   DATABASE_URL=postgresql://cloudtechuser:your_secure_password@localhost:5432/cloudtech
   ```

   **Format Explanation:**
   ```
   postgresql://username:password@host:port/database_name
   ```

   - `username`: Your PostgreSQL username (e.g., `cloudtechuser` or `postgres`)
   - `password`: Your PostgreSQL password
   - `host`: Database host (usually `localhost` for local development)
   - `port`: PostgreSQL port (default is `5432`)
   - `database_name`: The database name (in our case: `cloudtech`)

## Step 4: Install Python Dependencies

Navigate to the backend directory and install required packages:

```bash
cd backend
pip install -r requirements.txt
```

## Step 5: Verify Database Connection

The application will automatically create the required table when you first run it. However, you can verify the connection:

### Test Connection Manually

```python
# Create a test file: test_db.py
from sqlalchemy import create_engine
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

try:
    connection = engine.connect()
    print("✅ Database connection successful!")
    connection.close()
except Exception as e:
    print(f"❌ Database connection failed: {e}")
```

Run it:
```bash
python test_db.py
```

## Step 6: Run the Application

Start the FastAPI backend:

```bash
python main.py
# or
uvicorn main:app --reload
```

The application will automatically:
1. Connect to the database
2. Create the `files` table if it doesn't exist
3. Be ready to accept requests

## Database Schema

The application creates the following table automatically:

### `files` Table

| Column          | Type      | Constraints | Description                          |
|----------------|-----------|-------------|--------------------------------------|
| id              | VARCHAR   | PRIMARY KEY | Unique file identifier (UUID)        |
| filename        | VARCHAR   | NOT NULL    | Original filename                    |
| password_hash   | VARCHAR   | NOT NULL    | SHA-256 hash of the file password    |
| upload_date     | TIMESTAMP | DEFAULT     | When the file was uploaded           |
| s3_key          | VARCHAR   | NOT NULL    | S3 storage path for the file         |
| file_size       | VARCHAR   | NOT NULL    | Size of the file in bytes            |
| mime_type       | VARCHAR   | NOT NULL    | MIME type of the file                |

**SQL Schema:**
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

## Troubleshooting

### Connection Error: "could not connect to server"

**Solution:**
- Ensure PostgreSQL service is running:
  - Windows: Check Services (services.msc) for "postgresql"
  - macOS: `brew services list`
  - Linux: `sudo systemctl status postgresql`

### Error: "database does not exist"

**Solution:**
- Create the database following Step 2
- Verify the database name in your `DATABASE_URL`

### Error: "password authentication failed"

**Solution:**
- Double-check your username and password in `DATABASE_URL`
- Try connecting with psql first to verify credentials
- On Linux, you may need to configure `pg_hba.conf` for password authentication

### Error: "permission denied for database"

**Solution:**
- Ensure your user has proper permissions:
  ```sql
  GRANT ALL PRIVILEGES ON DATABASE cloudtech TO your_username;
  ```

### Table Creation Issues

**Solution:**
- Check database logs for detailed error messages
- Ensure your user has CREATE TABLE permissions
- Try manually creating the table using the SQL schema provided above

## Useful PostgreSQL Commands

```sql
-- List all databases
\l

-- Connect to a database
\c cloudtech

-- List all tables
\dt

-- Describe a table structure
\d files

-- View all data in files table
SELECT * FROM files;

-- Count files in database
SELECT COUNT(*) FROM files;

-- Delete all files (careful!)
DELETE FROM files;
```

## Production Considerations

For production environments:

1. **Use Strong Passwords**: Generate secure, random passwords
2. **Create Dedicated User**: Don't use the `postgres` superuser
3. **Limit Permissions**: Grant only necessary privileges
4. **Connection Pooling**: Configure connection pool size
5. **Backup Strategy**: Set up regular database backups
6. **SSL/TLS**: Use encrypted connections
7. **Environment Variables**: Never commit `.env` files to version control

Example production `.env`:
```env
DATABASE_URL=postgresql://cloudtechuser:STRONG_PASSWORD@db.example.com:5432/cloudtech_prod?sslmode=require
```

## Additional Resources

- [PostgreSQL Official Documentation](https://www.postgresql.org/docs/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [FastAPI Database Guide](https://fastapi.tiangolo.com/tutorial/sql-databases/)

## Need Help?

If you encounter issues:
1. Check the error messages carefully
2. Verify all environment variables are set correctly
3. Test database connection separately
4. Check PostgreSQL logs for detailed errors
