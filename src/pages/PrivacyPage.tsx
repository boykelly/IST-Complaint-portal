import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  EyeOff,
  FileText,
  Home,
  Lock,
  Server,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useConfig } from '../context/ConfigContext.tsx';

export const PrivacyPage: React.FC = () => {
  const { settings } = useConfig();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#002147] flex items-center gap-1">
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">Privacy Notice</span>
      </nav>

      {/* Main Privacy Notice Card */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
        <div className="bg-[#002147] text-white p-6 sm:p-8 border-b-4 border-[#D4AF37]">
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-black tracking-wide uppercase">
            Departmental Privacy Notice & Student Data Governance
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {settings.institution_name || 'Accra Technical University'} •{' '}
            {settings.department_name || 'Information Systems and Technology Department'}
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6 text-xs text-slate-700 leading-relaxed">
          {/* Official Policy Statement */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 italic">
            "{settings.privacy_notice}"
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#D4AF37]" />
              <span>1. Information We Collect</span>
            </h2>
            <p>
              When you submit a complaint through the public portal, the Information Systems and
              Technology Department collects only the minimum information necessary to investigate and
              resolve your issue:
            </p>
            <ul className="list-disc list-inside space-y-1 pl-2 text-slate-600">
              <li>
                <strong>Student Identification:</strong> Full Name, Index Number, and academic
                programme.
              </li>
              <li>
                <strong>Contact Information:</strong> Phone number (for investigation queries) and
                optional email address (for tracking dispatch).
              </li>
              <li>
                <strong>Academic Context:</strong> Academic Level, Semester, Course Code, and Course
                Title (when the complaint is course-related).
              </li>
              <li>
                <strong>Grievance Details:</strong> Nature of Complaint, detailed Statement of
                Complaint, and optional uploaded evidence (result slips, attendance sheets, receipts).
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>2. Who Can Access Your Complaint</span>
            </h2>
            <p>
              Your complaint is treated with strict academic confidentiality. Access is restricted
              exclusively to:
            </p>
            <ul className="list-disc list-inside space-y-1 pl-2 text-slate-600">
              <li>
                The Head of Department (HOD) for administrative and disciplinary oversight.
              </li>
              <li>
                The Departmental Secretary for registration and procedural dispatch.
              </li>
              <li>
                Designated academic Reviewers or Lecturers formally assigned to investigate the
                specific script, score, or assessment discrepancy.
              </li>
            </ul>
            <p className="font-semibold text-slate-800">
              Other students cannot view, search, or access your complaint. No public student directory exists.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#D4AF37]" />
              <span>3. Cryptographic Tracking Security</span>
            </h2>
            <p>
              To protect student privacy without requiring public registration or account creation,
              each complaint is protected by a dual-credential mechanism:
            </p>
            <ul className="list-disc list-inside space-y-1 pl-2 text-slate-600">
              <li>
                A public <strong>Complaint Reference Number</strong> (e.g.{' '}
                <code className="text-[#002147] font-bold">IST-2026-000123</code>).
              </li>
              <li>
                A confidential <strong>Private Tracking Code</strong> (e.g.{' '}
                <code className="text-amber-700 font-bold">TRK-8F92-K4X9-2M7B</code>).
              </li>
            </ul>
            <p>
              Your Tracking Code is hashed with SHA-256 before storage in the database. Departmental
              staff and administrators never see your plain tracking code and cannot regenerate it.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#002147] uppercase tracking-wide flex items-center gap-2">
              <Server className="w-4 h-4 text-[#D4AF37]" />
              <span>4. Data Retention & Integrity</span>
            </h2>
            <p>
              Complaint records, status history, and uploaded evidentiary files are retained in
              accordance with Accra Technical University Academic Board regulations to resolve
              subsequent transcript verifications, graduation clearances, or senate appeals.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <Link
              to="/complaints/new"
              className="px-5 py-2.5 text-xs font-bold text-white bg-[#002147] hover:bg-[#002147]/90 rounded-lg shadow-sm"
            >
              Proceed to Submit Complaint
            </Link>
            <Link to="/" className="text-xs text-slate-600 hover:text-slate-900 font-medium">
              Back to Portal Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
