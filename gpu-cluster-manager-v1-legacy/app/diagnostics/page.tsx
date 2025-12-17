'use client';

import { useState, useEffect } from 'react';

interface HealthCheck {
  id: string;
  name: string;
  status: 'healthy' | 'warning' | 'critical' | 'unknown';
  message: string;
  last_check: string;
  response_time: number;
}

interface GPUDiagnostic {
  gpu_id: string;
  name: string;
  driver_version: string;
  cuda_version: string;
  pcie_bandwidth: string;
  ecc_errors: number;
  thermal_throttling: boolean;
  power_throttling: boolean;
  health_score: number;
}

interface StressTest {
  id: string;
  gpu_id: string;
  test_type: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  progress: number;
  duration: number;
  result?: string;
}

interface MaintenanceAlert {
  id: string;
  gpu_id: string;
  type: 'predictive' | 'scheduled' | 'immediate';
  severity: 'low' | 'medium' | 'high';
  message: string;
  recommended_action: string;
  predicted_failure_date?: string;
}

export default function DiagnosticsPage() {
  const [selectedTab, setSelectedTab] = useState<'health' | 'stress' | 'network' | 'maintenance'>('health');
  const [healthChecks, setHealthChecks] = useState<HealthCheck[]>([
    {
      id: '1',
      name: 'GPU Driver Status',
      status: 'healthy',
      message: 'All GPU drivers are up to date (v535.129.03)',
      last_check: new Date().toISOString(),
      response_time: 45
    },
    {
      id: '2',
      name: 'CUDA Runtime',
      status: 'healthy',
      message: 'CUDA 12.2 runtime operational',
      last_check: new Date().toISOString(),
      response_time: 32
    },
    {
      id: '3',
      name: 'PCIe Connection',
      status: 'warning',
      message: 'GPU-2 running at Gen3 x8 (expected Gen4 x16)',
      last_check: new Date().toISOString(),
      response_time: 28
    },
    {
      id: '4',
      name: 'Memory Health',
      status: 'healthy',
      message: 'No ECC errors detected across all GPUs',
      last_check: new Date().toISOString(),
      response_time: 67
    },
    {
      id: '5',
      name: 'Thermal Management',
      status: 'healthy',
      message: 'All GPUs within safe temperature range',
      last_check: new Date().toISOString(),
      response_time: 52
    },
    {
      id: '6',
      name: 'Power Supply',
      status: 'healthy',
      message: 'Power delivery stable, no throttling detected',
      last_check: new Date().toISOString(),
      response_time: 41
    }
  ]);

  const [gpuDiagnostics, setGpuDiagnostics] = useState<GPUDiagnostic[]>([
    {
      gpu_id: 'GPU-0',
      name: 'NVIDIA A100-SXM4-80GB',
      driver_version: '535.129.03',
      cuda_version: '12.2',
      pcie_bandwidth: 'Gen4 x16 (31.5 GB/s)',
      ecc_errors: 0,
      thermal_throttling: false,
      power_throttling: false,
      health_score: 98
    },
    {
      gpu_id: 'GPU-1',
      name: 'NVIDIA A100-SXM4-80GB',
      driver_version: '535.129.03',
      cuda_version: '12.2',
      pcie_bandwidth: 'Gen4 x16 (31.5 GB/s)',
      ecc_errors: 0,
      thermal_throttling: false,
      power_throttling: false,
      health_score: 100
    },
    {
      gpu_id: 'GPU-2',
      name: 'NVIDIA A100-SXM4-80GB',
      driver_version: '535.129.03',
      cuda_version: '12.2',
      pcie_bandwidth: 'Gen3 x8 (15.8 GB/s)',
      ecc_errors: 2,
      thermal_throttling: false,
      power_throttling: false,
      health_score: 85
    },
    {
      gpu_id: 'GPU-3',
      name: 'NVIDIA A100-SXM4-80GB',
      driver_version: '535.129.03',
      cuda_version: '12.2',
      pcie_bandwidth: 'Gen4 x16 (31.5 GB/s)',
      ecc_errors: 0,
      thermal_throttling: false,
      power_throttling: false,
      health_score: 97
    }
  ]);

  const [stressTests, setStressTests] = useState<StressTest[]>([
    {
      id: '1',
      gpu_id: 'GPU-0',
      test_type: 'Memory Bandwidth',
      status: 'completed',
      progress: 100,
      duration: 300,
      result: '1.95 TB/s (98% of theoretical max)'
    },
    {
      id: '2',
      gpu_id: 'GPU-1',
      test_type: 'Compute Performance',
      status: 'running',
      progress: 65,
      duration: 180
    }
  ]);

  const [maintenanceAlerts, setMaintenanceAlerts] = useState<MaintenanceAlert[]>([
    {
      id: '1',
      gpu_id: 'GPU-2',
      type: 'predictive',
      severity: 'medium',
      message: 'PCIe bandwidth degradation detected',
      recommended_action: 'Check PCIe slot connection and reseat GPU if necessary',
      predicted_failure_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: '2',
      gpu_id: 'GPU-2',
      type: 'immediate',
      severity: 'low',
      message: '2 ECC errors detected in the last 24 hours',
      recommended_action: 'Monitor ECC error rate. Replace if errors increase.',
    },
    {
      id: '3',
      gpu_id: 'ALL',
      type: 'scheduled',
      severity: 'low',
      message: 'Driver update available',
      recommended_action: 'Update to driver v545.23.08 for improved performance',
    }
  ]);

  const [networkDiagnostics, setNetworkDiagnostics] = useState([
    { name: 'Bandwidth', value: '95.2 Gbps', status: 'healthy', target: '100 Gbps', percentage: 95 },
    { name: 'Latency', value: '0.34 ms', status: 'healthy', target: '< 0.5 ms', percentage: 100 },
    { name: 'Packet Loss', value: '0.001%', status: 'healthy', target: '< 0.01%', percentage: 100 },
    { name: 'RDMA Performance', value: '98.7 Gbps', status: 'healthy', target: '100 Gbps', percentage: 98 },
    { name: 'NVLink Status', value: 'All Active', status: 'healthy', target: 'All Active', percentage: 100 },
    { name: 'IB Connections', value: '8/8 Active', status: 'healthy', target: '8/8', percentage: 100 }
  ]);

  const runHealthCheck = () => {
    setHealthChecks(prev => prev.map(check => ({
      ...check,
      last_check: new Date().toISOString(),
      response_time: Math.floor(Math.random() * 100) + 20
    })));
  };

  const startStressTest = (gpuId: string, testType: string) => {
    const newTest: StressTest = {
      id: Date.now().toString(),
      gpu_id: gpuId,
      test_type: testType,
      status: 'running',
      progress: 0,
      duration: 0
    };
    setStressTests(prev => [...prev, newTest]);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return '#22c55e';
      case 'warning': return '#f59e0b';
      case 'critical': return '#ef4444';
      default: return '#64748b';
    }
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 95) return '#22c55e';
    if (score >= 80) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>
          Health & Diagnostics
        </h1>
        <button
          onClick={runHealthCheck}
          style={{
            padding: '10px 20px',
            background: '#3b82f6',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          Run All Checks
        </button>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Automated health checks, GPU stress testing, network diagnostics, and predictive maintenance
      </p>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
        {[
          { key: 'health', label: 'Health Checks', icon: '💚' },
          { key: 'stress', label: 'Stress Testing', icon: '🔥' },
          { key: 'network', label: 'Network Diagnostics', icon: '🌐' },
          { key: 'maintenance', label: 'Predictive Maintenance', icon: '🔮' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedTab(tab.key as any)}
            style={{
              padding: '10px 20px',
              background: selectedTab === tab.key ? '#3b82f6' : '#1e293b',
              color: selectedTab === tab.key ? '#ffffff' : '#94a3b8',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Health Checks Tab */}
      {selectedTab === 'health' && (
        <div>
          {/* Overall Health Status */}
          <div style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '20px',
            border: '1px solid #334155'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>
                  Overall System Health
                </h3>
                <p style={{ fontSize: '14px', color: '#94a3b8' }}>
                  {healthChecks.filter(h => h.status === 'healthy').length} of {healthChecks.length} checks passing
                </p>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  background: `conic-gradient(#22c55e ${(healthChecks.filter(h => h.status === 'healthy').length / healthChecks.length) * 360}deg, #334155 0deg)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}>
                  <div style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '50%',
                    background: '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#f1f5f9'
                  }}>
                    {Math.round((healthChecks.filter(h => h.status === 'healthy').length / healthChecks.length) * 100)}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Health Check Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '16px' }}>
            {healthChecks.map((check) => (
              <div
                key={check.id}
                style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '20px',
                  border: '1px solid #334155',
                  borderLeft: `4px solid ${getStatusColor(check.status)}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{check.name}</h4>
                  <span style={{
                    padding: '4px 12px',
                    background: getStatusColor(check.status),
                    borderRadius: '12px',
                    fontSize: '11px',
                    color: '#ffffff',
                    textTransform: 'uppercase',
                    fontWeight: 600
                  }}>
                    {check.status}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '12px', lineHeight: 1.5 }}>
                  {check.message}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
                  <span>Last check: {new Date(check.last_check).toLocaleTimeString()}</span>
                  <span>Response: {check.response_time}ms</span>
                </div>
              </div>
            ))}
          </div>

          {/* GPU Diagnostics */}
          <div style={{ marginTop: '30px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>
              GPU Diagnostics
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '16px' }}>
              {gpuDiagnostics.map((gpu) => (
                <div
                  key={gpu.gpu_id}
                  style={{
                    background: '#1e293b',
                    borderRadius: '12px',
                    padding: '20px',
                    border: '1px solid #334155'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                      <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{gpu.gpu_id}</h4>
                      <p style={{ fontSize: '12px', color: '#64748b' }}>{gpu.name}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '24px', fontWeight: 600, color: getHealthScoreColor(gpu.health_score) }}>
                        {gpu.health_score}
                      </p>
                      <p style={{ fontSize: '11px', color: '#64748b' }}>Health Score</p>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
                    <div>
                      <p style={{ color: '#64748b', marginBottom: '4px' }}>Driver</p>
                      <p style={{ color: '#f1f5f9', fontWeight: 500 }}>{gpu.driver_version}</p>
                    </div>
                    <div>
                      <p style={{ color: '#64748b', marginBottom: '4px' }}>CUDA</p>
                      <p style={{ color: '#f1f5f9', fontWeight: 500 }}>{gpu.cuda_version}</p>
                    </div>
                    <div>
                      <p style={{ color: '#64748b', marginBottom: '4px' }}>PCIe Bandwidth</p>
                      <p style={{ color: gpu.pcie_bandwidth.includes('Gen3') ? '#f59e0b' : '#f1f5f9', fontWeight: 500 }}>
                        {gpu.pcie_bandwidth}
                      </p>
                    </div>
                    <div>
                      <p style={{ color: '#64748b', marginBottom: '4px' }}>ECC Errors</p>
                      <p style={{ color: gpu.ecc_errors > 0 ? '#ef4444' : '#22c55e', fontWeight: 500 }}>
                        {gpu.ecc_errors}
                      </p>
                    </div>
                  </div>
                  {(gpu.thermal_throttling || gpu.power_throttling) && (
                    <div style={{ marginTop: '12px', padding: '8px', background: '#0f172a', borderRadius: '6px' }}>
                      <p style={{ fontSize: '12px', color: '#f59e0b' }}>
                        ⚠️ {gpu.thermal_throttling ? 'Thermal throttling detected' : 'Power throttling detected'}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stress Testing Tab */}
      {selectedTab === 'stress' && (
        <div>
          <div style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '20px',
            border: '1px solid #334155'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>
              Start New Stress Test
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              {['Memory Bandwidth', 'Compute Performance', 'Thermal Stability', 'Power Efficiency'].map((testType) => (
                <button
                  key={testType}
                  onClick={() => startStressTest('GPU-0', testType)}
                  style={{
                    padding: '12px',
                    background: '#0f172a',
                    color: '#94a3b8',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: 500
                  }}
                >
                  {testType}
                </button>
              ))}
            </div>
          </div>

          {/* Active Tests */}
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>
            Test Results
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {stressTests.map((test) => (
              <div
                key={test.id}
                style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '20px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{test.gpu_id} - {test.test_type}</h4>
                    <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                      Duration: {Math.floor(test.duration / 60)}m {test.duration % 60}s
                    </p>
                  </div>
                  <span style={{
                    padding: '6px 16px',
                    background: test.status === 'completed' ? '#22c55e' : test.status === 'running' ? '#3b82f6' : '#64748b',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#ffffff',
                    textTransform: 'uppercase',
                    fontWeight: 600
                  }}>
                    {test.status}
                  </span>
                </div>
                {test.status === 'running' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', color: '#94a3b8' }}>Progress</span>
                      <span style={{ fontSize: '12px', color: '#f1f5f9', fontWeight: 500 }}>{test.progress}%</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{
                        width: `${test.progress}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                        transition: 'width 0.5s ease'
                      }} />
                    </div>
                  </div>
                )}
                {test.result && (
                  <div style={{ marginTop: '12px', padding: '12px', background: '#0f172a', borderRadius: '6px' }}>
                    <p style={{ fontSize: '13px', color: '#22c55e' }}>✓ {test.result}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Network Diagnostics Tab */}
      {selectedTab === 'network' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
            {networkDiagnostics.map((metric, idx) => (
              <div
                key={idx}
                style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '24px',
                  border: '1px solid #334155'
                }}
              >
                <h4 style={{ fontSize: '14px', color: '#64748b', marginBottom: '12px' }}>{metric.name}</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
                  <p style={{ fontSize: '28px', fontWeight: 600, color: '#f1f5f9' }}>{metric.value}</p>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>Target: {metric.target}</p>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${metric.percentage}%`,
                    height: '100%',
                    background: metric.percentage >= 95 ? '#22c55e' : metric.percentage >= 80 ? '#f59e0b' : '#ef4444',
                    transition: 'width 0.5s ease'
                  }} />
                </div>
                <p style={{ fontSize: '12px', color: '#22c55e', marginTop: '8px' }}>✓ {metric.status}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Predictive Maintenance Tab */}
      {selectedTab === 'maintenance' && (
        <div>
          <div style={{
            background: '#1e293b',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '20px',
            border: '1px solid #334155'
          }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '8px' }}>
              AI-Powered Predictive Maintenance
            </h3>
            <p style={{ fontSize: '14px', color: '#94a3b8' }}>
              {maintenanceAlerts.length} maintenance recommendations based on historical data and ML models
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {maintenanceAlerts.map((alert) => (
              <div
                key={alert.id}
                style={{
                  background: '#1e293b',
                  borderRadius: '12px',
                  padding: '24px',
                  border: '1px solid #334155',
                  borderLeft: `4px solid ${alert.severity === 'high' ? '#ef4444' : alert.severity === 'medium' ? '#f59e0b' : '#3b82f6'}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '8px' }}>
                      <h4 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{alert.gpu_id}</h4>
                      <span style={{
                        padding: '4px 10px',
                        background: alert.type === 'immediate' ? '#ef4444' : alert.type === 'predictive' ? '#f59e0b' : '#3b82f6',
                        borderRadius: '12px',
                        fontSize: '11px',
                        color: '#ffffff',
                        textTransform: 'uppercase',
                        fontWeight: 600
                      }}>
                        {alert.type}
                      </span>
                      <span style={{
                        padding: '4px 10px',
                        background: '#334155',
                        borderRadius: '12px',
                        fontSize: '11px',
                        color: '#94a3b8',
                        textTransform: 'uppercase'
                      }}>
                        {alert.severity}
                      </span>
                    </div>
                    <p style={{ fontSize: '14px', color: '#f1f5f9', marginBottom: '8px' }}>{alert.message}</p>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>
                      Recommended: {alert.recommended_action}
                    </p>
                    {alert.predicted_failure_date && (
                      <p style={{ fontSize: '12px', color: '#f59e0b', marginTop: '8px' }}>
                        ⚠️ Predicted maintenance needed by {new Date(alert.predicted_failure_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
