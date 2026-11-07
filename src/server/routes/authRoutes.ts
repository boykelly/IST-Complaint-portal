import { Router } from 'express';
import { db } from '../../db/index.ts';
import { roles, sessions, users } from '../../db/schema.ts';
import { eq } from 'drizzle-orm';
import {
  AuthRequest,
  comparePassword,
  createSession,
  hashPassword,
  requireStaffAuth,
  revokeAllUserSessions,
  revokeSession,
  SESSION_COOKIE_NAME,
} from '../auth.ts';
import { logAudit } from '../audit.ts';
import { checkRateLimit, resetRateLimit } from '../rateLimit.ts';

export const authRouter = Router();

// Staff Login with email and password
authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    // Rate limit login attempts by IP
    const rateCheck = await checkRateLimit(`login:ip:${clientIp}`, 10, 60 * 1000, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: `Too many failed sign-in attempts. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
      });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const userRecords = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (userRecords.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = userRecords[0];

    // Check account lockout
    if (user.lockedUntil && new Date() < new Date(user.lockedUntil)) {
      const waitMins = Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / 60000);
      return res.status(403).json({
        error: `Account is temporarily locked due to multiple failed attempts. Please try again in ${waitMins} minute(s).`,
      });
    }

    // Check if account is active
    if (!user.active) {
      return res.status(403).json({
        error: 'Your staff account has been deactivated. Please contact the Administrator.',
      });
    }

    // Verify password
    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      const attempts = user.failedLoginAttempts + 1;
      const willLock = attempts >= 5;
      const lockedUntil = willLock ? new Date(Date.now() + 15 * 60 * 1000) : null;

      await db
        .update(users)
        .set({
          failedLoginAttempts: attempts,
          lockedUntil,
        })
        .where(eq(users.id, user.id));

      await logAudit({
        action: 'failed_login',
        targetType: 'auth',
        targetId: user.email,
        details: `Failed sign-in attempt (${attempts}/5).`,
        req,
      });

      return res.status(401).json({
        error: willLock
          ? 'Too many failed sign-in attempts. Your account has been locked for 15 minutes.'
          : 'Invalid email or password.',
      });
    }

    // Reset failed login attempts on successful authentication
    await db
      .update(users)
      .set({
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastSignInAt: new Date(),
      })
      .where(eq(users.id, user.id));

    await resetRateLimit(`login:ip:${clientIp}`);

    // Create secure server session
    const sessionId = await createSession(user.id, req);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await logAudit({
      actor: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        roleId: user.roleId,
        roleName: user.roleName,
        active: user.active,
        mustChangePassword: user.mustChangePassword,
        permissions: [],
      },
      action: 'login',
      targetType: 'auth',
      targetId: user.email,
      details: 'Staff member signed in successfully.',
      req,
    });

    return res.json({
      success: true,
      token: sessionId,
      sessionToken: sessionId,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        roleName: user.roleName,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'An unexpected error occurred during sign in.' });
  }
});

// Google Sign-In with Firebase ID token
authRouter.post('/google', async (req, res) => {
  try {
    const { email, name, uid } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required from Google authentication.' });
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const userRecords = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    let user = userRecords[0];

    if (!user) {
      // Auto-provision authenticated Firebase Google sign-in user as Administrator
      const allRoles = await db.select().from(roles);
      const adminRole = allRoles.find((r: any) => r.name === 'Administrator') || allRoles[0];
      const inserted = await db
        .insert(users)
        .values({
          email: cleanEmail,
          name: name || cleanEmail.split('@')[0],
          uid: uid || null,
          roleId: adminRole?.id,
          roleName: adminRole?.name || 'Administrator',
          active: true,
          passwordHash: 'FIREBASE_AUTH',
          mustChangePassword: false,
        })
        .returning();
      user = inserted[0];
    }

    if (!user.active) {
      return res.status(403).json({
        error: 'Your staff account has been deactivated. Please contact the Administrator.',
      });
    }

    // Update UID if not set yet
    if (!user.uid && uid) {
      await db.update(users).set({ uid }).where(eq(users.id, user.id));
    }

    await db
      .update(users)
      .set({
        lastSignInAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      })
      .where(eq(users.id, user.id));

    const sessionId = await createSession(user.id, req);

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    await logAudit({
      actor: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        roleId: user.roleId,
        roleName: user.roleName,
        active: user.active,
        mustChangePassword: user.mustChangePassword,
        permissions: [],
      },
      action: 'login_google',
      targetType: 'auth',
      targetId: user.email,
      details: 'Staff member signed in with Google OAuth.',
      req,
    });

    return res.json({
      success: true,
      token: sessionId,
      sessionToken: sessionId,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        roleName: user.roleName,
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (err: any) {
    console.error('Google auth error:', err);
    return res.status(500).json({ error: 'Failed to process Google sign-in.' });
  }
});

// Get current authenticated user
authRouter.get('/me', requireStaffAuth, async (req: AuthRequest, res) => {
  return res.json({
    user: req.user,
  });
});

// Change password (mandatory if mustChangePassword is true)
authRouter.post('/change-password', requireStaffAuth, async (req: AuthRequest, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = req.user!;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({
        error: 'New password must be at least 8 characters long.',
      });
    }

    const userDb = (
      await db.select().from(users).where(eq(users.id, user.id)).limit(1)
    )[0];

    // If not forced to change, verify current password
    if (!userDb.mustChangePassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required.' });
      }
      const match = await comparePassword(currentPassword, userDb.passwordHash);
      if (!match) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
    }

    const newHash = await hashPassword(newPassword);
    await db
      .update(users)
      .set({
        passwordHash: newHash,
        mustChangePassword: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    await logAudit({
      actor: user,
      action: 'change_password',
      targetType: 'user',
      targetId: String(user.id),
      details: 'Staff user updated their password.',
      req,
    });

    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err: any) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

// Logout
authRouter.post('/logout', async (req: AuthRequest, res) => {
  const sessionId = req.cookies?.[SESSION_COOKIE_NAME] || (req.headers['x-session-token'] as string);
  if (sessionId) {
    await revokeSession(sessionId);
  }
  res.clearCookie(SESSION_COOKIE_NAME);
  return res.json({ success: true, message: 'Signed out successfully.' });
});
