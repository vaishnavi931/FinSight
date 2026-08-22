import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { documentService } from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await documentService.login(username, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = () => {
    alert("Password recovery is currently disabled. Please contact the administrator.");
  };

  const handleSignup = () => {
    alert("New account registration is currently restricted. Please use the seeded admin demo user credentials:\n\nUsername: admin\nPassword: admin123");
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-screen" style={{
      background: 'linear-gradient(to bottom, #2563EB 50%, #F0F4FA 50%)',
      fontFamily: 'var(--font-family)',
      padding: '20px',
      overflow: 'hidden'
    }}>
      {/* Outer Card containing ONLY the form panel */}
      <div className="flex-col" style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: '#FFFFFF',
        borderRadius: '24px',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
        padding: '48px 44px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: '440px'
      }}>
        <div className="flex-col gap-6" style={{ width: '100%' }}>
          <h2 style={{
            fontSize: '28px',
            fontWeight: '700',
            color: '#0F172A',
            marginBottom: '8px',
            textAlign: 'center'
          }}>Login</h2>

          {/* Error Alert */}
          {error && (
            <div className="flex items-start gap-2 p-3 mb-2" style={{
              backgroundColor: 'var(--color-critical-bg)',
              border: '1px solid rgba(220, 38, 38, 0.1)',
              borderRadius: '8px',
              color: 'var(--color-critical)',
              fontSize: '12px'
            }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1.5px' }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex-col gap-4">
            {/* Username field */}
            <div className="flex-col gap-1.5">
              <label className="text-xs font-semibold text-secondary" style={{ color: '#94A3B8' }}>Username or email</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="admin"
                className="input"
                style={{
                  width: '100%',
                  height: '40px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#F1F5F9',
                  color: '#0F172A',
                  outline: 'none',
                  fontSize: '13px'
                }}
                disabled={loading}
                autoFocus
              />
            </div>

            {/* Password field */}
            <div className="flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-secondary" style={{ color: '#94A3B8' }}>Password</label>
                <button 
                  type="button" 
                  onClick={handleForgot} 
                  className="text-xs font-semibold" 
                  style={{ color: '#2563EB', border: 'none', background: 'none', cursor: 'pointer' }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="flex items-center" style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input"
                  style={{
                    width: '100%',
                    height: '40px',
                    padding: '8px 16px',
                    paddingRight: '40px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#F1F5F9',
                    color: '#0F172A',
                    outline: 'none',
                    fontSize: '13px'
                  }}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember me Checkbox */}
            <div className="flex items-center gap-2 mt-1">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                style={{
                  width: '14px',
                  height: '14px',
                  accentColor: '#2563EB',
                  cursor: 'pointer'
                }}
              />
              <label htmlFor="remember" className="text-xs font-semibold" style={{ color: '#64748B', cursor: 'pointer' }}>
                Remember me
              </label>
            </div>

            {/* Login Button */}
            <button 
              type="submit" 
              className="btn" 
              style={{
                width: '100%',
                height: '42px',
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '14px',
                cursor: 'pointer',
                marginTop: '12px',
                transition: 'background-color 0.2s'
              }}
              disabled={loading}
            >
              {loading ? 'Authenticating...' : 'Login'}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center text-xs mt-6" style={{ color: '#64748B' }}>
          Don't have an account?{' '}
          <button 
            onClick={handleSignup} 
            className="font-semibold" 
            style={{ color: '#2563EB', border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
          >
            Sign up
          </button>
        </div>
      </div>
    </div>
  );
}
