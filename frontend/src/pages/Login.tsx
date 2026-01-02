import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { Lock, AlertCircle, CheckCircle, Loader2, Shield } from 'lucide-react';

/**
 * Professional Authentication Interface
 * Institutional-grade login experience for infrastructure monitoring
 */

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { login, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/map');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Basic validation
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required');
      setLoading(false);
      return;
    }

    try {
      const result = await login(username.trim(), password);
      
      if (result) {
        setSuccess(true);
        // Brief delay to show success state before navigation
        setTimeout(() => {
          navigate('/map');
        }, 800);
      } else {
        setError('Invalid credentials. Please verify your username and password.');
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--bg-primary)',
      padding: '24px',
      position: 'relative'
    }}>
      {/* Minimal ambient background */}
      <div style={{
        position: 'fixed',
        top: '-10%',
        left: '-10%',
        width: '40%',
        height: '40%',
        background: 'radial-gradient(circle, rgba(56, 189, 248, 0.03) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      
      <div style={{
        width: '100%',
        maxWidth: '440px',
        position: 'relative',
        zIndex: 1
      }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '40px'
        }}>
          {/* Logo Section */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            marginBottom: '24px'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Shield size={32} color="white" />
            </div>
          </div>
          
          <h1 style={{
            fontSize: '32px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '8px',
            letterSpacing: '-0.5px'
          }}>
            Infrastructure Access
          </h1>
          <p style={{
            fontSize: '15px',
            color: 'var(--text-secondary)',
            fontWeight: 500,
            letterSpacing: '0.2px'
          }}>
            Water Quality Monitoring System
          </p>
        </div>

        {/* Login Card */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '12px',
          padding: '32px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.07)'
        }}>
          <form onSubmit={handleSubmit}>
            {/* Username Field */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '8px',
                letterSpacing: '0.2px'
              }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading || success}
                autoComplete="username"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  fontSize: '15px',
                  color: 'var(--text-primary)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  outline: 'none',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                  fontWeight: 500
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = 'var(--primary-color)';
                  e.target.style.boxShadow = '0 0 0 3px rgba(56, 189, 248, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'var(--border-default)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* Password Field */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text-primary)',
                marginBottom: '8px',
                letterSpacing: '0.2px'
              }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || success}
                autoComplete="current-password"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  fontSize: '15px',
                  color: 'var(--text-primary)',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  outline: 'none',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                  fontWeight: 500
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = 'var(--primary-color)';
                  e.target.style.boxShadow = '0 0 0 3px rgba(56, 189, 248, 0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'var(--border-default)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                padding: '12px 14px',
                backgroundColor: 'var(--bg-error)',
                border: '1px solid var(--status-error)',
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <AlertCircle size={18} color="var(--status-error)" style={{ flexShrink: 0, marginTop: '1px' }} />
                <span style={{
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  fontWeight: 500,
                  lineHeight: '1.5'
                }}>
                  {error}
                </span>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 14px',
                backgroundColor: 'var(--bg-success)',
                border: '1px solid var(--status-success)',
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <CheckCircle size={18} color="var(--status-success)" />
                <span style={{
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                  fontWeight: 500
                }}>
                  Authentication successful
                </span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || success}
              style={{
                width: '100%',
                padding: '13px',
                fontSize: '15px',
                fontWeight: 600,
                color: 'white',
                background: success 
                  ? 'linear-gradient(135deg, var(--status-success), var(--status-success))'
                  : 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))',
                border: 'none',
                borderRadius: '8px',
                cursor: loading || success ? 'not-allowed' : 'pointer',
                transition: 'opacity 0.2s, transform 0.1s',
                opacity: loading || success ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                letterSpacing: '0.3px'
              }}
              onMouseEnter={(e) => {
                if (!loading && !success) {
                  e.currentTarget.style.opacity = '0.9';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && !success) {
                  e.currentTarget.style.opacity = '1';
                }
              }}
              onMouseDown={(e) => {
                if (!loading && !success) {
                  e.currentTarget.style.transform = 'scale(0.98)';
                }
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {loading ? (
                <>
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Authenticating...</span>
                </>
              ) : success ? (
                <>
                  <CheckCircle size={18} />
                  <span>Access Granted</span>
                </>
              ) : (
                <>
                  <Lock size={18} />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Info */}
        <div style={{
          marginTop: '24px',
          padding: '16px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px'
        }}>
          <div style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            lineHeight: '1.6',
            fontWeight: 500
          }}>
            <div style={{ marginBottom: '8px', fontWeight: 600, color: 'var(--text-primary)' }}>
              System Access Credentials:
            </div>
            <div style={{ fontFamily: 'monospace', fontSize: '12px' }}>
              <div><strong>Admin:</strong> Aditya.Evaratech / Aditya@08</div>
              <div><strong>Viewer:</strong> viewer / viewer123</div>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div style={{
          marginTop: '20px',
          textAlign: 'center',
          fontSize: '12px',
          color: 'var(--text-tertiary)',
          fontWeight: 500,
          letterSpacing: '0.2px'
        }}>
          <Lock size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
          Secure JWT-based authentication • Session expires after 8 hours
        </div>
      </div>

      {/* CSS for spinning animation */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Login;
