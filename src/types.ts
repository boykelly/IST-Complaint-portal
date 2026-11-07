export interface InstitutionalSettings {
  institution_name: string;
  department_name: string;
  portal_title: string;
  institution_logo_url: string;
  privacy_notice: string;
  contact_email: string;
  contact_phone: string;
  email_provider_configured: string;
  [key: string]: string;
}

export interface ComplaintCategory {
  id: number;
  key: string;
  name: string;
  description: string;
  active: boolean;
  sortOrder: number;
}

export interface Programme {
  id: number;
  code: string;
  name: string;
  department: string;
  active: boolean;
  sortOrder: number;
}

export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
}

export interface StaffUser {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  roleId: number | null;
  roleName: string;
  active: boolean;
  mustChangePassword: boolean;
  permissions: string[];
  lastSignInAt?: string;
  createdAt?: string;
}

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Pending Student Information'
  | 'Referred'
  | 'Resolved'
  | 'Rejected';

export interface ComplaintNature {
  key: string;
  label: string;
}

export interface ComplaintAttachment {
  id: number;
  originalFileName: string;
  fileSize: number;
  mimeType: string;
  uploaderType: 'student' | 'staff';
  uploaderName?: string;
  createdAt: string;
}

export interface ComplaintActivity {
  id: number;
  actorType: 'student' | 'staff' | 'system';
  actorName: string;
  actorUserId?: number | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  action: string;
  details?: string | null;
  createdAt: string;
}

export interface ComplaintResponse {
  id: number;
  senderType: 'staff' | 'student';
  senderName: string;
  senderUserId?: number | null;
  message: string;
  isInformationRequest: boolean;
  createdAt: string;
}

export interface InternalNote {
  id: number;
  complaintId: number;
  authorUserId: number;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface Complaint {
  id: number;
  reference: string;
  studentName: string;
  indexNumber: string;
  phoneNumber: string;
  email?: string | null;
  programme?: string | null;
  department: string;
  courseCode?: string | null;
  courseTitle?: string | null;
  academicYearLevel: string;
  semester: string;
  statement: string;
  status: ComplaintStatus;
  source: 'online' | 'staff_recorded';
  assignedToUserId?: number | null;
  assignedToName?: string | null;
  assignee?: StaffUser | null;
  recordedBy?: { id: number; name: string; email: string } | null;
  isOthersSelected: boolean;
  othersSpecification?: string | null;
  createdAt: string;
  updatedAt: string;
  natures?: ComplaintNature[];
  attachments?: ComplaintAttachment[];
  activities?: ComplaintActivity[];
  timeline?: ComplaintActivity[];
  responses?: ComplaintResponse[];
  internalNotes?: InternalNote[];
}

export interface StaffNotification {
  id: number;
  title: string;
  message: string;
  complaintReference?: string | null;
  complaintId?: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: number;
  actorUserId?: number | null;
  actorEmail?: string | null;
  actorName?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}
