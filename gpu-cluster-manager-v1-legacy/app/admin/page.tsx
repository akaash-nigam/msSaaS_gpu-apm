'use client';

import { useState } from 'react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'viewer';
  team: string;
  status: 'active' | 'inactive';
  gpu_quota: number;
  gpu_used: number;
  last_login: string;
  created_at: string;
}

interface Team {
  id: string;
  name: string;
  members: number;
  gpu_quota: number;
  gpu_used: number;
  cost_budget: number;
  cost_used: number;
}

export default function AdminPage() {
  const [selectedTab, setSelectedTab] = useState<'users' | 'teams' | 'quotas' | 'activity'>('users');
  const [users, setUsers] = useState<User[]>([
    { id: '1', name: 'Alice Johnson', email: 'alice@company.com', role: 'admin', team: 'ML Research', status: 'active', gpu_quota: 16, gpu_used: 12, last_login: '2 hours ago', created_at: '2024-01-15' },
    { id: '2', name: 'Bob Smith', email: 'bob@company.com', role: 'user', team: 'ML Research', status: 'active', gpu_quota: 8, gpu_used: 8, last_login: '5 minutes ago', created_at: '2024-02-10' },
    { id: '3', name: 'Charlie Davis', email: 'charlie@company.com', role: 'user', team: 'Data Engineering', status: 'active', gpu_quota: 4, gpu_used: 2, last_login: '1 day ago', created_at: '2024-03-05' },
    { id: '4', name: 'Diana Chen', email: 'diana@company.com', role: 'viewer', team: 'Product', status: 'active', gpu_quota: 0, gpu_used: 0, last_login: '3 days ago', created_at: '2024-03-20' },
    { id: '5', name: 'Eve Martinez', email: 'eve@company.com', role: 'user', team: 'NLP Team', status: 'inactive', gpu_quota: 8, gpu_used: 0, last_login: '2 weeks ago', created_at: '2023-11-12' }
  ]);

  const [teams, setTeams] = useState<Team[]>([
    { id: '1', name: 'ML Research', members: 8, gpu_quota: 32, gpu_used: 28, cost_budget: 50000, cost_used: 42300 },
    { id: '2', name: 'Data Engineering', members: 5, gpu_quota: 16, gpu_used: 10, cost_budget: 25000, cost_used: 15600 },
    { id: '3', name: 'NLP Team', members: 6, gpu_quota: 24, gpu_used: 18, cost_budget: 40000, cost_used: 30200 },
    { id: '4', name: 'Computer Vision', members: 4, gpu_quota: 16, gpu_used: 14, cost_budget: 30000, cost_used: 26100 }
  ]);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return '#ef4444';
      case 'user': return '#3b82f6';
      case 'viewer': return '#64748b';
      default: return '#94a3b8';
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin': return '👑';
      case 'user': return '👤';
      case 'viewer': return '👁';
      default: return '●';
    }
  };

  return (
    <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>Admin & User Management</h1>
        <button style={{ padding: '10px 20px', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
          + Add User
        </button>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '14px', marginBottom: '30px' }}>
        Manage users, teams, organizations, permissions, and resource quotas
      </p>

      {/* Overview Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '30px' }}>
        {[
          { label: 'Total Users', value: users.length, icon: '👥', color: '#3b82f6' },
          { label: 'Active Users', value: users.filter(u => u.status === 'active').length, icon: '✓', color: '#22c55e' },
          { label: 'Total Teams', value: teams.length, icon: '🏢', color: '#8b5cf6' },
          { label: 'GPU Utilization', value: `${Math.round((users.reduce((s, u) => s + u.gpu_used, 0) / users.reduce((s, u) => s + u.gpu_quota, 0)) * 100)}%`, icon: '🎮', color: '#f59e0b' }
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
          { key: 'users', label: 'Users', icon: '👥' },
          { key: 'teams', label: 'Teams', icon: '🏢' },
          { key: 'quotas', label: 'Resource Quotas', icon: '📊' },
          { key: 'activity', label: 'Activity Log', icon: '📋' }
        ].map((tab) => (
          <button key={tab.key} onClick={() => setSelectedTab(tab.key as any)} style={{ padding: '10px 20px', background: selectedTab === tab.key ? '#3b82f6' : '#1e293b', color: selectedTab === tab.key ? '#ffffff' : '#94a3b8', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {selectedTab === 'users' && (
        <div style={{ background: '#1e293b', borderRadius: '12px', border: '1px solid #334155', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#0f172a', borderBottom: '1px solid #334155' }}>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>User</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Role</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Team</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>GPU Usage</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Last Login</th>
                  <th style={{ padding: '16px', textAlign: 'right', fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} style={{ borderBottom: '1px solid #334155' }}>
                    <td style={{ padding: '16px' }}>
                      <div>
                        <p style={{ fontSize: '14px', fontWeight: 500, color: '#f1f5f9', marginBottom: '2px' }}>{user.name}</p>
                        <p style={{ fontSize: '12px', color: '#64748b' }}>{user.email}</p>
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{ padding: '4px 12px', background: getRoleColor(user.role), borderRadius: '12px', fontSize: '11px', color: '#ffffff', fontWeight: 600, textTransform: 'uppercase' }}>
                        {getRoleBadge(user.role)} {user.role}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontSize: '14px', color: '#f1f5f9' }}>{user.team}</td>
                    <td style={{ padding: '16px' }}>
                      <div style={{ marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: user.gpu_used >= user.gpu_quota ? '#ef4444' : '#f1f5f9' }}>
                          {user.gpu_used} / {user.gpu_quota} GPUs
                        </span>
                      </div>
                      <div style={{ width: '100px', height: '6px', background: '#0f172a', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ width: `${(user.gpu_used / user.gpu_quota) * 100}%`, height: '100%', background: user.gpu_used >= user.gpu_quota ? '#ef4444' : '#3b82f6' }} />
                      </div>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span style={{ padding: '4px 12px', background: user.status === 'active' ? '#22c55e' : '#64748b', borderRadius: '12px', fontSize: '11px', color: '#ffffff', fontWeight: 600 }}>
                        {user.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontSize: '13px', color: '#94a3b8' }}>{user.last_login}</td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <button style={{ padding: '6px 12px', background: '#334155', color: '#94a3b8', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', marginRight: '8px' }}>Edit</button>
                      <button style={{ padding: '6px 12px', background: '#0f172a', color: '#ef4444', border: '1px solid #334155', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Teams Tab */}
      {selectedTab === 'teams' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '20px' }}>
          {teams.map((team) => (
            <div key={team.id} style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '4px' }}>{team.name}</h3>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>{team.members} members</p>
                </div>
                <button style={{ padding: '6px 12px', background: '#334155', color: '#94a3b8', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Manage</button>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>GPU Quota</span>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#f1f5f9' }}>{team.gpu_used} / {team.gpu_quota} GPUs</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${(team.gpu_used / team.gpu_quota) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' }} />
                </div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Cost Budget</span>
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#f1f5f9' }}>${team.cost_used.toLocaleString()} / ${team.cost_budget.toLocaleString()}</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#0f172a', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${(team.cost_used / team.cost_budget) * 100}%`, height: '100%', background: team.cost_used / team.cost_budget > 0.9 ? '#ef4444' : 'linear-gradient(90deg, #22c55e, #06b6d4)' }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resource Quotas Tab */}
      {selectedTab === 'quotas' && (
        <div>
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>Global Resource Limits</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              {[
                { label: 'Max GPUs per User', value: '16', icon: '🎮' },
                { label: 'Max GPUs per Team', value: '64', icon: '🏢' },
                { label: 'Max Job Duration', value: '72 hours', icon: '⏱' },
                { label: 'Max Concurrent Jobs', value: '50', icon: '▶️' }
              ].map((quota, idx) => (
                <div key={idx} style={{ padding: '20px', background: '#0f172a', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <span style={{ fontSize: '24px' }}>{quota.icon}</span>
                    <p style={{ fontSize: '12px', color: '#64748b' }}>{quota.label}</p>
                  </div>
                  <p style={{ fontSize: '24px', fontWeight: 600, color: '#f1f5f9' }}>{quota.value}</p>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '16px' }}>User Quota Overrides</h3>
            <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '16px' }}>Set custom quotas for specific users beyond global limits</p>
            <button style={{ padding: '10px 20px', background: '#3b82f6', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              + Add Override
            </button>
          </div>
        </div>
      )}

      {/* Activity Log Tab */}
      {selectedTab === 'activity' && (
        <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>Recent Activity</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { user: 'Alice Johnson', action: 'Updated GPU quota for Bob Smith', time: '5 minutes ago', type: 'quota' },
              { user: 'System', action: 'Automatically scaled down idle resources', time: '15 minutes ago', type: 'system' },
              { user: 'Bob Smith', action: 'Created new team "Deep Learning"', time: '2 hours ago', type: 'team' },
              { user: 'Charlie Davis', action: 'Added 3 new users to Data Engineering team', time: '5 hours ago', type: 'user' },
              { user: 'Alice Johnson', action: 'Modified global GPU quota limits', time: '1 day ago', type: 'quota' }
            ].map((activity, idx) => (
              <div key={idx} style={{ padding: '16px', background: '#0f172a', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: '14px', color: '#f1f5f9', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600 }}>{activity.user}</span> {activity.action}
                  </p>
                  <p style={{ fontSize: '12px', color: '#64748b' }}>{activity.time}</p>
                </div>
                <span style={{ padding: '4px 12px', background: '#334155', borderRadius: '12px', fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase' }}>
                  {activity.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
