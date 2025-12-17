'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface PermissionGuardProps {
  children: React.ReactNode;
  dashboard: 'monitoring' | 'training' | 'inference' | 'rlhf' | 'admin';
}

export default function PermissionGuard({ children, dashboard }: PermissionGuardProps) {
  const { user, loading, hasPermission } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    // Not logged in
    if (!user) {
      router.push('/login');
      return;
    }

    // No permission
    if (!hasPermission(dashboard)) {
      router.push('/');
      return;
    }
  }, [user, loading, dashboard, hasPermission, router]);

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Not logged in or no permission
  if (!user || !hasPermission(dashboard)) {
    return null;
  }

  // Has permission
  return <>{children}</>;
}
