import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock, FileText, Lock, Search } from 'lucide-react';
import { UniversityMonogram } from '../components/layout/UniversityMonogram.tsx';
import { useConfig } from '../context/ConfigContext.tsx';

export const HomePage: React.FC = () => {
  const { settings } = useConfig();

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4 sm:py-8">
      {/* Hero Section */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 text-center shadow-xs">
        <div className="flex justify-center mb-5">
          <UniversityMonogram size="lg" customLogoUrl={settings.institution_logo_url} />
        </div>

        <p className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">
          {settings.institution_name || 'Accra Technical University'} • {settings.department_name || 'Department of Information Systems & Technology'}
        </p>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2 tracking-tight">
          Student Complaint Portal
        </h1>

        <p className="max-w-xl mx-auto text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
          Submit and track academic issues regarding continuous assessments, examinations, course registration, or results.
        </p>

        {/* Primary Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link
            to="/complaints/new"
            className="w-full sm:w-auto px-7 py-3 bg-[#002147] hover:bg-[#001733] text-white font-bold text-sm sm:text-base rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
          >
            <FileText className="w-4 h-4 text-[#D4AF37]" />
            <span>Submit a Complaint</span>
          </Link>

          <Link
            to="/track"
            className="w-full sm:w-auto px-7 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm sm:text-base rounded-xl transition-colors flex items-center justify-center gap-2 border border-slate-200 shadow-xs"
          >
            <Search className="w-4 h-4 text-slate-500" />
            <span>Track Existing Complaint</span>
          </Link>
        </div>
      </section>

      {/* 3 Simple Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#002147] flex items-center justify-center font-bold text-base mb-3.5">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">No Account Required</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Students can submit complaints directly using their index number and contact information.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-base mb-3.5">
            <CheckCircle className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">Private Tracking Code</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Get an instant reference number and private code to monitor review status and departmental replies.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-base mb-3.5">
            <Clock className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 text-base">Direct Department Review</h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            All submissions are reviewed directly by the Head of Department, Secretary, and assigned lecturers.
          </p>
        </div>
      </section>

      {/* Staff Notice */}
      <section className="bg-slate-100 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm border border-slate-200">
        <div className="flex items-center gap-2.5 text-slate-700 text-center sm:text-left">
          <Lock className="w-4.5 h-4.5 text-slate-500 shrink-0" />
          <span>Departmental staff or lecturer? Sign in with your institutional account.</span>
        </div>
        <Link
          to="/login"
          className="font-bold text-[#002147] hover:underline shrink-0"
        >
          Staff Login →
        </Link>
      </section>
    </div>
  );
};
