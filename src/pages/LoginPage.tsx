import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signInWithRedirect } from 'firebase/auth';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { UniversityMonogram } from '../components/layout/UniversityMonogram.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useConfig } from '../context/ConfigContext.tsx';
import { auth, googleAuthProvider, GOOGLE_REDIRECT_PENDING_KEY } from '../lib/firebase.ts';

const GOOGLE_REDIRECT_PATH_KEY = 'atu_google_redirect_path';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading: authLoading, googleAuthError } = useAuth();
  const { settings } = useConfig();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const from = (location.state as any)?.from?.pathname || '/admin/dashboard';

  useEffect(() => {
    if (googleAuthError) {
      setGoogleLoading(false);
      setErrorMessage(googleAuthError);
      try {
        sessionStorage.removeItem(GOOGLE_REDIRECT_PATH_KEY);
      } catch {
        // Ignore storage errors while clearing a failed redirect attempt.
      }
    }
  }, [googleAuthError]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let destination = from;
    try {
      destination = sessionStorage.getItem(GOOGLE_REDIRECT_PATH_KEY) || from;
      sessionStorage.removeItem(GOOGLE_REDIRECT_PATH_KEY);
    } catch {
      // Fall back to the route captured before authentication.
    }
    navigate(destination, { replace: true });
  }, [from, isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!email || !password) {
      setErrorMessage('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error && err.message && err.message !== '[object Object]'
          ? err.message
          : 'Invalid email or password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setGoogleLoading(true);
    try {
      try {
        sessionStorage.setItem(GOOGLE_REDIRECT_PATH_KEY, from);
        sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, 'true');
      } catch {
        // The default dashboard remains a safe destination if storage is unavailable.
      }
      await signInWithRedirect(auth, googleAuthProvider);
    } catch (err: unknown) {
      console.error('Google Sign-In redirect error:', err);
      setGoogleLoading(false);
      setErrorMessage('Google sign-in could not be started. Please try again or use staff email sign-in.');
    }
  };

  if (authLoading || isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[#002147] border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-600">
            {googleLoading ? 'Redirecting to Google...' : 'Checking authentication...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-8 px-4 sm:px-6">
      <div className="max-w-md w-full space-y-5">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <UniversityMonogram size="md" customLogoUrl={settings.institution_logo_url} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Staff Portal Sign In
          </h1>
          <p className="text-sm text-slate-500">
            Department of Information Systems & Technology
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 sm:p-8 space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Google Sign-In with Firebase Auth */}
          <button
            type="button"
            disabled={googleLoading}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{googleLoading ? 'Signing in with Google...' : 'Sign in with Google'}</span>
          </button>

          <div className="relative my-3 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <span className="relative px-3 bg-white text-xs text-slate-400 font-medium">
              or use staff email
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="example@atu.edu.gh"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-2 focus:ring-[#002147] focus:outline-hidden"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 text-sm font-bold text-white bg-[#002147] hover:bg-[#001733] rounded-lg flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 mt-2"
            >
              {loading ? (
                <span>Signing In...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link to="/" className="text-sm text-slate-500 hover:text-slate-800 transition-colors">
            ← Return to Public Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
