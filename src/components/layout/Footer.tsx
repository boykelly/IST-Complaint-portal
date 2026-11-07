import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext.tsx';
import { UniversityMonogram } from './UniversityMonogram.tsx';

export const Footer: React.FC = () => {
  const { settings } = useConfig();

  return (
    <footer className="bg-slate-900 text-slate-300 text-sm mt-auto border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center space-x-3.5">
            <UniversityMonogram size="sm" customLogoUrl={settings.institution_logo_url} />
            <div>
              <p className="text-white font-bold text-sm sm:text-base">
                {settings.institution_name || 'Accra Technical University'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {settings.department_name || 'Department of Information Systems & Technology'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm font-medium">
            <Link to="/complaints/new" className="hover:text-white transition-colors">
              Submit Complaint
            </Link>
            <Link to="/track" className="hover:text-white transition-colors">
              Track Status
            </Link>
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Notice
            </Link>
            <Link to="/login" className="text-amber-400 hover:text-amber-300 font-semibold transition-colors">
              Staff Portal
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-8 pt-5 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-400 gap-3">
          <p>© {new Date().getFullYear()} Accra Technical University. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>{settings.contact_email || 'ist@atu.edu.gh'}</span>
            <span>•</span>
            <span>{settings.contact_phone || '+233 (0) 302 683 490'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
