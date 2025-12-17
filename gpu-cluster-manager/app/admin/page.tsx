'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/DashboardLayout';
import PermissionGuard from '@/components/PermissionGuard';
import { useAuth } from '@/lib/auth-context';

interface AdminAnalytics {
  total_users: number;
  total_nodes: number;
  total_jobs: number;
  active_users: number;
}

interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  status: string;
  gpu_quota: number;
  gpu_used: number;
}

interface Team {
  id: number;
  name: string;
  members: number;
  gpu_quota: number;
  gpu_used: number;
  cost_budget: number;
  cost_used: number;
}

export default function AdminPage() {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

  useEffect(() => {
    const fetchAdminData = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const [analyticsRes, usersRes, teamsRes] = await Promise.all([
          fetch(`${API_URL}/admin/analytics`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/admin/users`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/admin/teams`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (!analyticsRes.ok || !usersRes.ok || !teamsRes.ok) {
          throw new Error('Failed to fetch admin data');
        }

        const [analyticsData, usersData, teamsData] = await Promise.all([
          analyticsRes.json(),
          usersRes.json(),
          teamsRes.json(),
        ]);

        setAnalytics(analyticsData);
        setUsers(usersData);
        setTeams(teamsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, [token, API_URL]);

  if (loading) {
    return (
      <PermissionGuard dashboard="admin">
        <DashboardLayout dashboard="admin">
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
            Loading admin center...
          </div>
        </DashboardLayout>
      </PermissionGuard>
    );
  }

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case 'admin':
        return 'text-red-400 bg-red-400/10';
      case 'user':
        return 'text-blue-400 bg-blue-400/10';
      case 'researcher':
        return 'text-purple-400 bg-purple-400/10';
      default:
        return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <PermissionGuard dashboard="admin">
      <DashboardLayout dashboard="admin">
        <div style={{ padding: '30px', maxWidth: '1600px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '30px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px', paddingBottom: '10px', borderBottom: '2px solid #334155' }}>
              Admin Center
            </h2>
            <p style={{ fontSize: '14px', color: '#94a3b8' }}>
              Platform management and administration
            </p>
          </div>

          {error && (
            <div style={{ background: '#7f1d1d20', border: '1px solid #dc2626', borderRadius: '8px', padding: '16px 20px', color: '#fca5a5', marginBottom: '30px' }}>
              {error}
            </div>
          )}

          {/* Analytics */}
          {analytics && (
            <div style={{ marginBottom: '30px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#f1f5f9', marginBottom: '20px' }}>
                Platform Analytics
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    background: '#3b82f61a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    flexShrink: 0,
                  }}>
                    👥
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      TOTAL USERS
                    </div>
                    <div style={{ fontSize: '32px', fontWeight: 700, color: '#f1f5f9', lineHeight: 1 }}>
                      {analytics.total_users}
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    background: '#10b9811a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    flexShrink: 0,
                  }}>
                    🖥️
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      TOTAL NODES
                    </div>
                    <div style={{ fontSize: '32px', fontWeight: 700, color: '#f1f5f9', lineHeight: 1 }}>
                      {analytics.total_nodes}
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    background: '#8b5cf61a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    flexShrink: 0,
                  }}>
                    📊
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      TOTAL JOBS
                    </div>
                    <div style={{ fontSize: '32px', fontWeight: 700, color: '#f1f5f9', lineHeight: 1 }}>
                      {analytics.total_jobs}
                    </div>
                  </div>
                </div>

                <div style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  gap: '20px',
                  alignItems: 'center',
                }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '12px',
                    background: '#f973161a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    flexShrink: 0,
                  }}>
                    ✓
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                      ACTIVE USERS
                    </div>
                    <div style={{ fontSize: '32px', fontWeight: 700, color: '#f1f5f9', lineHeight: 1 }}>
                      {analytics.active_users}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Teams */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Teams</h2>
              <button className="bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors">
                + New Team
              </button>
            </div>
            <div className="space-y-3">
              {teams.map((team) => (
                <div
                  key={team.id}
                  className="bg-gray-900 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-white">{team.name}</h3>
                      <div className="grid grid-cols-4 gap-4 mt-3 text-sm">
                        <div>
                          <p className="text-gray-500">Members</p>
                          <p className="text-white font-medium">{team.members}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">GPU Usage</p>
                          <p className="text-white font-medium">
                            {team.gpu_used}/{team.gpu_quota}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Budget</p>
                          <p className="text-white font-medium">${team.cost_budget.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Cost Used</p>
                          <p className="text-white font-medium">${team.cost_used.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Users */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Users</h2>
              <button
                onClick={() => router.push('/admin/users')}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg transition-colors"
              >
                View All Users
              </button>
            </div>
            <div className="space-y-2">
              {users.slice(0, 5).map((user) => (
                <div
                  key={user.id}
                  className="bg-gray-900 rounded-lg p-4 border border-gray-700 hover:border-gray-600 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="text-white font-semibold">{user.full_name}</h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getRoleColor(user.role)}`}>
                          {user.role}
                        </span>
                        {user.status === 'active' && (
                          <span className="px-2 py-1 rounded text-xs font-medium text-green-400 bg-green-400/10">
                            active
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-6 mt-2 text-sm text-gray-400">
                        <span>{user.email}</span>
                        <span>GPU: {user.gpu_used}/{user.gpu_quota}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h2 className="text-xl font-bold text-white mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => router.push('/admin/users')}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                Manage Users
              </button>
              <button
                onClick={() => router.push('/admin/nodes')}
                className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                Manage Nodes
              </button>
              <button
                onClick={() => router.push('/admin/settings')}
                className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
              >
                Platform Settings
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PermissionGuard>
  );
}
