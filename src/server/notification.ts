import { db } from '../db/index.ts';
import { notifications, users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export async function createStaffNotification(params: {
  recipientUserId: number;
  title: string;
  message: string;
  complaintReference?: string;
  complaintId?: number;
}) {
  try {
    await db.insert(notifications).values({
      recipientUserId: params.recipientUserId,
      title: params.title,
      message: params.message,
      complaintReference: params.complaintReference || null,
      complaintId: params.complaintId || null,
      isRead: false,
    });
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err);
  }
}

// Broadcast notification to all active staff with a specific role or permission
export async function broadcastToStaff(params: {
  roleNames?: string[];
  title: string;
  message: string;
  complaintReference?: string;
  complaintId?: number;
}) {
  try {
    const allUsers = await db.select().from(users).where(eq(users.active, true));
    for (const u of allUsers) {
      if (!params.roleNames || params.roleNames.includes(u.roleName)) {
        await createStaffNotification({
          recipientUserId: u.id,
          title: params.title,
          message: params.message,
          complaintReference: params.complaintReference,
          complaintId: params.complaintId,
        });
      }
    }
  } catch (err) {
    console.error('[Notification] Failed to broadcast notification:', err);
  }
}
