import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertTriangle, FileText, ChevronRight } from 'lucide-react';

export default function ProcessingResult() {
  const navigate = useNavigate();

  return (
    <div className="flex-col h-full" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="mb-6 text-center mt-8">
        <div style={{ display: 'inline-flex', padding: '16px', borderRadius: '50%', backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', marginBottom: '16px' }}>
          <CheckCircle size={32} />
        </div>
        <h1 className="page-title">Processing Complete</h1>
        <p className="page-subtitle" style={{ fontSize: '16px' }}>
          5 documents processed • 4 successfully validated • 1 requires review
        </p>
      </div>

      <div className="card flex-col gap-4 mb-8">
        {[
          { name: 'Bank Statement', status: 'success', issues: 0 },
          { name: 'Salary Slip', status: 'warning', issues: 2 },
          { name: 'Invoice', status: 'success', issues: 0 },
          { name: 'Loan Document', status: 'success', issues: 0 },
          { name: 'Insurance Form', status: 'success', issues: 0 },
        ].map((doc, i) => (
          <div key={i} className="flex items-center justify-between" style={{ padding: '16px', border: '1px solid var(--color-border)', borderRadius: '6px', backgroundColor: doc.status === 'warning' ? 'var(--color-warning-bg)' : 'var(--color-surface)' }}>
            <div className="flex items-center gap-4">
              <FileText size={20} color="var(--text-secondary)" />
              <div>
                <div className="font-medium text-sm">{doc.name}</div>
                <div className="flex items-center gap-4 mt-1 text-xs">
                  <span className="flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
                    <CheckCircle size={12} /> Extraction Complete
                  </span>
                  {doc.status === 'success' ? (
                    <span className="flex items-center gap-1" style={{ color: 'var(--color-success)' }}>
                      <CheckCircle size={12} /> Validation Complete
                    </span>
                  ) : (
                    <span className="flex items-center gap-1" style={{ color: 'var(--color-warning)' }}>
                      <AlertTriangle size={12} /> Validation requires review
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="text-sm font-medium">
              {doc.issues === 0 ? (
                <span className="text-secondary">No issues detected</span>
              ) : (
                <span style={{ color: 'var(--color-warning)' }}>{doc.issues} issues detected</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-4">
        <button className="btn btn-secondary" onClick={() => navigate('/validation')}>
          Review Issues
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/profile/default')}>
          View Financial Profile <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
