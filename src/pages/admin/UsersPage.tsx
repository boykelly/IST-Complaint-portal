import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { Role, StaffUser } from '../../types.ts';

export const UsersPage: React.FC = () => {
  const { user: currentStaff } = useAuth();

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalUser, setEditModalUser] = useState<StaffUser | null>(null);
  const [resetModalUser, setResetModalUser] = useState<StaffUser | null>(null);

  // Form states
  const [createData, setCreateData] = useState({
    name: '',
    email: '',
    phone: '',
    roleId: 4, // Reviewer default
    temporaryPassword: '',
  });

  const [editData, setEditData] = useState({
    name: '',
    phone: '',
    roleId: 4,
  });

  const [temporaryResetPassword, setTemporaryResetPassword] = useState('');

  // Feedback states
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userData, roleData] = await Promise.all([
        api.admin.getUsers(),
        api.admin.getRoles(),
      ]);
      setUsers(userData.users || []);
      setRoles(roleData.roles || []);
      if (roleData.roles && roleData.roles.length > 0 && !createData.roleId) {
        setCreateData((prev) => ({ ...prev, roleId: roleData.roles[0].id }));
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered users
  const filteredUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      u.name.toLowerCase().includes(s) ||
      u.email.toLowerCase().includes(s) ||
      u.roleName.toLowerCase().includes(s)
    );
  });

  // Create User
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.admin.createUser(createData);
      setSuccessMsg(`Staff account for ${createData.name} created successfully.`);
      setCreateModalOpen(false);
      setCreateData({
        name: '',
        email: '',
        phone: '',
        roleId: roles[0]?.id || 4,
        temporaryPassword: '',
      });
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create staff account.');
    } finally {
      setSaving(false);
    }
  };

  // Edit User
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalUser) return;
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.admin.updateUser(editModalUser.id, editData);
      setSuccessMsg(`Details updated for ${editModalUser.name}.`);
      setEditModalUser(null);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update user.');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Active/Inactive
  const handleToggleActive = async (targetUser: StaffUser) => {
    setErrorMsg('');
    setSuccessMsg('');

    // Safety checks
    if (targetUser.id === currentStaff?.id) {
      setErrorMsg('You cannot deactivate your own account.');
      return;
    }

    try {
      const res = await api.admin.toggleUserActive(targetUser.id);
      setSuccessMsg(
        `Staff account for ${targetUser.name} has been ${
          res.active ? 'activated' : 'deactivated (all active sessions revoked)'
        }.`
      );
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to toggle account status.');
    }
  };

  // Reset Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser) return;
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.admin.resetUserPassword(resetModalUser.id, temporaryResetPassword);
      setSuccessMsg(
        `Password reset for ${resetModalUser.name}. The user will be required to change password at next login.`
      );
      setResetModalUser(null);
      setTemporaryResetPassword('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reset password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout requiredPermission="manage_users">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-2xl font-bold text-[#002147] flex items-center gap-2.5">
              <Users className="w-6 h-6 text-[#D4AF37]" />
              <span>Staff User Management</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Create, configure, activate, deactivate, and manage departmental staff accounts.
            </p>
          </div>

          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-4.5 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-4.5 h-4.5 text-[#D4AF37]" />
            <span>Create Staff Account</span>
          </button>
        </div>

        {/* Feedback banners */}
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

        {/* Search Bar */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search by name, email, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
            />
          </div>
          <span className="text-sm text-slate-500 font-medium">
            {filteredUsers.length} staff accounts registered
          </span>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Staff Member</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Email</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Phone</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Role Title</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Last Sign-In</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentStaff?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {u.name} {isSelf && <span className="text-amber-700 font-normal text-xs ml-1">(You)</span>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{u.email}</td>
                      <td className="py-3.5 px-4 text-slate-700">{u.phone || '—'}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold ${
                            u.roleName === 'Administrator'
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : u.roleName === 'Head of Department'
                              ? 'bg-blue-100 text-blue-900 border border-blue-200'
                              : u.roleName === 'Secretary'
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                              : 'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}
                        >
                          {u.roleName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {u.active ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600">
                            <span className="w-2 h-2 rounded-full bg-red-500" />
                            Deactivated
                          </span>
                        )}
                        {u.mustChangePassword && (
                          <span className="block text-xs text-amber-700 mt-1 font-medium">
                            Pending Password Change
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500">
                        {u.lastSignInAt
                          ? new Date(u.lastSignInAt).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Never signed in'}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5">
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditModalUser(u);
                            setEditData({
                              name: u.name,
                              phone: u.phone || '',
                              roleId: u.roleId || roles[0]?.id || 4,
                            });
                          }}
                          className="px-3 py-1.5 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md text-xs font-semibold cursor-pointer"
                          title="Edit user details"
                        >
                          Edit
                        </button>

                        {/* Reset Password */}
                        <button
                          type="button"
                          onClick={() => {
                            setResetModalUser(u);
                            setTemporaryResetPassword('');
                          }}
                          className="px-3 py-1.5 text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 rounded-md text-xs font-semibold cursor-pointer"
                          title="Reset password"
                        >
                          Reset Pass
                        </button>

                        {/* Activate / Deactivate Toggle */}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                              u.active
                                ? 'text-red-700 hover:text-red-900 bg-red-50 hover:bg-red-100'
                                : 'text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100'
                            }`}
                          >
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL: Create Staff Account */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-[#002147] flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#D4AF37]" />
                  <span>Create Staff Account</span>
                </h3>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Kwame Ansah"
                    value={createData.name}
                    onChange={(e) => setCreateData({ ...createData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                    Staff Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. kansah@atu.edu.gh"
                    value={createData.email}
                    onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="e.g. +233 24 555 6677"
                    value={createData.phone}
                    onChange={(e) => setCreateData({ ...createData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                    Assigned Role <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={createData.roleId}
                    onChange={(e) =>
                      setCreateData({ ...createData, roleId: parseInt(e.target.value, 10) })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                    Initial Temporary Password <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Minimum 8 characters"
                    value={createData.temporaryPassword}
                    onChange={(e) =>
                      setCreateData({ ...createData, temporaryPassword: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    The user will be required to change this password on first sign-in.
                  </p>
                </div>

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-lg text-sm text-white font-bold bg-[#002147] hover:bg-[#002147]/90 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Creating...' : 'Create Account'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Edit User Details */}
        {editModalUser && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-[#002147]">
                  Edit User: {editModalUser.email}
                </h3>
                <button
                  onClick={() => setEditModalUser(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4 text-sm">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Phone Number</label>
                  <input
                    type="tel"
                    value={editData.phone}
                    onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">Role</label>
                  <select
                    disabled={editModalUser.id === currentStaff?.id && editModalUser.roleName === 'Administrator'}
                    value={editData.roleId}
                    onChange={(e) =>
                      setEditData({ ...editData, roleId: parseInt(e.target.value, 10) })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden disabled:bg-slate-100"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditModalUser(null)}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-lg text-sm text-white font-bold bg-[#002147] hover:bg-[#002147]/90 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: Reset Password */}
        {resetModalUser && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-[#002147] flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-amber-500" />
                  <span>Reset Password: {resetModalUser.name}</span>
                </h3>
                <button
                  onClick={() => setResetModalUser(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-sm">
                <p className="text-slate-600 text-sm leading-relaxed">
                  Setting a temporary password will revoke all existing active sessions for this user and force a password change upon their next sign-in.
                </p>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1 text-xs uppercase">
                    New Temporary Password (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Enter temporary password"
                    value={temporaryResetPassword}
                    onChange={(e) => setTemporaryResetPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setResetModalUser(null)}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || temporaryResetPassword.length < 8}
                    className="px-5 py-2 rounded-lg text-sm text-white font-bold bg-[#002147] hover:bg-[#002147]/90 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Resetting...' : 'Confirm Reset Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
