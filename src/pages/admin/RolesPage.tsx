import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Save,
  Shield,
  UserCheck,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { api } from '../../lib/api.ts';
import { Role } from '../../types.ts';

const PERMISSION_DESCRIPTIONS: Record<string, { label: string; desc: string }> = {
  view_complaints: {
    label: 'View Complaints Registry',
    desc: 'Access complaints list and search across records.',
  },
  assign_complaints: {
    label: 'Assign Reviewers',
    desc: 'Assign or reassign complaints to departmental lecturers or review officers.',
  },
  change_status: {
    label: 'Change Complaint Status',
    desc: 'Progress complaint status (Under Review, Referred, Resolved, Rejected).',
  },
  respond_complaints: {
    label: 'Official Student Responses',
    desc: 'Post public official responses and request information on student timeline.',
  },
  add_internal_notes: {
    label: 'Internal Staff Notes',
    desc: 'Record confidential investigation notes hidden from students.',
  },
  export_reports: {
    label: 'Export Data (CSV/Excel)',
    desc: 'Generate downloadable departmental report exports.',
  },
  record_paper_complaint: {
    label: 'Record Physical Paper Forms',
    desc: 'Transcribe paper complaint forms received in-person at IST office.',
  },
  manage_categories: {
    label: 'Manage Categories & Natures',
    desc: 'Add, rename, and configure complaint categories and options.',
  },
  manage_programmes: {
    label: 'Manage Academic Programmes',
    desc: 'Configure degree and diploma programmes offered by department.',
  },
  manage_users: {
    label: 'User Account Management',
    desc: 'Create, edit, activate, deactivate staff accounts and reset passwords.',
  },
  manage_roles: {
    label: 'Role Permissions Management',
    desc: 'Configure permissions assigned to departmental roles.',
  },
  manage_settings: {
    label: 'Institutional Settings & Branding',
    desc: 'Update university name, department title, logo, and privacy notice.',
  },
};

export const RolesPage: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadRoles = async () => {
    setLoading(true);
    try {
      const data = await api.admin.getRoles();
      setRoles(data.roles || []);
      if (data.roles.length > 0 && selectedRoleId === null) {
        setSelectedRoleId(data.roles[0].id);
        setPermissions(data.roles[0].permissions || []);
        setDescription(data.roles[0].description || '');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load roles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const handleSelectRole = (r: Role) => {
    setSelectedRoleId(r.id);
    setPermissions(r.permissions || []);
    setDescription(r.description || '');
    setSuccessMsg('');
    setErrorMsg('');
  };

  const handleTogglePermission = (permKey: string) => {
    const selectedRole = roles.find((r) => r.id === selectedRoleId);
    if (selectedRole?.name === 'Administrator') return; // Locked

    setPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]
    );
  };

  const handleSave = async () => {
    if (!selectedRoleId) return;
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await api.admin.updateRolePermissions(selectedRoleId, permissions, description);
      setSuccessMsg('Role permissions updated successfully.');
      await loadRoles();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update role.');
    } finally {
      setSaving(false);
    }
  };

  const currentRole = roles.find((r) => r.id === selectedRoleId);
  const isAdministrator = currentRole?.name === 'Administrator';

  return (
    <AdminLayout requiredPermission="manage_roles">
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <h1 className="text-2xl font-bold text-[#002147] flex items-center gap-2.5">
            <UserCheck className="w-6 h-6 text-[#D4AF37]" />
            <span>Roles & Access Control (RBAC)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure system permissions and capabilities for each departmental role.
          </p>
        </div>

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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Roles Selector Sidebar */}
          <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs space-y-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block px-2 mb-2">
              Departmental Roles
            </span>
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelectRole(r)}
                className={`w-full text-left p-3.5 rounded-lg text-sm font-bold transition-all flex items-center justify-between cursor-pointer ${
                  selectedRoleId === r.id
                    ? 'bg-[#002147] text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                }`}
              >
                <span>{r.name}</span>
                {r.name === 'Administrator' ? (
                  <span className="text-xs bg-white/20 px-2 py-0.5 rounded text-amber-300 font-semibold">
                    Full Root
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 font-normal">
                    {r.permissions?.length || 0} perms
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Permissions Matrix */}
          <div className="md:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
            {currentRole ? (
              <>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-bold text-[#002147]">
                      Permissions for: {currentRole.name}
                    </h2>
                    <p className="text-sm text-slate-500 mt-0.5">{currentRole.description}</p>
                  </div>
                  {isAdministrator && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-purple-100 text-purple-900 text-xs font-bold">
                      <Lock className="w-4 h-4 text-purple-700" />
                      <span>System Protected</span>
                    </span>
                  )}
                </div>

                <div className="space-y-3.5">
                  <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">
                    Configurable Granular Capabilities:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {Object.entries(PERMISSION_DESCRIPTIONS).map(([key, item]) => {
                      const isChecked = isAdministrator || permissions.includes(key);
                      return (
                        <label
                          key={key}
                          className={`p-3.5 rounded-xl border transition-all flex items-start space-x-3 ${
                            isAdministrator
                              ? 'bg-slate-50 border-slate-200 opacity-90 cursor-not-allowed'
                              : isChecked
                              ? 'bg-amber-50/50 border-[#002147] ring-1 ring-[#002147] cursor-pointer'
                              : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isAdministrator}
                            checked={isChecked}
                            onChange={() => handleTogglePermission(key)}
                            className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight text-sm">
                              {item.label}
                            </span>
                            <span className="text-xs text-slate-500 leading-normal mt-1 block">
                              {item.desc}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {!isAdministrator && (
                  <div className="pt-4 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="px-6 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      <Save className="w-4 h-4 text-[#D4AF37]" />
                      <span>{saving ? 'Saving Changes...' : 'Save Role Permissions'}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-400">Select a role from the left list.</p>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
