'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import type { Node } from '@/types';

export default function NodeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [node, setNode] = useState<Node | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNode = async () => {
      try {
        const data = await api.getNode(params.id as string);
        setNode(data);
      } catch (error) {
        console.error('Error fetching node:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNode();
    const interval = setInterval(fetchNode, 2000);
    return () => clearInterval(interval);
  }, [params.id]);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading node details...
      </div>
    );
  }

  if (!node) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Node not found
      </div>
    );
  }

  const gpus = Object.values(node.gpus);
  const allocatedCount = gpus.filter((g) => g.allocated).length;

  return (
    <div style={{ padding: '30px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Back Button */}
      <button
        onClick={() => router.push('/nodes')}
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '8px',
          padding: '8px 16px',
          color: '#94a3b8',
          fontSize: '14px',
          cursor: 'pointer',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        ← Back to Nodes
      </button>

      {/* Node Header */}
      <div
        style={{
          background: '#1e293b',
          border: '1px solid #334155',
          borderRadius: '12px',
          padding: '30px',
          marginBottom: '30px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '20px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <h1 style={{ fontSize: '28px', fontWeight: 700, color: '#e2e8f0', margin: 0 }}>
                {node.hostname}
              </h1>
              <span className={`provider-badge ${node.provider.toLowerCase().replace(/\s+/g, '')}`}>
                {node.provider}
              </span>
              <div
                style={{
                  background: node.status === 'online' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                  color: node.status === 'online' ? '#10b981' : '#ef4444',
                  border: `1px solid ${node.status === 'online' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                  padding: '6px 12px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                }}
              >
                {node.status}
              </div>
            </div>
            <div style={{ color: '#94a3b8', fontSize: '14px' }}>
              {node.location || 'Location not specified'} • {node.node_id}
            </div>
          </div>
        </div>

        {/* Node Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '20px' }}>
          <NodeStat label="Total GPUs" value={gpus.length} />
          <NodeStat label="Available" value={gpus.length - allocatedCount} color="#10b981" />
          <NodeStat label="Allocated" value={allocatedCount} color="#f59e0b" />
          <NodeStat
            label="CPU Usage"
            value={`${node.system_metrics?.cpu_percent || 0}%`}
            color="#3b82f6"
          />
          <NodeStat
            label="Memory Usage"
            value={`${node.system_metrics?.memory_percent || 0}%`}
            color="#8b5cf6"
          />
        </div>
      </div>

      {/* GPUs Section */}
      <div>
        <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#e2e8f0', marginBottom: '20px' }}>
          GPU Devices ({gpus.length})
        </h2>
        <div style={{ display: 'grid', gap: '16px' }}>
          {gpus.map((gpu) => (
            <div
              key={gpu.gpu_id}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '18px', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' }}>
                    GPU {gpu.gpu_id} - {gpu.gpu_type}
                  </div>
                  <div style={{ color: '#94a3b8', fontSize: '13px' }}>
                    {gpu.allocated
                      ? `Allocated to: ${gpu.allocated_to}`
                      : 'Available'}
                  </div>
                </div>
                <div
                  style={{
                    background: gpu.allocated ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                    color: gpu.allocated ? '#f59e0b' : '#10b981',
                    border: `1px solid ${gpu.allocated ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
                    padding: '6px 12px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}
                >
                  {gpu.allocated ? 'Allocated' : 'Available'}
                </div>
              </div>

              {/* GPU Metrics */}
              {gpu.metrics && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
                  <GPUMetric label="Utilization" value={`${gpu.metrics.utilization}%`} />
                  <GPUMetric
                    label="Memory"
                    value={`${gpu.metrics.memory_used}/${gpu.metrics.memory_total}GB`}
                  />
                  <GPUMetric label="Temperature" value={`${gpu.metrics.temperature}°C`} />
                  <GPUMetric label="Power" value={`${gpu.metrics.power_draw}W`} />
                  <GPUMetric
                    label="Memory %"
                    value={`${((gpu.metrics.memory_used / gpu.metrics.memory_total) * 100).toFixed(0)}%`}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NodeStat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: color || '#e2e8f0' }}>
        {value}
      </div>
      <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', textTransform: 'uppercase' }}>
        {label}
      </div>
    </div>
  );
}

function GPUMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0' }}>
        {value}
      </div>
      <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
        {label}
      </div>
    </div>
  );
}
