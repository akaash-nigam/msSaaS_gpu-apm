'use client';

import { useState, useEffect } from 'react';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ClusterStats {
  total_gpus: number;
  active_gpus: number;
  idle_gpus: number;
  avg_utilization: number;
  total_jobs: number;
  completed_jobs: number;
  failed_jobs: number;
  avg_queue_time: number;
}

interface CostBreakdown {
  compute_cost: number;
  storage_cost: number;
  network_cost: number;
  total_cost: number;
  cost_per_gpu_hour: number;
}

export default function AnalyticsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<'24h' | '7d' | '30d'>('7d');
  const [clusterStats, setClusterStats] = useState<ClusterStats>({
    total_gpus: 16,
    active_gpus: 12,
    idle_gpus: 4,
    avg_utilization: 78.5,
    total_jobs: 245,
    completed_jobs: 230,
    failed_jobs: 15,
    avg_queue_time: 4.2
  });
  const [costBreakdown, setCostBreakdown] = useState<CostBreakdown>({
    compute_cost: 12450,
    storage_cost: 890,
    network_cost: 340,
    total_cost: 13680,
    cost_per_gpu_hour: 2.85
  });

  // Utilization Pattern Chart Data
  const utilizationData = {
    labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
    datasets: [
      {
        label: 'GPU Utilization %',
        data: Array.from({ length: 24 }, () => 40 + Math.random() * 50),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  // Job Performance Chart Data
  const jobPerformanceData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Completed',
        data: [45, 52, 48, 61, 55, 38, 42],
        backgroundColor: '#22c55e'
      },
      {
        label: 'Failed',
        data: [3, 2, 4, 1, 3, 2, 2],
        backgroundColor: '#ef4444'
      },
      {
        label: 'Queued',
        data: [8, 6, 7, 5, 9, 4, 6],
        backgroundColor: '#f59e0b'
      }
    ]
  };

  // Cost Breakdown Doughnut Data
  const costDoughnutData = {
    labels: ['Compute', 'Storage', 'Network'],
    datasets: [
      {
        data: [
          costBreakdown.compute_cost,
          costBreakdown.storage_cost,
          costBreakdown.network_cost
        ],
        backgroundColor: ['#3b82f6', '#8b5cf6', '#06b6d4'],
        borderColor: '#1e293b',
        borderWidth: 2
      }
    ]
  };

  // Efficiency Trends Data
  const efficiencyData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'GPU Efficiency %',
        data: [72, 75, 78, 81],
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        fill: true,
        tension: 0.4
      },
      {
        label: 'Cost Efficiency',
        data: [68, 71, 76, 79],
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: { color: '#94a3b8' }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#334155' },
        ticks: { color: '#94a3b8' }
      },
      x: {
        grid: { color: '#334155' },
        ticks: { color: '#94a3b8' }
      }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { color: '#94a3b8', padding: 15 }
      }
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9', marginBottom: '10px' }}>
        Analytics & Insights
      </h1>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Cluster efficiency metrics, GPU utilization patterns, cost analysis, and performance benchmarking
      </p>

      {/* Period Selector */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px' }}>
        {['24h', '7d', '30d'].map((period) => (
          <button
            key={period}
            onClick={() => setSelectedPeriod(period as any)}
            style={{
              padding: '8px 20px',
              background: selectedPeriod === period ? '#3b82f6' : '#1e293b',
              color: selectedPeriod === period ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500
            }}
          >
            {period === '24h' ? 'Last 24 Hours' : period === '7d' ? 'Last 7 Days' : 'Last 30 Days'}
          </button>
        ))}
      </div>

      {/* Key Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        {[
          {
            label: 'Cluster Utilization',
            value: `${clusterStats.avg_utilization}%`,
            change: '+5.2%',
            positive: true,
            icon: '⚡'
          },
          {
            label: 'Active GPUs',
            value: `${clusterStats.active_gpus}/${clusterStats.total_gpus}`,
            change: '+2 GPUs',
            positive: true,
            icon: '🎮'
          },
          {
            label: 'Job Success Rate',
            value: `${((clusterStats.completed_jobs / clusterStats.total_jobs) * 100).toFixed(1)}%`,
            change: '+2.1%',
            positive: true,
            icon: '✓'
          },
          {
            label: 'Avg Queue Time',
            value: `${clusterStats.avg_queue_time}min`,
            change: '-1.3min',
            positive: true,
            icon: '⏱'
          },
          {
            label: 'Total Cost',
            value: `$${costBreakdown.total_cost.toLocaleString()}`,
            change: '+8.4%',
            positive: false,
            icon: '💰'
          },
          {
            label: 'Cost per GPU Hour',
            value: `$${costBreakdown.cost_per_gpu_hour}`,
            change: '-$0.15',
            positive: true,
            icon: '📊'
          }
        ].map((metric, idx) => (
          <div
            key={idx}
            style={{
              background: '#1e293b',
              borderRadius: '12px',
              padding: '20px',
              border: '1px solid #334155'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <span style={{ fontSize: '28px' }}>{metric.icon}</span>
              <p style={{ fontSize: '12px', color: '#64748b' }}>{metric.label}</p>
            </div>
            <p style={{ fontSize: '28px', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>
              {metric.value}
            </p>
            <span style={{
              fontSize: '12px',
              color: metric.positive ? '#22c55e' : '#ef4444',
              fontWeight: 500
            }}>
              {metric.change} vs last period
            </span>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px', marginBottom: '20px' }}>
        {/* Utilization Pattern */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #334155'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            GPU Utilization Pattern (24h)
          </h3>
          <div style={{ height: '300px' }}>
            <Line data={utilizationData} options={chartOptions} />
          </div>
        </div>

        {/* Cost Breakdown */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #334155'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Cost Breakdown
          </h3>
          <div style={{ height: '300px' }}>
            <Doughnut data={costDoughnutData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        {/* Job Performance */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #334155'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Job Performance (7 Days)
          </h3>
          <div style={{ height: '300px' }}>
            <Bar data={jobPerformanceData} options={chartOptions} />
          </div>
        </div>

        {/* Efficiency Trends */}
        <div style={{
          background: '#1e293b',
          borderRadius: '12px',
          padding: '24px',
          border: '1px solid #334155'
        }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Efficiency Trends (4 Weeks)
          </h3>
          <div style={{ height: '300px' }}>
            <Line data={efficiencyData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Performance Benchmarks */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '24px',
        border: '1px solid #334155'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
          Performance Benchmarks
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {[
            { label: 'Avg Job Duration', value: '2.3 hrs', target: '2.0 hrs', progress: 87 },
            { label: 'GPU Memory Efficiency', value: '85%', target: '90%', progress: 94 },
            { label: 'Network Throughput', value: '8.2 Gbps', target: '10 Gbps', progress: 82 },
            { label: 'Storage IOPS', value: '45K', target: '50K', progress: 90 },
            { label: 'Resource Overhead', value: '12%', target: '< 15%', progress: 80 },
            { label: 'Job Throughput', value: '35/hr', target: '40/hr', progress: 88 }
          ].map((benchmark, idx) => (
            <div key={idx} style={{ padding: '16px', background: '#0f172a', borderRadius: '8px' }}>
              <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>{benchmark.label}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                <span style={{ fontSize: '20px', fontWeight: 600, color: '#f1f5f9' }}>{benchmark.value}</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Target: {benchmark.target}</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{
                  width: `${benchmark.progress}%`,
                  height: '100%',
                  background: benchmark.progress >= 90 ? '#22c55e' : benchmark.progress >= 75 ? '#f59e0b' : '#ef4444',
                  transition: 'width 0.5s ease'
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Insights & Recommendations */}
      <div style={{
        background: '#1e293b',
        borderRadius: '12px',
        padding: '24px',
        border: '1px solid #334155',
        marginTop: '20px'
      }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>
          AI-Powered Insights
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[
            {
              type: 'optimization',
              icon: '💡',
              title: 'Idle GPU Detected',
              message: '4 GPUs have been idle for >2 hours. Consider scaling down or scheduling batch jobs.',
              severity: 'info'
            },
            {
              type: 'cost',
              icon: '💰',
              title: 'Cost Optimization Opportunity',
              message: 'Switch to spot instances during off-peak hours (10pm-6am) to save ~30% on compute costs.',
              severity: 'success'
            },
            {
              type: 'performance',
              icon: '🔥',
              title: 'Peak Usage Pattern',
              message: 'GPU utilization peaks at 2pm-4pm daily. Consider pre-warming instances at 1:30pm.',
              severity: 'info'
            },
            {
              type: 'efficiency',
              icon: '⚡',
              title: 'Efficiency Improvement',
              message: 'Cluster efficiency increased 8% this week. Job batching optimization is working well.',
              severity: 'success'
            }
          ].map((insight, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                gap: '16px',
                padding: '16px',
                background: '#0f172a',
                borderRadius: '8px',
                borderLeft: `4px solid ${insight.severity === 'success' ? '#22c55e' : '#3b82f6'}`
              }}
            >
              <span style={{ fontSize: '24px' }}>{insight.icon}</span>
              <div style={{ flex: 1 }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>
                  {insight.title}
                </h4>
                <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                  {insight.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
