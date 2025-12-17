'use client';

import { useState, useEffect, useRef } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface GPUMetrics {
  gpu_id: string;
  name: string;
  utilization: number;
  memory_used: number;
  memory_total: number;
  temperature: number;
  power_draw: number;
  power_limit: number;
}

interface SystemMetrics {
  cpu_percent: number;
  memory_percent: number;
  disk_usage: number;
  network_in: number;
  network_out: number;
}

interface Alert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export default function MonitoringPage() {
  const [gpuMetrics, setGpuMetrics] = useState<GPUMetrics[]>([]);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [historicalData, setHistoricalData] = useState<any>({
    labels: [],
    datasets: []
  });
  const [selectedView, setSelectedView] = useState<'gpu' | 'system' | 'alerts' | 'history'>('gpu');
  const wsRef = useRef<WebSocket | null>(null);

  // Simulated real-time data fetching
  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        // Simulate GPU metrics
        const mockGPUs: GPUMetrics[] = Array.from({ length: 4 }, (_, i) => ({
          gpu_id: `GPU-${i}`,
          name: `NVIDIA A100 ${i}`,
          utilization: Math.random() * 100,
          memory_used: Math.random() * 80,
          memory_total: 80,
          temperature: 45 + Math.random() * 30,
          power_draw: 200 + Math.random() * 150,
          power_limit: 400
        }));
        setGpuMetrics(mockGPUs);

        // Simulate system metrics
        const mockSystem: SystemMetrics = {
          cpu_percent: Math.random() * 100,
          memory_percent: 60 + Math.random() * 30,
          disk_usage: 45 + Math.random() * 20,
          network_in: Math.random() * 1000,
          network_out: Math.random() * 800
        };
        setSystemMetrics(mockSystem);

        // Update historical data
        setHistoricalData((prev: any) => {
          const newLabels = [...prev.labels, new Date().toLocaleTimeString()];
          if (newLabels.length > 20) newLabels.shift();

          const avgUtil = mockGPUs.reduce((sum, gpu) => sum + gpu.utilization, 0) / mockGPUs.length;

          const newDatasets = prev.datasets.length === 0 ? [
            {
              label: 'Avg GPU Utilization',
              data: [avgUtil],
              borderColor: 'rgb(59, 130, 246)',
              backgroundColor: 'rgba(59, 130, 246, 0.1)',
              fill: true,
              tension: 0.4
            },
            {
              label: 'CPU Usage',
              data: [mockSystem.cpu_percent],
              borderColor: 'rgb(239, 68, 68)',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              fill: true,
              tension: 0.4
            }
          ] : prev.datasets.map((ds: any, idx: number) => {
            const newData = [...ds.data, idx === 0 ? avgUtil : mockSystem.cpu_percent];
            if (newData.length > 20) newData.shift();
            return { ...ds, data: newData };
          });

          return {
            labels: newLabels,
            datasets: newDatasets
          };
        });
      } catch (error) {
        console.error('Error fetching metrics:', error);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 2000);

    return () => clearInterval(interval);
  }, []);

  // Simulate alerts
  useEffect(() => {
    const checkAlerts = () => {
      const newAlerts: Alert[] = [];

      gpuMetrics.forEach((gpu) => {
        if (gpu.temperature > 75) {
          newAlerts.push({
            id: `temp-${gpu.gpu_id}-${Date.now()}`,
            severity: 'warning',
            message: `${gpu.gpu_id}: High temperature (${gpu.temperature.toFixed(1)}°C)`,
            timestamp: new Date().toISOString(),
            acknowledged: false
          });
        }
        if (gpu.utilization < 10) {
          newAlerts.push({
            id: `util-${gpu.gpu_id}-${Date.now()}`,
            severity: 'info',
            message: `${gpu.gpu_id}: Low utilization (${gpu.utilization.toFixed(1)}%)`,
            timestamp: new Date().toISOString(),
            acknowledged: false
          });
        }
      });

      if (systemMetrics && systemMetrics.memory_percent > 85) {
        newAlerts.push({
          id: `mem-${Date.now()}`,
          severity: 'critical',
          message: `System memory critically high (${systemMetrics.memory_percent.toFixed(1)}%)`,
          timestamp: new Date().toISOString(),
          acknowledged: false
        });
      }

      setAlerts((prev) => [...newAlerts, ...prev].slice(0, 50));
    };

    const interval = setInterval(checkAlerts, 5000);
    return () => clearInterval(interval);
  }, [gpuMetrics, systemMetrics]);

  const acknowledgeAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#94a3b8'
        }
      },
      title: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: '#334155'
        },
        ticks: {
          color: '#94a3b8'
        }
      },
      x: {
        grid: {
          color: '#334155'
        },
        ticks: {
          color: '#94a3b8',
          maxRotation: 0
        }
      }
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return '#ef4444';
      case 'warning': return '#f59e0b';
      case 'info': return '#3b82f6';
      default: return '#64748b';
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9', marginBottom: '10px' }}>
        Real-Time Monitoring
      </h1>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Live GPU metrics, system resources, and cluster health monitoring
      </p>

      {/* View Selector */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
        {[
          { key: 'gpu', label: 'GPU Metrics', icon: '🎮' },
          { key: 'system', label: 'System Metrics', icon: '💻' },
          { key: 'history', label: 'Historical Charts', icon: '📈' },
          { key: 'alerts', label: `Alerts (${alerts.filter(a => !a.acknowledged).length})`, icon: '🔔' }
        ].map((view) => (
          <button
            key={view.key}
            onClick={() => setSelectedView(view.key as any)}
            style={{
              padding: '10px 20px',
              background: selectedView === view.key ? '#3b82f6' : '#1e293b',
              color: selectedView === view.key ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
          >
            {view.icon} {view.label}
          </button>
        ))}
      </div>

      {/* GPU Metrics View */}
      {selectedView === 'gpu' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '20px' }}>
          {gpuMetrics.map((gpu) => (
            <div
              key={gpu.gpu_id}
              style={{
                background: '#1e293b',
                borderRadius: '12px',
                padding: '20px',
                border: '1px solid #334155'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{gpu.gpu_id}</h3>
                <span style={{
                  padding: '4px 12px',
                  background: gpu.utilization > 80 ? '#22c55e' : gpu.utilization > 40 ? '#f59e0b' : '#64748b',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#ffffff'
                }}>
                  {gpu.utilization.toFixed(1)}%
                </span>
              </div>

              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '15px' }}>{gpu.name}</p>

              {/* Utilization Bar */}
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Utilization</span>
                  <span style={{ fontSize: '12px', color: '#f1f5f9', fontWeight: 500 }}>{gpu.utilization.toFixed(1)}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${gpu.utilization}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, #3b82f6, #8b5cf6)`,
                      transition: 'width 0.5s ease'
                    }}
                  />
                </div>
              </div>

              {/* Memory Bar */}
              <div style={{ marginBottom: '15px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Memory</span>
                  <span style={{ fontSize: '12px', color: '#f1f5f9', fontWeight: 500 }}>
                    {gpu.memory_used.toFixed(1)} / {gpu.memory_total} GB
                  </span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(gpu.memory_used / gpu.memory_total) * 100}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, #06b6d4, #3b82f6)`,
                      transition: 'width 0.5s ease'
                    }}
                  />
                </div>
              </div>

              {/* Stats Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '15px' }}>
                <div>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Temperature</p>
                  <p style={{ fontSize: '16px', fontWeight: 600, color: gpu.temperature > 75 ? '#ef4444' : '#f1f5f9' }}>
                    {gpu.temperature.toFixed(1)}°C
                  </p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Power</p>
                  <p style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>
                    {gpu.power_draw.toFixed(0)}W
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* System Metrics View */}
      {selectedView === 'system' && systemMetrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
          {[
            { label: 'CPU Usage', value: systemMetrics.cpu_percent, unit: '%', icon: '🔥', color: '#ef4444' },
            { label: 'Memory Usage', value: systemMetrics.memory_percent, unit: '%', icon: '💾', color: '#8b5cf6' },
            { label: 'Disk Usage', value: systemMetrics.disk_usage, unit: '%', icon: '💿', color: '#06b6d4' },
            { label: 'Network In', value: systemMetrics.network_in, unit: ' MB/s', icon: '📥', color: '#22c55e' },
            { label: 'Network Out', value: systemMetrics.network_out, unit: ' MB/s', icon: '📤', color: '#f59e0b' }
          ].map((metric) => (
            <div
              key={metric.label}
              style={{
                background: '#1e293b',
                borderRadius: '12px',
                padding: '24px',
                border: '1px solid #334155'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '15px' }}>
                <span style={{ fontSize: '32px' }}>{metric.icon}</span>
                <div>
                  <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{metric.label}</p>
                  <p style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>
                    {metric.value.toFixed(1)}{metric.unit}
                  </p>
                </div>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${metric.unit === '%' ? metric.value : Math.min(100, (metric.value / 10) * 100)}%`,
                    height: '100%',
                    background: metric.color,
                    transition: 'width 0.5s ease'
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Historical Charts View */}
      {selectedView === 'history' && (
        <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            Performance Over Time
          </h3>
          <div style={{ height: '400px' }}>
            <Line data={historicalData} options={chartOptions} />
          </div>
        </div>
      )}

      {/* Alerts View */}
      {selectedView === 'alerts' && (
        <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
            System Alerts
          </h3>
          {alerts.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>No alerts at this time</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {alerts.slice(0, 20).map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '16px',
                    background: alert.acknowledged ? '#0f172a' : '#1e293b',
                    borderLeft: `4px solid ${getSeverityColor(alert.severity)}`,
                    borderRadius: '8px',
                    opacity: alert.acknowledged ? 0.6 : 1
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{
                        padding: '2px 8px',
                        background: getSeverityColor(alert.severity),
                        borderRadius: '4px',
                        fontSize: '10px',
                        color: '#ffffff',
                        textTransform: 'uppercase',
                        fontWeight: 600
                      }}>
                        {alert.severity}
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p style={{ fontSize: '14px', color: '#f1f5f9' }}>{alert.message}</p>
                  </div>
                  {!alert.acknowledged && (
                    <button
                      onClick={() => acknowledgeAlert(alert.id)}
                      style={{
                        padding: '6px 12px',
                        background: '#334155',
                        color: '#94a3b8',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '12px',
                        marginLeft: '16px'
                      }}
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
