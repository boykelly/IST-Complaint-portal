import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// --- Roles ---
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), // e.g. Administrator, Head of Department, Secretary, Reviewer
  description: text('description').notNull().default(''),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
  isSystem: boolean('is_system').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Staff Users ---
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Optional Firebase Auth UID if signed in via Google
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  phone: text('phone').default(''),
  passwordHash: text('password_hash').notNull(),
  roleId: integer('role_id').references(() => roles.id),
  roleName: text('role_name').notNull().default('Reviewer'),
  active: boolean('active').notNull().default(true),
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  failedLoginAttempts: integer('failed_login_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until'),
  lastSignInAt: timestamp('last_sign_in_at'),
  createdById: integer('created_by_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// --- Server-side Revocable Sessions ---
export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(), // secure random session token
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Reference Data & Configuration ---
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  description: text('description').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const programmes = pgTable('programmes', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  department: text('department').notNull().default('Information Systems'),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const academicPeriods = pgTable('academic_periods', {
  id: serial('id').primaryKey(),
  year: text('year').notNull(), // e.g. "2025/2026"
  level: text('level').notNull(), // e.g. "Level 100", "Level 200", "Level 300", "Level 400"
  semester: text('semester').notNull(), // e.g. "First Semester", "Second Semester"
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const complaintCategories = pgTable('complaint_categories', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(), // e.g. "CONT_ASS", "MIDSEM", "END_OF_SEM", "OTHERS", "REGISTRATION", "LECTURER"
  name: text('name').notNull(),
  description: text('description').default(''),
  active: boolean('active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// --- Complaints Core ---
export const complaints = pgTable('complaints', {
  id: serial('id').primaryKey(),
  reference: text('reference').notNull().unique(), // e.g. IST-2026-000123
  trackingCodeHash: text('tracking_code_hash').notNull(), // sha256 hash of random tracking code
  studentName: text('student_name').notNull(),
  indexNumber: text('index_number').notNull(),
  phoneNumber: text('phone_number').notNull(),
  email: text('email'),
  programme: text('programme'),
  department: text('department').notNull().default('Information Systems and Technology Department'),
  courseCode: text('course_code'),
  courseTitle: text('course_title'),
  academicYearLevel: text('academic_year_level').notNull(),
  semester: text('semester').notNull(),
  statement: text('statement').notNull(),
  status: text('status').notNull().default('Submitted'), // Submitted, Under Review, Pending Student Information, Referred, Resolved, Rejected
  assignedToUserId: integer('assigned_to_user_id').references(() => users.id),
  source: text('source').notNull().default('online'), // online | staff_recorded
  recordedByStaffId: integer('recorded_by_staff_id').references(() => users.id),
  isOthersSelected: boolean('is_others_selected').notNull().default(false),
  othersSpecification: text('others_specification'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Join table for multiple selected complaint natures
export const complaintNatures = pgTable('complaint_natures', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  natureKey: text('nature_key').notNull(),
  natureLabel: text('nature_label').notNull(),
});

// Attachments
export const complaintAttachments = pgTable('complaint_attachments', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  originalFileName: text('original_file_name').notNull(),
  storedFileName: text('stored_file_name').notNull(),
  fileSize: integer('file_size').notNull(),
  mimeType: text('mime_type').notNull(),
  uploaderType: text('uploader_type').notNull().default('student'), // student | staff
  uploaderName: text('uploader_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Append-only Activity History
export const complaintActivities = pgTable('complaint_activities', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  actorType: text('actor_type').notNull(), // student | staff | system
  actorName: text('actor_name').notNull(),
  actorUserId: integer('actor_user_id').references(() => users.id),
  previousStatus: text('previous_status'),
  newStatus: text('new_status'),
  action: text('action').notNull(), // submitted, status_change, assigned, responded, student_replied, note_added, recorded
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Public Responses & Student Replies
export const complaintResponses = pgTable('complaint_responses', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  senderType: text('sender_type').notNull(), // staff | student
  senderName: text('sender_name').notNull(), // Role title or department name for staff privacy
  senderUserId: integer('sender_user_id').references(() => users.id),
  message: text('message').notNull(),
  isInformationRequest: boolean('is_information_request').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Internal Private Staff Notes
export const internalNotes = pgTable('internal_notes', {
  id: serial('id').primaryKey(),
  complaintId: integer('complaint_id')
    .references(() => complaints.id, { onDelete: 'cascade' })
    .notNull(),
  authorUserId: integer('author_user_id')
    .references(() => users.id)
    .notNull(),
  authorName: text('author_name').notNull(),
  note: text('note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// In-app Notifications for Staff
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  recipientUserId: integer('recipient_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  complaintReference: text('complaint_reference'),
  complaintId: integer('complaint_id'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Administrative Audit Trail
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUserId: integer('actor_user_id'),
  actorEmail: text('actor_email'),
  actorName: text('actor_name'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(), // user, role, complaint, setting, category
  targetId: text('target_id'),
  details: text('details'),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Rate limiting table for IP and index/phone protection
export const rateLimits = pgTable('rate_limits', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(), // e.g. "ip:1.2.3.4:submit" or "idx:01234:track"
  attempts: integer('attempts').notNull().default(1),
  firstAttemptAt: timestamp('first_attempt_at').defaultNow().notNull(),
  lockedUntil: timestamp('locked_until'),
});

// Relationships
export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
  assignedComplaints: many(complaints, { relationName: 'assignee' }),
  sessions: many(sessions),
  notes: many(internalNotes),
  notifications: many(notifications),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  assignedTo: one(users, {
    fields: [complaints.assignedToUserId],
    references: [users.id],
    relationName: 'assignee',
  }),
  recordedBy: one(users, {
    fields: [complaints.recordedByStaffId],
    references: [users.id],
  }),
  natures: many(complaintNatures),
  attachments: many(complaintAttachments),
  activities: many(complaintActivities),
  responses: many(complaintResponses),
  internalNotes: many(internalNotes),
}));

export const complaintNaturesRelations = relations(complaintNatures, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintNatures.complaintId],
    references: [complaints.id],
  }),
}));

export const complaintAttachmentsRelations = relations(complaintAttachments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintAttachments.complaintId],
    references: [complaints.id],
  }),
}));

export const complaintActivitiesRelations = relations(complaintActivities, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintActivities.complaintId],
    references: [complaints.id],
  }),
  actorUser: one(users, {
    fields: [complaintActivities.actorUserId],
    references: [users.id],
  }),
}));

export const complaintResponsesRelations = relations(complaintResponses, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintResponses.complaintId],
    references: [complaints.id],
  }),
}));

export const internalNotesRelations = relations(internalNotes, ({ one }) => ({
  complaint: one(complaints, {
    fields: [internalNotes.complaintId],
    references: [complaints.id],
  }),
  author: one(users, {
    fields: [internalNotes.authorUserId],
    references: [users.id],
  }),
}));
