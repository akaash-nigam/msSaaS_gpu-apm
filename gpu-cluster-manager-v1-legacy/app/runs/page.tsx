'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import type { Run } from '@/types';

export default function RunsPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [allRuns, setAllRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const router = useRouter();

  useEffect(() => {
    const fetchRuns = async () => {
      try {
        const data = await api.getRuns();
        setAllRuns(data);
        setRuns(data);
      } catch (error) {
        console.error('Error fetching runs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRuns();
    const interval = setInterval(fetchRuns, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!statusFilter) {
      setRuns(allRuns);
    } else {
      setRuns(allRuns.filter((r) => r.status === statusFilter));
    }
  }, [statusFilter, allRuns]);

  const statusCounts = {
    running: allRuns.filter((r) => r.status === 'running').length,
    pending: allRuns.filter((r) => r.status === 'pending').length,
    completed: allRuns.filter((r) => r.status === 'completed').length,
    failed: allRuns.filter((r) => r.status === 'failed').length,
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading runs...
      </div>
    );
  }

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, color: '#e2e8f0', marginBottom: '8px' }}>
          Training Runs
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '14px' }}>
          {runs.length} total runs
        </p>
      </div>

      {/* Status Filter */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '30px' }}>
        <StatusFilterButton
          label="All"
          count={allRuns.length}
          active={!statusFilter}
          onClick={() => setStatusFilter('')}
        />
        <StatusFilterButton
          label="Running"
          count={statusCounts.running}
          active={statusFilter === 'running'}
          onClick={() => setStatusFilter('running')}
          color="#10b981"
        />
        <StatusFilterButton
          label="Pending"
          count={statusCounts.pending}
          active={statusFilter === 'pending'}
          onClick={() => setStatusFilter('pending')}
          color="#f59e0b"
        />
        <StatusFilterButton
          label="Completed"
          count={statusCounts.completed}
          active={statusFilter === 'completed'}
          onClick={() => setStatusFilter('completed')}
          color="#3b82f6"
        />
        <StatusFilterButton
          label="Failed"
          count={statusCounts.failed}
          active={statusFilter === 'failed'}
          onClick={() => setStatusFilter('failed')}
          color="#ef4444"
        />
      </div>

      {/* Runs List */}
      <div className="runs-grid">
        {runs.map((run: any, index: number) => (
          <RunCard key={run.run_id || run.job_id || run.id || index} run={run} onClick={() => router.push(`/runs/${run.run_id || run.job_id || run.id}`)} />
        ))}
      </div>
    </div>
  );
}

function StatusFilterButton({
  label,
  count,
  active,
  onClick,
  color,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  color?: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? 'rgba(59, 130, 246, 0.1)' : '#1e293b',
        border: active ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid #334155',
        borderRadius: '8px',
        padding: '10px 20px',
        color: active ? '#3b82f6' : '#94a3b8',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      {label}
      <span
        style={{
          background: color ? `${color}22` : '#334155',
          color: color || '#94a3b8',
          padding: '2px 8px',
          borderRadius: '6px',
          fontSize: '12px',
        }}
      >
        {count}
      </span>
    </button>
  );
}

function RunCard({ run, onClick }: { run: any; onClick: () => void }) {
  // Handle both data structures
  const gpuCount = run.allocated_gpus
    ? run.allocated_gpus.reduce((sum: number, alloc: any) => sum + alloc.gpu_ids.length, 0)
    : (run.gpu_count || 0);

  const owner = run.owner || run.user_name || 'Unknown';
  const workloadType = run.workload_type || 'training';

  return (
    <div
      className="run-card"
      onClick={onClick}
      style={{
        cursor: 'pointer',
      }}
    >
      <div className="run-info">
        <h3>{run.name}</h3>
        <div className="run-meta">
          <span>{owner}</span>
          <span>{workloadType}</span>
          <span>Priority {run.priority}</span>
        </div>
      </div>
      <div className="run-stat">
        <div className="run-stat-label">GPUs</div>
        <div className="run-stat-value">{gpuCount}</div>
      </div>
      <div className="run-stat">
        <div className="run-stat-label">Cost</div>
        <div className="run-stat-value">${(run.total_cost || 0).toFixed(2)}</div>
      </div>
      <div className="run-stat">
        <div className="run-stat-label">GPU Hours</div>
        <div className="run-stat-value">{(run.gpu_hours || 0).toFixed(1)}</div>
      </div>
      <div className="run-stat">
        <span className={`status-${run.status}`}>{run.status}</span>
      </div>
    </div>
  );
}
