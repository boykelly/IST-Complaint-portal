import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signOut as firebaseSignOut,
  UserCredential,
} from 'firebase/auth';
import { api } from '../lib/api.ts';
import { StaffUser } from '../types.ts';
import { auth, GOOGLE_REDIRECT_PENDING_KEY } from '../lib/firebase.ts';

let redirectResultPromise: Promise<UserCredential | null> | null = null;

function getGoogleAuthError(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error
    ? String(error.code)
    : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/cancelled-redirect-request':
    case 'auth/redirect-cancelled-by-user':
      return 'Google sign-in was cancelled. You can try again when ready.';
    case 'auth/unauthorized-domain':
      return 'Google sign-in is not enabled for this website domain. Please contact the portal administrator.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled for this Firebase project. Please contact the portal administrator.';
    case 'auth/network-request-failed':
      return 'Google sign-in could not connect. Check your internet connection and try again.';
    default:
      return 'Google sign-in could not be completed. Please try again or use staff email sign-in.';
  }
}

function getReadableError(error: unknown): string {
  if (error instanceof Error && error.message && error.message !== '[object Object]') {
    return error.message;
  }

  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; error?: unknown };
    if (typeof candidate.message === 'string' && candidate.message) return candidate.message;
    if (typeof candidate.error === 'string' && candidate.error) return candidate.error;
  }

  return getGoogleAuthError(error);
}

interface AuthContextType {
  user: StaffUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasPermission: (permission: string) => boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; mustChangePassword?: boolean }>;
  loginWithGoogle: (email: string, name: string, uid: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  googleAuthError: string;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  hasPermission: () => false,
  login: async () => ({ success: false }),
  loginWithGoogle: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  googleAuthError: '',
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [googleAuthError, setGoogleAuthError] = useState('');

  const refreshUser = async () => {
    try {
      const data = await api.auth.getMe();
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    let hasPendingRedirect = false;

    try {
      hasPendingRedirect = sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === 'true';
    } catch {
      // The custom session remains the source of truth if storage is unavailable.
    }

    const unsubscribe = onAuthStateChanged(auth, () => {
      // Firebase state is observed so returning redirect sessions are settled
      // before the custom staff session is refreshed.
    });

    if (hasPendingRedirect && !redirectResultPromise) {
      redirectResultPromise = getRedirectResult(auth);
    }

    Promise.all([
      api.auth.getMe().catch(() => null),
      hasPendingRedirect ? redirectResultPromise : Promise.resolve(null),
    ])
      .then(async ([sessionData, redirectResult]) => {
        if (!active) return;

        if (sessionData?.user) {
          setUser(sessionData.user);
        }

        if (redirectResult?.user) {
          if (!redirectResult.user.email) {
            throw new Error('No email was returned for this Google account.');
          }

          setGoogleAuthError('');
          await api.auth.googleLogin(
            redirectResult.user.email,
            redirectResult.user.displayName || redirectResult.user.email.split('@')[0],
            redirectResult.user.uid
          ).then((data) => {
            if (active) setUser(data.user);
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof Error && error.message.includes('No email')) {
          setGoogleAuthError(error.message);
        } else if (error instanceof Error && !('code' in error)) {
          setGoogleAuthError(getReadableError(error));
        } else {
          setGoogleAuthError(getReadableError(error));
        }
      })
      .finally(() => {
        if (hasPendingRedirect) {
          redirectResultPromise = null;
          try {
            sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
          } catch {
            // Ignore storage errors after the redirect has been consumed.
          }
        }
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = async (email: string, pass: string) => {
    const data = await api.auth.login(email, pass);
    setUser(data.user);
    return { success: true, mustChangePassword: data.user.mustChangePassword };
  };

  const loginWithGoogle = async (email: string, name: string, uid: string) => {
    const data = await api.auth.googleLogin(email, name, uid);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      await firebaseSignOut(auth).catch(() => {});
      setUser(null);
    }
  };

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    // Staff authentication is the access boundary for the admin workspace.
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        hasPermission,
        login,
        loginWithGoogle,
        logout,
        refreshUser,
        googleAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
