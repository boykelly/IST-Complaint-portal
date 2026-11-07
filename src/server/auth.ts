import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { roles, sessions, users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  roleId: number | null;
  roleName: string;
  active: boolean;
  mustChangePassword: boolean;
  permissions: string[];
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  sessionId?: string;
}

export const SESSION_COOKIE_NAME = 'atu_portal_session';

// Hash a plain password using bcrypt
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

// Compare plain password with hash
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Create a new session in database
export async function createSession(userId: number, req: Request): Promise<string> {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const ipAddress = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    ipAddress,
    userAgent,
    expiresAt,
  });

  return sessionId;
}

// Invalidate session (logout)
export async function revokeSession(sessionId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId));
}

// Invalidate all sessions for a user (e.g. when deactivated or password reset)
export async function revokeAllUserSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

// Extract authenticated user from session token
export async function getSessionUser(sessionId: string): Promise<AuthenticatedUser | null> {
  if (!sessionId) return null;

  const sessionRecords = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);

  if (sessionRecords.length === 0) return null;
  const session = sessionRecords[0];

  // Check expiration
  if (new Date() > new Date(session.expiresAt)) {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
    return null;
  }

  // Fetch user
  const userRecords = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (userRecords.length === 0) return null;
  const user = userRecords[0];

  // If user is deactivated, immediately revoke session!
  if (!user.active) {
    await db.delete(sessions).where(eq(sessions.id, sessionId));
    return null;
  }

  // Fetch permissions from role
  let permissions: string[] = [];
  if (user.roleId) {
    const roleRecords = await db
      .select()
      .from(roles)
      .where(eq(roles.id, user.roleId))
      .limit(1);

    if (roleRecords.length > 0 && Array.isArray(roleRecords[0].permissions)) {
      permissions = roleRecords[0].permissions;
    }
  }

  // Administrator role gets all permissions implicitly
  if (user.roleName === 'Administrator') {
    permissions = [
      'view_complaints',
      'assign_complaints',
      'change_status',
      'respond_complaints',
      'add_internal_notes',
      'export_reports',
      'record_paper_complaint',
      'manage_categories',
      'manage_programmes',
      'manage_users',
      'manage_roles',
      'manage_settings',
    ];
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    roleId: user.roleId,
    roleName: user.roleName,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    permissions,
  };
}

// Express Middleware: Require Staff Login
export async function requireStaffAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const sessionId =
    req.cookies?.[SESSION_COOKIE_NAME] ||
    (req.headers['x-session-token'] as string) ||
    bearerToken ||
    (req.body?.sessionToken as string);

  if (!sessionId) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const user = await getSessionUser(sessionId);
  if (!user) {
    res.clearCookie(SESSION_COOKIE_NAME);
    return res.status(401).json({ error: 'Session expired or account deactivated. Please sign in again.' });
  }

  req.user = user;
  req.sessionId = sessionId;
  next();
}

// Express Middleware: Check Specific Permission
export function requirePermission(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (req.user.roleName === 'Administrator') {
      return next();
    }

    if (!req.user.permissions.includes(permission)) {
      return res.status(403).json({
        error: `Permission denied. You do not have the required authority (${permission}).`,
      });
    }

    next();
  };
}
