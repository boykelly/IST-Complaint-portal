import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FileEdit,
  Printer,
  Shield,
} from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';
import { generateOfficialComplaintPDF, printComplaintDocument } from '../../lib/pdf.ts';

export const RecordPaperComplaintPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings, programmes, levels, semesters } = useConfig();

  const [formData, setFormData] = useState({
    studentName: '',
    indexNumber: '',
    phoneNumber: '',
    email: '',
    programme: '',
    courseCode: '',
    courseTitle: '',
    academicYearLevel: levels[0] || 'Level 100',
    semester: semesters[0] || 'First Semester',
    statement: '',
    natureKeys: ['CONT_ASS'],
    othersSpecification: '',
  });

  const [recording, setRecording] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successResult, setSuccessResult] = useState<{
    reference: string;
    trackingCode: string;
    complaintId: number;
  } | null>(null);

  const handleNatureToggle = (key: string) => {
    setFormData((prev) => {
      const exists = prev.natureKeys.includes(key);
      const newKeys = exists
        ? prev.natureKeys.filter((k) => k !== key)
        : [...prev.natureKeys, key];
      return { ...prev, natureKeys: newKeys };
    });
  };

  const isOthersChecked = formData.natureKeys.includes('OTHERS');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.studentName.trim() || !formData.indexNumber.trim() || !formData.phoneNumber.trim()) {
      setErrorMessage('Please fill in Student Name, Index Number, and Phone Number.');
      return;
    }
    if (formData.natureKeys.length === 0) {
      setErrorMessage('Please select at least one Nature of Complaint checkbox.');
      return;
    }
    if (isOthersChecked && !formData.othersSpecification.trim()) {
      setErrorMessage('Please specify the nature of complaint for OTHERS.');
      return;
    }
    if (!formData.statement.trim()) {
      setErrorMessage('Statement of complaint is required.');
      return;
    }

    setRecording(true);
    try {
      const res = await api.admin.recordPaperComplaint({
        ...formData,
        department: settings.department_name || 'Information Systems and Technology Department',
      });
      setSuccessResult({
        reference: res.reference,
        trackingCode: res.trackingCode,
        complaintId: res.complaintId,
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to record paper complaint.');
    } finally {
      setRecording(false);
    }
  };

  const handlePrintSlip = () => {
    if (!successResult) return;
    printComplaintDocument({
      complaint: {
        id: successResult.complaintId,
        reference: successResult.reference,
        studentName: formData.studentName,
        indexNumber: formData.indexNumber,
        phoneNumber: formData.phoneNumber,
        academicYearLevel: formData.academicYearLevel,
        semester: formData.semester,
        department: settings.department_name || 'Information Systems and Technology Department',
        statement: formData.statement,
        status: 'Submitted',
        source: 'staff_recorded',
        isOthersSelected: isOthersChecked,
        othersSpecification: formData.othersSpecification,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      settings,
      trackingCode: successResult.trackingCode,
    });
  };

  return (
    <AdminLayout requiredPermission="record_paper_complaint">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/complaints"
            className="text-xs font-semibold text-slate-500 hover:text-[#002147] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Complaints Registry</span>
          </Link>
          <span className="text-xs text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 font-semibold">
            Staff Intake Mode: {user?.name}
          </span>
        </div>

        {/* Success Modal / Card if recorded */}
        {successResult ? (
          <div className="bg-white rounded-xl shadow-lg border border-emerald-200 p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Paper Complaint Logged in Registry
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                The complaint has been registered under source "staff_recorded". Hand the printed receipt or tracking credentials to the student.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md mx-auto text-left">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">
                  Reference No.
                </span>
                <span className="font-mono text-base font-bold text-[#002147]">
                  {successResult.reference}
                </span>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <span className="text-[10px] text-amber-800 font-bold uppercase block">
                  Tracking Code
                </span>
                <span className="font-mono text-base font-black text-amber-950">
                  {successResult.trackingCode}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrintSlip}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Printer className="w-4 h-4 text-[#D4AF37]" />
                <span>Print Student Submission Receipt</span>
              </button>

              <Link
                to={`/admin/complaints/${successResult.complaintId}`}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold"
              >
                Open Complaint File →
              </Link>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSuccessResult(null);
                  setFormData({
                    studentName: '',
                    indexNumber: '',
                    phoneNumber: '',
                    email: '',
                    programme: '',
                    courseCode: '',
                    courseTitle: '',
                    academicYearLevel: levels[0] || 'Level 100',
                    semester: semesters[0] || 'First Semester',
                    statement: '',
                    natureKeys: ['CONT_ASS'],
                    othersSpecification: '',
                  });
                }}
                className="text-xs text-amber-700 font-semibold hover:underline"
              >
                + Record Another Paper Form
              </button>
            </div>
          </div>
        ) : (
          /* Intake Form */
          <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
            <div className="bg-[#002147] text-white p-6 border-b-2 border-[#D4AF37]">
              <h2 className="text-base font-bold uppercase tracking-wide flex items-center gap-2">
                <FileEdit className="w-5 h-5 text-[#D4AF37]" />
                <span>Record Physical / Paper Complaint</span>
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                For complaints received in-person or submitted on physical paper at the IST office.
              </p>
            </div>

            {errorMessage && (
              <div className="m-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Student Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kwabena Asante"
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Index Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 01221045D"
                    value={formData.indexNumber}
                    onChange={(e) =>
                      setFormData({ ...formData, indexNumber: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Student Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 0244123456"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Student Email <span className="text-slate-400 font-normal lowercase">(optional)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="student@atu.edu.gh"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Programme of Study
                  </label>
                  <select
                    value={formData.programme}
                    onChange={(e) => setFormData({ ...formData, programme: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  >
                    <option value="">Select Programme</option>
                    {programmes.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Academic Level <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.academicYearLevel}
                    onChange={(e) =>
                      setFormData({ ...formData, academicYearLevel: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  >
                    {levels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Semester <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                  >
                    {semesters.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                    Course Code <span className="text-slate-400 font-normal lowercase">(optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. IST 201"
                    value={formData.courseCode}
                    onChange={(e) =>
                      setFormData({ ...formData, courseCode: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase"
                  />
                </div>
              </div>

              {/* Nature of Complaint */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">
                  Nature of Complaint (Checkboxes from paper form)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
                  {['CONT_ASS', 'MIDSEM', 'END_OF_SEM', 'OTHERS'].map((key) => (
                    <label
                      key={key}
                      className={`p-3 rounded-lg border cursor-pointer flex items-center space-x-2.5 ${
                        formData.natureKeys.includes(key)
                          ? 'bg-[#002147] text-white font-bold border-[#002147]'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.natureKeys.includes(key)}
                        onChange={() => handleNatureToggle(key)}
                        className="rounded"
                      />
                      <span>
                        {key === 'CONT_ASS'
                          ? 'CONT. ASS.'
                          : key === 'MIDSEM'
                          ? 'MIDSEM.'
                          : key === 'END_OF_SEM'
                          ? 'END OF SEM.'
                          : 'OTHERS'}
                      </span>
                    </label>
                  ))}
                </div>

                {isOthersChecked && (
                  <div className="mt-3.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                      Specify Nature of Complaint <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Specify complaint category..."
                      value={formData.othersSpecification}
                      onChange={(e) =>
                        setFormData({ ...formData, othersSpecification: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                )}
              </div>

              {/* Statement */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
                  Statement of Complaint (Transcribed from paper) <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Enter or transcribe student's statement here..."
                  value={formData.statement}
                  onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
                  className="w-full p-3.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={recording}
                  className="px-6 py-2.5 bg-[#002147] hover:bg-[#002147]/90 text-white rounded-lg text-sm font-bold flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <FileEdit className="w-4 h-4 text-[#D4AF37]" />
                  <span>{recording ? 'Logging Paper Complaint...' : 'Register Paper Complaint'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
