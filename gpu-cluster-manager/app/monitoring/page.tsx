'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import PermissionGuard from '@/components/PermissionGuard';
import { useAuth } from '@/lib/auth-context';

interface ClusterStats {
  total_nodes: number;
  total_gpus: number;
  active_gpus: number;
  idle_gpus: number;
  total_jobs: number;
  running_jobs: number;
  queued_jobs: number;
}

export default function MonitoringPage() {
  const { token } = useAuth();
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  useEffect(() => {
    const fetchStats = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/monitoring/cluster/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch cluster stats');
        }

        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load stats');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Refresh stats every 5 seconds
    const interval = setInterval(fetchStats, 5000);

    return () => clearInterval(interval);
  }, [token, API_URL]);

  if (loading) {
    return (
      <PermissionGuard dashboard="monitoring">
        <DashboardLayout dashboard="monitoring">
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Loading cluster stats...
          </div>
        </DashboardLayout>
      </PermissionGuard>
    );
  }

  return (
    <PermissionGuard dashboard="monitoring">
      <DashboardLayout dashboard="monitoring">
        <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
              Cluster Overview
            </h2>
            <p style={{ fontSize: '14px', color: '#94a3b8' }}>
              Real-time monitoring of GPU cluster resources and workloads
            </p>
          </div>

          {error && (
            <div style={{ background: '#7f1d1d20', border: '1px solid #dc2626', borderRadius: '8px', padding: '16px 20px', color: '#fca5a5', marginBottom: '30px' }}>
              {error}
            </div>
          )}

          {/* Cluster Statistics */}
          {stats && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Cluster Statistics
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <StatCard
                  label="TOTAL NODES"
                  value={stats.total_nodes}
                  detail={`${stats.total_nodes} registered`}
                  icon="▢"
                  iconColor="#3b82f6"
                />
                <StatCard
                  label="TOTAL GPUS"
                  value={stats.total_gpus}
                  detail={`${stats.idle_gpus} available`}
                  icon="▦"
                  iconColor="#8b5cf6"
                />
                <StatCard
                  label="ACTIVE GPUS"
                  value={stats.active_gpus}
                  detail={`${((stats.active_gpus / stats.total_gpus) * 100).toFixed(1)}% utilization`}
                  icon="⚡"
                  iconColor="#10b981"
                />
                <StatCard
                  label="IDLE GPUS"
                  value={stats.idle_gpus}
                  detail="Available for jobs"
                  icon="💤"
                  iconColor="#f59e0b"
                />
              </div>
            </div>
          )}

          {/* Job Statistics */}
          {stats && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Job Statistics
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <StatCard
                  label="TOTAL JOBS"
                  value={stats.total_jobs}
                  detail="All time"
                  icon="📊"
                  iconColor="#8b5cf6"
                />
                <StatCard
                  label="RUNNING JOBS"
                  value={stats.running_jobs}
                  detail="Currently executing"
                  icon="▶️"
                  iconColor="#10b981"
                />
                <StatCard
                  label="QUEUED JOBS"
                  value={stats.queued_jobs}
                  detail="Waiting for resources"
                  icon="⏸️"
                  iconColor="#f97316"
                />
                <StatCard
                  label="CLUSTER HEALTH"
                  value="Healthy"
                  detail="All systems operational"
                  icon="✓"
                  iconColor="#10b981"
                />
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
                onClick={() => router.push('/monitoring/nodes')}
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
                View All Nodes
              </button>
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
                View Training Jobs
              </button>
              <button
                onClick={() => router.push('/monitoring/analytics')}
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
                View Analytics
              </button>
            </div>
          </div>

          {/* Auto-refresh indicator */}
          <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
            Auto-refreshing every 5 seconds
          </div>
        </div>
      </DashboardLayout>
    </PermissionGuard>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
  iconColor,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: string;
  iconColor: string;
}) {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
      border: '1px solid #334155',
      borderRadius: '12px',
      padding: '24px',
      display: 'flex',
      gap: '20px',
      alignItems: 'center',
      transition: 'transform 0.2s, box-shadow 0.2s',
    }}>
      <div style={{
        width: '56px',
        height: '56px',
        borderRadius: '12px',
        background: `${iconColor}1a`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '24px',
        color: iconColor,
        flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
          {label}
        </div>
        <div style={{ fontSize: '32px', fontWeight: 700, color: '#f1f5f9', lineHeight: 1, marginBottom: '6px' }}>
          {value}
        </div>
        <div style={{ fontSize: '13px', color: '#64748b' }}>
          {detail}
        </div>
      </div>
    </div>
  );
}
