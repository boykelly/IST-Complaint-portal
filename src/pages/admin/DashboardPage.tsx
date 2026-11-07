import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart2,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  FileEdit,
  FileText,
  PieChart as PieIcon,
  PlusCircle,
  RefreshCw,
  Search,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { Complaint } from '../../types.ts';

const STATUS_COLORS: Record<string, string> = {
  Submitted: '#3B82F6', // Blue
  'Under Review': '#F59E0B', // Amber
  'Pending Student Information': '#F97316', // Orange
  Referred: '#8B5CF6', // Purple
  Resolved: '#10B981', // Emerald
  Rejected: '#EF4444', // Red
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>({
    total: 0,
    submitted: 0,
    underReview: 0,
    pendingInfo: 0,
    referred: 0,
    resolved: 0,
    rejected: 0,
    assignedToMe: 0,
  });

  const [analytics, setAnalytics] = useState<any>({
    statusData: [],
    categoryData: [],
    levelData: [],
    volumeData: [],
  });

  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ovData, anData, compData] = await Promise.all([
        api.admin.getOverview(),
        api.admin.getAnalytics(),
        api.admin.getComplaints({ limit: 5 }),
      ]);
      setOverview(ovData);
      setAnalytics(anData);
      setRecentComplaints(compData.complaints || []);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                {user?.roleName} Access
              </span>
              <span className="text-sm text-slate-300">•</span>
              <span className="text-sm text-slate-500">
                {new Date().toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#002147] mt-1.5">
              Welcome, {user?.name}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Departmental complaint workflow overview and analytical reporting.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2.5 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              to="/admin/complaints/new"
              className="px-4 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs transition-colors"
            >
              <FileEdit className="w-4 h-4 text-[#D4AF37]" />
              <span>Record Paper Form</span>
            </Link>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {/* Total */}
          <div className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-xs col-span-2 sm:col-span-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Total Logged
            </span>
            <span className="text-3xl font-black text-[#002147] mt-1.5 block">
              {overview.total}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">All registered complaints</span>
          </div>

          {/* New / Submitted */}
          <div className="bg-white p-4.5 rounded-xl border border-blue-200 shadow-xs">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block">
              Submitted (New)
            </span>
            <span className="text-3xl font-black text-blue-700 mt-1.5 block">
              {overview.submitted}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">Awaiting assignment</span>
          </div>

          {/* Under Review */}
          <div className="bg-white p-4.5 rounded-xl border border-amber-200 shadow-xs">
            <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
              Under Review
            </span>
            <span className="text-3xl font-black text-amber-700 mt-1.5 block">
              {overview.underReview}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">Active investigation</span>
          </div>

          {/* Pending Info */}
          <div className="bg-white p-4.5 rounded-xl border border-orange-200 shadow-xs">
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider block">
              Pending Info
            </span>
            <span className="text-3xl font-black text-orange-700 mt-1.5 block">
              {overview.pendingInfo}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">Awaiting student reply</span>
          </div>

          {/* Referred */}
          <div className="bg-white p-4.5 rounded-xl border border-purple-200 shadow-xs">
            <span className="text-xs font-bold text-purple-600 uppercase tracking-wider block">
              Referred
            </span>
            <span className="text-3xl font-black text-purple-700 mt-1.5 block">
              {overview.referred}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">Registry / Dean office</span>
          </div>

          {/* Resolved */}
          <div className="bg-white p-4.5 rounded-xl border border-emerald-200 shadow-xs">
            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block">
              Resolved
            </span>
            <span className="text-3xl font-black text-emerald-700 mt-1.5 block">
              {overview.resolved}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">Final resolution</span>
          </div>

          {/* Assigned to me */}
          <div className="bg-amber-50 p-4.5 rounded-xl border border-amber-300 shadow-xs">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
              Assigned to Me
            </span>
            <span className="text-3xl font-black text-amber-950 mt-1.5 block">
              {overview.assignedToMe}
            </span>
            <span className="text-xs text-amber-800/90 mt-1 block">Your review workload</span>
          </div>
        </div>

        {/* Analytics Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Nature of Complaint Distribution */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[#002147]" />
                <span>Complaints by Nature / Category</span>
              </h3>
            </div>
            <div className="h-68">
              {analytics.categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.categoryData} layout="vertical">
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={140}
                      tick={{ fontSize: 12, fill: '#334155' }}
                    />
                    <Tooltip contentStyle={{ fontSize: '13px', borderRadius: '8px' }} />
                    <Bar dataKey="count" fill="#002147" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  No complaints data logged yet.
                </div>
              )}
            </div>
          </div>

          {/* Chart 2: Status Breakdown (Donut) */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-[#D4AF37]" />
                <span>Status Distribution</span>
              </h3>
            </div>
            <div className="h-68 flex items-center justify-center">
              {analytics.statusData.some((s: any) => s.value > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.statusData.filter((s: any) => s.value > 0)}
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {analytics.statusData.map((entry: any, index: number) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={STATUS_COLORS[entry.name] || '#64748B'}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: '13px', borderRadius: '8px' }} />
                    <Legend wrapperStyle={{ fontSize: '13px' }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-sm text-slate-400">No active complaints.</div>
              )}
            </div>
          </div>

          {/* Chart 3: Academic Level Breakdown */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Complaints by Academic Level
              </h3>
            </div>
            <div className="h-60">
              {analytics.levelData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.levelData}>
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ fontSize: '13px', borderRadius: '8px' }} />
                    <Bar dataKey="count" fill="#D4AF37" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  No data.
                </div>
              )}
            </div>
          </div>

          {/* Chart 4: Monthly Volume Trend */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                Complaint Intake Volume Over Time
              </h3>
            </div>
            <div className="h-60">
              {analytics.volumeData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.volumeData}>
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ fontSize: '13px', borderRadius: '8px' }} />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#002147"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#D4AF37' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-400">
                  Intake trends will populate as complaints are received.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Complaints Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 sm:px-6 flex items-center justify-between border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide">
                Recent Submissions
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest complaints received in registry</p>
            </div>
            <Link
              to="/admin/complaints"
              className="text-sm font-bold text-[#002147] hover:underline"
            >
              View All Complaints →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Reference</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Student</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Level</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Nature</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Source</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                      No complaints registered yet. Use "Record Paper Form" or submit through the
                      public portal.
                    </td>
                  </tr>
                ) : (
                  recentComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#002147]">
                        {c.reference}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 block">{c.studentName}</span>
                        <span className="text-xs text-slate-500 uppercase">{c.indexNumber}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{c.academicYearLevel}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {c.natures?.slice(0, 2).map((n) => (
                            <span
                              key={n.key}
                              className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700"
                            >
                              {n.label}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                            c.status === 'Submitted'
                              ? 'bg-blue-100 text-blue-800'
                              : c.status === 'Under Review'
                              ? 'bg-amber-100 text-amber-900'
                              : c.status === 'Pending Student Information'
                              ? 'bg-orange-100 text-orange-900'
                              : c.status === 'Resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 capitalize">
                        {c.source === 'staff_recorded' ? 'Paper (Staff)' : 'Online Portal'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/admin/complaints/${c.id}`}
                          className="px-3 py-1.5 text-xs font-bold text-[#002147] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        >
                          Review →
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
