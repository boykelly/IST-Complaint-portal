import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, FileText, Lock, LogOut, Menu, Search, User, X } from 'lucide-react';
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
    <header className="sticky top-0 z-40 w-full bg-white border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Title */}
          <Link to="/" className="flex items-center space-x-3 group">
            <UniversityMonogram size="md" customLogoUrl={settings.institution_logo_url} />
            <div>
              <span className="font-bold text-slate-900 group-hover:text-[#002147] transition-colors block leading-tight text-sm sm:text-base">
                ATU IST Complaint Portal
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block">
                Information Systems & Technology Department
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center space-x-2 text-sm">
            <Link
              to="/"
              className={`px-3.5 py-2 rounded-lg font-semibold transition-colors ${
                location.pathname === '/'
                  ? 'bg-slate-100 text-[#002147]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Home
            </Link>

            <Link
              to="/complaints/new"
              className={`px-3.5 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                location.pathname === '/complaints/new'
                  ? 'bg-[#002147] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-[#D4AF37]" />
              <span>Submit Complaint</span>
            </Link>

            <Link
              to="/track"
              className={`px-3.5 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                location.pathname === '/track'
                  ? 'bg-[#002147] text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span>Track Complaint</span>
            </Link>

            {/* Authenticated Staff Links & Profile Menu */}
            {isAuthenticated ? (
              <div className="flex items-center ml-3 pl-3 border-l border-slate-200 space-x-2.5">
                <Link
                  to="/admin/dashboard"
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors ${
                    isAdminRoute
                      ? 'bg-[#002147] text-white'
                      : 'bg-slate-100 text-[#002147] hover:bg-slate-200'
                  }`}
                >
                  Dashboard
                </Link>

                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-600" />
                    <span className="max-w-[120px] truncate">{user?.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {profileDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50"
                      onClick={() => setProfileDropdownOpen(false)}
                    >
                      <div className="px-3.5 py-2.5 border-b border-slate-100 text-sm">
                        <p className="font-bold text-slate-900 truncate">{user?.name}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                      </div>
                      <Link
                        to="/admin/profile"
                        className="block px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Profile Settings
                      </Link>
                      <button
                        onClick={logout}
                        className="w-full text-left px-3.5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
              >
                <Lock className="w-4 h-4 text-slate-500" />
                <span>Staff Login</span>
              </Link>
            )}
          </nav>

          {/* Mobile hamburger */}
          <div className="flex md:hidden items-center space-x-2">
            {isAuthenticated && (
              <Link
                to="/admin/dashboard"
                className="px-2.5 py-1 text-xs font-bold rounded bg-[#002147] text-white"
              >
                Dashboard
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 text-sm">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-slate-700 hover:bg-slate-50 font-medium"
          >
            Home
          </Link>
          <Link
            to="/complaints/new"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-slate-700 hover:bg-slate-50 font-medium"
          >
            Submit Complaint
          </Link>
          <Link
            to="/track"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-slate-700 hover:bg-slate-50 font-medium"
          >
            Track Complaint
          </Link>
          <Link
            to="/privacy"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-md text-slate-700 hover:bg-slate-50 font-medium"
          >
            Privacy Notice
          </Link>
          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <>
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md font-semibold text-[#002147] bg-slate-50"
                >
                  Staff Dashboard
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left block px-3 py-2 text-red-600 hover:bg-red-50 rounded-md font-medium"
                >
                  Sign Out ({user?.name})
                </button>
              </>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-slate-50"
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
