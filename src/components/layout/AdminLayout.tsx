import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle,
  ChevronRight,
  FileEdit,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';
import { StaffNotification } from '../../types.ts';
import { UniversityMonogram } from './UniversityMonogram.tsx';

interface AdminLayoutProps {
  children: React.ReactNode;
  requiredPermission?: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  children,
  requiredPermission,
}) => {
  const { user, isAuthenticated, isLoading, hasPermission, logout, refreshUser } = useAuth();
  const { settings } = useConfig();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<StaffNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Password change modal state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await api.admin.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.notifications.filter((n) => !n.isRead).length);
    } catch (err) {
      // Ignore
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  const handleMarkAllRead = async () => {
    try {
      await api.admin.markNotificationRead();
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleForcedPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (newPassword.length < 8) {
      setPassError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('Passwords do not match.');
      return;
    }

    setChangingPass(true);
    try {
      await api.auth.changePassword('', newPassword);
      setPassSuccess('Password updated successfully! Welcome to the portal.');
      await refreshUser();
    } catch (err: any) {
      setPassError(err.message || 'Failed to update password.');
    } finally {
      setChangingPass(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#002147] border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-600">Verifying staff credentials...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Permission boundary check
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-md border border-slate-200 p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
          <p className="text-xs text-slate-600 mt-2">
            Your role (<strong>{user?.roleName}</strong>) does not have permission to view this
            module (<code className="text-amber-700 bg-amber-50 px-1 py-0.5 rounded">{requiredPermission}</code>).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/admin/dashboard"
              className="px-4 py-2 text-xs font-bold text-white bg-[#002147] rounded-md hover:bg-[#002147]/90"
            >
              Return to Dashboard
            </Link>
            <button
              onClick={logout}
              className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Nav menu items filtered by role permissions
  const navItems = [
    {
      label: 'Overview & Analytics',
      href: '/admin/dashboard',
      icon: LayoutDashboard,
      allowed: true,
    },
    {
      label: 'Complaints Registry',
      href: '/admin/complaints',
      icon: FileText,
      allowed: true,
    },
    {
      label: 'Record Paper Form',
      href: '/admin/complaints/new',
      icon: FileEdit,
      allowed: hasPermission('record_paper_complaint'),
    },
    {
      label: 'Staff Users',
      href: '/admin/users',
      icon: Users,
      allowed: hasPermission('manage_users'),
    },
    {
      label: 'Roles & Permissions',
      href: '/admin/roles',
      icon: UserCheck,
      allowed: hasPermission('manage_roles'),
    },
    {
      label: 'Administrative Audit',
      href: '/admin/audit-log',
      icon: ScrollText,
      allowed: hasPermission('manage_users'),
    },
    {
      label: 'Portal Settings',
      href: '/admin/settings',
      icon: Settings,
      allowed: hasPermission('manage_settings'),
    },
    {
      label: 'My Account',
      href: '/admin/profile',
      icon: KeyRound,
      allowed: true,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Forced Password Change Modal */}
      {user?.mustChangePassword && !passSuccess && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-xl shadow-2xl border border-amber-200 p-6">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
              <KeyRound className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Initial Password Setup Required</h2>
            <p className="text-xs text-slate-600 mt-1">
              Your staff account was initialized with a temporary password. For security compliance,
              you must choose a personal strong password before proceeding.
            </p>

            {passError && (
              <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-600 font-medium space-y-1">
                <p>{passError}</p>
                {passError.includes('Authentication') && (
                  <p className="text-[11px] text-slate-600">
                    Session authentication required.{' '}
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="text-[#002147] font-bold underline cursor-pointer"
                    >
                      Click here to sign in again
                    </button>
                  </p>
                )}
              </div>
            )}

            {passSuccess && (
              <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 font-medium">
                {passSuccess}
              </div>
            )}

            <form onSubmit={handleForcedPasswordSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  placeholder="Enter strong password"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  placeholder="Re-enter password"
                />
              </div>

              <button
                type="submit"
                disabled={changingPass}
                className="w-full py-2 px-4 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-md shadow-xs disabled:opacity-50"
              >
                {changingPass ? 'Updating...' : 'Set New Password & Proceed'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#002147] text-white border-b border-[#D4AF37]/30 shadow-xs">
        <div className="flex items-center justify-between h-14 px-4 sm:px-6">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-1.5 rounded-md hover:bg-white/10 text-slate-200"
              aria-label="Toggle menu"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" className="flex items-center space-x-2">
              <UniversityMonogram size="sm" customLogoUrl={settings.institution_logo_url} />
              <div className="hidden sm:block">
                <span className="text-xs font-bold tracking-wide uppercase text-amber-400">
                  {settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY'}
                </span>
                <span className="text-[10px] text-slate-300 block leading-tight">
                  Staff Administration Portal
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-full hover:bg-white/10 text-slate-200 transition-colors"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-900">Staff Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[10px] text-amber-700 hover:text-amber-900 font-semibold"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 text-xs hover:bg-slate-50 transition-colors ${
                            !n.isRead ? 'bg-amber-50/50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className="font-semibold text-slate-800">{n.title}</p>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(n.createdAt).toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                          {n.complaintId && (
                            <Link
                              to={`/admin/complaints/${n.complaintId}`}
                              onClick={() => setNotificationsOpen(false)}
                              className="inline-block mt-1 text-[11px] font-bold text-[#002147] hover:underline"
                            >
                              View complaint →
                            </Link>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Badge */}
            <div className="flex items-center space-x-2 pl-2 border-l border-white/20">
              <div className="text-right hidden sm:block">
                <span className="text-xs font-semibold block text-slate-100 leading-tight">
                  {user?.name}
                </span>
                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                  {user?.roleName}
                </span>
              </div>
              <button
                onClick={logout}
                className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 hover:text-red-300"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex min-w-0 overflow-hidden">
        {/* Sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-20 w-64 bg-white border-r border-slate-200 transform lg:transform-none transition-transform duration-200 ease-in-out flex flex-col pt-14 lg:pt-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Department Directorate
            </span>
            <p className="text-xs font-bold text-slate-800 leading-tight">
              {settings.department_name || 'Information Systems and Technology Department'}
            </p>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems
              .filter((item) => item.allowed)
              .map((item) => {
                const isActive =
                  location.pathname === item.href ||
                  (item.href !== '/admin/dashboard' && location.pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-[#002147] text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-[#002147]'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4AF37]' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#D4AF37]" />}
                  </Link>
                );
              })}
          </nav>

          <div className="p-3 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500">
            <div className="flex items-center justify-between">
              <span>Security Level:</span>
              <span className="font-bold text-emerald-600">PostgreSQL Strict</span>
            </div>
            <Link
              to="/"
              className="mt-2 block text-center text-xs font-medium text-amber-700 hover:underline"
            >
              ← Public Student Portal
            </Link>
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-10 bg-slate-900/40 lg:hidden"
          />
        )}

        {/* Content Area */}
        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
