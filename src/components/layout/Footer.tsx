import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext.tsx';
import { UniversityMonogram } from './UniversityMonogram.tsx';

export const Footer: React.FC = () => {
  const { settings } = useConfig();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t-4 border-[#D4AF37] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: University & Department Branding */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <UniversityMonogram
                size="md"
                customLogoUrl={settings.institution_logo_url}
              />
              <div>
                <h3 className="text-white font-bold tracking-tight text-sm uppercase">
                  {settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY'}
                </h3>
                <p className="text-xs text-amber-400 font-semibold uppercase tracking-wider">
                  {settings.department_name || 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT'}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              The official departmental complaint portal provides an equitable, confidential,
              and accountable system for students to submit academic assessments, registration,
              and administrative complaints directly to the Department of Information Systems and Technology (IST Department).
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-slate-800/80 px-3 py-1.5 rounded-md border border-slate-700 w-fit">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Compliant with ATU Academic Governance Standards</span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase border-b border-slate-700 pb-2">
              Student Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  to="/complaints/new"
                  className="hover:text-amber-300 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-[#D4AF37]">▸</span> Submit Complaint Form
                </Link>
              </li>
              <li>
                <Link
                  to="/track"
                  className="hover:text-amber-300 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-[#D4AF37]">▸</span> Track Complaint Status
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="hover:text-amber-300 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-[#D4AF37]">▸</span> Privacy & Confidentiality Notice
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-amber-300 transition-colors flex items-center gap-1.5"
                >
                  <span className="text-[#D4AF37]">▸</span> Staff Portal Access
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Department Contact Info */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-xs tracking-wider uppercase border-b border-slate-700 pb-2">
              Departmental Inquiries
            </h4>
            <div className="space-y-2 text-xs text-slate-400">
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>
                  Barnes Road, Accra Central, Technical University Campus, IST Directorate
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{settings.contact_email || 'ist@atu.edu.gh'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{settings.contact_phone || '+233 (0) 302 683 490'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright & disclaimer */}
        <div className="border-t border-slate-800 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-500 gap-2">
          <p>
            © {new Date().getFullYear()} {settings.institution_name || 'Accra Technical University'} —{' '}
            {settings.department_name || 'Information Systems and Technology Department'}. All rights reserved.
          </p>
          <div className="flex items-center space-x-4">
            <Link to="/privacy" className="hover:text-slate-400">
              Privacy Notice
            </Link>
            <span>•</span>
            <Link to="/login" className="hover:text-amber-400">
              Administrative Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
