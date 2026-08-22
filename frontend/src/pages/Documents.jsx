import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Calendar, UploadCloud, Trash2 } from 'lucide-react';
import { documentService } from '../services/api';

export default function Documents() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this document? This will also remove its extracted data, validation issues, and update financial profiles.")) {
      try {
        await documentService.deleteDocument(id);
        setDocuments(documents.filter(d => d.id !== id));
      } catch (err) {
        alert("Failed to delete document.");
      }
    }
  };

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        setLoading(true);
        const data = await documentService.getDocuments(selectedType, selectedStatus);
        setDocuments(data);
        setError(null);
      } catch (err) {
        setError("Unable to load documents.");
      } finally {
        setLoading(false);
      }
    };
    fetchDocs();
  }, [selectedType, selectedStatus]);

  return (
    <div className="flex-col h-full">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">View and manage processed financial documents.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/upload')}>
          <UploadCloud size={16} /> Upload Document
        </button>
      </div>

      <div className="card mb-6" style={{ padding: '16px' }}>
        <div className="flex gap-4">
          <div className="flex items-center flex-1" style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search documents..." 
              className="input" 
              style={{ paddingLeft: '36px' }}
            />
          </div>
          
          <select className="input" style={{ width: '200px' }} value={selectedType} onChange={e => setSelectedType(e.target.value)}>
            <option value="All">All Document Types</option>
            <option value="Bank Statement">Bank Statement</option>
            <option value="Salary Slip">Salary Slip</option>
            <option value="Invoice">Invoice</option>
            <option value="Loan Document">Loan Document</option>
            <option value="Insurance Form">Insurance Form</option>
          </select>

          <select className="input" style={{ width: '160px' }} value={selectedStatus} onChange={e => setSelectedStatus(e.target.value)}>
            <option value="All">All Statuses</option>
            <option value="VALID">Validated</option>
            <option value="NEEDS_REVIEW">Needs Review</option>
            <option value="NOT_PROCESSED">Processing</option>
          </select>

          <div className="flex items-center gap-2 input" style={{ width: '180px', color: 'var(--text-secondary)' }}>
            <Calendar size={16} />
            <span>Any Date</span>
          </div>
        </div>
      </div>

      <div className="table-container flex-1">
        <table className="table">
          <thead>
            <tr>
              <th>Document Name</th>
              <th>Document Type</th>
              <th>Uploaded Date</th>
              <th>Extracted Fields</th>
              <th>Validation Status</th>
              <th>Issues</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" className="text-center" style={{ padding: '24px' }}>Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan="7" className="text-center" style={{ padding: '24px', color: 'var(--color-critical)' }}>{error}</td></tr>
            ) : documents.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center" style={{ padding: '48px', color: 'var(--text-secondary)' }}>
                  No documents found.<br />
                  <button className="btn btn-primary mt-4" onClick={() => navigate('/upload')}>Upload a financial document to begin</button>
                </td>
              </tr>
            ) : (
              documents.map(doc => (
                <tr key={doc.id}>
                  <td className="font-medium">
                    <a href={`/documents/analysis/${doc.id}`} onClick={e => { e.preventDefault(); navigate(`/documents/analysis/${doc.id}`); }}>
                      {doc.original_filename}
                    </a>
                  </td>
                  <td>{doc.document_type}</td>
                  <td>{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                  <td>—</td>
                  <td>
                    {doc.validation_status === 'VALID' && <span className="badge badge-success">Validated</span>}
                    {doc.validation_status === 'NEEDS_REVIEW' && <span className="badge badge-warning">Needs Review</span>}
                    {doc.validation_status === 'ISSUES_FOUND' && <span className="badge badge-danger">Issues Found</span>}
                    {doc.validation_status === 'NOT_PROCESSED' && <span className="badge badge-neutral">Not Processed</span>}
                  </td>
                  <td>
                    —
                  </td>
                  <td>
                    <button className="btn-icon" onClick={() => handleDelete(doc.id)} style={{ color: 'var(--color-critical)' }} title="Delete Document">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        
        <div className="flex items-center justify-between" style={{ padding: '16px 20px', borderTop: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg)' }}>
          <div className="text-sm text-secondary">
            Showing {documents.length} entries
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary" style={{ height: '32px', fontSize: '12px' }} disabled>Previous</button>
            <button className="btn btn-primary" style={{ height: '32px', fontSize: '12px' }}>1</button>
            <button className="btn btn-secondary" style={{ height: '32px', fontSize: '12px' }} disabled>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
