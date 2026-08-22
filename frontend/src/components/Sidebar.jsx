import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Activity, 
  FileText, 
  UploadCloud, 
  Users, 
  CheckSquare, 
  Settings, 
  LogOut,
  Hexagon
} from 'lucide-react';

export default function Sidebar() {
  const navItems = [
    { name: 'Overview', path: '/', icon: <Activity size={18} /> },
    { name: 'Upload Documents', path: '/upload', icon: <UploadCloud size={18} /> },
    { name: 'Documents', path: '/documents', icon: <FileText size={18} /> },
    { name: 'Financial Profiles', path: '/profile/default', icon: <Users size={18} /> },
    { name: 'Review & Validation', path: '/validation', icon: <CheckSquare size={18} /> },
  ];

  return (
    <div className="sidebar flex-col justify-between" style={{ padding: '24px 16px', height: '100%' }}>
      
      <div className="flex-col gap-8">
        <div className="flex items-center gap-3" style={{ padding: '0 12px' }}>
          <div style={{ color: 'var(--color-secondary)' }}>
            <Hexagon size={24} fill="currentColor" />
          </div>
          <div>
            <div className="font-semibold" style={{ fontSize: '16px' }}>FinSight</div>
            <div style={{ fontSize: '11px', color: '#829AB1' }}>Financial Intelligence</div>
          </div>
        </div>

        <nav className="flex-col gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => 
                `flex items-center gap-3 ${isActive ? 'active' : ''}`
              }
              style={({ isActive }) => ({
                padding: '10px 12px',
                borderRadius: '6px',
                color: isActive ? 'var(--color-secondary)' : '#CBD5E1',
                backgroundColor: isActive ? 'rgba(37, 99, 235, 0.1)' : 'transparent',
                fontWeight: isActive ? '500' : '400',
                fontSize: '13px',
                transition: 'all 0.2s'
              })}
            >
              {item.icon}
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="flex-col gap-2">
          <div style={{ fontSize: '11px', fontWeight: '600', color: '#64748B', padding: '0 12px', marginTop: '16px', marginBottom: '4px' }}>SYSTEM</div>
          <NavLink
            to="/settings"
            className="flex items-center gap-3"
            style={{
              padding: '10px 12px',
              borderRadius: '6px',
              color: '#CBD5E1',
              fontSize: '13px',
              textDecoration: 'none'
            }}
          >
            <Settings size={18} />
            Settings
          </NavLink>
        </div>
      </div>

      <div className="flex items-center justify-between" style={{ padding: '12px', marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="flex items-center gap-3">
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', fontSize: '14px' }}>
            RB
          </div>
          <div>
            <div className="font-medium" style={{ fontSize: '13px' }}>Anushkaa P.</div>
            <div style={{ fontSize: '11px', color: '#829AB1' }}>Analyst</div>
          </div>
        </div>
        <button style={{ background: 'transparent', border: 'none', color: '#CBD5E1', cursor: 'pointer' }}>
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
