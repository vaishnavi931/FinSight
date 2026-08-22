import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Edit2, X } from 'lucide-react';
import { documentService } from '../services/api';

export default function ReviewValidation() {
  const [activeTab, setActiveTab] = useState('All Issues');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        setLoading(true);
        const data = await documentService.getValidationIssues();
        setIssues(data);
        setError(null);
      } catch (err) {
        setError("Failed to load validation issues");
      } finally {
        setLoading(false);
      }
    };
    fetchIssues();
  }, []);

  const tabs = [
    { name: 'All Issues', count: issues.length },
    { name: 'Missing', count: issues.filter(i => i.issue_type === 'MISSING').length },
    { name: 'Inconsistent', count: issues.filter(i => i.issue_type === 'INCONSISTENT').length },
    { name: 'Suspicious', count: issues.filter(i => i.issue_type === 'SUSPICIOUS').length },
  ];

  const filteredIssues = activeTab === 'All Issues' 
    ? issues 
    : issues.filter(issue => issue.issue_type === activeTab.toUpperCase());

  return (
    <div className="flex h-full" style={{ position: 'relative' }}>
      <div className="flex-col flex-1 h-full" style={{ paddingRight: selectedIssue ? '320px' : '0', transition: 'padding 0.3s ease' }}>
        <div className="mb-6">
          <h1 className="page-title">Review & Validation</h1>
          <p className="page-subtitle">Review documents containing missing, inconsistent, or suspicious information.</p>
        </div>

        <div className="flex gap-6 mb-6" style={{ borderBottom: '1px solid var(--color-border)' }}>
          {tabs.map(tab => (
            <div 
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className="flex items-center gap-2"
              style={{ 
                padding: '12px 4px', 
                cursor: 'pointer',
                borderBottom: activeTab === tab.name ? '2px solid var(--color-secondary)' : '2px solid transparent',
                color: activeTab === tab.name ? 'var(--color-secondary)' : 'var(--text-secondary)',
                fontWeight: activeTab === tab.name ? '600' : '500',
                fontSize: '14px'
              }}
            >
              {tab.name}
              <span className="badge badge-neutral" style={{ backgroundColor: activeTab === tab.name ? 'var(--color-processing-bg)' : 'var(--color-border)' }}>
                {tab.count}
              </span>
            </div>
          ))}
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Issue</th>
                <th>Field</th>
                <th>Detected Value</th>
                <th>Severity</th>
                <th>Detected On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center p-8">Loading...</td></tr>
              ) : error ? (
                <tr><td colSpan="7" className="text-center p-8" style={{ color: 'var(--color-critical)' }}>{error}</td></tr>
              ) : issues.length === 0 ? (
                <tr><td colSpan="7" className="text-center p-8 text-secondary">No validation issues detected.</td></tr>
              ) : (
                filteredIssues.map(issue => (
                  <tr key={issue.id}>
                    <td className="font-medium">{issue.document_name}</td>
                    <td>
                      {issue.issue_type === 'MISSING' && <span className="badge badge-warning">Missing Info</span>}
                      {issue.issue_type === 'INCONSISTENT' && <span className="badge badge-danger">Inconsistent</span>}
                      {issue.issue_type === 'SUSPICIOUS' && <span className="badge badge-danger">Suspicious</span>}
                    </td>
                    <td>{issue.field_name}</td>
                    <td className="font-medium">{issue.detected_value || '—'}</td>
                    <td>
                      <span style={{ 
                        color: issue.severity === 'HIGH' ? 'var(--color-critical)' : 'var(--color-warning)',
                        fontWeight: '500',
                        fontSize: '13px'
                      }}>
                        {issue.severity}
                      </span>
                    </td>
                    <td>{new Date(issue.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn-secondary" style={{ height: '28px', padding: '0 12px', fontSize: '12px' }} onClick={() => setSelectedIssue(issue)}>
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SIDE PANEL */}
      {selectedIssue && (
        <div style={{ 
          position: 'absolute', 
          right: '-32px', 
          top: '-32px', 
          bottom: '-32px', 
          width: '360px', 
          backgroundColor: 'var(--color-surface)',
          borderLeft: '1px solid var(--color-border)',
          boxShadow: '-4px 0 15px rgba(0,0,0,0.05)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 10
        }}>
          <div className="flex justify-between items-center" style={{ padding: '24px', borderBottom: '1px solid var(--color-border)' }}>
            <h2 className="section-title" style={{ margin: 0 }}>Issue Details</h2>
            <button className="btn-icon" onClick={() => setSelectedIssue(null)}>
              <X size={20} />
            </button>
          </div>
          
          <div className="flex-col gap-6" style={{ padding: '24px', flex: 1, overflowY: 'auto' }}>
            <div className="flex-col gap-1">
              <div className="text-xs text-secondary font-medium">Document</div>
              <div className="font-medium text-sm text-secondary underline cursor-pointer">{selectedIssue.document_name}</div>
            </div>

            <div className="flex-col gap-1">
              <div className="text-xs text-secondary font-medium">Issue Type</div>
              <div className="font-medium text-sm flex items-center gap-2">
                <AlertTriangle size={16} color="var(--color-critical)" /> {selectedIssue.issue_type} Information
              </div>
            </div>

            <div className="flex-col gap-4 p-4" style={{ backgroundColor: 'var(--color-bg)', borderRadius: '6px' }}>
              <div className="flex justify-between">
                <div className="text-xs text-secondary">Field</div>
                <div className="font-semibold text-sm">{selectedIssue.field_name}</div>
              </div>
              <div className="flex justify-between">
                <div className="text-xs text-secondary">Extracted Value</div>
                <div className="font-semibold text-sm">{selectedIssue.detected_value || '—'}</div>
              </div>
              {selectedIssue.issue_type === 'INCONSISTENT' && (
                <div className="flex justify-between">
                  <div className="text-xs text-secondary">Expected / Matched Value</div>
                  <div className="font-semibold text-sm">{selectedIssue.expected_value || '—'}</div>
                </div>
              )}
            </div>

            <div className="flex-col gap-1">
              <div className="text-xs text-secondary font-medium">Reason</div>
              <div className="text-sm">
                {selectedIssue.description || (selectedIssue.issue_type === 'MISSING' && 'The required field could not be found or read clearly in the document.') || (selectedIssue.issue_type === 'INCONSISTENT' && 'The value extracted from this document contradicts a value found in another related document.') || (selectedIssue.issue_type === 'SUSPICIOUS' && 'The value is unusually large or breaks normal pattern logic.')}
              </div>
            </div>
          </div>

          <div className="flex-col gap-3" style={{ padding: '24px', borderTop: '1px solid var(--color-border)' }}>
            <button className="btn btn-primary w-full justify-center">
              <CheckCircle size={16} /> Mark as Valid
            </button>
            <button className="btn btn-secondary w-full justify-center">
              <Edit2 size={16} /> Edit Value
            </button>
            <button className="btn btn-secondary w-full justify-center" style={{ color: 'var(--color-warning)' }} onClick={() => setSelectedIssue(null)}>
              Keep Flagged
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
