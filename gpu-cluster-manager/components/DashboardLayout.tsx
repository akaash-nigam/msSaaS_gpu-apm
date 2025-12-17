'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface DashboardLayoutProps {
  children: ReactNode;
  dashboard: 'monitoring' | 'training' | 'inference' | 'rlhf' | 'admin';
}

export default function DashboardLayout({ children, dashboard }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  // Dashboard configurations
  const dashboardConfig = {
    monitoring: {
      name: 'Monitoring',
      icon: '📊',
      color: 'blue',
      routes: [
        { path: '/monitoring', label: 'Overview' },
        { path: '/monitoring/nodes', label: 'Nodes' },
        { path: '/monitoring/metrics', label: 'Metrics' },
        { path: '/monitoring/analytics', label: 'Analytics' },
      ],
    },
    training: {
      name: 'Training',
      icon: '🏋️',
      color: 'green',
      routes: [
        { path: '/training', label: 'Overview' },
        { path: '/training/jobs', label: 'Jobs' },
        { path: '/training/queue', label: 'Queue' },
        { path: '/training/templates', label: 'Templates' },
        { path: '/training/analytics', label: 'Analytics' },
      ],
    },
    inference: {
      name: 'Inference',
      icon: '🚀',
      color: 'purple',
      routes: [
        { path: '/inference', label: 'Overview' },
        { path: '/inference/deployments', label: 'Deployments' },
        { path: '/inference/models', label: 'Models' },
        { path: '/inference/endpoints', label: 'Endpoints' },
        { path: '/inference/analytics', label: 'Analytics' },
      ],
    },
    rlhf: {
      name: 'RLHF',
      icon: '🧪',
      color: 'orange',
      routes: [
        { path: '/rlhf', label: 'Overview' },
        { path: '/rlhf/runs', label: 'Runs' },
        { path: '/rlhf/feedback', label: 'Feedback' },
        { path: '/rlhf/models', label: 'Models' },
        { path: '/rlhf/analytics', label: 'Analytics' },
      ],
    },
    admin: {
      name: 'Admin',
      icon: '⚙️',
      color: 'red',
      routes: [
        { path: '/admin', label: 'Overview' },
        { path: '/admin/users', label: 'Users' },
        { path: '/admin/teams', label: 'Teams' },
        { path: '/admin/nodes', label: 'Nodes' },
        { path: '/admin/quotas', label: 'Quotas' },
        { path: '/admin/analytics', label: 'Analytics' },
      ],
    },
  };

  const config = dashboardConfig[dashboard];

  // Color mappings
  const colorClasses = {
    blue: {
      bg: 'bg-blue-600',
      hover: 'hover:bg-blue-700',
      text: 'text-blue-600',
      bgLight: 'bg-blue-50',
    },
    green: {
      bg: 'bg-green-600',
      hover: 'hover:bg-green-700',
      text: 'text-green-600',
      bgLight: 'bg-green-50',
    },
    purple: {
      bg: 'bg-purple-600',
      hover: 'hover:bg-purple-700',
      text: 'text-purple-600',
      bgLight: 'bg-purple-50',
    },
    orange: {
      bg: 'bg-orange-600',
      hover: 'hover:bg-orange-700',
      text: 'text-orange-600',
      bgLight: 'bg-orange-50',
    },
    red: {
      bg: 'bg-red-600',
      hover: 'hover:bg-red-700',
      text: 'text-red-600',
      bgLight: 'bg-red-50',
    },
  };

  const colors = colorClasses[config.color];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <nav className={`${colors.bg} text-white shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left: Dashboard Title */}
            <div className="flex items-center space-x-4">
              <Link
                href="/"
                className="text-2xl font-bold hover:opacity-80 transition-opacity"
              >
                GPU Cluster Manager
              </Link>
              <span className="text-white/60">|</span>
              <div className="flex items-center space-x-2">
                <span className="text-2xl">{config.icon}</span>
                <span className="text-xl font-semibold">{config.name}</span>
              </div>
            </div>

            {/* Right: User Menu */}
            <div className="flex items-center space-x-4">
              <span className="text-sm text-white/80">
                {user?.email || 'Guest'}
              </span>
              <Link
                href="/"
                className="text-sm text-white hover:text-white/80 transition-colors"
              >
                Dashboards
              </Link>
              <button
                onClick={logout}
                className="text-sm text-white hover:text-white/80 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Sub-navigation */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 h-12">
            {config.routes.map((route) => {
              const isActive = pathname === route.path ||
                              (pathname.startsWith(route.path) && route.path !== `/${dashboard}`);

              return (
                <Link
                  key={route.path}
                  href={route.path}
                  className={`
                    inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium
                    transition-colors
                    ${isActive
                      ? `border-${config.color}-600 ${colors.text}`
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                  style={isActive ? { borderColor: `var(--color-${config.color}-600)` } : {}}
                >
                  {route.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center text-sm text-gray-500">
            <p>© 2025 GPU Cluster Manager v2.0</p>
            <div className="flex space-x-4">
              <Link href="/" className="hover:text-gray-700">
                All Dashboards
              </Link>
              <a href="https://github.com" className="hover:text-gray-700">
                Documentation
              </a>
              <a href="https://github.com" className="hover:text-gray-700">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
