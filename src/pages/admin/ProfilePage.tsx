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
          <h1 className="text-xl font-bold text-[#002147] flex items-center gap-2">
            <User className="w-5 h-5 text-[#D4AF37]" />
            <span>My Account & Security Profile</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View staff details, assigned role permissions, and update your login password.
          </p>
        </div>

        {/* Profile Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4 text-xs">
          <h2 className="font-bold text-[#002147] uppercase tracking-wide border-b border-slate-100 pb-2">
            Staff Identity
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-slate-400 block text-[11px]">Staff Name</span>
              <span className="font-bold text-slate-900 text-sm">{user?.name}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Staff Email</span>
              <span className="text-slate-800 font-medium">{user?.email}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Role Title</span>
              <span className="inline-block px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-900">
                {user?.roleName}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Phone Contact</span>
              <span className="text-slate-800">{user?.phone || 'Not recorded'}</span>
            </div>
          </div>

          <div className="pt-2">
            <span className="text-slate-400 block text-[11px] mb-1.5 uppercase font-bold">
              Active Permissions ({user?.permissions?.length || 0})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {user?.permissions?.map((p) => (
                <span
                  key={p}
                  className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-mono"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Change Password Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="font-bold text-[#002147] text-xs uppercase tracking-wide border-b border-slate-100 pb-2 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <span>Update Account Password</span>
          </h2>

          {successMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Current Password</label>
              <input
                type="password"
                required
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                New Password (minimum 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Enter new strong password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Re-type new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-xs cursor-pointer disabled:opacity-50"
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
