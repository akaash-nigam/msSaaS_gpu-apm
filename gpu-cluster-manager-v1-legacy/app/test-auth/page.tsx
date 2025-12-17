'use client';

import { useState, useEffect } from 'react';
import { authAPI, usersAPI, nodesAPI, jobsAPI, templatesAPI, monitoringAPI, analyticsAPI } from '@/lib/auth-api';

export default function TestAuthPage() {
  const [activeTab, setActiveTab] = useState<'register' | 'login' | 'test'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState<any>(null);
  const [testResults, setTestResults] = useState<Record<string, any>>({});

  useEffect(() => {
    // Check if already logged in
    const currentUser = authAPI.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      setActiveTab('test');
    }
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const response = await authAPI.register({ email, password, name });
    if (response.error) {
      setError(response.error);
    } else {
      setMessage(`User created successfully! User ID: ${response.data?.user_id}`);
      setActiveTab('login');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const response = await authAPI.login({ username: email, password });
    if (response.error) {
      setError(response.error);
    } else {
      setMessage('Login successful!');
      setUser(response.data?.user);
      setActiveTab('test');
    }
  };

  const handleLogout = () => {
    authAPI.logout();
    setUser(null);
    setEmail('');
    setPassword('');
    setName('');
    setMessage('');
    setError('');
    setTestResults({});
    setActiveTab('login');
  };

  const testEndpoint = async (name: string, fn: () => Promise<any>) => {
    try {
      const result = await fn();
      setTestResults((prev) => ({ ...prev, [name]: result }));
    } catch (error) {
      setTestResults((prev) => ({ ...prev, [name]: { error: String(error) } }));
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#f1f5f9', marginBottom: '8px' }}>
          Authentication Backend Test
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px' }}>
          Test the FastAPI authentication backend running on port 8001
        </p>
      </div>

      {user && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: '#10b981', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
                Logged in as {user.name}
              </p>
              <p style={{ color: '#64748b', fontSize: '13px' }}>
                {user.email} • Role: {user.role} • Team: {user.team}
              </p>
            </div>
            <button
              onClick={handleLogout}
              style={{
                background: '#ef4444',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Logout
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', borderBottom: '1px solid #334155' }}>
        <button
          onClick={() => setActiveTab('register')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'register' ? '2px solid #3b82f6' : '2px solid transparent',
            padding: '12px 20px',
            color: activeTab === 'register' ? '#3b82f6' : '#94a3b8',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Register
        </button>
        <button
          onClick={() => setActiveTab('login')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'login' ? '2px solid #3b82f6' : '2px solid transparent',
            padding: '12px 20px',
            color: activeTab === 'login' ? '#3b82f6' : '#94a3b8',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Login
        </button>
        <button
          onClick={() => setActiveTab('test')}
          style={{
            background: 'transparent',
            border: 'none',
            borderBottom: activeTab === 'test' ? '2px solid #3b82f6' : '2px solid transparent',
            padding: '12px 20px',
            color: activeTab === 'test' ? '#3b82f6' : '#94a3b8',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Test API
        </button>
      </div>

      {message && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '20px',
            color: '#10b981',
            fontSize: '14px',
          }}
        >
          {message}
        </div>
      )}

      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '8px',
            padding: '12px 16px',
            marginBottom: '20px',
            color: '#ef4444',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}

      {activeTab === 'register' && (
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Create Account
          </h2>
          <form onSubmit={handleRegister}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e2e8f0', marginBottom: '8px' }}>
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{
                  width: '100%',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e2e8f0', marginBottom: '8px' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e2e8f0', marginBottom: '8px' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                width: '100%',
                background: '#3b82f6',
                border: 'none',
                borderRadius: '8px',
                padding: '12px',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Register
            </button>
          </form>
        </div>
      )}

      {activeTab === 'login' && (
        <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Sign In
          </h2>
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e2e8f0', marginBottom: '8px' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#e2e8f0', marginBottom: '8px' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                }}
              />
            </div>
            <button
              type="submit"
              style={{
                width: '100%',
                background: '#3b82f6',
                border: 'none',
                borderRadius: '8px',
                padding: '12px',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Sign In
            </button>
          </form>
        </div>
      )}

      {activeTab === 'test' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}>
            <button
              onClick={() => testEndpoint('nodes', () => nodesAPI.getNodes())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /nodes
            </button>
            <button
              onClick={() => testEndpoint('jobs', () => jobsAPI.getJobs())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /jobs
            </button>
            <button
              onClick={() => testEndpoint('templates', () => templatesAPI.getTemplates())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /templates
            </button>
            <button
              onClick={() => testEndpoint('monitoring', () => monitoringAPI.getMetrics())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /monitoring/metrics
            </button>
            <button
              onClick={() => testEndpoint('analytics', () => analyticsAPI.getOverview())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /analytics/overview
            </button>
            <button
              onClick={() => testEndpoint('users', () => usersAPI.getUsers())}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
                color: '#e2e8f0',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Test /users
            </button>
          </div>

          {Object.keys(testResults).length > 0 && (
            <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', padding: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>
                Test Results
              </h3>
              {Object.entries(testResults).map(([key, value]) => (
                <div key={key} style={{ marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#3b82f6', marginBottom: '8px' }}>
                    {key}
                  </h4>
                  <pre
                    style={{
                      background: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '6px',
                      padding: '12px',
                      color: '#e2e8f0',
                      fontSize: '12px',
                      overflow: 'auto',
                      maxHeight: '300px',
                    }}
                  >
                    {JSON.stringify(value, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
