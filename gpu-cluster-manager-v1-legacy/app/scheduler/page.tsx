'use client';

import { useEffect, useState } from 'react';

export default function SchedulerPage() {
  const [queueItems, setQueueItems] = useState<any[]>([]);
  const [preemptedRuns, setPreemptedRuns] = useState<any[]>([]);

  useEffect(() => {
    // Mock data for demonstration
    setQueueItems([
      {
        position: 1,
        run_id: 'run_001',
        name: 'BERT Fine-tuning',
        priority: 8,
        user: 'alice@example.com',
        gpu_requirements: { gpu_type: 'A100', num_gpus: 4 },
        wait_time_minutes: 5,
      },
      {
        position: 2,
        run_id: 'run_002',
        name: 'ResNet Training',
        priority: 5,
        user: 'bob@example.com',
        gpu_requirements: { gpu_type: 'V100', num_gpus: 2 },
        wait_time_minutes: 12,
      },
    ]);

    setPreemptedRuns([
      {
        run_id: 'run_003',
        name: 'GPT-2 Training',
        preempted_at: '2024-01-15T10:30:00Z',
        preempted_by: 'run_001',
        reason: 'Higher priority job',
      },
    ]);
  }, []);

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      {/* Queue Status */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: '#f1f5f9',
          marginBottom: '20px',
          paddingBottom: '10px',
          borderBottom: '2px solid #334155',
        }}>
          Scheduler Queue ({queueItems.length} jobs waiting)
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {queueItems.map((item) => (
            <div
              key={item.run_id}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '12px',
                padding: '20px',
                display: 'grid',
                gridTemplateColumns: '80px 1fr auto',
                gap: '20px',
                alignItems: 'center',
              }}
            >
              {/* Position Badge */}
              <div style={{
                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                color: 'white',
                fontWeight: 700,
                fontSize: '20px',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
              }}>
                #{item.position}
              </div>

              {/* Job Info */}
              <div>
                <div style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0', marginBottom: '6px' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', gap: '15px' }}>
                  <span>User: {item.user}</span>
                  <span>Priority: {item.priority}</span>
                  <span>
                    {item.gpu_requirements.num_gpus}× {item.gpu_requirements.gpu_type}
                  </span>
                  <span>Waiting: {item.wait_time_minutes}m</span>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#3b82f6',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}>
                  Prioritize
                </button>
                <button style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#ef4444',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}>
                  Cancel
                </button>
              </div>
            </div>
          ))}

          {queueItems.length === 0 && (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              color: '#64748b',
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✓</div>
              <p style={{ fontSize: '16px', marginBottom: '8px' }}>No jobs in queue</p>
              <p style={{ fontSize: '13px', color: '#475569' }}>All resources available</p>
            </div>
          )}
        </div>
      </div>

      {/* Preempted Runs */}
      <div>
        <h2 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: '#f1f5f9',
          marginBottom: '20px',
          paddingBottom: '10px',
          borderBottom: '2px solid #334155',
        }}>
          Preempted Runs ({preemptedRuns.length})
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {preemptedRuns.map((run) => (
            <div
              key={run.run_id}
              style={{
                background: '#1e293b',
                border: '1px solid #334155',
                borderLeft: '4px solid #f59e0b',
                borderRadius: '8px',
                padding: '20px',
              }}
            >
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#e2e8f0', marginBottom: '8px' }}>
                {run.name}
              </div>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '12px' }}>
                Preempted at {new Date(run.preempted_at).toLocaleString()} by {run.preempted_by}
                <br />
                Reason: {run.reason}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#10b981',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}>
                  Resume
                </button>
                <button style={{
                  padding: '8px 16px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: 'transparent',
                  color: '#94a3b8',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}>
                  Cancel
                </button>
              </div>
            </div>
          ))}

          {preemptedRuns.length === 0 && (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: '#64748b',
              background: '#1e293b',
              borderRadius: '8px',
            }}>
              No preempted runs
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
