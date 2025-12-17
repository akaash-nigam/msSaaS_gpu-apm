'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';

export default function Navigation() {
  const pathname = usePathname();
  const [currentTime, setCurrentTime] = useState('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { href: '/', label: 'Overview', icon: '⊞' },
    { href: '/nodes', label: 'Nodes', icon: '▢' },
    { href: '/runs', label: 'Runs', icon: '○' },
    { href: '/scheduler', label: 'Scheduler', icon: '⚡' },
    { href: '/templates', label: 'Templates', icon: '📋' },
    { href: '/analytics', label: 'Analytics', icon: '📊' },
  ];

  const operationsDropdown = [
    { href: '/monitoring', label: 'Monitoring', icon: '📡' },
    { href: '/diagnostics', label: 'Diagnostics', icon: '🔧' },
    { href: '/resources', label: 'Resources', icon: '▦' },
    { href: '/cost', label: 'Cost Analysis', icon: '$' },
  ];

  const settingsDropdown = [
    { href: '/admin', label: 'Admin & Users', icon: '👥' },
    { href: '/autoscale', label: 'Auto-scaling', icon: '⚙️' },
  ];

  const toggleDropdown = (dropdown: string) => {
    setOpenDropdown(openDropdown === dropdown ? null : dropdown);
  };

  return (
    <div ref={dropdownRef}>
      {/* Main Header */}
      <div style={{
        background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
        borderBottom: '1px solid #334155',
        padding: '20px 30px',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
      }}>
        <div style={{
          maxWidth: '1600px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 600,
            background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            margin: 0,
          }}>
            GPU Cluster Manager
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{
              display: 'inline-block',
              padding: '6px 14px',
              background: '#10b981',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 500,
              boxShadow: '0 0 20px rgba(16, 185, 129, 0.3)',
            }}>
              Live
            </div>
            <div style={{
              fontSize: '13px',
              color: '#94a3b8',
              fontFamily: 'Monaco, Menlo, monospace',
            }}>
              {currentTime}
            </div>
          </div>
        </div>
      </div>

      {/* Sub Header - Navigation Tabs */}
      <nav style={{
        background: '#0f172a',
        borderBottom: '1px solid #334155',
        padding: '0 30px',
        position: 'sticky',
        top: '73px',
        zIndex: 999,
      }}>
        <div style={{
          maxWidth: '1600px',
          margin: '0 auto',
          display: 'flex',
          gap: '2px',
        }}>
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: isActive ? '#60a5fa' : '#94a3b8',
                  padding: '15px 24px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  borderBottom: isActive ? '3px solid #60a5fa' : '3px solid transparent',
                  transition: 'all 0.2s',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.color = '#e2e8f0';
                    e.currentTarget.style.background = '#1e293b';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = 'transparent';
                  }
                }}
              >
                <span style={{ fontSize: '16px' }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}

          {/* Operations Dropdown */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <button
              onClick={() => toggleDropdown('operations')}
              style={{
                background: 'transparent',
                border: 'none',
                color: operationsDropdown.some(item => item.href === pathname) ? '#60a5fa' : '#94a3b8',
                padding: '15px 24px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                borderBottom: operationsDropdown.some(item => item.href === pathname) ? '3px solid #60a5fa' : '3px solid transparent',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (!operationsDropdown.some(item => item.href === pathname)) {
                  e.currentTarget.style.color = '#e2e8f0';
                  e.currentTarget.style.background = '#1e293b';
                }
              }}
              onMouseLeave={(e) => {
                if (!operationsDropdown.some(item => item.href === pathname)) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '16px' }}>⚙️</span>
              Operations
              <span style={{
                fontSize: '12px',
                transition: 'transform 0.2s',
                transform: openDropdown === 'operations' ? 'rotate(180deg)' : 'rotate(0deg)',
              }}>▼</span>
            </button>

            {openDropdown === 'operations' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                minWidth: '220px',
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
                marginTop: '4px',
                padding: '6px 0',
                zIndex: 1000,
              }}>
                {operationsDropdown.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 16px',
                        color: isActive ? '#60a5fa' : '#94a3b8',
                        background: isActive ? 'rgba(96, 165, 250, 0.1)' : 'transparent',
                        textDecoration: 'none',
                        fontSize: '14px',
                        fontWeight: 500,
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = '#1e293b';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <span style={{ fontSize: '16px' }}>{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Settings Dropdown */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <button
              onClick={() => toggleDropdown('settings')}
              style={{
                background: 'transparent',
                border: 'none',
                color: settingsDropdown.some(item => item.href === pathname) ? '#60a5fa' : '#94a3b8',
                padding: '15px 24px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
                borderBottom: settingsDropdown.some(item => item.href === pathname) ? '3px solid #60a5fa' : '3px solid transparent',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (!settingsDropdown.some(item => item.href === pathname)) {
                  e.currentTarget.style.color = '#e2e8f0';
                  e.currentTarget.style.background = '#1e293b';
                }
              }}
              onMouseLeave={(e) => {
                if (!settingsDropdown.some(item => item.href === pathname)) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '16px' }}>⚙️</span>
              Settings
              <span style={{
                fontSize: '12px',
                transition: 'transform 0.2s',
                transform: openDropdown === 'settings' ? 'rotate(180deg)' : 'rotate(0deg)',
              }}>▼</span>
            </button>

            {openDropdown === 'settings' && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                minWidth: '220px',
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '8px',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
                marginTop: '4px',
                padding: '6px 0',
                zIndex: 1000,
              }}>
                {settingsDropdown.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpenDropdown(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '12px 16px',
                        color: isActive ? '#60a5fa' : '#94a3b8',
                        background: isActive ? 'rgba(96, 165, 250, 0.1)' : 'transparent',
                        textDecoration: 'none',
                        fontSize: '14px',
                        fontWeight: 500,
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = '#1e293b';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <span style={{ fontSize: '16px' }}>{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}
