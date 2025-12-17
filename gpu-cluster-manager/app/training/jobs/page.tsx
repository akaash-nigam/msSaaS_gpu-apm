'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import PermissionGuard from '@/components/PermissionGuard';
import { useAuth } from '@/lib/auth-context';

interface Job {
  id: number;
  name: string;
  user_id: number;
  status: string;
  priority: number;
  gpu_count: number;
  command: string;
  docker_image?: string;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  duration_seconds?: number;
}

export default function TrainingJobsPage() {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  useEffect(() => {
    const fetchJobs = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const url = filterStatus === 'all'
          ? `${API_URL}/training/jobs`
          : `${API_URL}/training/jobs?status=${filterStatus}`;

        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch jobs');
        }

        const data = await response.json();
        setJobs(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load jobs');
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
    // Refresh every 3 seconds
    const interval = setInterval(fetchJobs, 3000);

    return () => clearInterval(interval);
  }, [token, filterStatus, API_URL]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'running':
        return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'queued':
        return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
      case 'completed':
        return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'failed':
        return 'text-red-400 bg-red-400/10 border-red-400/20';
      default:
        return 'text-gray-400 bg-gray-400/10 border-gray-400/20';
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}h ${minutes}m ${secs}s`;
  };

  if (loading && jobs.length === 0) {
    return (
      <PermissionGuard dashboard="training">
        <DashboardLayout dashboard="training">
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Loading jobs...
          </div>
        </DashboardLayout>
      </PermissionGuard>
    );
  }

  const stats = {
    total: jobs.length,
    running: jobs.filter(j => j.status === 'running').length,
    queued: jobs.filter(j => j.status === 'queued').length,
    completed: jobs.filter(j => j.status === 'completed').length,
    failed: jobs.filter(j => j.status === 'failed').length,
  };

  return (
    <PermissionGuard dashboard="training">
      <DashboardLayout dashboard="training">
        <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '30px' }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>
                Training Jobs
              </h2>
              <p style={{ fontSize: '14px', color: '#94a3b8' }}>
                View and manage all training jobs
              </p>
            </div>
            <button
              onClick={() => router.push('/training/jobs/new')}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 20px',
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
              + Submit New Job
            </button>
          </div>

          {error && (
            <div style={{ background: '#7f1d1d20', border: '1px solid #dc2626', borderRadius: '8px', padding: '16px 20px', color: '#fca5a5', marginBottom: '30px' }}>
              {error}
            </div>
          )}

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '30px' }}>
            <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase' }}>Total</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#f1f5f9' }}>{stats.total}</div>
            </div>
            <div style={{ background: '#1e293b', border: '1px solid #10b981', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#10b981', marginBottom: '8px', textTransform: 'uppercase' }}>Running</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#10b981' }}>{stats.running}</div>
            </div>
            <div style={{ background: '#1e293b', border: '1px solid #f59e0b', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#f59e0b', marginBottom: '8px', textTransform: 'uppercase' }}>Queued</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#f59e0b' }}>{stats.queued}</div>
            </div>
            <div style={{ background: '#1e293b', border: '1px solid #3b82f6', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#3b82f6', marginBottom: '8px', textTransform: 'uppercase' }}>Completed</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#3b82f6' }}>{stats.completed}</div>
            </div>
            <div style={{ background: '#1e293b', border: '1px solid #ef4444', borderRadius: '8px', padding: '16px' }}>
              <div style={{ fontSize: '11px', color: '#ef4444', marginBottom: '8px', textTransform: 'uppercase' }}>Failed</div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#ef4444' }}>{stats.failed}</div>
            </div>
          </div>

          {/* Filter */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {['all', 'running', 'queued', 'completed', 'failed'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  border: 'none',
                  background: filterStatus === status ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : '#1e293b',
                  color: filterStatus === status ? '#fff' : '#94a3b8',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (filterStatus !== status) {
                    e.currentTarget.style.background = '#334155';
                  }
                }}
                onMouseLeave={(e) => {
                  if (filterStatus !== status) {
                    e.currentTarget.style.background = '#1e293b';
                  }
                }}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          {/* Jobs List */}
          <div style={{ display: 'grid', gap: '12px' }}>
            {jobs.map((job) => (
              <div
                key={job.id}
                onClick={() => router.push(`/training/jobs/${job.id}`)}
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#64748b';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#334155';
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Job Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>{job.name}</h3>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#fff',
                      background: getStatusColor(job.status) === 'text-green-400 bg-green-400/10 border-green-400/20' ? '#10b981' :
                                  getStatusColor(job.status) === 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20' ? '#f59e0b' :
                                  getStatusColor(job.status) === 'text-blue-400 bg-blue-400/10 border-blue-400/20' ? '#3b82f6' :
                                  getStatusColor(job.status) === 'text-red-400 bg-red-400/10 border-red-400/20' ? '#ef4444' : '#64748b',
                      textTransform: 'uppercase',
                    }}>
                      {job.status}
                    </span>
                    {job.status === 'running' && (
                      <div style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', animation: 'pulse 2s infinite' }} />
                    )}
                  </div>

                  {/* Job Details */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>GPU Count</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{job.gpu_count}x</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Priority</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{job.priority}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Created</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>
                        {new Date(job.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    {job.duration_seconds && (
                      <div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Duration</div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{formatDuration(job.duration_seconds)}</div>
                      </div>
                    )}
                  </div>

                  {/* Command */}
                  <div style={{ background: '#0f172a', borderRadius: '8px', padding: '12px', border: '1px solid #1e293b' }}>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '6px' }}>Command</div>
                    <div style={{ fontSize: '13px', color: '#cbd5e1', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{job.command}</div>
                  </div>

                  {/* Docker Image */}
                  {job.docker_image && (
                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                      Docker Image: <span style={{ color: '#cbd5e1', fontFamily: 'monospace' }}>{job.docker_image}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {jobs.length === 0 && !loading && (
            <div style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
              No jobs found
              {filterStatus !== 'all' && ` with status "${filterStatus}"`}
            </div>
          )}

          {/* Auto-refresh indicator */}
          <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', marginTop: '30px' }}>
            Auto-refreshing every 3 seconds
          </div>
        </div>
      </DashboardLayout>
    </PermissionGuard>
  );
}
