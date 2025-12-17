'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import PermissionGuard from '@/components/PermissionGuard';
import { useAuth } from '@/lib/auth-context';

interface QueueStatus {
  queued: number;
  running: number;
  queued_jobs: Job[];
  running_jobs: Job[];
}

interface Job {
  id: number;
  name: string;
  status: string;
  priority: number;
  gpu_count: number;
  created_at: string;
}

export default function TrainingPage() {
  const { token } = useAuth();
  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  useEffect(() => {
    const fetchQueueStatus = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/training/queue`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch queue status');
        }

        const data = await response.json();
        setQueueStatus(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load queue status');
      } finally {
        setLoading(false);
      }
    };

    fetchQueueStatus();
    // Refresh every 3 seconds
    const interval = setInterval(fetchQueueStatus, 3000);

    return () => clearInterval(interval);
  }, [token, API_URL]);

  if (loading) {
    return (
      <PermissionGuard dashboard="training">
        <DashboardLayout dashboard="training">
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Loading training portal...
          </div>
        </DashboardLayout>
      </PermissionGuard>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'running':
        return '#10b981';
      case 'queued':
        return '#f59e0b';
      case 'completed':
        return '#3b82f6';
      case 'failed':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  return (
    <PermissionGuard dashboard="training">
      <DashboardLayout dashboard="training">
        <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
              Training Portal
            </h2>
            <p style={{ fontSize: '14px', color: '#94a3b8' }}>
              Manage and monitor your training jobs
            </p>
          </div>

          {error && (
            <div style={{ background: '#7f1d1d20', border: '1px solid #dc2626', borderRadius: '8px', padding: '16px 20px', color: '#fca5a5', marginBottom: '30px' }}>
              {error}
            </div>
          )}

          {/* Queue Status */}
          {queueStatus && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Queue Status
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    background: '#f59e0b1a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px',
                    flexShrink: 0,
                  }}>
                    ⏸️
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      QUEUED JOBS
                    </div>
                    <div style={{ fontSize: '36px', fontWeight: 700, color: '#f59e0b', lineHeight: 1, marginBottom: '6px' }}>
                      {queueStatus.queued}
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      Waiting for resources
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '12px',
                    background: '#10b9811a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px',
                    flexShrink: 0,
                  }}>
                    ▶️
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      RUNNING JOBS
                    </div>
                    <div style={{ fontSize: '36px', fontWeight: 700, color: '#10b981', lineHeight: 1, marginBottom: '6px' }}>
                      {queueStatus.running}
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      Currently training
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Running Jobs */}
          {queueStatus && queueStatus.running_jobs.length > 0 && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Running Jobs
              </h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {queueStatus.running_jobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => router.push(`/training/jobs/${job.id}`)}
                    style={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#10b981';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#334155';
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>{job.name}</h4>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#fff',
                          background: getStatusColor(job.status),
                        }}>
                          {job.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', gap: '16px' }}>
                        <span>GPUs: {job.gpu_count}x</span>
                        <span>Priority: {job.priority}</span>
                        <span>Started: {new Date(job.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Queued Jobs */}
          {queueStatus && queueStatus.queued_jobs.length > 0 && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Queued Jobs
              </h3>
              <div style={{ display: 'grid', gap: '12px' }}>
                {queueStatus.queued_jobs.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => router.push(`/training/jobs/${job.id}`)}
                    style={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#f59e0b';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#334155';
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>{job.name}</h4>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#fff',
                          background: getStatusColor(job.status),
                        }}>
                          {job.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', gap: '16px' }}>
                        <span>GPUs: {job.gpu_count}x</span>
                        <span>Priority: {job.priority}</span>
                        <span>Queued: {new Date(job.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
              Quick Actions
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              <button
                onClick={() => router.push('/training/jobs')}
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '16px',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(16, 185, 129, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                View All Jobs
              </button>
              <button
                onClick={() => router.push('/training/jobs/new')}
                style={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '16px',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(59, 130, 246, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                Submit New Job
              </button>
              <button
                onClick={() => router.push('/training/templates')}
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '16px',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(139, 92, 246, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                Browse Templates
              </button>
            </div>
          </div>

          {/* Auto-refresh indicator */}
          <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Auto-refreshing every 3 seconds
          </div>
        </div>
      </DashboardLayout>
    </PermissionGuard>
  );
}
