import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Check, CheckCircle, Copy, Download, Search } from 'lucide-react';
import { useConfig } from '../context/ConfigContext.tsx';
import { generateOfficialComplaintPDF } from '../lib/pdf.ts';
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
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.6 },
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

  const handleDownloadPDF = () => {
    const mockComplaint: Complaint = {
      id: 1,
      reference,
      studentName,
      indexNumber,
      phoneNumber: '',
      email: '',
      department: settings.department_name || 'Information Systems and Technology Department',
      academicYearLevel: 'Level',
      semester: 'Semester',
      statement: 'Complaint registered.',
      status: 'Submitted',
      source: 'online',
      isOthersSelected: false,
      createdAt: state.submittedAt || new Date().toISOString(),
      updatedAt: state.submittedAt || new Date().toISOString(),
    };

    const doc = generateOfficialComplaintPDF({
      complaint: mockComplaint,
      settings,
      includeTrackingCode: true,
      trackingCode,
    });
    doc.save(`${reference}_Receipt.pdf`);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Complaint Submitted</h1>
          <p className="text-sm text-slate-600 mt-2">
            Your complaint has been received. Please save your reference and tracking code below.
          </p>
        </div>

        <div className="space-y-4 text-left">
          {/* Reference */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Reference Number
              </span>
              <p className="font-mono text-lg font-bold text-[#002147] mt-0.5">{reference}</p>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(reference, 'ref')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              {copiedRef ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copiedRef ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Tracking Code */}
          <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">
                Private Tracking Code
              </span>
              <p className="font-mono text-lg font-bold text-blue-950 mt-0.5">{trackingCode}</p>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(trackingCode, 'code')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#002147] rounded-lg hover:bg-[#001733] flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          Note: Keep this code confidential. You will need it to track your resolution or reply to the department.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <Link
            to={`/track?ref=${encodeURIComponent(reference)}&code=${encodeURIComponent(trackingCode)}`}
            className="w-full sm:flex-1 py-3 px-5 text-sm font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <Search className="w-4 h-4 text-[#D4AF37]" />
            <span>Track Status</span>
          </Link>

          <button
            type="button"
            onClick={handleDownloadPDF}
            className="w-full sm:w-auto py-3 px-5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200 cursor-pointer shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Download Receipt (PDF)</span>
          </button>
        </div>

        <div className="pt-2">
          <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-800">
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
