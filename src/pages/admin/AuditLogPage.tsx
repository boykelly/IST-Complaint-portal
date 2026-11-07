import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  User,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { api } from '../../lib/api.ts';
import { AuditLogItem } from '../../types.ts';

export const AuditLogPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await api.admin.getAuditLogs(page, search);
      setLogs(data.logs || []);
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  return (
    <AdminLayout requiredPermission="manage_users">
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#002147] flex items-center gap-2.5">
              <ScrollText className="w-6 h-6 text-[#D4AF37]" />
              <span>Administrative Audit Trail</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Append-only immutable record of all administrative actions, status updates, and user management events.
            </p>
          </div>

          <button
            onClick={fetchLogs}
            className="px-3.5 py-2.5 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Audit</span>
          </button>
        </div>

        {/* Search */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search by action, actor, target or details..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg cursor-pointer transition-colors"
            >
              Filter
            </button>
          </form>
          <span className="text-sm text-slate-500 font-medium">
            {totalCount} total logged actions
          </span>
        </div>

        {/* Audit Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Timestamp</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Actor</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Action</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Target Type</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Target ID</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">Details</th>
                  <th className="py-3 px-4 font-semibold text-xs uppercase tracking-wider">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                      No audit records match the query.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap text-xs">
                        {new Date(log.createdAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {log.actorName || log.actorEmail || 'System'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-[#002147] bg-slate-100 px-2.5 py-1 rounded-md text-xs">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 capitalize">{log.targetType}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{log.targetId || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate" title={log.details || ''}>
                        {log.details || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                        {log.ipAddress || 'internal'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-sm">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold flex items-center gap-1.5 cursor-pointer"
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
                className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold flex items-center gap-1.5 cursor-pointer"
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
