'use client';

import { useState } from 'react';

interface Provider {
  id: string;
  name: string;
  type: 'aws' | 'gcp' | 'azure' | 'lambda';
  status: 'active' | 'inactive';
  region: string;
  available_gpus: number;
  cost_per_hour: number;
}

interface ScalingPolicy {
  id: string;
  name: string;
  enabled: boolean;
  min_gpus: number;
  max_gpus: number;
  target_utilization: number;
  scale_up_threshold: number;
  scale_down_threshold: number;
  cooldown_minutes: number;
}

export default function AutoscalePage() {
  const [selectedTab, setSelectedTab] = useState<'overview' | 'providers' | 'policies' | 'history'>('overview');
  const [autoscalingEnabled, setAutoscalingEnabled] = useState(true);

  const [providers, setProviders] = useState<Provider[]>([
    { id: '1', name: 'AWS US-East', type: 'aws', status: 'active', region: 'us-east-1', available_gpus: 64, cost_per_hour: 3.06 },
    { id: '2', name: 'GCP US-Central', type: 'gcp', status: 'active', region: 'us-central1', available_gpus: 48, cost_per_hour: 2.95 },
    { id: '3', name: 'Azure East-US', type: 'azure', status: 'active', region: 'eastus', available_gpus: 32, cost_per_hour: 3.18 },
    { id: '4', name: 'Lambda Cloud', type: 'lambda', status: 'inactive', region: 'us-west', available_gpus: 24, cost_per_hour: 1.29 }
  ]);

  const [policies, setPolicies] = useState<ScalingPolicy[]>([
    { id: '1', name: 'Production Workloads', enabled: true, min_gpus: 8, max_gpus: 64, target_utilization: 75, scale_up_threshold: 85, scale_down_threshold: 40, cooldown_minutes: 10 },
    { id: '2', name: 'Development/Testing', enabled: true, min_gpus: 2, max_gpus: 16, target_utilization: 60, scale_up_threshold: 75, scale_down_threshold: 30, cooldown_minutes: 5 },
    { id: '3', name: 'ML Training Burst', enabled: false, min_gpus: 16, max_gpus: 128, target_utilization: 80, scale_up_threshold: 90, scale_down_threshold: 50, cooldown_minutes: 15 }
  ]);

  const scalingHistory = [
    { time: '10 min ago', action: 'Scale Up', from: 12, to: 16, reason: 'GPU utilization > 85%', provider: 'AWS US-East' },
    { time: '45 min ago', action: 'Scale Down', from: 20, to: 16, reason: 'GPU utilization < 40% for 15min', provider: 'GCP US-Central' },
    { time: '2 hours ago', action: 'Scale Up', from: 16, to: 20, reason: 'Queue depth > 10 jobs', provider: 'AWS US-East' },
    { time: '4 hours ago', action: 'Scale Down', from: 24, to: 16, reason: 'Off-peak hours auto-scale', provider: 'Azure East-US' }
  ];

  const getProviderIcon = (type: string) => {
    switch (type) {
      case 'aws': return '☁️';
      case 'gcp': return '🌐';
      case 'azure': return '🔷';
      case 'lambda': return '⚡';
      default: return '🖥';
    }
  };

  const getProviderColor = (type: string) => {
    switch (type) {
      case 'aws': return '#FF9900';
      case 'gcp': return '#4285F4';
      case 'azure': return '#0078D4';
      case 'lambda': return '#8B5CF6';
      default: return '#64748b';
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>Auto-scaling & Providers</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontSize: '14px', color: '#94a3b8' }}>Auto-scaling</span>
          <button
            onClick={() => setAutoscalingEnabled(!autoscalingEnabled)}
            style={{
              padding: '8px 16px',
              background: autoscalingEnabled ? '#22c55e' : '#64748b',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500
            }}
          >
            {autoscalingEnabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Automatic cluster scaling, multi-cloud provider management, and intelligent scaling policies
      </p>

      {/* Stats Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '30px' }}>
        {[
          { label: 'Active Providers', value: providers.filter(p => p.status === 'active').length, icon: '🌐', color: '#3b82f6' },
          { label: 'Available GPUs', value: providers.reduce((s, p) => s + p.available_gpus, 0), icon: '🎮', color: '#22c55e' },
          { label: 'Active Policies', value: policies.filter(p => p.enabled).length, icon: '📊', color: '#8b5cf6' },
          { label: 'Scaling Events (24h)', value: scalingHistory.length, icon: '⚡', color: '#f59e0b' }
        ].map((stat, idx) => (
          <div key={idx} style={{ background: '#1e293b', borderRadius: '12px', padding: '20px', border: '1px solid #334155' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <span style={{ fontSize: '24px' }}>{stat.icon}</span>
              <p style={{ fontSize: '12px', color: '#64748b' }}>{stat.label}</p>
            </div>
            <p style={{ fontSize: '28px', fontWeight: 600, color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Tab Navigation */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '30px', flexWrap: 'wrap' }}>
        {[
          { key: 'overview', label: 'Overview', icon: '📊' },
          { key: 'providers', label: 'Cloud Providers', icon: '☁️' },
          { key: 'policies', label: 'Scaling Policies', icon: '⚙️' },
          { key: 'history', label: 'Scaling History', icon: '📋' }
        ].map((tab) => (
          <button key={tab.key} onClick={() => setSelectedTab(tab.key as any)} style={{ padding: '10px 20px', background: selectedTab === tab.key ? '#3b82f6' : '#1e293b', color: selectedTab === tab.key ? '#ffffff' : '#94a3b8', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {selectedTab === 'overview' && (
        <div>
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>Current Scaling Status</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              <div>
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Active GPUs</p>
                <p style={{ fontSize: '32px', fontWeight: 600, color: '#22c55e', marginBottom: '4px' }}>28</p>
                <p style={{ fontSize: '12px', color: '#94a3b8' }}>Target: 24-32 GPUs</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Current Utilization</p>
                <p style={{ fontSize: '32px', fontWeight: 600, color: '#3b82f6', marginBottom: '4px' }}>72%</p>
                <p style={{ fontSize: '12px', color: '#94a3b8' }}>Target: 75% utilization</p>
              </div>
            </div>
          </div>

          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>Cost Optimization</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              {[
                { label: 'Current Hourly Cost', value: '$85.68', trend: '↓ 12%', positive: true },
                { label: 'Estimated Monthly', value: '$61,690', trend: '↓ 8%', positive: true },
                { label: 'Savings (Auto-scale)', value: '$5,240/mo', trend: '+15%', positive: true },
                { label: 'Efficiency Score', value: '87%', trend: '↑ 5%', positive: true }
              ].map((metric, idx) => (
                <div key={idx} style={{ padding: '16px', background: '#0f172a', borderRadius: '8px' }}>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px' }}>{metric.label}</p>
                  <p style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>{metric.value}</p>
                  <p style={{ fontSize: '12px', color: metric.positive ? '#22c55e' : '#ef4444' }}>{metric.trend} vs last week</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Providers Tab */}
      {selectedTab === 'providers' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px' }}>
          {providers.map((provider) => (
            <div key={provider.id} style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', borderLeft: `4px solid ${getProviderColor(provider.type)}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '24px' }}>{getProviderIcon(provider.type)}</span>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9' }}>{provider.name}</h3>
                  </div>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>{provider.region}</p>
                </div>
                <span style={{ padding: '4px 12px', background: provider.status === 'active' ? '#22c55e' : '#64748b', borderRadius: '12px', fontSize: '11px', color: '#ffffff', fontWeight: 600, textTransform: 'uppercase' }}>
                  {provider.status}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Available GPUs</p>
                  <p style={{ fontSize: '20px', fontWeight: 600, color: '#f1f5f9' }}>{provider.available_gpus}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>Cost per GPU/hr</p>
                  <p style={{ fontSize: '20px', fontWeight: 600, color: '#f1f5f9' }}>${provider.cost_per_hour}</p>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button style={{ flex: 1, padding: '8px', background: '#334155', color: '#94a3b8', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 500 }}>
                  Configure
                </button>
                <button style={{ flex: 1, padding: '8px', background: provider.status === 'active' ? '#ef4444' : '#22c55e', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 500 }}>
                  {provider.status === 'active' ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '2px dashed #334155', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '250px', cursor: 'pointer' }}>
            <span style={{ fontSize: '48px', marginBottom: '12px' }}>+</span>
            <p style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>Add Provider</p>
            <p style={{ fontSize: '12px', color: '#64748b' }}>Connect new cloud provider</p>
          </div>
        </div>
      )}

      {/* Policies Tab */}
      {selectedTab === 'policies' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {policies.map((policy) => (
            <div key={policy.id} style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>{policy.name}</h3>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>Min: {policy.min_gpus} GPUs | Max: {policy.max_gpus} GPUs</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button style={{ padding: '6px 12px', background: policy.enabled ? '#22c55e' : '#64748b', color: '#ffffff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 500 }}>
                    {policy.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button style={{ padding: '6px 12px', background: '#334155', color: '#94a3b8', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>
                    Edit
                  </button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                {[
                  { label: 'Target Utilization', value: `${policy.target_utilization}%` },
                  { label: 'Scale Up At', value: `${policy.scale_up_threshold}%` },
                  { label: 'Scale Down At', value: `${policy.scale_down_threshold}%` },
                  { label: 'Cooldown Period', value: `${policy.cooldown_minutes}min` }
                ].map((item, idx) => (
                  <div key={idx} style={{ padding: '12px', background: '#0f172a', borderRadius: '8px' }}>
                    <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>{item.label}</p>
                    <p style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9' }}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button style={{ padding: '16px', background: '#1e293b', border: '2px dashed #334155', borderRadius: '12px', color: '#3b82f6', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
            + Create New Policy
          </button>
        </div>
      )}

      {/* History Tab */}
      {selectedTab === 'history' && (
        <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>Recent Scaling Events</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {scalingHistory.map((event, idx) => (
              <div key={idx} style={{ padding: '16px', background: '#0f172a', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                    <span style={{ padding: '4px 12px', background: event.action === 'Scale Up' ? '#22c55e' : '#3b82f6', borderRadius: '12px', fontSize: '11px', color: '#ffffff', fontWeight: 600 }}>
                      {event.action}
                    </span>
                    <p style={{ fontSize: '14px', fontWeight: 500, color: '#f1f5f9' }}>
                      {event.from} → {event.to} GPUs
                    </p>
                  </div>
                  <p style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '2px' }}>{event.reason}</p>
                  <p style={{ fontSize: '11px', color: '#64748b' }}>{event.provider} • {event.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
