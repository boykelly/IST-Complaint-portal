import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { ComplaintForm } from '../components/complaint/ComplaintForm.tsx';

export const SubmitComplaintPage: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
      {/* Simple Breadcrumb */}
      <nav className="flex items-center space-x-2 text-sm text-slate-500">
        <Link to="/" className="hover:text-[#002147] flex items-center gap-1.5 font-medium">
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <ChevronRight className="w-4 h-4 text-slate-400" />
        <span className="font-semibold text-slate-800">Submit Complaint</span>
      </nav>

      {/* Main Complaint Form */}
      <ComplaintForm />
    </div>
  );
};
