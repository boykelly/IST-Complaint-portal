import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Info,
  Lock,
  MessageSquare,
  Printer,
  Search,
  Send,
  Shield,
  UploadCloud,
  User,
} from 'lucide-react';
import { UniversityMonogram } from '../components/layout/UniversityMonogram.tsx';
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
      setErrorMessage('Please provide both Reference Number and Private Tracking Code.');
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
        err.message ||
          'No matching complaint found with the provided reference number and tracking code. Please verify your credentials and try again.'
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
      setReplySuccess('Your reply has been sent to the department review officers.');
      setReplyMessage('');
      setReplyFiles([]);

      // Refresh complaint status
      const refreshed = await api.public.trackComplaint(reference, trackingCode);
      setComplaint(refreshed.complaint);
    } catch (err: any) {
      setReplyError(err.message || 'Failed to send reply. Please try again.');
    } finally {
      setSendingReply(false);
    }
  };

  // Status Badge Colors & Icons
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Submitted':
        return {
          bg: 'bg-blue-100 text-blue-800 border-blue-200',
          dot: 'bg-blue-500',
          desc: 'Complaint has been logged and queued for departmental assignment.',
        };
      case 'Under Review':
        return {
          bg: 'bg-amber-100 text-amber-900 border-amber-300',
          dot: 'bg-amber-500 animate-pulse',
          desc: 'Assigned review officers are currently investigating the matter with relevant lecturers or registries.',
        };
      case 'Pending Student Information':
        return {
          bg: 'bg-orange-100 text-orange-800 border-orange-300',
          dot: 'bg-orange-500',
          desc: 'The department has requested additional evidence or clarification from you. Please reply below.',
        };
      case 'Referred':
        return {
          bg: 'bg-purple-100 text-purple-800 border-purple-200',
          dot: 'bg-purple-500',
          desc: 'Matter referred to the Academic Affairs Registry or Faculty Dean for formal script retrieval.',
        };
      case 'Resolved':
        return {
          bg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-600',
          desc: 'Resolution action finalized. Please check departmental responses below.',
        };
      case 'Rejected':
        return {
          bg: 'bg-rose-100 text-rose-800 border-rose-300',
          dot: 'bg-rose-600',
          desc: 'Complaint could not be substantiated or falls outside departmental jurisdiction.',
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-800 border-slate-200',
          dot: 'bg-slate-400',
          desc: 'Status updated.',
        };
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Search / Lookup Form Box */}
      <div className="bg-white rounded-xl shadow-md border border-slate-200 p-6 sm:p-8">
        <div className="max-w-xl mx-auto text-center space-y-2 mb-6">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-[#002147] flex items-center justify-center mx-auto mb-2 border border-blue-100">
            <Search className="w-6 h-6 text-[#002147]" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#002147]">
            Track Complaint Status
          </h1>
          <p className="text-xs text-slate-500">
            Enter your official Complaint Reference Number and the Private Tracking Code issued
            upon submission to inspect current progress and staff responses.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
            <div>
              <p className="font-bold">Lookup Unsuccessful</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleLookup} className="space-y-4 max-w-2xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Reference Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. IST-2026-000101"
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Private Tracking Code
              </label>
              <input
                type="text"
                required
                placeholder="e.g. TRK-XXXX-XXXX-XXXX"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-[#D4AF37] rounded-full animate-spin" />
                <span>Checking Database...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4 text-[#D4AF37]" />
                <span>Retrieve Complaint File</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Render Complaint Details when loaded */}
      {complaint && (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden divide-y divide-slate-200">
          {/* Header Banner */}
          <div className="p-6 sm:p-8 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  Reference:
                </span>
                <span className="font-mono text-lg font-bold text-[#002147]">
                  {complaint.reference}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-1">
                {complaint.studentName} ({complaint.indexNumber})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Filed on{' '}
                {new Date(complaint.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                • {complaint.department}
              </p>
            </div>

            {/* Current Status Badge */}
            <div className="flex flex-col items-start md:items-end gap-2">
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  getStatusBadge(complaint.status).bg
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${getStatusBadge(complaint.status).dot}`}
                />
                <span>{complaint.status}</span>
              </span>
              <p className="text-[11px] text-slate-500 max-w-xs text-left md:text-right">
                {getStatusBadge(complaint.status).desc}
              </p>
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="px-6 py-3 bg-white flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2 text-slate-500">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <span>
                {complaint.academicYearLevel} • {complaint.semester}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const doc = generateOfficialComplaintPDF({
                    complaint,
                    settings,
                    includeTrackingCode: true,
                    trackingCode,
                  });
                  doc.save(`${complaint.reference}_ATU_Complaint_Official.pdf`);
                }}
                className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#002147]" />
                <span>Download PDF</span>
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
                className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#002147]" />
                <span>Print Document</span>
              </button>
            </div>
          </div>

          {/* Complaint Details Grid */}
          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-xs font-bold text-[#002147] uppercase tracking-wider mb-2">
                Nature of Complaint
              </h3>
              <div className="flex flex-wrap gap-2">
                {complaint.natures?.map((n) => (
                  <span
                    key={n.key}
                    className="px-3 py-1 rounded-md text-xs font-bold bg-[#002147] text-white"
                  >
                    {n.label}
                  </span>
                ))}
              </div>
              {complaint.isOthersSelected && complaint.othersSpecification && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 p-2.5 rounded-md mt-2">
                  <strong>Specified:</strong> {complaint.othersSpecification}
                </p>
              )}
            </div>

            {/* Course Information (if provided) */}
            {(complaint.courseCode || complaint.courseTitle) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Course Code</span>
                  <span className="font-bold text-slate-800">{complaint.courseCode || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Course Title</span>
                  <span className="font-bold text-slate-800">{complaint.courseTitle || 'N/A'}</span>
                </div>
              </div>
            )}

            {/* Statement of Complaint */}
            <div>
              <h3 className="text-xs font-bold text-[#002147] uppercase tracking-wider mb-2">
                Statement of Complaint
              </h3>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                {complaint.statement}
              </div>
            </div>

            {/* Attached Documents */}
            {complaint.attachments && complaint.attachments.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-[#002147] uppercase tracking-wider mb-2">
                  Uploaded Evidence ({complaint.attachments.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {complaint.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={`/api/attachments/${att.id}?trackToken=${encodeURIComponent(
                        trackToken
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 bg-white rounded-lg border border-slate-200 hover:border-[#002147] text-xs flex items-center justify-between group transition-colors"
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-medium text-slate-800 truncate group-hover:text-[#002147]">
                          {att.originalFileName}
                        </span>
                      </div>
                      <Download className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#002147] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Departmental Public Responses & Communication Thread */}
          <div className="p-6 sm:p-8 bg-slate-50/50 space-y-6">
            <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
              <span>Official Departmental Responses & Communications</span>
            </h3>

            {/* Responses List */}
            <div className="space-y-4">
              {complaint.responses && complaint.responses.length > 0 ? (
                complaint.responses.map((resp) => {
                  const isStaff = resp.senderType === 'staff';
                  return (
                    <div
                      key={resp.id}
                      className={`p-4 rounded-xl border text-xs leading-relaxed ${
                        isStaff
                          ? 'bg-blue-50/60 border-blue-200 text-slate-800 ml-0 md:mr-12'
                          : 'bg-white border-slate-200 text-slate-800 ml-4 md:ml-12 shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isStaff ? 'bg-[#002147]' : 'bg-emerald-500'
                            }`}
                          />
                          <span className="font-bold text-slate-900">
                            {resp.senderName || (isStaff ? 'Information Systems and Technology Department' : 'You (Student)')}
                          </span>
                          {resp.isInformationRequest && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Information Requested
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {new Date(resp.createdAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap">{resp.message}</p>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-xs text-slate-400 bg-white rounded-lg border border-slate-200">
                  No official responses have been posted yet. You will see departmental updates here.
                </div>
              )}
            </div>

            {/* Student Reply Panel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Reply to Department / Provide Requested Evidence
                </h4>
                {complaint.status === 'Pending Student Information' && (
                  <span className="text-[10px] font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded">
                    Action Needed from You
                  </span>
                )}
              </div>

              {replySuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 font-medium">
                  {replySuccess}
                </div>
              )}
              {replyError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {replyError}
                </div>
              )}

              <form onSubmit={handleReplySubmit} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  placeholder="Type your response to the review officer or supply additional details..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="w-full p-3 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
                  <label className="cursor-pointer text-xs text-slate-600 hover:text-[#002147] flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-[#002147]" />
                    <span>Attach Files (max 3)</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          setReplyFiles(Array.from(e.target.files).slice(0, 3));
                        }
                      }}
                    />
                  </label>

                  {replyFiles.length > 0 && (
                    <span className="text-[11px] text-emerald-600 font-medium">
                      {replyFiles.length} file(s) selected
                    </span>
                  )}

                  <button
                    type="submit"
                    disabled={sendingReply || !replyMessage.trim()}
                    className="px-5 py-2 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {sendingReply ? (
                      <span>Sending...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Send Reply to Department</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Chronological Status Timeline (Student-Visible Events) */}
          <div className="p-6 sm:p-8 space-y-4">
            <h3 className="text-xs font-bold text-[#002147] uppercase tracking-wider mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#D4AF37]" />
              <span>Chronological Event History</span>
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 text-xs">
              {complaint.timeline?.map((event, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-6 top-0.5 w-3.5 h-3.5 rounded-full bg-[#002147] border-2 border-white ring-1 ring-slate-300" />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="font-bold text-slate-800">
                      {event.action === 'submitted'
                        ? 'Complaint Filed'
                        : event.action === 'status_change'
                        ? `Status: ${event.newStatus}`
                        : event.action === 'response_sent'
                        ? 'Department Response'
                        : event.action === 'student_replied'
                        ? 'Student Reply Received'
                        : event.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(event.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {event.details && (
                    <p className="text-slate-600 mt-1 leading-relaxed">{event.details}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
