import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/layout/Footer.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ConfigProvider } from './context/ConfigContext.tsx';

// Public pages
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { PrivacyPage } from './pages/PrivacyPage.tsx';
import { SubmissionSuccessPage } from './pages/SubmissionSuccessPage.tsx';
import { SubmitComplaintPage } from './pages/SubmitComplaintPage.tsx';
import { TrackComplaintPage } from './pages/TrackComplaintPage.tsx';

// Admin pages
import { AuditLogPage } from './pages/admin/AuditLogPage.tsx';
import { ComplaintProcessPage } from './pages/admin/ComplaintProcessPage.tsx';
import { ComplaintsListPage } from './pages/admin/ComplaintsListPage.tsx';
import { DashboardPage } from './pages/admin/DashboardPage.tsx';
import { ProfilePage } from './pages/admin/ProfilePage.tsx';
import { RecordPaperComplaintPage } from './pages/admin/RecordPaperComplaintPage.tsx';
import { RolesPage } from './pages/admin/RolesPage.tsx';
import { SettingsPage } from './pages/admin/SettingsPage.tsx';
import { UsersPage } from './pages/admin/UsersPage.tsx';

// Public page wrapper that includes university top navbar and footer
const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-[#D4AF37]/30 selection:text-slate-900">
    <Navbar />
    <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {children}
    </main>
    <Footer />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <ConfigProvider>
        <AuthProvider>
          <Routes>
            {/* Public Student Routes */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/complaints/new"
              element={
                <PublicLayout>
                  <SubmitComplaintPage />
                </PublicLayout>
              }
            />
            <Route
              path="/complaints/submitted/:reference"
              element={
                <PublicLayout>
                  <SubmissionSuccessPage />
                </PublicLayout>
              }
            />
            <Route
              path="/track"
              element={
                <PublicLayout>
                  <TrackComplaintPage />
                </PublicLayout>
              }
            />
            <Route
              path="/track/:reference"
              element={
                <PublicLayout>
                  <TrackComplaintPage />
                </PublicLayout>
              }
            />
            <Route
              path="/privacy"
              element={
                <PublicLayout>
                  <PrivacyPage />
                </PublicLayout>
              }
            />
            <Route
              path="/login"
              element={
                <PublicLayout>
                  <LoginPage />
                </PublicLayout>
              }
            />

            {/* Staff Admin Routes (AdminLayout handles internal navbar, sidebar, and protection) */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<DashboardPage />} />
            <Route path="/admin/complaints" element={<ComplaintsListPage />} />
            <Route path="/admin/complaints/new" element={<RecordPaperComplaintPage />} />
            <Route path="/admin/complaints/:id" element={<ComplaintProcessPage />} />
            <Route path="/admin/users" element={<UsersPage />} />
            <Route path="/admin/roles" element={<RolesPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
            <Route path="/admin/audit-log" element={<AuditLogPage />} />
            <Route path="/admin/profile" element={<ProfilePage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ConfigProvider>
    </BrowserRouter>
  );
}
