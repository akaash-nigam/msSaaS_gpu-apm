'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import type { Run } from '@/types';

export default function RunDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRun = async () => {
      try {
        const data = await api.getRun(params.id as string);
        setRun(data);
      } catch (error) {
        console.error('Error fetching run:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRun();
    const interval = setInterval(fetchRun, 2000);
    return () => clearInterval(interval);
  }, [params.id]);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Loading run details...
      </div>
    );
  }

  if (!run) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        Run not found
      </div>
    );
  }

  // Handle both data structures
  const runData: any = run;
  const gpuCount = runData.allocated_gpus
    ? runData.allocated_gpus.reduce((sum: number, alloc: any) => sum + alloc.gpu_ids.length, 0)
    : (runData.gpu_count || 0);
  const owner = runData.owner || runData.user_name || 'Unknown';
  const workloadType = runData.workload_type || 'training';

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Back Button */}
      <button
        onClick={() => router.push('/runs')}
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
        ← Back to Runs
      </button>

      {/* Run Header */}
      <div className="run-detail-header">
        <div className="run-detail-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <h1>{runData.name}</h1>
            <span className={`status-${runData.status}`}>{runData.status}</span>
          </div>
          <div className="run-detail-meta">
            <span>{owner}</span>
            <span>{workloadType}</span>
            <span>Priority {runData.priority}</span>
            <span>{runData.run_id || runData.job_id}</span>
          </div>
        </div>

        {/* Run Stats */}
        <div className="run-detail-stats">
          <div className="run-detail-stat">
            <div className="run-detail-stat-label">GPUs Allocated</div>
            <div className="run-detail-stat-value">{gpuCount}</div>
          </div>
          <div className="run-detail-stat">
            <div className="run-detail-stat-label">Total Cost</div>
            <div className="run-detail-stat-value" style={{ color: '#f59e0b' }}>
              ${(runData.total_cost || 0).toFixed(2)}
            </div>
          </div>
          <div className="run-detail-stat">
            <div className="run-detail-stat-label">GPU Hours</div>
            <div className="run-detail-stat-value" style={{ color: '#3b82f6' }}>
              {(runData.gpu_hours || 0).toFixed(1)}
            </div>
          </div>
          <div className="run-detail-stat">
            <div className="run-detail-stat-label">Cost/Hour</div>
            <div className="run-detail-stat-value" style={{ color: '#8b5cf6' }}>
              {runData.gpu_hours > 0 ? `$${((runData.total_cost || 0) / runData.gpu_hours).toFixed(2)}` : '$0.00'}
            </div>
          </div>
          <div className="run-detail-stat">
            <div className="run-detail-stat-label">Runtime</div>
            <div className="run-detail-stat-value" style={{ color: '#10b981' }}>
              {runData.started_at ? `${((Date.now() - new Date(runData.started_at).getTime()) / 3600000).toFixed(1)}h` : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Training Metrics */}
      {run.training_metrics && (
        <div style={{ marginBottom: '30px' }}>
          <h2 className="section-header">Training Metrics</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            <MetricCard label="Loss" value={run.training_metrics.loss.toFixed(4)} />
            <MetricCard label="Accuracy" value={`${(run.training_metrics.accuracy * 100).toFixed(2)}%`} />
            <MetricCard label="Learning Rate" value={run.training_metrics.learning_rate.toExponential(2)} />
            <MetricCard label="Epoch" value={run.training_metrics.epoch} />
            <MetricCard label="Step" value={run.training_metrics.step} />
          </div>
        </div>
      )}

      {/* GPU Allocations or Docker Image */}
      <div style={{ marginBottom: '30px' }}>
        <h2 className="section-header">
          Configuration
        </h2>
        {runData.allocated_gpus && runData.allocated_gpus.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '16px' }}>
            {runData.allocated_gpus.map((alloc: any, idx: number) => (
              <div key={idx} className="gpu-allocation-card">
                <div className="gpu-allocation-header">
                  <div>
                    <div className="gpu-allocation-title">Node: {alloc.node_id}</div>
                    <div className="gpu-allocation-node">
                      GPUs: {alloc.gpu_ids.join(', ')} ({alloc.gpu_ids.length} GPUs)
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '8px',
            padding: '20px'
          }}>
            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Docker Image</div>
              <div style={{ fontSize: '14px', color: '#e2e8f0', fontFamily: 'monospace' }}>{runData.docker_image || 'N/A'}</div>
            </div>
            {runData.command && (
              <div>
                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>Command</div>
                <div style={{ fontSize: '14px', color: '#e2e8f0', fontFamily: 'monospace', wordBreak: 'break-word' }}>{runData.command}</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Timeline */}
      <div className="timeline-container">
        <h2 className="section-header" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: '16px' }}>
          Timeline
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <TimelineItem
            label="Created"
            time={new Date(runData.created_at).toLocaleString()}
          />
          {runData.started_at && (
            <TimelineItem
              label="Started"
              time={new Date(runData.started_at).toLocaleString()}
            />
          )}
          {runData.completed_at && (
            <TimelineItem
              label="Completed"
              time={new Date(runData.completed_at).toLocaleString()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-card">
      <div className="metric-card-label">{label}</div>
      <div className="metric-card-value">{value}</div>
    </div>
  );
}

function TimelineItem({ label, time }: { label: string; time: string }) {
  return (
    <div className="timeline-item">
      <div className="timeline-content">
        <div className="timeline-label">{label}</div>
        <div className="timeline-time">{time}</div>
      </div>
    </div>
  );
}
