import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Home,
  Lock,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext.tsx';
import { generateOfficialComplaintPDF, printComplaintDocument } from '../lib/pdf.ts';
import { Complaint } from '../types.ts';

export const SubmissionSuccessPage: React.FC = () => {
  const { reference: paramRef } = useParams<{ reference: string }>();
  const location = useLocation();
  const { settings } = useConfig();

  const state = (location.state as any) || {};
  const reference = state.reference || paramRef || 'IST-2026-000000';
  const trackingCode = state.trackingCode || 'TRK-XXXX-XXXX-XXXX';
  const studentName = state.studentName || 'Student';
  const indexNumber = state.indexNumber || '';

  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    // Fire confetti celebration on successful submission
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#002147', '#D4AF37', '#10B981'],
      });
    } catch {
      // Ignore
    }
  }, []);

  const copyToClipboard = (text: string, type: 'ref' | 'code') => {
    navigator.clipboard.writeText(text);
    if (type === 'ref') {
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } else {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  // Mock object for immediate PDF download
  const mockComplaint: Complaint = {
    id: 1,
    reference,
    studentName,
    indexNumber,
    phoneNumber: '',
    email: '',
    department: settings.department_name || 'Information Systems and Technology Department',
    academicYearLevel: 'Official Registration',
    semester: 'Academic Semester',
    statement: 'Official student complaint registered in the ATU IST portal.',
    status: 'Submitted',
    source: 'online',
    isOthersSelected: false,
    createdAt: state.submittedAt || new Date().toISOString(),
    updatedAt: state.submittedAt || new Date().toISOString(),
  };

  const handleDownloadPDF = () => {
    const doc = generateOfficialComplaintPDF({
      complaint: mockComplaint,
      settings,
      includeTrackingCode: true,
      trackingCode,
    });
    doc.save(`${reference}_ATU_Complaint_Receipt.pdf`);
  };

  const handlePrint = () => {
    printComplaintDocument({
      complaint: mockComplaint,
      settings,
      trackingCode,
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Success Badge & Header */}
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden text-center">
        <div className="bg-[#002147] text-white p-8 border-b-4 border-[#D4AF37]">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-300 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-black tracking-wide uppercase">
            Complaint Submitted Successfully!
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 mt-2 max-w-md mx-auto">
            Your complaint has been received and logged in the Information Systems and Technology Department
            registry for review.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Reference & Tracking Code Cards */}
          <div className="space-y-4">
            {/* Reference Number */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                Official Reference Number
              </span>
              <div className="flex items-center justify-between mt-1">
                <span className="font-mono text-lg sm:text-xl font-bold text-[#002147] tracking-wider">
                  {reference}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(reference, 'ref')}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 transition-colors"
                >
                  {copiedRef ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Tracking Code */}
            <div className="bg-amber-50/70 border-2 border-amber-300/80 rounded-xl p-4 text-left">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-widest flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>Private Tracking Code (Confidential)</span>
                </span>
                <span className="text-[10px] font-semibold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded">
                  Required for Status Checks
                </span>
              </div>
              <div className="flex items-center justify-between mt-1.5">
                <span className="font-mono text-lg sm:text-xl font-black text-amber-950 tracking-wider">
                  {trackingCode}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(trackingCode, 'code')}
                  className="px-3 py-1.5 rounded-md text-xs font-bold bg-[#002147] text-white hover:bg-[#002147]/90 flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Critical Security Warning */}
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-left flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-800 space-y-1">
              <p className="font-bold text-red-900">
                CRITICAL WARNING: Copy or download your tracking code now!
              </p>
              <p className="leading-relaxed">
                For student privacy and strict application security, tracking codes are stored as
                one-way hashes in our database. <strong>University staff cannot retrieve this code for you if lost.</strong>
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="w-full py-2.5 px-4 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#002147]" />
              <span>Download A4 Receipt (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full py-2.5 px-4 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#002147]" />
              <span>Print Submission Slip</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              to={`/track?ref=${encodeURIComponent(reference)}&code=${encodeURIComponent(
                trackingCode
              )}`}
              className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-sm flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4 text-[#D4AF37]" />
              <span>Track Complaint Status Now</span>
            </Link>

            <Link
              to="/complaints/new"
              className="text-xs text-slate-600 hover:text-slate-900 font-medium"
            >
              Submit Another Complaint
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
