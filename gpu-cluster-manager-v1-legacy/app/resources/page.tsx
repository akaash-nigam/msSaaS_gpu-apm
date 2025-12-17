'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { Node, Run } from '@/types';

export default function ResourcesPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [nodesData, runsData] = await Promise.all([
          api.getNodes(),
          api.getRuns({ status: 'running' }),
        ]);
        setNodes(nodesData);
        setRuns(runsData);
      } catch (error) {
        console.error('Error fetching resources:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading resources...
      </div>
    );
  }

  // Calculate GPU allocations - handle both data structures
  const allGPUs = nodes.flatMap((node: any) => {
    // Check if node has detailed GPU info
    if (node.gpus && typeof node.gpus === 'object') {
      return Object.values(node.gpus).map((gpu: any) => ({
        ...gpu,
        node_id: node.node_id,
        node_hostname: node.hostname || node.name || node.node_id,
        provider: node.provider || 'on-premise',
      }));
    } else if (node.gpu_count) {
      // Generate GPUs from gpu_count
      return Array.from({ length: node.gpu_count }, (_, i) => ({
        gpu_id: i,
        gpu_type: node.gpu_type || 'NVIDIA A100',
        allocated: node.status === 'running',
        allocated_to: node.status === 'running' ? 'Active Job' : null,
        node_id: node.node_id,
        node_hostname: node.hostname || node.name || node.node_id,
        provider: node.provider || 'on-premise',
        metrics: {
          utilization: node.utilization || 0,
          memory_used: node.memory_gb ? Math.round(node.memory_gb * 0.6) : 0,
          memory_total: node.memory_gb || 80,
          temperature: node.temperature || 45,
          power_draw: node.power_draw || 200
        }
      }));
    }
    return [];
  });

  const allocatedGPUs = allGPUs.filter((g) => g.allocated);
  const availableGPUs = allGPUs.filter((g) => !g.allocated);

  return (
    <div style={{ padding: '30px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
          Resource Management
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '14px' }}>
          GPU allocation and availability across the cluster
        </p>
      </div>

      {/* Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '20px',
          marginBottom: '30px',
        }}
      >
        <StatCard label="Total GPUs" value={allGPUs.length} color="#3b82f6" />
        <StatCard label="Allocated" value={allocatedGPUs.length} color="#f59e0b" />
        <StatCard label="Available" value={availableGPUs.length} color="#10b981" />
        <StatCard
          label="Utilization"
          value={`${((allocatedGPUs.length / allGPUs.length) * 100).toFixed(0)}%`}
          color="#8b5cf6"
        />
      </div>

      {/* Allocated GPUs */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#e2e8f0', marginBottom: '20px' }}>
          Allocated GPUs ({allocatedGPUs.length})
        </h2>
        <div style={{ display: 'grid', gap: '12px' }}>
          {allocatedGPUs.map((gpu, idx) => (
            <div
              key={idx}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0', marginBottom: '6px' }}>
                  {gpu.node_hostname} - GPU {gpu.gpu_id}
                </div>
                <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                  <span className={`provider-badge ${gpu.provider.toLowerCase().replace(/\s+/g, '')}`}>
                    {gpu.provider}
                  </span>
                  {' • '}
                  {gpu.gpu_type} • Allocated to: {gpu.allocated_to}
                </div>
              </div>
              {gpu.metrics && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#f59e0b' }}>
                    {gpu.metrics.utilization}%
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                    Utilization
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Available GPUs */}
      <div>
        <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#e2e8f0', marginBottom: '20px' }}>
          Available GPUs ({availableGPUs.length})
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          {availableGPUs.map((gpu, idx) => (
            <div
              key={idx}
              style={{
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' }}>
                {gpu.node_hostname} - GPU {gpu.gpu_id}
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                <span className={`provider-badge ${gpu.provider.toLowerCase().replace(/\s+/g, '')}`}>
                  {gpu.provider}
                </span>
                {' • '}
                {gpu.gpu_type}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div
      style={{
        background: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '24px',
      }}
    >
      <div style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '8px', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div style={{ fontSize: '32px', fontWeight: 700, color }}>
        {value}
      </div>
    </div>
  );
}
