import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Printer,
  Send,
  Shield,
  StickyNote,
  User,
  UserCheck,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';
import { generateOfficialComplaintPDF, printComplaintDocument } from '../../lib/pdf.ts';
import { Complaint, StaffUser } from '../../types.ts';

export const ComplaintProcessPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { settings } = useConfig();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'response' | 'notes' | 'history'>('response');

  // Status update state
  const [statusVal, setStatusVal] = useState('');
  const [statusExplanation, setStatusExplanation] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Assignment state
  const [assigneeIdVal, setAssigneeIdVal] = useState<string>('');
  const [assigning, setAssigning] = useState(false);

  // Response state
  const [responseMsg, setResponseMsg] = useState('');
  const [isInfoRequest, setIsInfoRequest] = useState(false);
  const [sendingResponse, setSendingResponse] = useState(false);

  // Note state
  const [internalNoteText, setInternalNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  // Notifications
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const loadComplaint = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [res, usersData] = await Promise.all([
        api.admin.getComplaintById(parseInt(id, 10)),
        hasPermission('assign_complaints') ? api.admin.getUsers() : Promise.resolve({ users: [] }),
      ]);
      setComplaint(res.complaint);
      setStatusVal(res.complaint.status);
      setAssigneeIdVal(res.complaint.assignedToUserId ? String(res.complaint.assignedToUserId) : '');
      setStaffUsers(usersData.users.filter((u: StaffUser) => u.active));
    } catch (err: any) {
      setActionError(err.message || 'Failed to load complaint details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaint();
  }, [id]);

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setUpdatingStatus(true);
    setActionError('');
    setActionSuccess('');
    try {
      await api.admin.updateStatus(complaint.id, statusVal, statusExplanation);
      setActionSuccess(`Status updated to ${statusVal}.`);
      setStatusExplanation('');
      await loadComplaint();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssignChange = async () => {
    if (!complaint) return;
    setAssigning(true);
    setActionError('');
    setActionSuccess('');
    try {
      const parsedId = assigneeIdVal ? parseInt(assigneeIdVal, 10) : null;
      await api.admin.assignComplaint(complaint.id, parsedId);
      setActionSuccess('Reviewer assignment updated successfully.');
      await loadComplaint();
    } catch (err: any) {
      setActionError(err.message || 'Failed to assign reviewer.');
    } finally {
      setAssigning(false);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !responseMsg.trim()) return;
    setSendingResponse(true);
    setActionError('');
    setActionSuccess('');
    try {
      await api.admin.postOfficialResponse(
        complaint.id,
        responseMsg,
        isInfoRequest,
        `${complaint.department} — ${user?.roleName}`
      );
      setActionSuccess('Public response posted to student tracking timeline.');
      setResponseMsg('');
      setIsInfoRequest(false);
      await loadComplaint();
    } catch (err: any) {
      setActionError(err.message || 'Failed to send response.');
    } finally {
      setSendingResponse(false);
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !internalNoteText.trim()) return;
    setAddingNote(true);
    setActionError('');
    setActionSuccess('');
    try {
      await api.admin.addInternalNote(complaint.id, internalNoteText);
      setActionSuccess('Internal staff investigation note recorded.');
      setInternalNoteText('');
      await loadComplaint();
    } catch (err: any) {
      setActionError(err.message || 'Failed to add internal note.');
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="py-20 text-center">
          <div className="w-10 h-10 border-4 border-[#002147] border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-600">Loading complaint details...</p>
        </div>
      </AdminLayout>
    );
  }

  if (!complaint) {
    return (
      <AdminLayout>
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center max-w-md mx-auto">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-900">Complaint Not Found</h2>
          <p className="text-xs text-slate-500 mt-1">
            The complaint record could not be found or you lack permission to view it.
          </p>
          <Link
            to="/admin/complaints"
            className="mt-4 inline-block px-4 py-2 bg-[#002147] text-white text-xs font-bold rounded-lg"
          >
            Back to Registry
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Back Link & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div>
            <Link
              to="/admin/complaints"
              className="text-sm font-semibold text-slate-500 hover:text-[#002147] flex items-center gap-1.5 mb-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Complaints Registry</span>
            </Link>
            <div className="flex items-center space-x-3">
              <span className="font-mono text-2xl font-black text-[#002147]">
                {complaint.reference}
              </span>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                  complaint.status === 'Submitted'
                    ? 'bg-blue-100 text-blue-800'
                    : complaint.status === 'Under Review'
                    ? 'bg-amber-100 text-amber-900'
                    : complaint.status === 'Pending Student Information'
                    ? 'bg-orange-100 text-orange-900'
                    : complaint.status === 'Resolved'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {complaint.status}
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Source: <span className="capitalize font-semibold text-slate-700">{complaint.source.replace('_', ' ')}</span>{' '}
              {complaint.recordedBy && `• Recorded by: ${complaint.recordedBy.name}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const doc = generateOfficialComplaintPDF({
                  complaint,
                  settings,
                  includeTrackingCode: false,
                });
                doc.save(`${complaint.reference}_Official_Record.pdf`);
              }}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold flex items-center gap-2 border border-slate-200 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 text-[#002147]" />
              <span>A4 PDF</span>
            </button>
            <button
              type="button"
              onClick={() =>
                printComplaintDocument({
                  complaint,
                  settings,
                })
              }
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold flex items-center gap-2 border border-slate-200 cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4 text-[#002147]" />
              <span>Print Form</span>
            </button>
          </div>
        </div>

        {/* Action feedback banners */}
        {actionSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}
        {actionError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* 2-Column Processing Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Col (2 span): Complaint Details & Tabs */}
          <div className="lg:col-span-2 space-y-6">
            {/* Student & Course Details */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide">
                  Student & Academic Particulars
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Student Full Name</span>
                  <span className="font-bold text-slate-900 text-base mt-0.5 block">{complaint.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Index Number</span>
                  <span className="font-mono font-bold text-[#002147] text-base uppercase mt-0.5 block">
                    {complaint.indexNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Phone Contact</span>
                  <span className="font-medium text-slate-800 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-4 h-4 text-[#002147]" />
                    <span>{complaint.phoneNumber}</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Email Address</span>
                  <span className="text-slate-800 flex items-center gap-1.5 mt-0.5">
                    <Mail className="w-4 h-4 text-[#002147]" />
                    <span>{complaint.email || 'None recorded'}</span>
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Programme of Study</span>
                  <span className="text-slate-800 font-medium mt-0.5 block">
                    {complaint.programme || 'Unspecified'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Department</span>
                  <span className="text-slate-800 font-semibold mt-0.5 block">{complaint.department}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Academic Period</span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {complaint.academicYearLevel} • {complaint.semester}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs font-semibold uppercase tracking-wider">Course Code & Title</span>
                  <span className="text-slate-800 mt-0.5 block">
                    {complaint.courseCode
                      ? `${complaint.courseCode} — ${complaint.courseTitle || ''}`
                      : 'Not course-related'}
                  </span>
                </div>
              </div>

              {/* Nature of Complaint */}
              <div>
                <span className="text-slate-500 block text-xs font-semibold mb-2 uppercase tracking-wider">
                  Nature of Complaint
                </span>
                <div className="flex flex-wrap gap-2">
                  {complaint.natures?.map((n) => (
                    <span
                      key={n.key}
                      className="px-3 py-1 rounded-md bg-[#002147] text-white text-xs font-bold"
                    >
                      {n.label}
                    </span>
                  ))}
                </div>
                {complaint.isOthersSelected && complaint.othersSpecification && (
                  <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 p-3 rounded-lg mt-2.5">
                    <strong>Specified:</strong> {complaint.othersSpecification}
                  </p>
                )}
              </div>

              {/* Statement of Complaint */}
              <div>
                <span className="text-slate-500 block text-xs font-semibold mb-2 uppercase tracking-wider">
                  Statement of Complaint
                </span>
                <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
                  {complaint.statement}
                </div>
              </div>

              {/* Uploaded Evidence Attachments */}
              {complaint.attachments && complaint.attachments.length > 0 && (
                <div>
                  <span className="text-slate-500 block text-xs font-semibold mb-2 uppercase tracking-wider">
                    Attached Evidence ({complaint.attachments.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {complaint.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={`/api/attachments/${att.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3.5 bg-white rounded-lg border border-slate-200 hover:border-[#002147] text-sm flex items-center justify-between group transition-colors"
                      >
                        <div className="flex items-center space-x-2.5 truncate">
                          <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-slate-800 truncate group-hover:text-[#002147]">
                            {att.originalFileName}
                          </span>
                        </div>
                        <Download className="w-4 h-4 text-slate-400 group-hover:text-[#002147] shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Communication & Notes Multi-Tab Container */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="flex border-b border-slate-200 text-sm font-bold">
                <button
                  onClick={() => setActiveTab('response')}
                  className={`px-5 py-3.5 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
                    activeTab === 'response'
                      ? 'border-[#002147] text-[#002147] bg-slate-50'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <MessageSquare className="w-4.5 h-4.5 text-[#D4AF37]" />
                  <span>Public Responses ({complaint.responses?.length || 0})</span>
                </button>

                <button
                  onClick={() => setActiveTab('notes')}
                  className={`px-5 py-3.5 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
                    activeTab === 'notes'
                      ? 'border-[#002147] text-[#002147] bg-slate-50'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <StickyNote className="w-4.5 h-4.5 text-amber-500" />
                  <span>Internal Staff Notes ({complaint.internalNotes?.length || 0})</span>
                </button>

                <button
                  onClick={() => setActiveTab('history')}
                  className={`px-5 py-3.5 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
                    activeTab === 'history'
                      ? 'border-[#002147] text-[#002147] bg-slate-50'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Clock className="w-4.5 h-4.5 text-slate-400" />
                  <span>Audit Timeline ({complaint.activities?.length || 0})</span>
                </button>
              </div>

              <div className="p-6">
                {/* Tab 1: Official Public Responses */}
                {activeTab === 'response' && (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {complaint.responses && complaint.responses.length > 0 ? (
                        complaint.responses.map((resp) => {
                          const isStaff = resp.senderType === 'staff';
                          return (
                            <div
                              key={resp.id}
                              className={`p-4 rounded-xl border text-sm leading-relaxed ${
                                isStaff
                                  ? 'bg-blue-50/70 border-blue-200 text-slate-800'
                                  : 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-slate-900 text-sm">
                                  {resp.senderName} ({isStaff ? 'Official Staff' : 'Student'})
                                </span>
                                <span className="text-xs text-slate-400">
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
                        <p className="text-sm text-slate-400 italic">
                          No public communication sent to this student yet.
                        </p>
                      )}
                    </div>

                    {/* Send Official Response Form */}
                    {hasPermission('respond_complaints') && (
                      <form
                        onSubmit={handleSendResponse}
                        className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-4"
                      >
                        <h4 className="text-sm font-bold text-[#002147] uppercase tracking-wide">
                          Post Official Response to Student
                        </h4>
                        <textarea
                          rows={3}
                          required
                          placeholder="Type departmental resolution, investigation progress, or instructions for the student..."
                          value={responseMsg}
                          onChange={(e) => setResponseMsg(e.target.value)}
                          className="w-full p-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                        />

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <label className="flex items-center space-x-2 text-sm text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isInfoRequest}
                              onChange={(e) => setIsInfoRequest(e.target.checked)}
                              className="rounded text-[#002147] focus:ring-[#002147]"
                            />
                            <span>
                              Request missing information (updates status to 'Pending Student Info')
                            </span>
                          </label>

                          <button
                            type="submit"
                            disabled={sendingResponse || !responseMsg.trim()}
                            className="px-5 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                          >
                            <Send className="w-4 h-4 text-[#D4AF37]" />
                            <span>{sendingResponse ? 'Posting...' : 'Send Official Response'}</span>
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Tab 2: Internal Notes (Staff-Only) */}
                {activeTab === 'notes' && (
                  <div className="space-y-6">
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-900 flex items-center gap-2.5">
                      <Lock className="w-5 h-5 text-amber-700 shrink-0" />
                      <span>
                        Internal Notes are confidential to staff. Students cannot see these entries under any circumstances.
                      </span>
                    </div>

                    <div className="space-y-3">
                      {complaint.internalNotes && complaint.internalNotes.length > 0 ? (
                        complaint.internalNotes.map((note) => (
                          <div
                            key={note.id}
                            className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="font-bold text-[#002147] text-sm">{note.authorName}</span>
                              <span className="text-xs text-slate-400">
                                {new Date(note.createdAt).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{note.note}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-slate-400 italic">No internal notes logged yet.</p>
                      )}
                    </div>

                    {/* Add note form */}
                    {hasPermission('add_internal_notes') && (
                      <form
                        onSubmit={handleAddInternalNote}
                        className="p-5 bg-slate-50 rounded-xl border border-slate-200 space-y-4"
                      >
                        <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
                          Add Investigation Note
                        </h4>
                        <textarea
                          rows={3}
                          required
                          placeholder="Record script verification findings, lecturer conversations, or private notes..."
                          value={internalNoteText}
                          onChange={(e) => setInternalNoteText(e.target.value)}
                          className="w-full p-3.5 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                        />
                        <button
                          type="submit"
                          disabled={addingNote || !internalNoteText.trim()}
                          className="px-5 py-2.5 text-sm font-bold text-slate-800 bg-amber-400 hover:bg-amber-500 rounded-lg shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          <StickyNote className="w-4 h-4" />
                          <span>{addingNote ? 'Saving...' : 'Save Private Note'}</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Tab 3: Chronological History */}
                {activeTab === 'history' && (
                  <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 text-sm">
                    {complaint.activities?.map((act) => (
                      <div key={act.id} className="relative">
                        <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-[#002147] border-2 border-white ring-1 ring-slate-300" />
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">
                            {act.action.replace('_', ' ').toUpperCase()} • {act.actorName}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(act.createdAt).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        {act.details && (
                          <p className="text-slate-600 mt-1 leading-normal text-xs">{act.details}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Col (1 span): Administrative Action Sidebars */}
          <div className="space-y-6">
            {/* Status Change Box */}
            {hasPermission('change_status') && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide pb-2 border-b border-slate-100 flex items-center gap-2">
                  <Shield className="w-4.5 h-4.5 text-[#D4AF37]" />
                  <span>Update Complaint Status</span>
                </h3>

                <form onSubmit={handleStatusChange} className="space-y-3.5 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      New Status
                    </label>
                    <select
                      value={statusVal}
                      onChange={(e) => setStatusVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Pending Student Information">Pending Student Info</option>
                      <option value="Referred">Referred</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Reason / Action Explanation <span className="text-slate-400 font-normal lowercase">(recommended)</span>
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Marks confirmed with examiner and updated on registry slip."
                      value={statusExplanation}
                      onChange={(e) => setStatusExplanation(e.target.value)}
                      className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={updatingStatus || statusVal === complaint.status}
                    className="w-full py-2.5 px-4 text-sm font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {updatingStatus ? 'Updating Status...' : 'Apply Status Change'}
                  </button>
                </form>
              </div>
            )}

            {/* Assignee Box */}
            {hasPermission('assign_complaints') && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-[#002147] uppercase tracking-wide pb-2 border-b border-slate-100 flex items-center gap-2">
                  <UserCheck className="w-4.5 h-4.5 text-[#D4AF37]" />
                  <span>Assign Reviewer</span>
                </h3>

                <div className="space-y-3.5 text-sm">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Assigned Reviewer / Lecturer
                    </label>
                    <select
                      value={assigneeIdVal}
                      onChange={(e) => setAssigneeIdVal(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                    >
                      <option value="">Unassigned</option>
                      {staffUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.roleName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={assigning}
                    onClick={handleAssignChange}
                    className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {assigning ? 'Assigning...' : 'Update Assignment'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};


