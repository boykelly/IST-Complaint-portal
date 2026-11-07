import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home, Shield } from 'lucide-react';
import { useConfig } from '../context/ConfigContext.tsx';

export const PrivacyPage: React.FC = () => {
  const { settings } = useConfig();

  return (
    <div className="max-w-3xl mx-auto px-4 py-4 sm:py-6 space-y-4">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#002147] flex items-center gap-1">
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-medium text-slate-800">Privacy Notice</span>
      </nav>

      {/* Main Privacy Notice Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 sm:p-9 space-y-6 text-sm text-slate-700 leading-relaxed">
        <div className="flex items-center gap-3 pb-5 border-b border-slate-200">
          <Shield className="w-6 h-6 text-[#002147]" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Department Privacy Notice
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {settings.institution_name || 'Accra Technical University'} • {settings.department_name || 'Information Systems & Technology'}
            </p>
          </div>
        </div>

        <p className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-slate-800 text-sm sm:text-base italic leading-relaxed">
          "{settings.privacy_notice}"
        </p>

        <div className="space-y-2">
          <h2 className="font-bold text-slate-900 text-base">1. Information Collected</h2>
          <p>
            When you submit a complaint, we collect your name, index number, contact details, academic level, and complaint statement solely to investigate and resolve your academic query.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-bold text-slate-900 text-base">2. Confidentiality & Access</h2>
          <p>
            Your information is accessible only to authorized departmental officers (Head of Department, Secretary, and assigned lecturers). Other students cannot view your submissions.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="font-bold text-slate-900 text-base">3. Tracking Security</h2>
          <p>
            Each complaint is protected with a unique Reference Number and Private Tracking Code, allowing you to check progress and communicate securely without requiring a student account.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
          <Link
            to="/complaints/new"
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-xl transition-colors shadow-xs"
          >
            Submit Complaint
          </Link>
          <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-800">
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
};
