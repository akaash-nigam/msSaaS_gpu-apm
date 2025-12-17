'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { ClusterStats, Node, Run } from '@/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<ClusterStats | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, nodesData, runsData] = await Promise.all([
          api.getClusterStats(),
          api.getNodes(),
          api.getRuns(),
        ]);
        setStats(statsData);
        setNodes(nodesData);
        setRuns(runsData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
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
        Loading dashboard...
      </div>
    );
  }

  // Calculate provider distribution
  const providerDistribution = nodes.reduce((acc, node: any) => {
    const provider = node.provider || 'on-premise';
    if (!acc[provider]) {
      acc[provider] = { nodes: 0, gpus: 0 };
    }
    acc[provider].nodes += 1;
    // Handle both data structures
    if (node.gpus && typeof node.gpus === 'object') {
      acc[provider].gpus += Object.keys(node.gpus).length;
    } else if (node.gpu_count) {
      acc[provider].gpus += node.gpu_count;
    }
    return acc;
  }, {} as Record<string, { nodes: number; gpus: number }>);

  // Calculate GPU types distribution
  const gpuTypes = nodes.reduce((acc, node: any) => {
    // Handle both data structures
    if (node.gpus && typeof node.gpus === 'object') {
      Object.values(node.gpus).forEach((gpu: any) => {
        if (!acc[gpu.gpu_type]) {
          acc[gpu.gpu_type] = { total: 0, available: 0 };
        }
        acc[gpu.gpu_type].total += 1;
        if (!gpu.allocated) {
          acc[gpu.gpu_type].available += 1;
        }
      });
    } else if (node.gpu_type && node.gpu_count) {
      if (!acc[node.gpu_type]) {
        acc[node.gpu_type] = { total: 0, available: 0 };
      }
      acc[node.gpu_type].total += node.gpu_count;
      // Assume all GPUs are available if node status is idle
      if (node.status === 'idle') {
        acc[node.gpu_type].available += node.gpu_count;
      }
    }
    return acc;
  }, {} as Record<string, { total: number; available: number }>);

  const activeRuns = runs.filter((r) => r.status === 'running' || r.status === 'pending');

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Cluster Statistics */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
          Cluster Statistics
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <StatCard
            label="TOTAL NODES"
            value={stats?.total_nodes || 0}
            detail={`${nodes.filter(n => n.status === 'online').length} healthy`}
            icon="▢"
            iconColor="#3b82f6"
          />
          <StatCard
            label="TOTAL GPUS"
            value={stats?.total_gpus || 0}
            detail={`${stats?.available_gpus || 0} available`}
            icon="▦"
            iconColor="#8b5cf6"
          />
          <StatCard
            label="ACTIVE RUNS"
            value={stats?.running_runs || 0}
            detail={`${stats?.pending_runs || 0} pending`}
            icon="✓"
            iconColor="#10b981"
          />
          <StatCard
            label="UTILIZATION"
            value={`${stats?.gpu_utilization || 0}%`}
            detail={`${stats?.total_gpus - (stats?.available_gpus || 0)} / ${stats?.total_gpus} allocated`}
            icon="▦"
            iconColor="#f59e0b"
          />
        </div>
      </div>

      {/* Provider Distribution */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
          Provider Distribution
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '15px' }}>
          {Object.entries(providerDistribution).map(([provider, data]) => (
            <ProviderCard key={provider} provider={provider} nodes={data.nodes} gpus={data.gpus} />
          ))}
        </div>
      </div>

      {/* GPU Types Distribution */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
          GPU Types Distribution
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '15px' }}>
          {Object.entries(gpuTypes).map(([type, data]) => (
            <GPUTypeCard key={type} type={type} total={data.total} available={data.available} />
          ))}
        </div>
      </div>

      {/* Active Runs Overview */}
      <div>
        <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
          Active Runs Overview
        </h2>
        <div style={{ display: 'grid', gap: '12px' }}>
          {activeRuns.slice(0, 5).map((run: any, index: number) => (
            <RunOverviewCard key={run.run_id || run.job_id || run.id || index} run={run} />
          ))}
        </div>
      </div>
    </div>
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

function ProviderCard({ provider, nodes, gpus }: { provider: string; nodes: number; gpus: number }) {
  return (
    <div style={{
      background: '#1e293b',
      border: '1px solid #334155',
      borderRadius: '8px',
      padding: '16px',
    }}>
      <div style={{
        fontSize: '14px',
        fontWeight: 600,
        color: '#f1f5f9',
        marginBottom: '8px',
        textTransform: 'uppercase',
      }}>
        <span className={`provider-badge ${provider.toLowerCase().replace(/\s+/g, '')}`}>
          {provider}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94a3b8' }}>
        <span>{nodes} node{nodes !== 1 ? 's' : ''}</span>
        <span style={{ color: '#10b981', fontWeight: 600 }}>{gpus} GPUs</span>
      </div>
    </div>
  );
}

function GPUTypeCard({ type, total, available }: { type: string; total: number; available: number }) {
  return (
    <div style={{
      background: '#1e293b',
      border: '1px solid #334155',
      borderRadius: '8px',
      padding: '16px',
    }}>
      <div style={{
        fontSize: '14px',
        fontWeight: 600,
        color: '#f1f5f9',
        marginBottom: '8px',
      }}>
        {type}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#94a3b8' }}>
        <span>{total} total</span>
        <span style={{ color: '#10b981', fontWeight: 600 }}>{available} available</span>
      </div>
    </div>
  );
}

function RunOverviewCard({ run }: { run: any }) {
  // Handle both data structures
  const gpuCount = run.allocated_gpus
    ? run.allocated_gpus.reduce((sum: number, alloc: any) => sum + alloc.gpu_ids.length, 0)
    : (run.gpu_count || 0);

  const owner = run.owner || run.user_name || 'Unknown';
  const workloadType = run.workload_type || 'training';

  return (
    <div style={{
      background: '#1e293b',
      border: '1px solid #334155',
      borderRadius: '8px',
      padding: '16px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>
          {run.name}
        </div>
        <div style={{ fontSize: '12px', color: '#64748b' }}>
          {owner} • {gpuCount} GPUs • {workloadType}
        </div>
      </div>
      <span className={`status-${run.status}`}>{run.status}</span>
    </div>
  );
}
