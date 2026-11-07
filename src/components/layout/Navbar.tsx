import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  FileText,
  Lock,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useConfig } from '../../context/ConfigContext.tsx';
import { UniversityMonogram } from './UniversityMonogram.tsx';

export const Navbar: React.FC = () => {
  const { settings } = useConfig();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-xs">
      {/* Top institutional strip */}
      <div className="bg-[#002147] text-white text-xs py-1.5 px-4 sm:px-8 flex justify-between items-center border-b border-[#D4AF37]/30">
        <div className="flex items-center space-x-2 font-medium tracking-wide">
          <span className="text-[#D4AF37] font-semibold">★</span>
          <span className="font-semibold tracking-wider uppercase text-[11px] sm:text-xs">
            {settings.institution_name || 'ACCRA TECHNICAL UNIVERSITY'}
          </span>
          <span className="hidden sm:inline text-slate-400">|</span>
          <span className="hidden sm:inline text-slate-300 text-[11px]">
            {settings.department_name || 'INFORMATION SYSTEMS AND TECHNOLOGY DEPARTMENT'}
          </span>
        </div>
        <div className="flex items-center space-x-4 text-[11px] text-slate-300">
          <span className="hidden md:inline">Contact: {settings.contact_email}</span>
          {isAuthenticated ? (
            <span className="inline-flex items-center text-amber-300 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
              Staff Active ({user?.roleName})
            </span>
          ) : (
            <Link
              to="/login"
              className="text-amber-200/90 hover:text-white flex items-center gap-1 transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Staff Login</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main navigation bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Portal Brand */}
          <Link to="/" className="flex min-w-0 items-center space-x-3 group">
            <UniversityMonogram
              size="md"
              customLogoUrl={settings.institution_logo_url}
            />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 leading-tight group-hover:text-[#002147] transition-colors flex items-center gap-2">
                <span className="truncate">{settings.portal_title || 'ATU IST Complaint Portal'}</span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-500 font-medium truncate">
                Official Student Academic & Administrative Resolution Portal
              </p>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center space-x-1 sm:space-x-2 shrink-0">
            <Link
              to="/complaints/new"
              className={`px-3.5 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-1.5 ${
                location.pathname === '/complaints/new'
                  ? 'bg-[#002147] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#002147] hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Submit Complaint</span>
            </Link>

            <Link
              to="/track"
              className={`px-3.5 py-2 rounded-md text-sm font-semibold transition-all flex items-center gap-1.5 ${
                location.pathname === '/track'
                  ? 'bg-[#002147] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#002147] hover:bg-slate-100'
              }`}
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Track Complaint</span>
            </Link>

            <Link
              to="/privacy"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${
                location.pathname === '/privacy'
                  ? 'text-[#002147] font-semibold bg-slate-100'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Privacy Policy
            </Link>

            {/* Authenticated Staff Links & Profile Menu */}
            {isAuthenticated ? (
              <div className="flex items-center ml-2 pl-2 border-l border-slate-200 space-x-2">
                <Link
                  to="/admin/dashboard"
                  className={`px-3.5 py-1.5 rounded-md text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    isAdminRoute
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                      : 'bg-slate-100 text-[#002147] hover:bg-slate-200'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  <span>Staff Dashboard</span>
                </Link>

                {/* Profile dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 rounded-md border border-slate-200"
                  >
                    <User className="w-4 h-4 text-[#002147]" />
                    <span className="max-w-[120px] truncate">{user?.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>

                  {profileDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-52 bg-white rounded-lg shadow-lg border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <div className="px-3.5 py-2 border-b border-slate-100">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {user?.name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                        <span className="inline-block mt-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-800">
                          {user?.roleName}
                        </span>
                      </div>
                      <Link
                        to="/admin/profile"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>Profile & Security</span>
                      </Link>
                      <button
                        onClick={logout}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-[#002147]" />
                <span>Staff Portal</span>
              </Link>
            )}
          </nav>

          {/* Mobile menu toggle */}
          <div className="flex lg:hidden items-center space-x-2 shrink-0">
            {isAuthenticated && (
              <Link
                to="/admin/dashboard"
                className="px-2.5 py-1 text-xs font-bold rounded bg-amber-500 text-slate-950"
              >
                Dashboard
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-1">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Home Portal
          </Link>
          <Link
            to="/complaints/new"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-semibold text-[#002147] bg-slate-50"
          >
            Submit Student Complaint
          </Link>
          <Link
            to="/track"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Track Status with Code
          </Link>
          <Link
            to="/privacy"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:bg-slate-50"
          >
            Privacy Notice
          </Link>
          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <>
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md text-base font-bold text-amber-700 bg-amber-50"
                >
                  Go to Staff Dashboard
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
                >
                  Sign Out ({user?.name})
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-base font-medium text-slate-600 hover:bg-slate-50"
              >
                Staff Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
