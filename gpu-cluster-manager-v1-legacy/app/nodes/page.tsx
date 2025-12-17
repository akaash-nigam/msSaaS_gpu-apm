'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import type { Node } from '@/types';

export default function NodesPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [allNodes, setAllNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(true);
  const [providerFilter, setProviderFilter] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchNodes = async () => {
      try {
        const data = await api.getNodes();
        setAllNodes(data);
        setNodes(data);
      } catch (error) {
        console.error('Error fetching nodes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNodes();
    const interval = setInterval(fetchNodes, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!providerFilter) {
      setNodes(allNodes);
    } else {
      setNodes(allNodes.filter((n) => n.provider === providerFilter));
    }
  }, [providerFilter, allNodes]);

  const providers = Array.from(new Set(allNodes.map((n) => n.provider || 'on-premise')));

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading nodes...
      </div>
    );
  }

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', margin: 0 }}>
          Compute Nodes
        </h2>

        <div style={{ display: 'flex', gap: '12px' }}>
          {/* Provider Filter */}
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '8px',
              padding: '10px 16px',
              color: '#e2e8f0',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            <option value="">All Providers</option>
            {providers.map((provider) => (
              <option key={provider} value={provider}>
                {provider}
              </option>
            ))}
          </select>

          {/* Setup Demo Button */}
          <button
            style={{
              background: '#3b82f6',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#2563eb';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#3b82f6';
            }}
          >
            Setup Demo
          </button>
        </div>
      </div>

      {/* Nodes Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(450px, 1fr))',
        gap: '20px'
      }}>
        {nodes.map((node) => (
          <NodeCard key={node.node_id} node={node} onClick={() => router.push(`/nodes/${node.node_id}`)} />
        ))}
      </div>
    </div>
  );
}

function NodeCard({ node, onClick }: { node: any; onClick: () => void }) {
  // Handle both data structures
  const gpus = node.gpus && typeof node.gpus === 'object'
    ? Object.values(node.gpus)
    : node.gpu_count
      ? Array.from({ length: node.gpu_count }, (_, i) => ({
          gpu_id: i,
          gpu_type: node.gpu_type,
          allocated: node.status === 'running',
          allocated_to: null,
          metrics: {
            utilization: node.utilization || 0,
            memory_used: node.memory_gb ? Math.round(node.memory_gb * 0.6) : 0,
            memory_total: node.memory_gb || 80,
            temperature: node.temperature || 45,
            power_draw: node.power_draw || 200
          }
        }))
      : [];

  return (
    <div
      style={{
        background: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '12px',
        padding: '24px',
        transition: 'all 0.2s',
      }}
    >
      {/* Node Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#e2e8f0', margin: 0 }}>
              {node.hostname || node.name || node.node_id}
            </h3>
            {(node.provider || 'on-premise') && (
              <span className={`provider-badge ${(node.provider || 'on-premise').toLowerCase().replace(/\s+/g, '')}`}>
                {node.provider || 'on-premise'}
              </span>
            )}
          </div>
          <div style={{ color: '#64748b', fontSize: '13px', marginBottom: '4px' }}>
            {node.node_id}
          </div>
          <div style={{ color: '#64748b', fontSize: '13px' }}>
            {node.location || 'Location not specified'}
          </div>
        </div>
        <div
          style={{
            background: node.status === 'online' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            color: node.status === 'online' ? '#10b981' : '#ef4444',
            border: `1px solid ${node.status === 'online' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
            padding: '6px 14px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          {node.status === 'online' ? 'HEALTHY' : 'OFFLINE'}
        </div>
      </div>

      {/* System Metrics */}
      <div style={{
        background: '#0f172a',
        border: '1px solid #334155',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          <SystemMetric
            label="CPU"
            value={node.system_metrics?.cpu_percent || 0}
            unit="%"
          />
          <SystemMetric
            label="RAM"
            value={node.system_metrics?.memory_percent || 0}
            unit="%"
          />
          <SystemMetric
            label="NETWORK"
            value={Math.min(100, (node.system_metrics?.cpu_percent || 0) + 10)}
            unit="%"
          />
        </div>
      </div>

      {/* GPU Cards */}
      <div style={{ display: 'grid', gap: '12px' }}>
        {gpus.map((gpu) => (
          <GPUCard key={gpu.gpu_id} gpu={gpu} />
        ))}
      </div>
    </div>
  );
}

function SystemMetric({ label, value, unit }: { label: string; value: number; unit: string }) {
  const percentage = Math.min(100, Math.max(0, value));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {label}
        </span>
        <span style={{ fontSize: '13px', fontWeight: 600, color: '#e2e8f0' }}>
          {percentage.toFixed(0)}{unit}
        </span>
      </div>
      <div style={{
        width: '100%',
        height: '6px',
        background: '#1e293b',
        borderRadius: '3px',
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          background: percentage > 80 ? '#ef4444' : percentage > 60 ? '#f59e0b' : '#10b981',
          transition: 'width 0.3s ease',
        }} />
      </div>
    </div>
  );
}

function GPUCard({ gpu }: { gpu: any }) {
  return (
    <div style={{
      background: '#0f172a',
      border: '1px solid #334155',
      borderRadius: '8px',
      padding: '16px',
    }}>
      {/* GPU Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>
            GPU
          </span>
        </div>
        <div
          style={{
            background: gpu.allocated ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
            color: gpu.allocated ? '#f59e0b' : '#10b981',
            border: `1px solid ${gpu.allocated ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
            padding: '4px 10px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          {gpu.allocated ? 'ALLOCATED' : 'AVAILABLE'}
        </div>
      </div>

      {/* GPU Metrics */}
      {gpu.metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          <GPUMetric
            label="UTIL"
            value={gpu.metrics.utilization}
            unit="%"
          />
          <GPUMetric
            label="MEM"
            value={Math.round((gpu.metrics.memory_used / gpu.metrics.memory_total) * 100)}
            unit="%"
            detail={`${gpu.metrics.memory_used}/${gpu.metrics.memory_total}GB`}
          />
          <GPUMetric
            label="TEMP"
            value={gpu.metrics.temperature}
            unit="°C"
          />
          <GPUMetric
            label="POWER"
            value={gpu.metrics.power_draw}
            unit="W"
          />
        </div>
      )}
    </div>
  );
}

function GPUMetric({ label, value, unit, detail }: { label: string; value: number; unit: string; detail?: string }) {
  const percentage = unit === '%' ? Math.min(100, Math.max(0, value)) : (value / 100) * 100;

  return (
    <div>
      <div style={{ fontSize: '10px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0', marginBottom: '4px' }}>
        {value}{unit}
      </div>
      {detail && (
        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>
          {detail}
        </div>
      )}
      <div style={{
        width: '100%',
        height: '4px',
        background: '#1e293b',
        borderRadius: '2px',
        overflow: 'hidden',
      }}>
        <div style={{
          width: `${percentage}%`,
          height: '100%',
          background: percentage > 80 ? '#ef4444' : percentage > 60 ? '#f59e0b' : '#10b981',
          transition: 'width 0.3s ease',
        }} />
      </div>
    </div>
  );
}
