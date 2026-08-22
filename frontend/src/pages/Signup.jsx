import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { documentService } from '../services/api';

export default function Signup() {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    if (!username.trim() || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (username.trim().length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);

      await documentService.signup(
        username.trim(),
        password
      );

      setSuccess(
        'Account created successfully! Redirecting to login...'
      );

      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: {
            username: username.trim()
          }
        });
      }, 1200);

    } catch (err) {
      setError(
        err.message || 'Unable to create account.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex items-center justify-center min-h-screen w-screen"
      style={{
        background: 'linear-gradient(to bottom, #2563EB 50%, #F0F4FA 50%)',
        fontFamily: 'var(--font-family)',
        padding: '20px'
      }}
    >

      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#FFFFFF',
          borderRadius: '24px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
          padding: '42px 44px'
        }}
      >

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>

          <h2
            style={{
              fontSize: '28px',
              fontWeight: '700',
              color: '#0F172A',
              marginBottom: '8px'
            }}
          >
            Create Account
          </h2>

          <p
            style={{
              fontSize: '13px',
              color: '#64748B'
            }}
          >
            Create your FinSight account
          </p>

        </div>

        {/* Error */}
        {error && (
          <div
            className="flex items-start gap-2 p-3 mb-4"
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '8px',
              color: '#DC2626',
              fontSize: '12px'
            }}
          >
            <AlertCircle
              size={15}
              style={{ flexShrink: 0 }}
            />

            <span>{error}</span>
          </div>
        )}

        {/* Success */}
        {success && (
          <div
            className="flex items-start gap-2 p-3 mb-4"
            style={{
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: '8px',
              color: '#16A34A',
              fontSize: '12px'
            }}
          >
            <CheckCircle
              size={15}
              style={{ flexShrink: 0 }}
            />

            <span>{success}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="flex-col gap-4"
        >

          {/* Username */}
          <div className="flex-col gap-1.5">

            <label
              className="text-xs font-semibold"
              style={{ color: '#64748B' }}
            >
              Username
            </label>

            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              style={{
                width: '100%',
                height: '42px',
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#F1F5F9',
                color: '#0F172A',
                outline: 'none',
                fontSize: '13px'
              }}
              disabled={loading}
            />

          </div>


          {/* Password */}
          <div className="flex-col gap-1.5">

            <label
              className="text-xs font-semibold"
              style={{ color: '#64748B' }}
            >
              Password
            </label>

            <div
              style={{
                position: 'relative'
              }}
            >

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '8px 40px 8px 16px',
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
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '12px',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer'
                }}
              >
                {showPassword
                  ? <EyeOff size={16} />
                  : <Eye size={16} />
                }
              </button>

            </div>

          </div>


          {/* Confirm Password */}
          <div className="flex-col gap-1.5">

            <label
              className="text-xs font-semibold"
              style={{ color: '#64748B' }}
            >
              Confirm Password
            </label>

            <div
              style={{
                position: 'relative'
              }}
            >

              <input
                type={
                  showConfirmPassword
                    ? 'text'
                    : 'password'
                }
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="Re-enter password"
                style={{
                  width: '100%',
                  height: '42px',
                  padding: '8px 40px 8px 16px',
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
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '12px',
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer'
                }}
              >
                {showConfirmPassword
                  ? <EyeOff size={16} />
                  : <Eye size={16} />
                }
              </button>

            </div>

          </div>


          {/* Signup */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              height: '42px',
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              fontSize: '14px',
              cursor: loading
                ? 'not-allowed'
                : 'pointer',
              marginTop: '12px'
            }}
          >
            {loading
              ? 'Creating account...'
              : 'Create Account'}
          </button>

        </form>


        {/* Login */}
        <div
          style={{
            textAlign: 'center',
            marginTop: '24px',
            color: '#64748B',
            fontSize: '12px'
          }}
        >
          Already have an account?{' '}

          <Link
            to="/login"
            style={{
              color: '#2563EB',
              fontWeight: '600',
              textDecoration: 'none'
            }}
          >
            Login
          </Link>

        </div>

      </div>

    </div>
  );
}