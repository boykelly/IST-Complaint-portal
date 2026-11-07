import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Clock,
  Download,
  FileCheck2,
  MessageSquare,
  Printer,
  Search,
  Send,
  UploadCloud,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext.tsx';
import { api } from '../lib/api.ts';
import { generateOfficialComplaintPDF, printComplaintDocument } from '../lib/pdf.ts';
import { Complaint } from '../types.ts';

export const TrackComplaintPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { settings } = useConfig();

  const [reference, setReference] = useState(searchParams.get('ref') || '');
  const [trackingCode, setTrackingCode] = useState(searchParams.get('code') || '');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [trackToken, setTrackToken] = useState('');

  // Reply state
  const [replyMessage, setReplyMessage] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [sendingReply, setSendingReply] = useState(false);
  const [replySuccess, setReplySuccess] = useState('');
  const [replyError, setReplyError] = useState('');

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setReplySuccess('');
    setReplyError('');

    if (!reference.trim() || !trackingCode.trim()) {
      setErrorMessage('Please enter both your Reference Number and Tracking Code.');
      return;
    }

    setLoading(true);
    try {
      const data = await api.public.trackComplaint(reference.trim(), trackingCode.trim());
      setComplaint(data.complaint);
      setTrackToken(data.trackToken);
    } catch (err: any) {
      setComplaint(null);
      setErrorMessage(
        err.message || 'No complaint found matching the provided reference and tracking code.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('ref') && searchParams.get('code')) {
      handleLookup();
    }
  }, []);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    setSendingReply(true);
    setReplyError('');
    setReplySuccess('');

    try {
      const form = new FormData();
      form.append('trackingCode', trackingCode);
      form.append('message', replyMessage);
      replyFiles.forEach((f) => form.append('attachments', f));

      await api.public.replyToComplaint(complaint!.reference, form);
      setReplySuccess('Your reply has been sent.');
      setReplyMessage('');
      setReplyFiles([]);

      const refreshed = await api.public.trackComplaint(reference, trackingCode);
      setComplaint(refreshed.complaint);
    } catch (err: any) {
      setReplyError(err.message || 'Failed to send reply. Please try again.');
    } finally {
      setSendingReply(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Submitted':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Under Review':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Pending Student Information':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Rejected':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-4 sm:py-8 space-y-6">
      {/* Lookup Card */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 sm:p-7">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Track Complaint</h1>
        <p className="text-sm text-slate-600 mt-1 mb-5">
          Enter your Reference Number and Tracking Code to view your status.
        </p>

        {errorMessage && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleLookup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Reference Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. IST-2026-000101"
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Private Tracking Code
              </label>
              <input
                type="text"
                required
                placeholder="e.g. TRK-XXXX-XXXX"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden font-mono uppercase"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 text-sm font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
          >
            {loading ? (
              <span>Checking Status...</span>
            ) : (
              <>
                <Search className="w-4 h-4 text-[#D4AF37]" />
                <span>Check Status</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Complaint Result */}
      {complaint && (
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden divide-y divide-slate-200">
          {/* Header Info */}
          <div className="p-6 sm:p-7 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-lg font-bold text-[#002147]">
                  {complaint.reference}
                </span>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(
                    complaint.status
                  )}`}
                >
                  {complaint.status}
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                {complaint.studentName} ({complaint.indexNumber}) • {complaint.academicYearLevel} - {complaint.semester}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const doc = generateOfficialComplaintPDF({
                    complaint,
                    settings,
                    includeTrackingCode: true,
                    trackingCode,
                  });
                  doc.save(`${complaint.reference}_ATU_Complaint.pdf`);
                }}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  printComplaintDocument({
                    complaint,
                    settings,
                    trackingCode,
                  })
                }
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Printer className="w-4 h-4 text-slate-500" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Details */}
          <div className="p-6 sm:p-7 space-y-5 text-sm">
            <div>
              <h2 className="font-bold text-slate-900 mb-1.5">Statement of Complaint</h2>
              <p className="text-slate-800 whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed text-sm sm:text-base">
                {complaint.statement}
              </p>
            </div>

            {complaint.attachments && complaint.attachments.length > 0 && (
              <div>
                <h2 className="font-bold text-slate-900 mb-2">Attached Documents</h2>
                <div className="flex flex-wrap gap-2.5">
                  {complaint.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={`/api/attachments/${att.id}?trackToken=${encodeURIComponent(trackToken)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-2 text-sm font-medium transition-colors"
                    >
                      <FileCheck2 className="w-4 h-4 text-emerald-600" />
                      <span>{att.originalFileName}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Messages & Responses */}
          <div className="p-6 sm:p-7 space-y-5">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <MessageSquare className="w-4.5 h-4.5 text-[#002147]" />
              <span>Department Responses & Communication</span>
            </h2>

            <div className="space-y-3.5">
              {complaint.responses && complaint.responses.length > 0 ? (
                complaint.responses.map((resp) => {
                  const isStaff = resp.senderType === 'staff';
                  return (
                    <div
                      key={resp.id}
                      className={`p-4 rounded-xl border text-sm ${
                        isStaff
                          ? 'bg-blue-50/50 border-blue-100 text-slate-800'
                          : 'bg-slate-50 border-slate-200 text-slate-800 sm:ml-6'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="font-bold text-slate-900">
                          {resp.senderName || (isStaff ? 'Department Reviewer' : 'You (Student)')}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(resp.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{resp.message}</p>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-slate-500 italic bg-slate-50 p-4 rounded-xl border border-slate-200">
                  No responses posted yet. The department will update this thread as your issue is investigated.
                </p>
              )}
            </div>

            {/* Reply form */}
            <form onSubmit={handleReplySubmit} className="pt-2 space-y-3">
              {replySuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium">
                  {replySuccess}
                </div>
              )}
              {replyError && (
                <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm font-medium">
                  {replyError}
                </div>
              )}

              <textarea
                rows={3}
                required
                placeholder="Reply or provide requested information to the department..."
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                className="w-full p-3.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sendingReply || !replyMessage.trim()}
                  className="px-5 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
                >
                  {sendingReply ? (
                    <span>Sending...</span>
                  ) : (
                    <>
                      <span>Send Reply</span>
                      <Send className="w-4 h-4 text-[#D4AF37]" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Timeline */}
          {complaint.timeline && complaint.timeline.length > 0 && (
            <div className="p-6 sm:p-7 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4.5 h-4.5 text-slate-500" />
                <span>Status History</span>
              </h2>

              <div className="space-y-2.5 text-sm">
                {complaint.timeline.map((evt, idx) => (
                  <div key={idx} className="flex justify-between items-start text-slate-700 py-1.5 border-b border-slate-100 last:border-0">
                    <div>
                      <span className="font-semibold text-slate-900">
                        {evt.action === 'submitted'
                          ? 'Complaint Submitted'
                          : evt.action === 'status_change'
                          ? `Status changed to ${evt.newStatus}`
                          : evt.action}
                      </span>
                      {evt.details && <p className="text-xs text-slate-500 mt-0.5">{evt.details}</p>}
                    </div>
                    <span className="text-xs text-slate-400 shrink-0 ml-3">
                      {new Date(evt.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
