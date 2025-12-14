'use client'

import { useState } from 'react'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function Home() {
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadPassword, setUploadPassword] = useState('')
  const [fileId, setFileId] = useState('')
  const [downloadPassword, setDownloadPassword] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [fileInfo, setFileInfo] = useState<any>(null)

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!uploadFile) {
      setMessage({ type: 'error', text: 'Please select a file to upload' })
      return
    }

    if (!uploadPassword) {
      setMessage({ type: 'error', text: 'Please enter a password' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('password', uploadPassword)

      const response = await axios.post(`${API_URL}/api/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setMessage({ type: 'success', text: `File uploaded successfully! File ID: ${response.data.file_id}` })
      setFileId(response.data.file_id)
      setUploadFile(null)
      setUploadPassword('')
      
      // Get file info
      try {
        const infoResponse = await axios.get(`${API_URL}/api/file/${response.data.file_id}`)
        setFileInfo(infoResponse.data)
      } catch (err) {
        console.error('Failed to get file info:', err)
      }
    } catch (error: any) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Upload failed. Please try again.' 
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!fileId) {
      setMessage({ type: 'error', text: 'Please enter a file ID' })
      return
    }

    if (!downloadPassword) {
      setMessage({ type: 'error', text: 'Please enter the password' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const response = await axios.post(
        `${API_URL}/api/download`,
        {
          file_id: fileId,
          password: downloadPassword,
        },
        {
          responseType: 'blob',
        }
      )

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      
      // Get filename from Content-Disposition header or use default
      const contentDisposition = response.headers['content-disposition']
      let filename = 'download'
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/)
        if (filenameMatch) {
          filename = filenameMatch[1]
        }
      }
      
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)

      setMessage({ type: 'success', text: 'File downloaded successfully!' })
      setDownloadPassword('')
    } catch (error: any) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.detail || 'Download failed. Please check the file ID and password.' 
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileIdChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const id = e.target.value
    setFileId(id)
    setFileInfo(null)

    if (id) {
      try {
        const response = await axios.get(`${API_URL}/api/file/${id}`)
        setFileInfo(response.data)
        setMessage(null)
      } catch (error) {
        // File not found, that's okay
        setFileInfo(null)
      }
    }
  }

  return (
    <div className="container">
      <h1>🔐 CloudTech Secure File Sharing</h1>
      <p className="subtitle">Upload files with password protection and share them securely with end-to-end encryption</p>

      {message && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      {loading && <div className="loading">Processing...</div>}

      <div className="section">
        <h2>📤 Upload File</h2>
        <form onSubmit={handleUpload}>
          <div className="form-group">
            <label htmlFor="file">Select File:</label>
            <input
              type="file"
              id="file"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <label htmlFor="uploadPassword">Password:</label>
            <input
              type="password"
              id="uploadPassword"
              value={uploadPassword}
              onChange={(e) => setUploadPassword(e.target.value)}
              placeholder="Enter password to protect this file"
              disabled={loading}
              required
            />
          </div>
          <button type="submit" className="button" disabled={loading}>
            Upload File
          </button>
        </form>
      </div>

      <div className="section">
        <h2>📥 Download File</h2>
        <form onSubmit={handleDownload}>
          <div className="form-group">
            <label htmlFor="fileId">File ID:</label>
            <input
              type="text"
              id="fileId"
              value={fileId}
              onChange={handleFileIdChange}
              placeholder="Enter file ID"
              disabled={loading}
              required
            />
            {fileInfo && (
              <div className="file-info">
                <p><strong>📄 Filename:</strong> {fileInfo.filename}</p>
                <p><strong>💾 Size:</strong> {(parseInt(fileInfo.file_size) / 1024).toFixed(2)} KB ({parseInt(fileInfo.file_size).toLocaleString()} bytes)</p>
                <p><strong>📅 Uploaded:</strong> {new Date(fileInfo.upload_date).toLocaleString()}</p>
              </div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="downloadPassword">Password:</label>
            <input
              type="password"
              id="downloadPassword"
              value={downloadPassword}
              onChange={(e) => setDownloadPassword(e.target.value)}
              placeholder="Enter password to download"
              disabled={loading}
              required
            />
          </div>
          <button type="submit" className="button" disabled={loading}>
            Download File
          </button>
        </form>
      </div>
    </div>
  )
}
