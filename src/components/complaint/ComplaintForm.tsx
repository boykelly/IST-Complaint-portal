import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, FileCheck, Send, Trash2, UploadCloud } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext.tsx';
import { api } from '../../lib/api.ts';

export const ComplaintForm: React.FC = () => {
  const navigate = useNavigate();
  const { settings, categories, programmes, levels, semesters } = useConfig();

  const [formData, setFormData] = useState({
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
    honeypot: '',
  });

  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.studentName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!formData.indexNumber.trim()) {
      setErrorMessage('Please enter your index number.');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setErrorMessage('Please enter your phone number.');
      return;
    }
    if (formData.natureKeys.length === 0) {
      setErrorMessage('Please select the nature of your complaint.');
      return;
    }
    if (isOthersChecked && !formData.othersSpecification.trim()) {
      setErrorMessage('Please specify the nature of your complaint.');
      return;
    }
    if (!formData.statement.trim() || formData.statement.trim().length < 15) {
      setErrorMessage('Please describe your issue (at least 15 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('studentName', formData.studentName.trim());
      data.append('indexNumber', formData.indexNumber.trim().toUpperCase());
      data.append('phoneNumber', formData.phoneNumber.trim());
      data.append('email', formData.email.trim());
      data.append('programme', formData.programme);
      data.append('department', formData.department);
      data.append('courseCode', formData.courseCode.trim().toUpperCase());
      data.append('courseTitle', formData.courseTitle.trim());
      data.append('academicYearLevel', formData.academicYearLevel);
      data.append('semester', formData.semester);
      data.append('statement', formData.statement.trim());
      data.append('natureKeys', JSON.stringify(formData.natureKeys));
      data.append('othersSpecification', formData.othersSpecification.trim());
      data.append('confirmAccuracy', 'true');
      data.append('portal_verification_code', formData.honeypot);

      files.forEach((file) => {
        data.append('attachments', file);
      });

      const res = await api.public.submitComplaint(data);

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
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      {/* Clean Header */}
      <div className="bg-[#002147] text-white p-6 sm:p-7">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Student Complaint Form</h1>
        <p className="text-sm text-slate-300 mt-1.5">
          Complete the details below. You will receive a reference number to track your resolution.
        </p>
      </div>

      {errorMessage && (
        <div className="m-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-7">
        {/* Honeypot */}
        <input
          type="text"
          className="hidden"
          value={formData.honeypot}
          onChange={(e) => setFormData({ ...formData, honeypot: e.target.value })}
          tabIndex={-1}
          autoComplete="off"
        />

        {/* Student Details Grid */}
        <div>
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-1 border-b border-slate-100">
            1. Student Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Samuel Mensah"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Index Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 01221014D"
                value={formData.indexNumber}
                onChange={(e) =>
                  setFormData({ ...formData, indexNumber: e.target.value.toUpperCase() })
                }
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase font-mono"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 0241234567"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email Address <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="email"
                placeholder="student@atu.edu.gh"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Programme of Study
              </label>
              <select
                value={formData.programme}
                onChange={(e) => setFormData({ ...formData, programme: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              >
                <option value="">Select Programme</option>
                {programmes.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Level</label>
                <select
                  value={formData.academicYearLevel}
                  onChange={(e) =>
                    setFormData({ ...formData, academicYearLevel: e.target.value })
                  }
                  className="w-full px-3 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                >
                  {levels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Semester</label>
                <select
                  value={formData.semester}
                  onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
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
        </div>

        {/* Course Info (Optional) */}
        <div className="pt-2 border-t border-slate-100">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-1 border-b border-slate-100">
            2. Course Details <span className="text-slate-400 font-normal lowercase">(optional)</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Course Code</label>
              <input
                type="text"
                placeholder="e.g. IST 301"
                value={formData.courseCode}
                onChange={(e) =>
                  setFormData({ ...formData, courseCode: e.target.value.toUpperCase() })
                }
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden uppercase font-mono"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">Course Title</label>
              <input
                type="text"
                placeholder="e.g. Database Systems"
                value={formData.courseTitle}
                onChange={(e) => setFormData({ ...formData, courseTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>
          </div>
        </div>

        {/* Nature of Complaint */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-sm font-bold text-slate-900 uppercase tracking-wider mb-2">
            3. Nature of Complaint <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { key: 'CONT_ASS', label: 'Continuous Assessment' },
              { key: 'MIDSEM', label: 'Mid-Semester Exam' },
              { key: 'END_OF_SEM', label: 'End of Semester' },
              { key: 'OTHERS', label: 'Other Issue' },
            ].map((item) => (
              <label
                key={item.key}
                className={`p-3.5 rounded-xl border text-sm cursor-pointer flex items-center gap-2.5 transition-colors ${
                  formData.natureKeys.includes(item.key)
                    ? 'border-[#002147] bg-blue-50/60 font-bold text-[#002147]'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 font-medium'
                }`}
              >
                <input
                  type="checkbox"
                  checked={formData.natureKeys.includes(item.key)}
                  onChange={() => handleNatureToggle(item.key)}
                  className="rounded w-4 h-4 text-[#002147] focus:ring-[#002147]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>

          {isOthersChecked && (
            <div className="mt-3.5">
              <input
                type="text"
                required
                placeholder="Please specify your complaint type"
                value={formData.othersSpecification}
                onChange={(e) =>
                  setFormData({ ...formData, othersSpecification: e.target.value })
                }
                className="w-full px-3.5 py-2.5 text-sm text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
              />
            </div>
          )}
        </div>

        {/* Statement of Complaint */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
            4. Statement of Complaint <span className="text-red-500">*</span>
          </label>
          <p className="text-xs sm:text-sm text-slate-500 mb-2">
            Explain the issue clearly (e.g. missing score, attendance query, registration error).
          </p>
          <textarea
            required
            rows={5}
            placeholder="Type your complaint statement here..."
            value={formData.statement}
            onChange={(e) => setFormData({ ...formData, statement: e.target.value })}
            className="w-full p-3.5 text-sm sm:text-base text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden leading-relaxed"
          />
        </div>

        {/* Attachments */}
        <div className="pt-2 border-t border-slate-100">
          <label className="block text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
            5. Attach Supporting Documents <span className="text-slate-400 font-normal lowercase">(optional)</span>
          </label>
          <p className="text-xs sm:text-sm text-slate-500 mb-2.5">
            Attach relevant result slips, receipts, or screenshots (PDF, JPG, PNG — max 10MB each).
          </p>

          <label className="border-2 border-dashed border-slate-300 hover:border-[#002147] bg-slate-50 hover:bg-white rounded-xl p-5 text-center cursor-pointer block transition-colors">
            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
              onChange={handleFileChange}
              className="hidden"
            />
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-1.5" />
            <span className="text-sm font-semibold text-[#002147]">Click to select files from device</span>
            <span className="block text-xs text-slate-500 mt-0.5">Maximum 5 files</span>
          </label>

          {files.length > 0 && (
            <div className="mt-3 space-y-2">
              {files.map((file, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-sm"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate font-medium text-slate-700">{file.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-sm font-semibold text-slate-500 hover:text-slate-800 order-2 sm:order-1"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-7 py-3 text-sm sm:text-base font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs order-1 sm:order-2"
          >
            {submitting ? (
              <span>Submitting...</span>
            ) : (
              <>
                <span>Submit Complaint</span>
                <Send className="w-4 h-4 text-[#D4AF37]" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
