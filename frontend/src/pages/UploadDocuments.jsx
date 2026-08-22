import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, FileText, CheckCircle, AlertTriangle, X } from 'lucide-react';
import { documentService } from '../services/api';

export default function UploadDocuments() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).map(f => ({
        name: f.name,
        size: (f.size / (1024 * 1024)).toFixed(1) + ' MB',
        type: determineType(f.name),
        status: 'Ready',
        progress: 0
      }));
      setFiles([...files, ...newFiles]);
    }
  };

  const determineType = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes('salary')) return 'Salary Slip';
    if (lower.includes('bank') || lower.includes('statement')) return 'Bank Statement';
    if (lower.includes('invoice')) return 'Invoice';
    return 'Unknown Document';
  };

  const removeFile = (index) => {
    const newFiles = [...files];
    newFiles.splice(index, 1);
    setFiles(newFiles);
  };

  const handleUpload = async () => {
    setUploading(true);
    try {
      const fileObjects = Array.from(document.getElementById('file-upload').files);
      await documentService.uploadDocuments(fileObjects);
      navigate('/documents'); // For now, go back to documents since we don't have processing results yet
    } catch (err) {
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-col h-full" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="mb-6">
        <h1 className="page-title">Upload Financial Documents</h1>
        <p className="page-subtitle">Upload financial documents for automated extraction and validation.</p>
      </div>

      <div className="card mb-6" style={{ padding: '48px', borderStyle: 'dashed', textAlign: 'center', backgroundColor: '#F8FAFC' }}>
        <div style={{ color: 'var(--color-secondary)', marginBottom: '16px', display: 'flex', justifyContent: 'center' }}>
          <UploadCloud size={48} strokeWidth={1.5} />
        </div>
        <div className="font-medium" style={{ fontSize: '16px', marginBottom: '8px' }}>
          Drag & drop documents here
        </div>
        <div className="text-secondary text-sm mb-6">
          or
        </div>
        
        <input 
          type="file" 
          id="file-upload" 
          multiple 
          onChange={handleFileChange} 
          style={{ display: 'none' }} 
          accept=".pdf,.png,.jpg,.jpeg"
        />
        <label htmlFor="file-upload" className="btn btn-primary" style={{ padding: '10px 24px', fontSize: '14px' }}>
          Browse Files
        </label>

        <div className="flex justify-center gap-6 mt-8">
          <div className="flex-col items-center">
            <div className="text-xs text-secondary font-medium uppercase tracking-wider mb-2">Supported Formats</div>
            <div className="text-sm">PDF, PNG, JPG, JPEG</div>
          </div>
          <div style={{ width: '1px', backgroundColor: 'var(--color-border)' }}></div>
          <div className="flex-col items-center">
            <div className="text-xs text-secondary font-medium uppercase tracking-wider mb-2">Maximum Size</div>
            <div className="text-sm">10 MB per file</div>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="section-title" style={{ fontSize: '14px' }}>Supported Document Types</h3>
        <div className="flex gap-3 flex-wrap">
          {['Bank Statement', 'Salary Slip', 'Invoice', 'Loan Document', 'Insurance Form'].map(type => (
            <div key={type} className="badge badge-neutral" style={{ padding: '6px 12px', fontSize: '13px', backgroundColor: 'var(--color-surface)' }}>
              {type}
            </div>
          ))}
        </div>
      </div>

      {files.length > 0 && (
        <div className="card">
          <h3 className="section-title" style={{ fontSize: '14px' }}>Upload Queue</h3>
          <div className="flex-col gap-3">
            {files.map((file, i) => (
              <div key={i} className="flex items-center justify-between" style={{ padding: '12px', border: '1px solid var(--color-border)', borderRadius: '6px' }}>
                <div className="flex items-center gap-3">
                  <div style={{ color: 'var(--color-secondary)' }}>
                    <FileText size={20} />
                  </div>
                  <div>
                    <div className="font-medium text-sm">{file.name}</div>
                    <div className="text-xs text-secondary">{file.size} • {file.type}</div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="text-sm font-medium" style={{ color: file.progress > 0 && file.progress < 100 ? 'var(--color-secondary)' : 'var(--text-secondary)' }}>
                    {file.status}
                  </div>
                  {!uploading && (
                    <button className="btn-icon" onClick={() => removeFile(i)}>
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button className="btn btn-secondary" onClick={() => setFiles([])} disabled={uploading}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleUpload} disabled={uploading}>
              Upload {files.length} Document{files.length !== 1 ? 's' : ''}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
