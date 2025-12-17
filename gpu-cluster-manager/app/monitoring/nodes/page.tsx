'use client';

import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import PermissionGuard from '@/components/PermissionGuard';
import { useAuth } from '@/lib/auth-context';

interface GPUNode {
  id: number;
  name: string;
  provider: string;
  region: string;
  status: string;
  gpu_type: string;
  gpu_count: number;
  memory_gb: number;
  utilization: number;
  temperature: number;
  power_draw: number;
  created_at: string;
}

export default function MonitoringNodesPage() {
  const { token } = useAuth();
  const [nodes, setNodes] = useState<GPUNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  useEffect(() => {
    const fetchNodes = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/monitoring/nodes`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch nodes');
        }

        const data = await response.json();
        // Handle paginated response from backend
        if (data.items && Array.isArray(data.items)) {
          setNodes(data.items);
        } else if (Array.isArray(data)) {
          // Fallback for non-paginated response
          setNodes(data);
        } else {
          setNodes([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load nodes');
      } finally {
        setLoading(false);
      }
    };

    fetchNodes();
    // Refresh nodes every 5 seconds
    const interval = setInterval(fetchNodes, 5000);

    return () => clearInterval(interval);
  }, [token, API_URL]);

  if (loading) {
    return (
      <PermissionGuard dashboard="monitoring">
        <DashboardLayout dashboard="monitoring">
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Loading nodes...
          </div>
        </DashboardLayout>
      </PermissionGuard>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return '#10b981';
      case 'maintenance':
        return '#f59e0b';
      case 'offline':
        return '#ef4444';
      default:
        return '#64748b';
    }
  };

  const getProviderColor = (provider: string) => {
    switch (provider.toLowerCase()) {
      case 'aws':
        return '#f97316';
      case 'gcp':
        return '#3b82f6';
      case 'azure':
        return '#06b6d4';
      case 'modal':
        return '#a855f7';
      case 'primeintellect':
        return '#ec4899';
      case 'on-premise':
        return '#64748b';
      default:
        return '#64748b';
    }
  };

  const activeNodes = nodes.filter(n => n.status === 'active');
  const totalGPUs = nodes.reduce((sum, n) => sum + n.gpu_count, 0);
  const avgUtilization = nodes.length > 0
    ? nodes.reduce((sum, n) => sum + n.utilization, 0) / nodes.length
    : 0;

  return (
    <PermissionGuard dashboard="monitoring">
      <DashboardLayout dashboard="monitoring">
        <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
              GPU Nodes
            </h2>
            <p style={{ fontSize: '14px', color: '#94a3b8' }}>
              Monitor all GPU nodes across providers
            </p>
          </div>

          {error && (
            <div style={{ background: '#7f1d1d20', border: '1px solid #dc2626', borderRadius: '8px', padding: '16px 20px', color: '#fca5a5', marginBottom: '30px' }}>
              {error}
            </div>
          )}

          {/* Summary Stats */}
          <div style={{ marginBottom: '30px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '15px' }}>
              <div style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
              }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>Total Nodes</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f1f5f9' }}>{nodes.length}</div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
              }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>Active Nodes</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#10b981' }}>{activeNodes.length}</div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
              }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>Total GPUs</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#f1f5f9' }}>{totalGPUs}</div>
              </div>
              <div style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '16px',
              }}>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px' }}>Avg Utilization</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#3b82f6' }}>{avgUtilization.toFixed(1)}%</div>
              </div>
            </div>
          </div>

          {/* Nodes List */}
          <div style={{ display: 'grid', gap: '16px' }}>
            {nodes.map((node) => (
              <div
                key={node.id}
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  transition: 'transform 0.2s, box-shadow 0.2s',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {/* Node Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#f1f5f9', margin: 0 }}>{node.name}</h3>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#fff',
                      background: getStatusColor(node.status),
                      textTransform: 'uppercase',
                    }}>
                      {node.status}
                    </span>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#fff',
                      background: getProviderColor(node.provider),
                      textTransform: 'uppercase',
                    }}>
                      {node.provider}
                    </span>
                  </div>

                  {/* Node Details Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>GPU Type</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{node.gpu_type}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>GPU Count</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{node.gpu_count}x</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Memory</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{node.memory_gb} GB</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Region</div>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{node.region}</div>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    {/* Utilization */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>Utilization</span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9' }}>{node.utilization.toFixed(1)}%</span>
                      </div>
                      <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${node.utilization}%`,
                            height: '100%',
                            background: '#3b82f6',
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>

                    {/* Temperature */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>Temperature</span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9' }}>{node.temperature.toFixed(0)}°C</span>
                      </div>
                      <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${(node.temperature / 100) * 100}%`,
                            height: '100%',
                            background: node.temperature > 80 ? '#ef4444' : node.temperature > 70 ? '#f59e0b' : '#10b981',
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>

                    {/* Power */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '12px', color: '#94a3b8' }}>Power</span>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#f1f5f9' }}>{node.power_draw.toFixed(0)}W</span>
                      </div>
                      <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${(node.power_draw / 400) * 100}%`,
                            height: '100%',
                            background: '#a855f7',
                            transition: 'width 0.3s ease',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {nodes.length === 0 && !loading && (
            <div style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
              No GPU nodes found
            </div>
          )}

          {/* Auto-refresh indicator */}
          <div style={{ textAlign: 'center', color: '#64748b', fontSize: '13px', marginTop: '30px' }}>
            Auto-refreshing every 5 seconds
          </div>
        </div>
      </DashboardLayout>
    </PermissionGuard>
  );
}
