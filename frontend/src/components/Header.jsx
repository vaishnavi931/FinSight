import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { documentService } from '../services/api';

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'Admin';
  const initials = username.substring(0, 2).toUpperCase();

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to sign out?")) {
      await documentService.logout();
      navigate('/login', { replace: true });
    }
  };

  // Simple breadcrumb logic based on path
  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path === '/') return 'Overview';
    if (path.startsWith('/documents/analysis/')) return 'Documents / Analysis';
    if (path === '/documents') return 'Documents';
    if (path.startsWith('/upload')) return 'Upload Documents';
    if (path === '/validation') return 'Review & Validation';
    if (path.startsWith('/profile')) return 'Financial Profiles';
    return 'FinSight';
  };

  return (
    <div className="header w-full">
      <div className="font-medium" style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
        {getBreadcrumbs()}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-secondary" style={{ color: 'var(--text-secondary)' }}>{username}</span>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '500', fontSize: '13px' }}>
            {initials}
          </div>
        </div>
        <button 
          onClick={handleLogout} 
          className="btn-icon" 
          title="Sign Out"
          style={{ color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
