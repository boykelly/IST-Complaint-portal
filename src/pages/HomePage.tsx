import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck,
  FileEdit,
  GraduationCap,
  Lock,
  Search,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { UniversityMonogram } from '../components/layout/UniversityMonogram.tsx';
import { useConfig } from '../context/ConfigContext.tsx';

export const HomePage: React.FC = () => {
  const { settings } = useConfig();

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="relative bg-[#002147] text-white overflow-hidden rounded-2xl shadow-xl border-b-4 border-[#D4AF37]">
        {/* Subtle patterned backdrop */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative max-w-5xl mx-auto px-6 py-14 sm:py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>Information Systems & Technology Directorate</span>
          </div>

          <div className="flex justify-center mb-2">
            <div className="p-2 bg-white rounded-2xl shadow-xl border border-[#D4AF37]/40 inline-flex items-center justify-center">
              <UniversityMonogram
                size="xl"
                customLogoUrl={settings.institution_logo_url}
              />
            </div>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-black tracking-tight text-white uppercase">
            {settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY'}
          </h1>
          <h2 className="text-base sm:text-xl text-[#D4AF37] font-semibold tracking-wide uppercase">
            {settings.department_name || 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT'}
          </h2>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
            The official digital complaint management portal. Submit, monitor, and resolve
            continuous assessments, mid-semester, end-of-semester examination queries,
            registration challenges, and academic record matters with full accountability.
          </p>

          {/* Primary Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/complaints/new"
              className="w-full sm:w-auto px-8 py-3.5 bg-[#D4AF37] hover:bg-[#c5a030] text-slate-950 font-bold text-sm rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>Submit Student Complaint</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/track"
              className="w-full sm:w-auto px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/30 font-semibold text-sm rounded-xl backdrop-blur-xs transition-all flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4 text-amber-300" />
              <span>Track Complaint Status</span>
            </Link>
          </div>

          {/* Key Trust Signals */}
          <div className="pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs text-slate-300">
            <div className="flex flex-col items-center">
              <span className="text-[#D4AF37] font-bold text-sm">No Login Needed</span>
              <span className="text-[11px] text-slate-400">Public student access</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[#D4AF37] font-bold text-sm">Private Tracking Code</span>
              <span className="text-[11px] text-slate-400">Cryptographically hashed</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[#D4AF37] font-bold text-sm">A4 PDF Receipt</span>
              <span className="text-[11px] text-slate-400">Downloadable & printable</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[#D4AF37] font-bold text-sm">Official Oversight</span>
              <span className="text-[11px] text-slate-400">HOD & Review Officers</span>
            </div>
          </div>
        </div>
      </section>

      {/* Scope of Complaints Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
            Comprehensive Academic Support
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            Types of Complaints Handled by the Department
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            This portal digitises the official paper complaint form for continuous assessment,
            examination scripts, registration, and administrative discrepancies.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-[#002147] transition-all">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#002147] flex items-center justify-center font-bold text-sm mb-4 border border-blue-100">
              01
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">Continuous Assessment (CA)</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Missing quiz grades, interim class test marks, lab assessment discrepancies, or
              assignment submission records.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-[#002147] transition-all">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-sm mb-4 border border-amber-100">
              02
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">Mid-Semester Examinations</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mid-semester examination mark omissions, script remarking requests, or exam room
              attendance verification.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-[#002147] transition-all">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm mb-4 border border-emerald-100">
              03
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">End of Semester Results</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Published result slip errors, missing final grades, incomplete grading flags, and
              academic transcript alignment.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-[#002147] transition-all">
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-sm mb-4 border border-purple-100">
              04
            </div>
            <h4 className="font-bold text-slate-900 text-sm mb-1">Registration & Other Issues</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Course registration bottlenecks, indexing errors, lecturer-related feedback, and
              general departmental administration.
            </p>
          </div>
        </div>
      </section>

      {/* How the Portal Works (Step by Step) */}
      <section className="bg-slate-50 border-y border-slate-200 py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h3 className="text-xl sm:text-2xl font-bold text-[#002147]">
              How the Complaint Process Operates
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              A transparent, three-step journey from submission to official departmental resolution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 text-center relative">
              <div className="w-12 h-12 rounded-full bg-[#002147] text-[#D4AF37] font-bold text-lg flex items-center justify-center mx-auto mb-4 shadow-sm">
                1
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-2">Submit Without Account</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Fill in Section A with your student index, contact details, academic level, nature of
                complaint, and statement. Attach evidence if available.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 text-center relative">
              <div className="w-12 h-12 rounded-full bg-[#002147] text-[#D4AF37] font-bold text-lg flex items-center justify-center mx-auto mb-4 shadow-sm">
                2
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-2">Secure Reference & Code</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                You receive a Reference Number (e.g. IST-2026-000123) and a random Tracking Code.
                Download your official A4 PDF confirmation receipt immediately.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-xs border border-slate-200 text-center relative">
              <div className="w-12 h-12 rounded-full bg-[#002147] text-[#D4AF37] font-bold text-lg flex items-center justify-center mx-auto mb-4 shadow-sm">
                3
              </div>
              <h4 className="font-bold text-slate-900 text-sm mb-2">Live Status & Resolution</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Check progress anytime at <code className="bg-slate-100 px-1 py-0.5 rounded text-[#002147]">/track</code>.
                Review official responses from the department and provide additional info if requested.
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/complaints/new"
              className="inline-flex items-center gap-2 px-6 py-3 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-sm"
            >
              <span>Begin Complaint Submission</span>
              <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Staff Administrative Notice */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center space-x-3 text-left">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
              <Lock className="w-5 h-5 text-[#002147]" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">Are you an IST Staff Member?</h4>
              <p className="text-xs text-slate-500">
                Departmental reviewers, the Secretary, and Head of Department can access the
                management portal.
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="px-4 py-2 text-xs font-bold text-[#002147] bg-slate-100 hover:bg-slate-200 rounded-lg shrink-0 border border-slate-200"
          >
            Staff Login Portal →
          </Link>
        </div>
      </section>
    </div>
  );
};
