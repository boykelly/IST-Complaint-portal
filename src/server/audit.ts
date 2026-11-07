import { Request } from 'express';
import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';
import { AuthenticatedUser } from './auth.ts';

export async function logAudit(params: {
  actor?: AuthenticatedUser | null;
  action: string;
  targetType: 'user' | 'complaint' | 'role' | 'setting' | 'category' | 'auth';
  targetId?: string;
  details?: string;
  req?: Request;
}) {
  try {
    const ipAddress =
      (params.req?.headers['x-forwarded-for'] as string) ||
      params.req?.socket?.remoteAddress ||
      'internal';

    await db.insert(auditLogs).values({
      actorUserId: params.actor ? params.actor.id : null,
      actorEmail: params.actor ? params.actor.email : null,
      actorName: params.actor ? params.actor.name : 'System',
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId || null,
      details: params.details || null,
      ipAddress,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err);
  }
}
