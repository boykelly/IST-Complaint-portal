import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building,
  CheckCircle2,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Settings,
  Tag,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { UniversityMonogram } from '../../components/layout/UniversityMonogram.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';
import { ComplaintCategory, Programme } from '../../types.ts';

export const SettingsPage: React.FC = () => {
  const { refreshConfig } = useConfig();

  const [activeTab, setActiveTab] = useState<'general' | 'categories' | 'programmes'>('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // General settings map
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({
    institution_name: 'ACCRA TECHNICAL UNIVERSITY',
    department_name: 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT',
    portal_title: 'ATU Information Systems & Technology Complaint Portal',
    institution_logo_url: '/atu_logo.png',
    contact_email: 'ist@atu.edu.gh',
    contact_phone: '+233 (0) 302 683 490',
    privacy_notice: '',
  });

  // Categories & Programmes
  const [categories, setCategories] = useState<ComplaintCategory[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);

  // Add category state
  const [newCatKey, setNewCatKey] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.admin.getSettings();
      const map: Record<string, string> = {};
      data.settings.forEach((s) => {
        map[s.key] = s.value;
      });
      setSettingsMap((prev) => ({ ...prev, ...map }));
      setCategories(data.categories || []);
      setProgrammes(data.programmes || []);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.admin.saveSettings(settingsMap);
      setSuccessMsg('Institutional settings saved successfully.');
      await refreshConfig();
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatKey.trim() || !newCatName.trim()) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.admin.addCategory({
        key: newCatKey,
        name: newCatName,
        description: newCatDesc,
      });
      setSuccessMsg(`Category ${newCatName} added successfully.`);
      setNewCatKey('');
      setNewCatName('');
      setNewCatDesc('');
      await refreshConfig();
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to add category.');
    }
  };

  const handleToggleCategoryActive = async (cat: ComplaintCategory) => {
    try {
      await api.admin.updateCategory(cat.id, {
        name: cat.name,
        description: cat.description,
        active: !cat.active,
        sortOrder: cat.sortOrder,
      });
      await refreshConfig();
      await loadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to toggle category.');
    }
  };

  return (
    <AdminLayout requiredPermission="manage_settings">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <h1 className="text-2xl font-bold text-[#002147] flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-[#D4AF37]" />
            <span>Portal Settings & Institutional Configuration</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage university headings, contact channels, complaint categories, and policy notices.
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

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 text-sm font-bold space-x-2">
          <button
            onClick={() => setActiveTab('general')}
            className={`px-5 py-3 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'general'
                ? 'border-[#002147] text-[#002147] bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building className="w-4.5 h-4.5 text-[#D4AF37]" />
            <span>University & Branding</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`px-5 py-3 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'categories'
                ? 'border-[#002147] text-[#002147] bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag className="w-4.5 h-4.5 text-amber-500" />
            <span>Complaint Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('programmes')}
            className={`px-5 py-3 border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'programmes'
                ? 'border-[#002147] text-[#002147] bg-white rounded-t-lg'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <GraduationCap className="w-4.5 h-4.5 text-emerald-600" />
            <span>Programmes of Study ({programmes.length})</span>
          </button>
        </div>

        {/* Tab 1: General Branding & Institution */}
        {activeTab === 'general' && (
          <form
            onSubmit={handleSaveGeneral}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">
                  Institution Name (Displayed on Forms & PDFs)
                </label>
                <input
                  type="text"
                  required
                  value={settingsMap.institution_name}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, institution_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">
                  Department Name (Displayed in Headings)
                </label>
                <input
                  type="text"
                  required
                  value={settingsMap.department_name}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, department_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">Portal Brand Title</label>
                <input
                  type="text"
                  required
                  value={settingsMap.portal_title}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, portal_title: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">
                  Official University Logo
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-xs flex items-center justify-center shrink-0 min-w-[70px] min-h-[50px]">
                    <UniversityMonogram
                      size="md"
                      customLogoUrl={settingsMap.institution_logo_url}
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      placeholder="/atu_logo.png, /atu_crest.png, or custom URL"
                      value={settingsMap.institution_logo_url}
                      onChange={(e) =>
                        setSettingsMap({ ...settingsMap, institution_logo_url: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden font-mono"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsMap({ ...settingsMap, institution_logo_url: '/atu_logo.png' })
                        }
                        className={`px-3 py-1.5 text-xs rounded-md font-semibold transition-all cursor-pointer ${
                          settingsMap.institution_logo_url === '/atu_logo.png'
                            ? 'bg-[#002147] text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Official ATU Logo (Horizontal)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsMap({ ...settingsMap, institution_logo_url: '/atu_crest.png' })
                        }
                        className={`px-3 py-1.5 text-xs rounded-md font-semibold transition-all cursor-pointer ${
                          settingsMap.institution_logo_url === '/atu_crest.png'
                            ? 'bg-[#002147] text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        Official ATU Crest Emblem
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">Contact Email</label>
                <input
                  type="email"
                  value={settingsMap.contact_email}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, contact_email: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">Contact Phone Number</label>
                <input
                  type="text"
                  value={settingsMap.contact_phone}
                  onChange={(e) =>
                    setSettingsMap({ ...settingsMap, contact_phone: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5 text-xs uppercase">
                Official Privacy Notice & Student Data Governance Statement
              </label>
              <textarea
                rows={4}
                value={settingsMap.privacy_notice}
                onChange={(e) =>
                  setSettingsMap({ ...settingsMap, privacy_notice: e.target.value })
                }
                className="w-full p-3.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden leading-relaxed"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Save className="w-4 h-4 text-[#D4AF37]" />
                <span>{saving ? 'Saving...' : 'Save Institutional Settings'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Complaint Categories */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            {/* Add Category */}
            <form
              onSubmit={handleAddCategory}
              className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4"
            >
              <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide">
                Add New Complaint Category
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-sm">
                <input
                  type="text"
                  required
                  placeholder="Key (e.g. TIMETABLE)"
                  value={newCatKey}
                  onChange={(e) => setNewCatKey(e.target.value)}
                  className="px-3.5 py-2.5 border border-slate-300 rounded-lg uppercase text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Category Name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm"
                />
                <input
                  type="text"
                  placeholder="Description / Helper notes"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-[#002147] text-white text-sm font-bold rounded-lg flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#D4AF37]" />
                  <span>Add Category</span>
                </button>
              </div>
            </form>

            {/* List */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Key</th>
                    <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Display Name</th>
                    <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Description</th>
                    <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                    <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#002147]">{c.key}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{c.name}</td>
                      <td className="py-3.5 px-4 text-slate-600">{c.description || '—'}</td>
                      <td className="py-3.5 px-4">
                        {c.active ? (
                          <span className="text-emerald-700 font-bold text-xs">Active</span>
                        ) : (
                          <span className="text-slate-400 text-xs">Inactive</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleCategoryActive(c)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          {c.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 3: Programmes */}
        {activeTab === 'programmes' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:px-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-sm">
              <span className="font-bold text-slate-800 uppercase tracking-wide">
                Active Departmental Programmes
              </span>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Code</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Programme Title</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Department</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {programmes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#002147]">{p.code}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{p.name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{p.department}</td>
                    <td className="py-3.5 px-4 text-emerald-700 font-bold text-xs">Active</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
