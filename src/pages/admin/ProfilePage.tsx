import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setSuccessMsg('Your account password has been changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <h1 className="text-2xl font-bold text-[#002147] flex items-center gap-2.5">
            <User className="w-6 h-6 text-[#D4AF37]" />
            <span>My Account & Security Profile</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View staff details, assigned role permissions, and update your login password.
          </p>
        </div>

        {/* Profile Card */}
        <div className="bg-white p-6 sm:p-7 rounded-xl border border-slate-200 shadow-xs space-y-5 text-sm">
          <h2 className="font-bold text-[#002147] text-sm uppercase tracking-wider border-b border-slate-100 pb-3">
            Staff Identity
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Staff Name</span>
              <span className="font-bold text-slate-900 text-base mt-0.5 block">{user?.name}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Staff Email</span>
              <span className="text-slate-800 font-medium text-base mt-0.5 block">{user?.email}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Role Title</span>
              <span className="inline-block px-3 py-1 rounded-md font-bold text-xs bg-amber-100 text-amber-900 mt-1">
                {user?.roleName}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Phone Contact</span>
              <span className="text-slate-800 text-base mt-0.5 block">{user?.phone || 'Not recorded'}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <span className="text-slate-500 block text-xs font-semibold mb-2 uppercase tracking-wider">
              Active Permissions ({user?.permissions?.length || 0})
            </span>
            <div className="flex flex-wrap gap-2">
              {user?.permissions?.map((p) => (
                <span
                  key={p}
                  className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-medium"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="bg-white p-6 sm:p-7 rounded-xl border border-slate-200 shadow-xs space-y-5">
          <h2 className="font-bold text-[#002147] text-sm uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-amber-500" />
            <span>Update Account Password</span>
          </h2>

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 text-sm">
            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Current Password</label>
              <input
                type="password"
                required
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                New Password (minimum 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Enter new strong password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Re-type new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
              >
                {saving ? 'Updating...' : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
};
