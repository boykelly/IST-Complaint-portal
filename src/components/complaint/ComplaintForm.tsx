import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  FileUp,
  Info,
  Shield,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';

interface FormDataState {
  studentName: string;
  indexNumber: string;
  phoneNumber: string;
  email: string;
  programme: string;
  department: string;
  courseCode: string;
  courseTitle: string;
  academicYearLevel: string;
  semester: string;
  statement: string;
  natureKeys: string[];
  othersSpecification: string;
  confirmAccuracy: boolean;
  honeypot: string;
}

export const ComplaintForm: React.FC = () => {
  const navigate = useNavigate();
  const { settings, categories, programmes, levels, semesters } = useConfig();

  const [step, setStep] = useState<'fill' | 'review'>('fill');
  const [formData, setFormData] = useState<FormDataState>({
    studentName: '',
    indexNumber: '',
    phoneNumber: '',
    email: '',
    programme: '',
    department: settings.department_name || 'Information Systems and Technology Department',
    courseCode: '',
    courseTitle: '',
    academicYearLevel: levels[0] || 'Level 100',
    semester: semesters[0] || 'First Semester',
    statement: '',
    natureKeys: ['CONT_ASS'],
    othersSpecification: '',
    confirmAccuracy: false,
    honeypot: '',
  });

  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Handle nature checkbox change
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

  // File drop / select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      const validFiles = selected.filter((file) => {
        if (file.size > 10 * 1024 * 1024) {
          alert(`File '${file.name}' exceeds the 10MB limit.`);
          return false;
        }
        return true;
      });
      setFiles((prev) => [...prev, ...validFiles].slice(0, 5));
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Validate Step 1 before review
  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.studentName.trim()) {
      setErrorMessage('Please enter the Name of Student.');
      return;
    }
    if (!formData.indexNumber.trim()) {
      setErrorMessage('Please enter your Index Number.');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setErrorMessage('Please enter a valid Phone Number.');
      return;
    }
    if (formData.natureKeys.length === 0) {
      setErrorMessage('Please select at least one Nature of Complaint checkbox.');
      return;
    }
    if (isOthersChecked && !formData.othersSpecification.trim()) {
      setErrorMessage(
        "Because 'OTHERS' is selected, please specify the nature of your complaint."
      );
      return;
    }
    if (!formData.statement.trim() || formData.statement.trim().length < 20) {
      setErrorMessage(
        'Please provide a detailed Statement of Complaint (at least 20 characters) explaining the issue.'
      );
      return;
    }

    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Final submit
  const handleFinalSubmit = async () => {
    setErrorMessage('');
    if (!formData.confirmAccuracy) {
      setErrorMessage(
        'You must acknowledge and confirm that the information provided is accurate.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('studentName', formData.studentName);
      data.append('indexNumber', formData.indexNumber);
      data.append('phoneNumber', formData.phoneNumber);
      data.append('email', formData.email);
      data.append('programme', formData.programme);
      data.append('department', formData.department);
      data.append('courseCode', formData.courseCode);
      data.append('courseTitle', formData.courseTitle);
      data.append('academicYearLevel', formData.academicYearLevel);
      data.append('semester', formData.semester);
      data.append('statement', formData.statement);
      data.append('natureKeys', JSON.stringify(formData.natureKeys));
      data.append('othersSpecification', formData.othersSpecification);
      data.append('confirmAccuracy', 'true');
      data.append('portal_verification_code', formData.honeypot); // Honeypot

      files.forEach((file) => {
        data.append('attachments', file);
      });

      const res = await api.public.submitComplaint(data);

      // Navigate to submitted success page
      navigate(`/complaints/submitted/${res.reference}`, {
        state: {
          reference: res.reference,
          trackingCode: res.trackingCode,
          submittedAt: res.submittedAt,
          studentName: formData.studentName,
          indexNumber: formData.indexNumber,
        },
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during submission. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
      {/* Official Form Header */}
      <div className="bg-[#002147] text-white p-6 sm:p-8 border-b-4 border-[#D4AF37] text-center">
        <span className="inline-block px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold rounded uppercase tracking-widest mb-2">
          Official University Form
        </span>
        <h2 className="text-lg sm:text-xl font-serif font-black tracking-wide uppercase">
          {settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY'}
        </h2>
        <h3 className="text-xs sm:text-sm text-amber-300 font-semibold uppercase tracking-wider mt-0.5">
          {settings.department_name || 'INFORMATION SYSTEMS DEPARTMENT'}
        </h3>
        <div className="inline-block mt-3 px-4 py-1.5 bg-white/10 rounded-md border border-white/20">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-white uppercase">
            STUDENT'S COMPLAINT FORM
          </h1>
        </div>
        <p className="text-xs text-slate-300 max-w-xl mx-auto mt-2 leading-relaxed">
          Please complete Section A accurately. Once submitted, you will receive a unique
          Complaint Reference Number and a Private Tracking Code to monitor progress.
        </p>

        {/* Form progress indicators */}
        <div className="flex items-center justify-center space-x-6 mt-6 pt-4 border-t border-white/15 text-xs">
          <div
            className={`flex items-center space-x-2 ${
              step === 'fill' ? 'text-amber-300 font-bold' : 'text-slate-300'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 'fill' ? 'bg-[#D4AF37] text-slate-950 font-bold' : 'bg-emerald-600 text-white'
              }`}
            >
              1
            </span>
            <span>Fill Complaint Form</span>
          </div>
          <span className="text-slate-500">───</span>
          <div
            className={`flex items-center space-x-2 ${
              step === 'review' ? 'text-amber-300 font-bold' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                step === 'review' ? 'bg-[#D4AF37] text-slate-950 font-bold' : 'bg-white/10 text-white'
              }`}
            >
              2
            </span>
            <span>Review & Verify</span>
          </div>
        </div>
      </div>

      {/* Error alert banner */}
      {errorMessage && (
        <div className="m-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
          <div>
            <p className="font-bold">Please correct the following issue:</p>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Step 1: Fill Form */}
      {step === 'fill' && (
        <form onSubmit={handleProceedToReview} className="p-6 sm:p-8 space-y-8">
          {/* Honeypot field (hidden from legitimate users) */}
          <div className="hidden" aria-hidden="true">
            <input
              type="text"
              name="portal_verification_code"
              tabIndex={-1}
              autoComplete="off"
              value={formData.honeypot}
              onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })}
            />
          </div>

          {/* SECTION A CONTAINER */}
          <div>
            <div className="flex items-center justify-between border-b-2 border-[#002147] pb-2 mb-6">
              <h4 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#D4AF37]" />
                <span>SECTION A — TO BE COMPLETED BY STUDENT</span>
              </h4>
              <span className="text-[11px] text-slate-500 font-medium">
                * Indicates required fields
              </span>
            </div>

            {/* Grid 1: Student Demographics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1. Name of Student */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  1. Name of Student <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samuel Kofi Mensah"
                  value={formData.studentName}
                  onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                />
              </div>

              {/* 2. Index Number */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  2. Index Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 01221014D or ATU/IST/22/045"
                  value={formData.indexNumber}
                  onChange={(e) =>
                    setFormData({ ...formData, indexNumber: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all uppercase"
                />
              </div>

              {/* 3. Phone Number */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  3. Phone Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +233 24 123 4567 or 0241234567"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Ghanaian mobile contacts (MTN, Telecel, AT) supported.
                </p>
              </div>

              {/* 4. Email */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  4. Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  placeholder="e.g. student@atu.edu.gh or personal@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Used only to dispatch your reference and tracking code.
                </p>
              </div>

              {/* 5. Programme */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  5. Programme of Study
                </label>
                <select
                  value={formData.programme}
                  onChange={(e) => setFormData({ ...formData, programme: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                >
                  <option value="">Select Programme (or leave blank if other)</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 6. Department */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  6. Department <span className="text-slate-400 font-normal">(Read-only)</span>
                </label>
                <div className="w-full px-3.5 py-2.5 text-xs text-slate-700 bg-slate-100 border border-slate-200 rounded-lg font-semibold flex items-center justify-between">
                  <span>{settings.department_name || 'Information Systems and Technology Department'}</span>
                  <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-2 py-0.5 rounded">
                    Official IST Department
                  </span>
                </div>
              </div>

              {/* 7. Course Code */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  7. Course Code <span className="text-slate-400 font-normal">(If course-related)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. IST 301, INF 204, or BTT 411"
                  value={formData.courseCode}
                  onChange={(e) =>
                    setFormData({ ...formData, courseCode: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all uppercase"
                />
              </div>

              {/* 8. Course Title */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  8. Course Title <span className="text-slate-400 font-normal">(If course-related)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Database Management Systems"
                  value={formData.courseTitle}
                  onChange={(e) => setFormData({ ...formData, courseTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                />
              </div>

              {/* 9. Academic Year / Level */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  9. Academic Year / Level <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.academicYearLevel}
                  onChange={(e) => setFormData({ ...formData, academicYearLevel: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                >
                  {levels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              {/* 10. Semester */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  10. Semester <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.semester}
                  onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden transition-all"
                >
                  {semesters.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* NATURE OF COMPLAINT CHECKBOX SECTION */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-bold text-[#002147] uppercase tracking-wide">
                Nature of Complaint <span className="text-red-500">*</span>
              </label>
              <span className="text-[10px] text-slate-500 font-medium">
                (Multiple selections permitted)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {/* CONT. ASS. */}
              <label
                className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${
                  formData.natureKeys.includes('CONT_ASS')
                    ? 'bg-white border-[#002147] ring-1 ring-[#002147] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.natureKeys.includes('CONT_ASS')}
                  onChange={() => handleNatureToggle('CONT_ASS')}
                  className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
                />
                <div className="ml-2.5 text-xs">
                  <span className="font-bold text-slate-900 block">CONT. ASS.</span>
                  <span className="text-[11px] text-slate-500 leading-tight">
                    Continuous Assessment
                  </span>
                </div>
              </label>

              {/* MIDSEM. */}
              <label
                className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${
                  formData.natureKeys.includes('MIDSEM')
                    ? 'bg-white border-[#002147] ring-1 ring-[#002147] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.natureKeys.includes('MIDSEM')}
                  onChange={() => handleNatureToggle('MIDSEM')}
                  className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
                />
                <div className="ml-2.5 text-xs">
                  <span className="font-bold text-slate-900 block">MIDSEM.</span>
                  <span className="text-[11px] text-slate-500 leading-tight">
                    Mid-Semester Exam
                  </span>
                </div>
              </label>

              {/* END OF SEM. */}
              <label
                className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${
                  formData.natureKeys.includes('END_OF_SEM')
                    ? 'bg-white border-[#002147] ring-1 ring-[#002147] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.natureKeys.includes('END_OF_SEM')}
                  onChange={() => handleNatureToggle('END_OF_SEM')}
                  className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
                />
                <div className="ml-2.5 text-xs">
                  <span className="font-bold text-slate-900 block">END OF SEM.</span>
                  <span className="text-[11px] text-slate-500 leading-tight">
                    End of Semester Exam
                  </span>
                </div>
              </label>

              {/* OTHERS */}
              <label
                className={`flex items-start p-3 rounded-lg border cursor-pointer transition-all ${
                  isOthersChecked
                    ? 'bg-white border-[#002147] ring-1 ring-[#002147] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isOthersChecked}
                  onChange={() => handleNatureToggle('OTHERS')}
                  className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
                />
                <div className="ml-2.5 text-xs">
                  <span className="font-bold text-slate-900 block">OTHERS</span>
                  <span className="text-[11px] text-slate-500 leading-tight">
                    Other type of complaint
                  </span>
                </div>
              </label>
            </div>

            {/* CONDITIONAL INPUT: Reveal only when OTHERS is checked */}
            {isOthersChecked && (
              <div className="mt-4 pt-4 border-t border-slate-200 animate-in fade-in slide-in-from-top-1 duration-150">
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Specify Nature of Complaint <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Registration issues, missing results slip, lecturer feedback, transcript discrepancy"
                  value={formData.othersSpecification}
                  onChange={(e) =>
                    setFormData({ ...formData, othersSpecification: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-amber-400 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
                <p className="text-[10px] text-amber-800 mt-1">
                  Required while 'OTHERS' is selected. Please clearly name the category of this issue.
                </p>
              </div>
            )}
          </div>

          {/* STATEMENT OF COMPLAINT */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide">
                Statement of Complaint <span className="text-red-500">*</span>
              </label>
              <span className="text-[10px] text-slate-500">
                {formData.statement.length} characters (min. 20)
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-2">
              Clearly explain the issue you are experiencing. Include relevant dates, courses,
              academic levels, and any other information that will help the Department investigate
              your complaint.
            </p>
            <textarea
              required
              rows={5}
              placeholder="Enter your detailed statement of complaint here..."
              value={formData.statement}
              onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
              className="w-full p-3.5 text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:border-[#002147] focus:outline-hidden leading-relaxed transition-all"
            />
          </div>

          {/* SUPPORTING DOCUMENTS UPLOAD */}
          <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-1">
              Supporting Documents <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <p className="text-xs text-slate-500 mb-3">
              Attach result slips, exam attendance slips, registration receipts, portal
              screenshots, or correspondence (PDF, JPG, PNG, DOCX — max 10MB each, up to 5 files).
            </p>

            <div className="border-2 border-dashed border-slate-300 hover:border-[#002147] bg-white rounded-lg p-6 text-center cursor-pointer transition-colors relative">
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-8 h-8 text-[#002147] mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-800">
                Click or drag & drop documents here
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Files are validated on the server with integrity signature inspection.
              </p>
            </div>

            {/* Uploaded files list */}
            {files.length > 0 && (
              <div className="mt-3 space-y-2">
                {files.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-200 text-xs"
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-medium text-slate-800 truncate">{file.name}</span>
                      <span className="text-[10px] text-slate-400">
                        ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs text-slate-600 hover:text-slate-900 font-medium"
            >
              Cancel and return to home
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Review Complaint Details</span>
              <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Review Screen */}
      {step === 'review' && (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start space-x-3">
            <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900">
              <p className="font-bold">Please review your complaint submission carefully.</p>
              <p className="mt-0.5 leading-relaxed">
                Confirm that your Index Number and contact information are correct. Once
                submitted, an immutable record is created and sent to the Department of Information
                Systems.
              </p>
            </div>
          </div>

          {/* Review Details Summary Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 text-xs">
            <div className="bg-slate-50 px-4 py-3 font-bold text-[#002147] flex justify-between items-center">
              <span>Section A Summary</span>
              <button
                type="button"
                onClick={() => setStep('fill')}
                className="text-amber-700 hover:underline text-xs font-medium"
              >
                Edit Details
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 p-4 gap-4 bg-white">
              <div>
                <span className="text-slate-400 block text-[11px]">Student Name</span>
                <span className="font-bold text-slate-800">{formData.studentName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Index Number</span>
                <span className="font-bold text-slate-800 uppercase">{formData.indexNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Phone Number</span>
                <span className="font-bold text-slate-800">{formData.phoneNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Email Address</span>
                <span className="text-slate-800">{formData.email || 'None provided'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Programme</span>
                <span className="text-slate-800">{formData.programme || 'Unspecified'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Department</span>
                <span className="font-bold text-slate-800">{formData.department}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Course Code & Title</span>
                <span className="text-slate-800">
                  {formData.courseCode
                    ? `${formData.courseCode} — ${formData.courseTitle || ''}`
                    : 'Not course-related'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Academic Period</span>
                <span className="font-bold text-slate-800">
                  {formData.academicYearLevel} • {formData.semester}
                </span>
              </div>
            </div>

            <div className="p-4 bg-white">
              <span className="text-slate-400 block text-[11px] mb-1">Nature of Complaint</span>
              <div className="flex flex-wrap gap-2">
                {formData.natureKeys.map((k) => (
                  <span
                    key={k}
                    className="px-2.5 py-1 rounded bg-[#002147] text-white text-[11px] font-semibold"
                  >
                    {k === 'CONT_ASS'
                      ? 'CONT. ASS. (Continuous Assessment)'
                      : k === 'MIDSEM'
                      ? 'MIDSEM. (Mid-Semester Exam)'
                      : k === 'END_OF_SEM'
                      ? 'END OF SEM. (End of Semester)'
                      : `OTHERS: ${formData.othersSpecification}`}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 bg-white">
              <span className="text-slate-400 block text-[11px] mb-1">
                Statement of Complaint
              </span>
              <p className="text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200">
                {formData.statement}
              </p>
            </div>

            {files.length > 0 && (
              <div className="p-4 bg-white">
                <span className="text-slate-400 block text-[11px] mb-1">
                  Attached Evidence ({files.length} files)
                </span>
                <ul className="list-disc list-inside text-slate-700">
                  {files.map((f, i) => (
                    <li key={i}>{f.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Privacy & Accuracy Confirmation Checkbox */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
            <label className="flex items-start space-x-3 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={formData.confirmAccuracy}
                onChange={(e) => setFormData({ ...formData, confirmAccuracy: e.target.checked })}
                className="mt-0.5 rounded text-[#002147] focus:ring-[#002147]"
              />
              <span className="text-xs text-slate-800 leading-relaxed">
                I hereby declare that all statements, facts, and attached documents provided in
                this complaint are accurate to the best of my knowledge. I understand that
                submitting false claims is a breach of the ATU Student Code of Conduct. I acknowledge
                the Departmental Privacy Notice governing the handling of this submission.
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep('fill')}
              className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Edit Form</span>
            </button>

            <button
              type="button"
              disabled={submitting || !formData.confirmAccuracy}
              onClick={handleFinalSubmit}
              className="w-full sm:w-auto px-8 py-3 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-[#D4AF37] rounded-full animate-spin" />
                  <span>Submitting Official Complaint...</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 text-[#D4AF37]" />
                  <span>Confirm & Submit Complaint Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
