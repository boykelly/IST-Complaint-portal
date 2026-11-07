import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home, ShieldCheck } from 'lucide-react';
import { ComplaintForm } from '../components/complaint/ComplaintForm.tsx';

export const SubmitComplaintPage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#002147] flex items-center gap-1">
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-slate-800">Submit Complaint Form</span>
      </nav>

      {/* Main Complaint Form Component */}
      <ComplaintForm />

      {/* Assurance banner */}
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500 flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600" />
        <span>
          Your complaint is protected under the ATU Academic Confidentiality and Student Grievance Policy.
        </span>
      </div>
    </div>
  );
};
