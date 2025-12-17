'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface Dashboard {
  id: string;
  name: string;
  icon: string;
  description: string;
  path: string;
  color: string;
  bgColor: string;
  permission: 'can_access_monitoring' | 'can_access_training' | 'can_access_inference' | 'can_access_rlhf' | 'can_access_admin';
}

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  const dashboards: Dashboard[] = [
    {
      id: 'monitoring',
      name: 'Monitoring',
      icon: '📊',
      description: 'Real-time GPU cluster monitoring and performance analytics',
      path: '/monitoring',
      color: 'blue',
      bgColor: 'from-blue-500 to-blue-600',
      permission: 'can_access_monitoring',
    },
    {
      id: 'training',
      name: 'Training',
      icon: '🏋️',
      description: 'Distributed training job management with advanced scheduling',
      path: '/training',
      color: 'green',
      bgColor: 'from-green-500 to-green-600',
      permission: 'can_access_training',
    },
    {
      id: 'inference',
      name: 'Inference',
      icon: '🚀',
      description: 'Model serving and inference management (Coming Soon)',
      path: '/inference',
      color: 'purple',
      bgColor: 'from-purple-500 to-purple-600',
      permission: 'can_access_inference',
    },
    {
      id: 'rlhf',
      name: 'RLHF Studio',
      icon: '🧪',
      description: 'Reinforcement Learning from Human Feedback orchestration (Coming Soon)',
      path: '/rlhf',
      color: 'orange',
      bgColor: 'from-orange-500 to-orange-600',
      permission: 'can_access_rlhf',
    },
    {
      id: 'admin',
      name: 'Admin Center',
      icon: '⚙️',
      description: 'Platform administration and user management',
      path: '/admin',
      color: 'red',
      bgColor: 'from-red-500 to-red-600',
      permission: 'can_access_admin',
    },
  ];

  // Filter dashboards based on user permissions
  const accessibleDashboards = user
    ? dashboards.filter((dashboard) => user[dashboard.permission])
    : [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                GPU Cluster Manager
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Multi-dashboard platform for GPU workload management
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <button
                onClick={() => {
                  localStorage.clear();
                  router.push('/login');
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Select a Dashboard
          </h2>
          <p className="text-gray-600">
            Choose from your accessible dashboards below
          </p>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accessibleDashboards.map((dashboard) => (
            <Link
              key={dashboard.id}
              href={dashboard.path}
              className="group"
            >
              <div className="relative overflow-hidden rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 bg-white border border-gray-200">
                {/* Gradient Header */}
                <div className={`bg-gradient-to-r ${dashboard.bgColor} p-6 text-white`}>
                  <div className="flex items-center justify-between">
                    <div className="text-5xl">{dashboard.icon}</div>
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold mt-4">{dashboard.name}</h3>
                </div>

                {/* Content */}
                <div className="p-6">
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {dashboard.description}
                  </p>
                  <div className="mt-4 flex items-center text-sm font-medium text-gray-900">
                    Open Dashboard
                    <svg
                      className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* No Access Message */}
        {accessibleDashboards.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔒</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              No Dashboards Available
            </h3>
            <p className="text-gray-600">
              You don't have access to any dashboards yet. Please contact your
              administrator.
            </p>
          </div>
        )}

        {/* Stats Section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="text-3xl mr-4">🎯</div>
              <div>
                <p className="text-sm text-gray-600">Your Role</p>
                <p className="text-xl font-semibold text-gray-900 capitalize">
                  {user.role}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="text-3xl mr-4">📱</div>
              <div>
                <p className="text-sm text-gray-600">Available Dashboards</p>
                <p className="text-xl font-semibold text-gray-900">
                  {accessibleDashboards.length} of {dashboards.length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
            <div className="flex items-center">
              <div className="text-3xl mr-4">✨</div>
              <div>
                <p className="text-sm text-gray-600">Platform Version</p>
                <p className="text-xl font-semibold text-gray-900">v2.0.0</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mt-12 border-t border-gray-200">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <p>© 2025 GPU Cluster Manager. All rights reserved.</p>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-gray-900">
              Documentation
            </a>
            <a href="#" className="hover:text-gray-900">
              Support
            </a>
            <a href="#" className="hover:text-gray-900">
              API
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
