import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { documentService } from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const result = await documentService.getDashboardSummary();
        setData(result);
        setError(null);
      } catch (err) {
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) return <div className="p-8 text-center text-secondary">Loading dashboard...</div>;
  if (error) return <div className="p-8 text-center" style={{ color: 'var(--color-critical)' }}>{error}</div>;

  const typeData = [
    { label: 'Bank Statements', count: data?.type_counts?.['BANK_STATEMENT'] || 0, color: 'var(--color-secondary)' },
    { label: 'Salary Slips', count: data?.type_counts?.['SALARY_SLIP'] || 0, color: 'var(--color-secondary)' },
    { label: 'Invoices', count: data?.type_counts?.['INVOICE'] || 0, color: '#64748B' },
    { label: 'Loan Documents', count: data?.type_counts?.['LOAN_DOCUMENT'] || 0, color: '#64748B' },
    { label: 'Insurance Forms', count: data?.type_counts?.['INSURANCE_FORM'] || 0, color: '#64748B' },
  ].filter(d => d.count > 0);

  return (
    <div className="flex-col h-full">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="page-title">Financial Document Intelligence</h1>
          <p className="page-subtitle">Monitor document processing, validation results, and financial profiles.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/upload')}>
          Upload Documents
        </button>
      </div>

      <div className="flex gap-4 mb-8">
        <div className="card flex-1">
          <div className="text-secondary text-sm mb-2">Documents Processed</div>
          <div className="flex items-baseline gap-2">
            <div style={{ fontSize: '28px', fontWeight: '600' }}>{data?.documents_processed || 0}</div>
          </div>
        </div>
        <div className="card flex-1">
          <div className="text-secondary text-sm mb-2">Successfully Validated</div>
          <div className="flex items-baseline gap-2">
            <div style={{ fontSize: '28px', fontWeight: '600', color: 'var(--color-success)' }}>{data?.successfully_validated || 0}</div>
          </div>
        </div>
        <div className="card flex-1">
          <div className="text-secondary text-sm mb-2">Needs Review</div>
          <div className="flex items-baseline gap-2">
            <div style={{ fontSize: '28px', fontWeight: '600', color: 'var(--color-warning)' }}>{data?.needs_review || 0}</div>
          </div>
        </div>
        <div className="card flex-1">
          <div className="text-secondary text-sm mb-2">Issues Detected</div>
          <div className="flex items-baseline gap-2">
            <div style={{ fontSize: '28px', fontWeight: '600', color: 'var(--color-critical)' }}>{data?.issues_detected || 0}</div>
          </div>
        </div>
      </div>

      <div className="flex gap-6 mb-8">
        <div className="card" style={{ flex: '0 0 320px' }}>
          <h2 className="section-title">DOCUMENT PROCESSING OVERVIEW</h2>
          
          <div className="flex-col gap-4 mt-6">
            {typeData.length > 0 ? typeData.map(stat => (
              <div key={stat.label} className="flex-col gap-2">
                <div className="flex justify-between text-sm">
                  <span>{stat.label}</span>
                  <span className="font-medium">{stat.count}</span>
                </div>
                <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--color-bg)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min((stat.count / Math.max(data?.documents_processed || 1, 1)) * 100, 100)}%`, height: '100%', backgroundColor: stat.color }}></div>
                </div>
              </div>
            )) : <div className="text-sm text-secondary">No documents processed yet.</div>}
          </div>
        </div>

        <div className="flex-1 flex-col">
          <h2 className="section-title">RECENT DOCUMENTS</h2>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Type</th>
                  <th>Uploaded</th>
                  <th>Validation</th>
                  <th>Issues</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {!data?.recent_documents || data.recent_documents.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center" style={{ padding: '48px', color: 'var(--text-secondary)' }}>
                      No documents have been processed yet.<br />
                      <button className="btn btn-primary mt-4" onClick={() => navigate('/upload')}>Upload Document</button>
                    </td>
                  </tr>
                ) : data.recent_documents.map(doc => (
                  <tr key={doc.id}>
                    <td className="font-medium">
                      <a href={`/documents/analysis/${doc.id}`} onClick={e => { e.preventDefault(); navigate(`/documents/analysis/${doc.id}`); }}>
                        {doc.original_filename}
                      </a>
                    </td>
                    <td>{doc.document_type}</td>
                    <td>{new Date(doc.uploaded_at).toLocaleDateString()}</td>
                    <td>
                      {doc.validation_status === 'VALID' && <span className="badge badge-success">Validated</span>}
                      {doc.validation_status === 'NEEDS_REVIEW' && <span className="badge badge-warning">Needs Review</span>}
                      {doc.validation_status === 'ISSUES_FOUND' && <span className="badge badge-danger">Issues Found</span>}
                      {doc.validation_status === 'NOT_PROCESSED' && <span className="badge badge-neutral">Not Processed</span>}
                    </td>
                    <td>—</td>
                    <td>
                      {doc.processing_status === 'COMPLETED' ? 'Validated' : 
                       doc.processing_status === 'PROCESSING' ? 'Processing' : 
                       doc.processing_status === 'FAILED' ? 'Failed' : 'Uploaded'}
                    </td>
                    <td>
                      <button className="btn-icon text-sm" style={{ color: 'var(--color-secondary)' }} onClick={() => navigate(`/documents/analysis/${doc.id}`)}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}
