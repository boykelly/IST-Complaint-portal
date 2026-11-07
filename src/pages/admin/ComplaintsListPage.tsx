import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileEdit,
  FileText,
  Filter,
  Plus,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';
import { Complaint } from '../../types.ts';

export const ComplaintsListPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const { levels, semesters } = useConfig();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [semester, setSemester] = useState('ALL');
  const [source, setSource] = useState('ALL');

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const data = await api.admin.getComplaints({
        search,
        status: status === 'ALL' ? '' : status,
        level: level === 'ALL' ? '' : level,
        semester: semester === 'ALL' ? '' : semester,
        source: source === 'ALL' ? '' : source,
        page,
        limit: 15,
      });
      setComplaints(data.complaints || []);
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [page, status, level, semester, source]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchComplaints();
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setLevel('ALL');
    setSemester('ALL');
    setSource('ALL');
    setPage(1);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <h1 className="text-2xl font-bold text-[#002147]">Complaints Registry</h1>
            <p className="text-sm text-slate-500 mt-1">
              Search, filter, assign, and process all registered complaints.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasPermission('export_reports') && (
              <a
                href="/api/admin/export"
                download
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors border border-slate-200"
              >
                <Download className="w-4 h-4 text-[#002147]" />
                <span>Export CSV</span>
              </a>
            )}

            {hasPermission('record_paper_complaint') && (
              <Link
                to="/admin/complaints/new"
                className="px-4 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs transition-colors"
              >
                <FileEdit className="w-4 h-4 text-[#D4AF37]" />
                <span>Record Paper Complaint</span>
              </Link>
            )}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search by Reference, Student Name, Index No, Phone, or Course Code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg cursor-pointer transition-colors"
            >
              Search
            </button>
          </form>

          {/* Filter dropdowns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                <option value="ALL">All Statuses</option>
                <option value="Submitted">Submitted (New)</option>
                <option value="Under Review">Under Review</option>
                <option value="Pending Student Information">Pending Student Info</option>
                <option value="Referred">Referred</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Level
              </label>
              <select
                value={level}
                onChange={(e) => {
                  setLevel(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                <option value="ALL">All Academic Levels</option>
                {levels.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => {
                  setSemester(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                <option value="ALL">All Semesters</option>
                {semesters.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Intake Source
              </label>
              <select
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden"
              >
                <option value="ALL">All Sources</option>
                <option value="online">Online Student Portal</option>
                <option value="staff_recorded">Paper / In-Person</option>
              </select>
            </div>

            <div className="col-span-2 sm:col-span-1 flex items-end">
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full px-3 py-2 text-sm text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg font-medium cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>

        {/* Complaints Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 sm:px-6 flex items-center justify-between border-b border-slate-100 text-sm">
            <span className="font-semibold text-slate-600">
              Showing {complaints.length} of {totalCount} total complaints
            </span>
            <button
              onClick={fetchComplaints}
              className="text-slate-500 hover:text-slate-800 flex items-center gap-1.5 font-medium cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Ref Number</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Student & Index</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Period</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Course</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Nature of Complaint</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Assignee</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 text-sm">
                      {loading
                        ? 'Loading complaints from database...'
                        : 'No complaints match the selected query and filters.'}
                    </td>
                  </tr>
                ) : (
                  complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#002147]">
                        <Link
                          to={`/admin/complaints/${c.id}`}
                          className="hover:underline flex items-center gap-1"
                        >
                          <span>{c.reference}</span>
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{c.studentName}</span>
                        <span className="text-xs text-slate-500 uppercase">{c.indexNumber}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <span>{c.academicYearLevel}</span>
                        <span className="block text-xs text-slate-400">{c.semester}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {c.courseCode ? (
                          <span className="font-semibold text-slate-800">{c.courseCode}</span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex flex-wrap gap-1.5">
                          {c.natures?.map((n) => (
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
                        {c.assignedToName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-800">
                            <User className="w-3.5 h-3.5 text-[#002147]" />
                            <span>{c.assignedToName}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Unassigned</span>
                        )}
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
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/admin/complaints/${c.id}`}
                          className="px-3.5 py-1.5 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-md transition-colors"
                        >
                          Process
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <span className="font-semibold text-slate-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed font-semibold flex items-center gap-1.5"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
