import React, { useState, useEffect } from 'react';
import { User, FileText, CheckCircle, AlertTriangle, Trash2 } from 'lucide-react';
import { documentService } from '../services/api';

export default function FinancialProfile() {
  const [profiles, setProfiles] = useState([]);
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleDeleteProfile = async (id) => {
    if (window.confirm("Are you sure you want to delete this financial profile? This action cannot be undone.")) {
      try {
        await documentService.deleteProfile(id);
        const updated = profiles.filter(p => p.id !== id);
        setProfiles(updated);
        if (updated.length > 0) {
          setSelectedProfileId(updated[0].id);
        } else {
          setSelectedProfileId(null);
        }
      } catch (err) {
        alert("Failed to delete profile.");
      }
    }
  };

  useEffect(() => {
    const fetchProfiles = async () => {
      try {
        setLoading(true);
        const data = await documentService.getProfiles();
        setProfiles(data);
        if (data && data.length > 0) {
          setSelectedProfileId(data[0].id);
        }
        setError(null);
      } catch (err) {
        setError("Failed to load financial profiles");
      } finally {
        setLoading(false);
      }
    };
    fetchProfiles();
  }, []);

  if (loading) return <div className="p-8 text-center text-secondary">Loading financial profiles...</div>;
  if (error) return <div className="p-8 text-center" style={{ color: 'var(--color-critical)' }}>{error}</div>;

  if (profiles.length === 0) {
    return (
      <div className="flex-col h-full items-center justify-center text-center" style={{ padding: '64px 24px' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: 'var(--text-secondary)' }}>
          <User size={40} />
        </div>
        <h2 className="section-title mb-4">No financial profile has been generated yet.</h2>
        <p className="text-secondary max-w-md mx-auto">Upload and process financial documents to create a profile.</p>
      </div>
    );
  }

  const selectedProfile = profiles.find(p => p.id === selectedProfileId) || profiles[0];

  return (
    <div className="flex-col h-full" style={{ paddingBottom: '32px' }}>
      <div className="mb-6">
        <h1 className="page-title">Financial Profiles ({profiles.length})</h1>
        <p className="page-subtitle">Consolidated financial profiles grouped by person identified from the uploaded documents.</p>
      </div>

      <div className="flex gap-6 h-full items-start" style={{ display: 'flex', width: '100%' }}>
        {/* LEFT PANEL: PROFILE LIST */}
        <div className="flex-col" style={{ width: '300px', flexShrink: 0 }}>
          <div className="text-xs font-semibold text-secondary uppercase tracking-wider mb-3">All Profiles</div>
          <div className="flex-col gap-3">
            {profiles.map(p => (
              <div 
                key={p.id} 
                onClick={() => setSelectedProfileId(p.id)}
                className="card cursor-pointer flex items-center justify-between"
                style={{
                  padding: '12px 16px',
                  margin: 0,
                  transition: 'all 0.2s',
                  border: selectedProfileId === p.id ? '1px solid var(--color-secondary)' : '1px solid var(--color-border)',
                  backgroundColor: selectedProfileId === p.id ? 'rgba(255, 255, 255, 0.04)' : 'var(--color-bg-card)',
                  boxShadow: selectedProfileId === p.id ? '0 0 12px rgba(99, 102, 241, 0.15)' : 'none'
                }}
              >
                <div className="flex items-center gap-3">
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: selectedProfileId === p.id ? 'var(--color-secondary)' : 'var(--text-secondary)' }}>
                    <User size={18} />
                  </div>
                  <div>
                    <div className="font-semibold text-sm" style={{ color: selectedProfileId === p.id ? 'white' : 'var(--text-primary)' }}>
                      {p.profile_name}
                    </div>
                    <div className="text-xs text-secondary">
                      {p.documents?.length || 0} {p.documents?.length === 1 ? 'document' : 'documents'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL: SELECTED PROFILE CONSOLIDATED INFO */}
        <div className="flex-1 flex-col gap-6" style={{ minWidth: 0 }}>
          {selectedProfile && (
            <>
              {/* Profile Card Header */}
              <div className="card flex items-start gap-6" style={{ margin: 0 }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-secondary)' }}>
                  <User size={32} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-3">
                      <h2 style={{ fontSize: '24px', fontWeight: '600', margin: 0 }}>{selectedProfile.full_name || 'Unknown User'}</h2>
                      <button 
                        className="btn btn-secondary flex items-center gap-1" 
                        style={{ height: '24px', padding: '0 8px', fontSize: '11px', color: 'var(--color-critical)', border: '1px solid var(--color-critical)', borderRadius: '4px', backgroundColor: 'transparent', cursor: 'pointer' }}
                        onClick={() => handleDeleteProfile(selectedProfile.id)}
                        title="Delete Profile"
                      >
                        <Trash2 size={12} /> Delete Profile
                      </button>
                    </div>
                    <div className="text-right text-sm">
                      <div className="text-secondary">Last Updated</div>
                      <div className="font-medium">{new Date(selectedProfile.updated_at).toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="flex gap-6 mt-4">
                    <div className="flex-col gap-1">
                      <div className="text-xs text-secondary uppercase">Profile ID</div>
                      <div className="font-medium text-sm">FP-{selectedProfile.id.toString().padStart(5, '0')}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Data Cards Grid */}
              <div className="flex gap-6" style={{ display: 'flex', width: '100%' }}>
                <div className="flex-col gap-6 flex-1">
                  <div className="card flex-col gap-4" style={{ margin: 0 }}>
                    <h2 className="section-title" style={{ margin: 0 }}>Personal Information</h2>
                    <div className="flex-col gap-3">
                      <ProfileRow label="Full Name" value={selectedProfile.full_name || '—'} />
                      <ProfileRow label="PAN" value={selectedProfile.pan || '—'} warning={!selectedProfile.pan} />
                      <ProfileRow label="Bank Account" value={selectedProfile.account_number || '—'} />
                      <ProfileRow label="Employer" value={selectedProfile.employer_name || '—'} />
                    </div>
                  </div>

                  <div className="card flex-col gap-4" style={{ margin: 0 }}>
                    <h2 className="section-title" style={{ margin: 0 }}>Income Summary</h2>
                    <div className="flex-col gap-3">
                      <ProfileRow label="Monthly Salary" value={selectedProfile.monthly_salary ? `₹${selectedProfile.monthly_salary.toLocaleString('en-IN')}` : '—'} />
                      <ProfileRow label="Average Monthly Credits" value={selectedProfile.average_monthly_credit ? `₹${selectedProfile.average_monthly_credit.toLocaleString('en-IN')}` : '—'} />
                      <ProfileRow label="Average Monthly Debits" value={selectedProfile.average_monthly_debit ? `₹${selectedProfile.average_monthly_debit.toLocaleString('en-IN')}` : '—'} />
                    </div>
                  </div>
                </div>

                <div className="flex-col gap-6 flex-1">
                  <div className="card flex-col gap-4" style={{ margin: 0 }}>
                    <h2 className="section-title" style={{ margin: 0 }}>Loan Information</h2>
                    <div className="flex-col gap-3">
                      <ProfileRow label="Loan Amount" value={selectedProfile.loan_amount ? `₹${selectedProfile.loan_amount.toLocaleString('en-IN')}` : '—'} />
                      <ProfileRow label="Monthly EMI" value={selectedProfile.monthly_emi ? `₹${selectedProfile.monthly_emi.toLocaleString('en-IN')}` : '—'} />
                    </div>
                  </div>

                  <div className="card flex-col gap-4" style={{ margin: 0 }}>
                    <h2 className="section-title" style={{ margin: 0 }}>Insurance Information</h2>
                    <div className="flex-col gap-3">
                      <ProfileRow label="Policy" value={selectedProfile.insurance_type || '—'} />
                      <ProfileRow label="Coverage" value={selectedProfile.insurance_coverage ? `₹${selectedProfile.insurance_coverage.toLocaleString('en-IN')}` : '—'} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Contributing Documents Card */}
              <div className="card flex-col gap-4" style={{ margin: 0 }}>
                <h2 className="section-title" style={{ margin: 0 }}>Contributing Documents ({selectedProfile.documents?.length || 0})</h2>
                <div className="flex-col gap-2">
                  {selectedProfile.documents?.map(doc => (
                    <div 
                      key={doc.id} 
                      className="flex justify-between items-center text-sm p-3" 
                      style={{ 
                        borderBottom: '1px solid var(--color-border)', 
                        backgroundColor: 'rgba(255,255,255,0.01)', 
                        borderRadius: '6px' 
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <FileText size={16} className="text-secondary" />
                        <span className="font-medium text-secondary">{doc.original_filename}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold uppercase px-2 py-0.5" style={{ borderRadius: '4px', backgroundColor: 'var(--color-bg)', color: '#829AB1', fontSize: '10px' }}>
                          {doc.document_type.replace('_', ' ')}
                        </span>
                        <span className="text-xs" style={{ 
                          fontWeight: '600',
                          color: doc.validation_status === 'VALID' ? 'var(--color-success)' :
                                 doc.validation_status === 'NEEDS_REVIEW' ? 'var(--color-warning)' :
                                 doc.validation_status === 'ISSUES_FOUND' ? 'var(--color-critical)' : 'var(--text-secondary)'
                        }}>
                          {doc.validation_status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileRow({ label, value, warning }) {
  return (
    <div className="flex justify-between items-start text-sm pb-2" style={{ borderBottom: '1px solid var(--color-bg)' }}>
      <span className="text-secondary">{label}</span>
      <span className="font-semibold text-right" style={{ color: warning ? 'var(--color-warning)' : 'var(--text-primary)' }}>
        {value}
      </span>
    </div>
  );
}
