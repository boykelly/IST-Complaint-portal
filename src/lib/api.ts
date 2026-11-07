import {
  AuditLogItem,
  Complaint,
  ComplaintCategory,
  InstitutionalSettings,
  Programme,
  Role,
  StaffNotification,
  StaffUser,
} from '../types.ts';

const STAFF_TOKEN_STORAGE_KEY = 'atu_staff_session_token';

export function getStoredStaffToken(): string | null {
  try {
    return localStorage.getItem(STAFF_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredStaffToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(STAFF_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(STAFF_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

// Base fetch helper with error parsing and token header injection
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredStaffToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['x-session-token'] = token;
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // sends HTTP-only session cookies
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const rawError = data?.error;
    const message =
      typeof rawError === 'string'
        ? rawError
        : rawError && typeof rawError === 'object' && typeof rawError.message === 'string'
          ? rawError.message
          : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  // Public APIs
  public: {
    getConfig: () =>
      fetchJson<{
        settings: InstitutionalSettings;
        categories: ComplaintCategory[];
        programmes: Programme[];
        levels: string[];
        semesters: string[];
      }>('/api/public/config'),

    submitComplaint: (formData: FormData) =>
      fetchJson<{
        success: boolean;
        reference: string;
        trackingCode: string;
        message: string;
        submittedAt: string;
      }>('/api/public/complaints', {
        method: 'POST',
        body: formData,
      }),

    trackComplaint: (reference: string, trackingCode: string) =>
      fetchJson<{
        success: boolean;
        complaint: Complaint;
        trackToken: string;
      }>('/api/public/complaints/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, trackingCode }),
      }),

    replyToComplaint: (reference: string, formData: FormData) =>
      fetchJson<{
        success: boolean;
        message: string;
      }>(`/api/public/complaints/${encodeURIComponent(reference)}/reply`, {
        method: 'POST',
        body: formData,
      }),
  },

  // Auth APIs
  auth: {
    login: async (email: string, password: string) => {
      const data = await fetchJson<{
        success: boolean;
        token: string;
        user: StaffUser;
      }>('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (data.token) {
        setStoredStaffToken(data.token);
      }
      return data;
    },

    googleLogin: async (email: string, name: string, uid: string) => {
      const data = await fetchJson<{
        success: boolean;
        token: string;
        user: StaffUser;
      }>('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, uid }),
      });
      if (data.token) {
        setStoredStaffToken(data.token);
      }
      return data;
    },

    getMe: () => fetchJson<{ user: StaffUser }>('/api/auth/me'),

    changePassword: (currentPassword: string, newPassword: string) => {
      const token = getStoredStaffToken();
      return fetchJson<{ success: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, sessionToken: token }),
      });
    },

    logout: async () => {
      try {
        await fetchJson<{ success: boolean }>('/api/auth/logout', { method: 'POST' });
      } finally {
        setStoredStaffToken(null);
      }
      return { success: true };
    },
  },

  // Admin APIs
  admin: {
    getOverview: () =>
      fetchJson<{
        total: number;
        submitted: number;
        underReview: number;
        pendingInfo: number;
        referred: number;
        resolved: number;
        rejected: number;
        assignedToMe: number;
        unreadNotificationsCount: number;
      }>('/api/admin/overview'),

    getAnalytics: () =>
      fetchJson<{
        statusData: { name: string; value: number }[];
        categoryData: { name: string; count: number }[];
        levelData: { name: string; count: number }[];
        volumeData: { month: string; count: number }[];
      }>('/api/admin/analytics'),

    getComplaints: (params: Record<string, string | number>) => {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          searchParams.append(k, String(v));
        }
      });
      return fetchJson<{
        complaints: Complaint[];
        totalCount: number;
        totalPages: number;
        currentPage: number;
      }>(`/api/admin/complaints?${searchParams.toString()}`);
    },

    getComplaintById: (id: number) =>
      fetchJson<{ complaint: Complaint }>(`/api/admin/complaints/${id}`),

    recordPaperComplaint: (data: any) =>
      fetchJson<{
        success: boolean;
        reference: string;
        trackingCode: string;
        complaintId: number;
        message: string;
      }>('/api/admin/complaints/new-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    updateStatus: (id: number, status: string, explanation?: string) =>
      fetchJson<{ success: boolean; newStatus: string; message: string }>(
        `/api/admin/complaints/${id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, explanation }),
        }
      ),

    assignComplaint: (id: number, assigneeId: number | null) =>
      fetchJson<{ success: boolean; message: string }>(
        `/api/admin/complaints/${id}/assign`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ assigneeId }),
        }
      ),

    postOfficialResponse: (
      id: number,
      message: string,
      isInformationRequest?: boolean,
      senderRoleTitle?: string
    ) =>
      fetchJson<{ success: boolean; message: string }>(
        `/api/admin/complaints/${id}/response`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, isInformationRequest, senderRoleTitle }),
        }
      ),

    addInternalNote: (id: number, note: string) =>
      fetchJson<{ success: boolean; note: any; message: string }>(
        `/api/admin/complaints/${id}/notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note }),
        }
      ),

    getUsers: () => fetchJson<{ users: StaffUser[] }>('/api/admin/users'),

    createUser: (data: {
      name: string;
      email: string;
      phone: string;
      roleId: number;
      temporaryPassword: string;
    }) =>
      fetchJson<{ success: boolean; user: StaffUser; message: string }>(
        '/api/admin/users',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      ),

    updateUser: (id: number, data: { name?: string; phone?: string; roleId?: number }) =>
      fetchJson<{ success: boolean; message: string }>(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    toggleUserActive: (id: number) =>
      fetchJson<{ success: boolean; active: boolean; message: string }>(
        `/api/admin/users/${id}/toggle-active`,
        { method: 'PATCH' }
      ),

    resetUserPassword: (id: number, temporaryPassword: string) =>
      fetchJson<{ success: boolean; message: string }>(
        `/api/admin/users/${id}/reset-password`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ temporaryPassword }),
        }
      ),

    getRoles: () => fetchJson<{ roles: Role[] }>('/api/admin/roles'),

    updateRolePermissions: (id: number, permissions: string[], description?: string) =>
      fetchJson<{ success: boolean; message: string }>(`/api/admin/roles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions, description }),
      }),

    getSettings: () =>
      fetchJson<{
        settings: { key: string; value: string; description: string }[];
        categories: ComplaintCategory[];
        programmes: Programme[];
      }>('/api/admin/settings'),

    saveSettings: (settingsMap: Record<string, string>) =>
      fetchJson<{ success: boolean; message: string }>('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settingsMap }),
      }),

    addCategory: (data: { key: string; name: string; description: string; active?: boolean }) =>
      fetchJson<{ success: boolean; message: string }>('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    updateCategory: (id: number, data: any) =>
      fetchJson<{ success: boolean; message: string }>(`/api/admin/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),

    getAuditLogs: (page: number = 1, search?: string) =>
      fetchJson<{
        logs: AuditLogItem[];
        totalCount: number;
        totalPages: number;
        currentPage: number;
      }>(
        `/api/admin/audit-logs?page=${page}${
          search ? `&search=${encodeURIComponent(search)}` : ''
        }`
      ),

    getNotifications: () =>
      fetchJson<{ notifications: StaffNotification[] }>('/api/admin/notifications'),

    markNotificationRead: (id?: number) =>
      fetchJson<{ success: boolean }>('/api/admin/notifications/mark-read', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }),
  },
};
