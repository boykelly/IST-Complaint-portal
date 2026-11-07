import { Router } from 'express';
import { db } from '../../db/index.ts';
import {
  academicPeriods,
  auditLogs,
  complaintActivities,
  complaintAttachments,
  complaintCategories,
  complaintNatures,
  complaintResponses,
  complaints,
  internalNotes,
  notifications,
  programmes,
  roles,
  settings,
  users,
} from '../../db/schema.ts';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { logAudit } from '../audit.ts';
import {
  AuthRequest,
  hashPassword,
  requirePermission,
  requireStaffAuth,
  revokeAllUserSessions,
} from '../auth.ts';
import { createStaffNotification } from '../notification.ts';
import {
  generateReferenceNumber,
  generateTrackingCode,
  hashTrackingCode,
} from './publicRoutes.ts';

export const adminRouter = Router();

// All admin routes require staff authentication
adminRouter.use(requireStaffAuth);

// ----------------------------------------------------
// 1. Overview & Analytics
// ----------------------------------------------------
adminRouter.get('/overview', async (req: AuthRequest, res) => {
  try {
    const user = req.user!;

    // Counts by status
    const allComplaints = await db.select().from(complaints);
    const total = allComplaints.length;
    const submitted = allComplaints.filter((c) => c.status === 'Submitted').length;
    const underReview = allComplaints.filter((c) => c.status === 'Under Review').length;
    const pendingInfo = allComplaints.filter(
      (c) => c.status === 'Pending Student Information'
    ).length;
    const referred = allComplaints.filter((c) => c.status === 'Referred').length;
    const resolved = allComplaints.filter((c) => c.status === 'Resolved').length;
    const rejected = allComplaints.filter((c) => c.status === 'Rejected').length;
    const assignedToMe = allComplaints.filter((c) => c.assignedToUserId === user.id).length;

    // Unread notifications count
    const unreadNotifs = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(
        and(eq(notifications.recipientUserId, user.id), eq(notifications.isRead, false))
      );

    return res.json({
      total,
      submitted,
      underReview,
      pendingInfo,
      referred,
      resolved,
      rejected,
      assignedToMe,
      unreadNotificationsCount: Number(unreadNotifs[0]?.count || 0),
    });
  } catch (err: any) {
    console.error('Overview stats error:', err);
    return res.status(500).json({ error: 'Failed to load overview data.' });
  }
});

adminRouter.get('/analytics', async (_req, res) => {
  try {
    const allComplaints = await db.select().from(complaints);
    const allNatures = await db.select().from(complaintNatures);

    // Status breakdown
    const statusCounts: Record<string, number> = {
      Submitted: 0,
      'Under Review': 0,
      'Pending Student Information': 0,
      Referred: 0,
      Resolved: 0,
      Rejected: 0,
    };
    allComplaints.forEach((c) => {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
    });

    const statusData = Object.entries(statusCounts).map(([name, count]) => ({
      name,
      value: count,
    }));

    // Category / Nature breakdown
    const natureCounts: Record<string, number> = {};
    allNatures.forEach((n) => {
      natureCounts[n.natureLabel] = (natureCounts[n.natureLabel] || 0) + 1;
    });

    const categoryData = Object.entries(natureCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Level breakdown
    const levelCounts: Record<string, number> = {};
    allComplaints.forEach((c) => {
      const lvl = c.academicYearLevel || 'Unspecified';
      levelCounts[lvl] = (levelCounts[lvl] || 0) + 1;
    });

    const levelData = Object.entries(levelCounts).map(([name, count]) => ({
      name,
      count,
    }));

    // Volume over time (grouped by month or week)
    const monthMap: Record<string, number> = {};
    allComplaints.forEach((c) => {
      const date = new Date(c.createdAt);
      const key = `${date.toLocaleString('en-US', { month: 'short' })} ${date.getFullYear()}`;
      monthMap[key] = (monthMap[key] || 0) + 1;
    });

    const volumeData = Object.entries(monthMap).map(([month, count]) => ({
      month,
      count,
    }));

    return res.json({
      statusData,
      categoryData,
      levelData,
      volumeData,
    });
  } catch (err: any) {
    console.error('Analytics error:', err);
    return res.status(500).json({ error: 'Failed to load analytics.' });
  }
});

// ----------------------------------------------------
// 2. Complaint Management
// ----------------------------------------------------
adminRouter.get('/complaints', async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const {
      search,
      status,
      category,
      level,
      semester,
      assigneeId,
      source,
      page = '1',
      limit = '15',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 15));
    const offset = (pageNum - 1) * limitNum;

    // Reviewer-only restriction: if reviewer and lacks general view_complaints permission or assigned filter
    const isReviewerOnly =
      user.roleName === 'Reviewer / Lecturer' &&
      !user.permissions.includes('manage_users');

    let queryConditions: any[] = [];

    if (isReviewerOnly) {
      queryConditions.push(eq(complaints.assignedToUserId, user.id));
    } else if (assigneeId) {
      if (assigneeId === 'unassigned') {
        queryConditions.push(sql`${complaints.assignedToUserId} IS NULL`);
      } else {
        queryConditions.push(eq(complaints.assignedToUserId, parseInt(assigneeId as string, 10)));
      }
    }

    if (status && status !== 'ALL') {
      queryConditions.push(eq(complaints.status, status as string));
    }

    if (level && level !== 'ALL') {
      queryConditions.push(eq(complaints.academicYearLevel, level as string));
    }

    if (semester && semester !== 'ALL') {
      queryConditions.push(eq(complaints.semester, semester as string));
    }

    if (source && source !== 'ALL') {
      queryConditions.push(eq(complaints.source, source as string));
    }

    if (search && String(search).trim()) {
      const s = `%${String(search).trim()}%`;
      queryConditions.push(
        or(
          ilike(complaints.reference, s),
          ilike(complaints.studentName, s),
          ilike(complaints.indexNumber, s),
          ilike(complaints.phoneNumber, s),
          ilike(complaints.courseCode, s)
        )
      );
    }

    const whereClause =
      queryConditions.length > 0 ? and(...queryConditions) : undefined;

    // Get total count
    const countRes = await db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(whereClause);
    const totalCount = Number(countRes[0]?.count || 0);

    // Get paginated complaints
    const complaintsList = await db
      .select({
        id: complaints.id,
        reference: complaints.reference,
        studentName: complaints.studentName,
        indexNumber: complaints.indexNumber,
        phoneNumber: complaints.phoneNumber,
        email: complaints.email,
        programme: complaints.programme,
        academicYearLevel: complaints.academicYearLevel,
        semester: complaints.semester,
        courseCode: complaints.courseCode,
        courseTitle: complaints.courseTitle,
        status: complaints.status,
        source: complaints.source,
        assignedToUserId: complaints.assignedToUserId,
        isOthersSelected: complaints.isOthersSelected,
        othersSpecification: complaints.othersSpecification,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .where(whereClause)
      .orderBy(desc(complaints.createdAt))
      .limit(limitNum)
      .offset(offset);

    // Fetch assigned users and natures
    const allUsers = await db.select().from(users);
    const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

    const complaintIds = complaintsList.map((c) => c.id);
    let naturesList: any[] = [];
    if (complaintIds.length > 0) {
      naturesList = await db
        .select()
        .from(complaintNatures)
        .where(inArray(complaintNatures.complaintId, complaintIds));
    }

    const naturesByComplaint = new Map<number, { key: string; label: string }[]>();
    naturesList.forEach((n) => {
      const arr = naturesByComplaint.get(n.complaintId) || [];
      arr.push({ key: n.natureKey, label: n.natureLabel });
      naturesByComplaint.set(n.complaintId, arr);
    });

    const enriched = complaintsList.map((c) => ({
      ...c,
      assignedToName: c.assignedToUserId ? userMap.get(c.assignedToUserId) || null : null,
      natures: naturesByComplaint.get(c.id) || [],
    }));

    return res.json({
      complaints: enriched,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum),
      currentPage: pageNum,
    });
  } catch (err: any) {
    console.error('Complaints list error:', err);
    return res.status(500).json({ error: 'Failed to fetch complaints list.' });
  }
});

// Single Complaint Details
adminRouter.get('/complaints/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const user = req.user!;

    const complaintRecords = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, id))
      .limit(1);

    if (complaintRecords.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const complaint = complaintRecords[0];

    // Check if reviewer-only permission applies
    if (
      user.roleName === 'Reviewer / Lecturer' &&
      !user.permissions.includes('manage_users') &&
      complaint.assignedToUserId !== user.id
    ) {
      return res.status(403).json({ error: 'You are not assigned to this complaint.' });
    }

    const natures = await db
      .select()
      .from(complaintNatures)
      .where(eq(complaintNatures.complaintId, id));

    const attachments = await db
      .select()
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, id))
      .orderBy(complaintAttachments.createdAt);

    const activities = await db
      .select()
      .from(complaintActivities)
      .where(eq(complaintActivities.complaintId, id))
      .orderBy(complaintActivities.createdAt);

    const responses = await db
      .select()
      .from(complaintResponses)
      .where(eq(complaintResponses.complaintId, id))
      .orderBy(complaintResponses.createdAt);

    const notes = await db
      .select()
      .from(internalNotes)
      .where(eq(internalNotes.complaintId, id))
      .orderBy(internalNotes.createdAt);

    // Get assignee details
    let assignee = null;
    if (complaint.assignedToUserId) {
      const u = await db
        .select({ id: users.id, name: users.name, email: users.email, roleName: users.roleName })
        .from(users)
        .where(eq(users.id, complaint.assignedToUserId))
        .limit(1);
      if (u.length > 0) assignee = u[0];
    }

    // Get recorder details if recorded by staff
    let recordedBy = null;
    if (complaint.recordedByStaffId) {
      const u = await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, complaint.recordedByStaffId))
        .limit(1);
      if (u.length > 0) recordedBy = u[0];
    }

    return res.json({
      complaint: {
        ...complaint,
        assignee,
        recordedBy,
        natures: natures.map((n) => ({ key: n.natureKey, label: n.natureLabel })),
        attachments,
        activities,
        responses,
        internalNotes: notes,
      },
    });
  } catch (err: any) {
    console.error('Complaint detail error:', err);
    return res.status(500).json({ error: 'Failed to fetch complaint details.' });
  }
});

// Record Complaint on Paper (Secretary / Staff on behalf of student)
adminRouter.post('/complaints/new-paper', requirePermission('record_paper_complaint'), async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const {
      studentName,
      indexNumber,
      phoneNumber,
      email,
      programme,
      department,
      courseCode,
      courseTitle,
      academicYearLevel,
      semester,
      statement,
      natureKeys,
      othersSpecification,
    } = req.body;

    if (!studentName || !indexNumber || !phoneNumber || !academicYearLevel || !semester || !statement) {
      return res.status(400).json({ error: 'Please provide all required student and academic fields.' });
    }

    const cleanIndex = indexNumber.trim().toUpperCase();
    const reference = await generateReferenceNumber();
    const trackingCode = generateTrackingCode();
    const trackingCodeHash = hashTrackingCode(trackingCode);

    const isOthersSelected = Array.isArray(natureKeys) && natureKeys.includes('OTHERS');

    const insertedComplaints = await db
      .insert(complaints)
      .values({
        reference,
        trackingCodeHash,
        studentName: studentName.trim(),
        indexNumber: cleanIndex,
        phoneNumber: phoneNumber.trim(),
        email: email ? email.trim() : null,
        programme: programme ? programme.trim() : null,
        department: department || 'Information Systems and Technology Department',
        courseCode: courseCode ? courseCode.trim().toUpperCase() : null,
        courseTitle: courseTitle ? courseTitle.trim() : null,
        academicYearLevel,
        semester,
        statement: statement.trim(),
        status: 'Submitted',
        source: 'staff_recorded',
        recordedByStaffId: user.id,
        isOthersSelected,
        othersSpecification: isOthersSelected ? othersSpecification : null,
      })
      .returning();

    const complaint = insertedComplaints[0];

    // Save nature keys
    const categories = await db.select().from(complaintCategories);
    const catMap = new Map(categories.map((c) => [c.key, c.name]));

    if (Array.isArray(natureKeys)) {
      for (const k of natureKeys) {
        await db.insert(complaintNatures).values({
          complaintId: complaint.id,
          natureKey: k,
          natureLabel: catMap.get(k) || k,
        });
      }
    }

    // Insert activity history
    await db.insert(complaintActivities).values({
      complaintId: complaint.id,
      actorType: 'staff',
      actorName: user.name,
      actorUserId: user.id,
      action: 'paper_recorded',
      details: `Complaint recorded from paper form by ${user.name} (${user.roleName}).`,
      newStatus: 'Submitted',
    });

    await logAudit({
      actor: user,
      action: 'record_paper_complaint',
      targetType: 'complaint',
      targetId: reference,
      details: `Recorded complaint on paper for ${studentName} (${cleanIndex}).`,
      req,
    });

    return res.json({
      success: true,
      reference,
      trackingCode,
      complaintId: complaint.id,
      message: 'Complaint recorded on behalf of student successfully.',
    });
  } catch (err: any) {
    console.error('Record paper error:', err);
    return res.status(500).json({ error: 'Failed to record paper complaint.' });
  }
});

// Change Status
adminRouter.patch('/complaints/:id/status', requirePermission('change_status'), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status, explanation } = req.body;
    const user = req.user!;

    const validStatuses = [
      'Submitted',
      'Under Review',
      'Pending Student Information',
      'Referred',
      'Resolved',
      'Rejected',
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid complaint status value.' });
    }

    const complaintRecords = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    if (complaintRecords.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const complaint = complaintRecords[0];
    const prevStatus = complaint.status;

    await db
      .update(complaints)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, id));

    // Record Activity
    await db.insert(complaintActivities).values({
      complaintId: id,
      actorType: 'staff',
      actorName: user.name,
      actorUserId: user.id,
      previousStatus: prevStatus,
      newStatus: status,
      action: 'status_change',
      details: explanation ? explanation.trim() : `Status changed from ${prevStatus} to ${status}.`,
    });

    await logAudit({
      actor: user,
      action: 'status_change',
      targetType: 'complaint',
      targetId: complaint.reference,
      details: `Status changed from ${prevStatus} to ${status}. Details: ${explanation || 'none'}`,
      req,
    });

    return res.json({
      success: true,
      newStatus: status,
      message: `Complaint status updated to ${status}.`,
    });
  } catch (err: any) {
    console.error('Status change error:', err);
    return res.status(500).json({ error: 'Failed to update complaint status.' });
  }
});

// Assign Reviewer
adminRouter.patch('/complaints/:id/assign', requirePermission('assign_complaints'), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { assigneeId } = req.body;
    const user = req.user!;

    const complaintRecords = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    if (complaintRecords.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const complaint = complaintRecords[0];

    let assigneeName = 'Unassigned';
    let targetUserId: number | null = null;

    if (assigneeId) {
      targetUserId = parseInt(assigneeId, 10);
      const targetUser = await db.select().from(users).where(eq(users.id, targetUserId)).limit(1);
      if (targetUser.length === 0) {
        return res.status(400).json({ error: 'Selected staff member does not exist.' });
      }
      assigneeName = targetUser[0].name;
    }

    await db
      .update(complaints)
      .set({
        assignedToUserId: targetUserId,
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, id));

    await db.insert(complaintActivities).values({
      complaintId: id,
      actorType: 'staff',
      actorName: user.name,
      actorUserId: user.id,
      action: 'assigned',
      details: targetUserId ? `Assigned to ${assigneeName} by ${user.name}.` : `Unassigned by ${user.name}.`,
    });

    // Notify assigned staff
    if (targetUserId && targetUserId !== user.id) {
      await createStaffNotification({
        recipientUserId: targetUserId,
        title: 'New Complaint Assignment',
        message: `You were assigned complaint ${complaint.reference} (${complaint.studentName}) by ${user.name}.`,
        complaintReference: complaint.reference,
        complaintId: complaint.id,
      });
    }

    await logAudit({
      actor: user,
      action: 'assign_complaint',
      targetType: 'complaint',
      targetId: complaint.reference,
      details: `Assigned to ${assigneeName} (User ID: ${targetUserId})`,
      req,
    });

    return res.json({
      success: true,
      message: `Complaint assigned to ${assigneeName}.`,
    });
  } catch (err: any) {
    console.error('Assign error:', err);
    return res.status(500).json({ error: 'Failed to assign complaint.' });
  }
});

// Post Public Staff Response (Visible to Student on Tracking Page)
adminRouter.post('/complaints/:id/response', requirePermission('respond_complaints'), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { message, isInformationRequest, senderRoleTitle } = req.body;
    const user = req.user!;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Response message cannot be empty.' });
    }

    const complaintRecords = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    if (complaintRecords.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const complaint = complaintRecords[0];

    // Preserve staff anonymity: student sees departmental title or role title
    const publicSenderName = senderRoleTitle || `${complaint.department} - ${user.roleName}`;

    await db.insert(complaintResponses).values({
      complaintId: id,
      senderType: 'staff',
      senderName: publicSenderName,
      senderUserId: user.id,
      message: message.trim(),
      isInformationRequest: Boolean(isInformationRequest),
    });

    // If an information request is made, automatically update status to 'Pending Student Information'
    if (isInformationRequest && complaint.status !== 'Pending Student Information') {
      await db
        .update(complaints)
        .set({
          status: 'Pending Student Information',
          updatedAt: new Date(),
        })
        .where(eq(complaints.id, id));

      await db.insert(complaintActivities).values({
        complaintId: id,
        actorType: 'staff',
        actorName: user.name,
        actorUserId: user.id,
        action: 'status_change',
        previousStatus: complaint.status,
        newStatus: 'Pending Student Information',
        details: 'Status changed to Pending Student Information following departmental query.',
      });
    }

    await db.insert(complaintActivities).values({
      complaintId: id,
      actorType: 'staff',
      actorName: user.name,
      actorUserId: user.id,
      action: 'response_sent',
      details: isInformationRequest
        ? `Information request sent to student: "${message.slice(0, 80)}..."`
        : `Public response sent to student: "${message.slice(0, 80)}..."`,
    });

    await logAudit({
      actor: user,
      action: 'send_public_response',
      targetType: 'complaint',
      targetId: complaint.reference,
      details: `Sent public response (Request Info: ${Boolean(isInformationRequest)})`,
      req,
    });

    return res.json({
      success: true,
      message: 'Official response posted successfully to the student tracking timeline.',
    });
  } catch (err: any) {
    console.error('Response error:', err);
    return res.status(500).json({ error: 'Failed to post response.' });
  }
});

// Add Internal Staff Note (Staff Only - NEVER visible to students)
adminRouter.post('/complaints/:id/notes', requirePermission('add_internal_notes'), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { note } = req.body;
    const user = req.user!;

    if (!note || !note.trim()) {
      return res.status(400).json({ error: 'Internal note cannot be empty.' });
    }

    const complaintRecords = await db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    if (complaintRecords.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const complaint = complaintRecords[0];

    const insertedNotes = await db
      .insert(internalNotes)
      .values({
        complaintId: id,
        authorUserId: user.id,
        authorName: `${user.name} (${user.roleName})`,
        note: note.trim(),
      })
      .returning();

    await db.insert(complaintActivities).values({
      complaintId: id,
      actorType: 'staff',
      actorName: user.name,
      actorUserId: user.id,
      action: 'note_added',
      details: `Internal note added by ${user.name}.`,
    });

    return res.json({
      success: true,
      note: insertedNotes[0],
      message: 'Private internal note recorded.',
    });
  } catch (err: any) {
    console.error('Note error:', err);
    return res.status(500).json({ error: 'Failed to record internal note.' });
  }
});

// CSV Export
adminRouter.get('/export', requirePermission('export_reports'), async (req: AuthRequest, res) => {
  try {
    const allComplaints = await db
      .select()
      .from(complaints)
      .orderBy(desc(complaints.createdAt));

    const allNatures = await db.select().from(complaintNatures);
    const natureMap = new Map<number, string[]>();
    allNatures.forEach((n) => {
      const arr = natureMap.get(n.complaintId) || [];
      arr.push(n.natureLabel);
      natureMap.set(n.complaintId, arr);
    });

    const headers = [
      'Reference',
      'Date Submitted',
      'Student Name',
      'Index Number',
      'Phone Number',
      'Email',
      'Programme',
      'Academic Level',
      'Semester',
      'Course Code',
      'Course Title',
      'Nature of Complaint',
      'Others Specified',
      'Status',
      'Source',
      'Statement',
    ];

    const rows = allComplaints.map((c) => {
      const natures = (natureMap.get(c.id) || []).join('; ');
      return [
        `"${c.reference}"`,
        `"${new Date(c.createdAt).toISOString()}"`,
        `"${(c.studentName || '').replace(/"/g, '""')}"`,
        `"${(c.indexNumber || '').replace(/"/g, '""')}"`,
        `"${(c.phoneNumber || '').replace(/"/g, '""')}"`,
        `"${(c.email || '').replace(/"/g, '""')}"`,
        `"${(c.programme || '').replace(/"/g, '""')}"`,
        `"${c.academicYearLevel || ''}"`,
        `"${c.semester || ''}"`,
        `"${c.courseCode || ''}"`,
        `"${(c.courseTitle || '').replace(/"/g, '""')}"`,
        `"${natures.replace(/"/g, '""')}"`,
        `"${(c.othersSpecification || '').replace(/"/g, '""')}"`,
        `"${c.status}"`,
        `"${c.source}"`,
        `"${(c.statement || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ATU_IST_Complaints_${new Date().toISOString().split('T')[0]}.csv"`
    );
    return res.send(csvContent);
  } catch (err: any) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Failed to generate complaints export.' });
  }
});

// ----------------------------------------------------
// 3. User Management (Administrator Only)
// ----------------------------------------------------
adminRouter.get('/users', requirePermission('manage_users'), async (_req, res) => {
  try {
    const userList = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        phone: users.phone,
        roleId: users.roleId,
        roleName: users.roleName,
        active: users.active,
        mustChangePassword: users.mustChangePassword,
        lastSignInAt: users.lastSignInAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(users.name);

    return res.json({ users: userList });
  } catch (err: any) {
    console.error('Users list error:', err);
    return res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

adminRouter.post('/users', requirePermission('manage_users'), async (req: AuthRequest, res) => {
  try {
    const actor = req.user!;
    const { name, email, phone, roleId, temporaryPassword } = req.body;

    if (!name || !email || !roleId || !temporaryPassword) {
      return res.status(400).json({
        error: 'Name, email, role, and temporary initial password are required.',
      });
    }

    const cleanEmail = String(email).toLowerCase().trim();

    // Check duplicate email
    const existing = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'A staff user with this email address already exists.' });
    }

    // Fetch role name
    const roleRecord = await db.select().from(roles).where(eq(roles.id, roleId)).limit(1);
    if (roleRecord.length === 0) {
      return res.status(400).json({ error: 'Selected role does not exist.' });
    }

    const hash = await hashPassword(temporaryPassword);

    const inserted = await db
      .insert(users)
      .values({
        name: name.trim(),
        email: cleanEmail,
        phone: phone ? phone.trim() : '',
        passwordHash: hash,
        roleId,
        roleName: roleRecord[0].name,
        active: true,
        mustChangePassword: true, // Forces staff user to set own password on first login
        createdById: actor.id,
      })
      .returning();

    await logAudit({
      actor,
      action: 'create_user',
      targetType: 'user',
      targetId: cleanEmail,
      details: `Created staff account for ${name} with role ${roleRecord[0].name}.`,
      req,
    });

    return res.json({
      success: true,
      user: {
        id: inserted[0].id,
        email: inserted[0].email,
        name: inserted[0].name,
        roleName: inserted[0].roleName,
      },
      message: 'Staff account created successfully. The user must change password upon first sign-in.',
    });
  } catch (err: any) {
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Failed to create staff user.' });
  }
});

adminRouter.patch('/users/:id', requirePermission('manage_users'), async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const actor = req.user!;
    const { name, phone, roleId } = req.body;

    const targetUser = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
    if (targetUser.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let roleName = targetUser[0].roleName;
    if (roleId && roleId !== targetUser[0].roleId) {
      // Prevent demoting self from Administrator
      if (actor.id === targetId && targetUser[0].roleName === 'Administrator') {
        return res.status(400).json({ error: 'Administrators cannot demote their own account role.' });
      }

      const roleRecord = await db.select().from(roles).where(eq(roles.id, roleId)).limit(1);
      if (roleRecord.length > 0) {
        roleName = roleRecord[0].name;
      }
    }

    await db
      .update(users)
      .set({
        name: name ? name.trim() : targetUser[0].name,
        phone: phone !== undefined ? phone.trim() : targetUser[0].phone,
        roleId: roleId || targetUser[0].roleId,
        roleName,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetId));

    await logAudit({
      actor,
      action: 'update_user',
      targetType: 'user',
      targetId: targetUser[0].email,
      details: `Updated user details for ${targetUser[0].email} (Role: ${roleName}).`,
      req,
    });

    return res.json({ success: true, message: 'User updated successfully.' });
  } catch (err: any) {
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Failed to update user.' });
  }
});

adminRouter.patch('/users/:id/toggle-active', requirePermission('manage_users'), async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const actor = req.user!;

    // 1. Prevent self-deactivation
    if (actor.id === targetId) {
      return res.status(400).json({ error: 'You cannot deactivate your own account.' });
    }

    const targetUser = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
    if (targetUser.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const newActiveState = !targetUser[0].active;

    // 2. Prevent deactivating the last active Administrator!
    if (!newActiveState && targetUser[0].roleName === 'Administrator') {
      const activeAdmins = await db
        .select()
        .from(users)
        .where(and(eq(users.roleName, 'Administrator'), eq(users.active, true)));

      if (activeAdmins.length <= 1) {
        return res.status(400).json({
          error: 'Cannot deactivate the last active Administrator in the system.',
        });
      }
    }

    await db
      .update(users)
      .set({
        active: newActiveState,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetId));

    // 3. If deactivating, IMMEDIATELY revoke all active sessions!
    if (!newActiveState) {
      await revokeAllUserSessions(targetId);
    }

    await logAudit({
      actor,
      action: newActiveState ? 'activate_user' : 'deactivate_user',
      targetType: 'user',
      targetId: targetUser[0].email,
      details: `${newActiveState ? 'Activated' : 'Deactivated'} staff user ${targetUser[0].email}.`,
      req,
    });

    return res.json({
      success: true,
      active: newActiveState,
      message: `User ${targetUser[0].name} has been ${newActiveState ? 'activated' : 'deactivated'}.`,
    });
  } catch (err: any) {
    console.error('Toggle active error:', err);
    return res.status(500).json({ error: 'Failed to toggle user status.' });
  }
});

adminRouter.post('/users/:id/reset-password', requirePermission('manage_users'), async (req: AuthRequest, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const actor = req.user!;
    const { temporaryPassword } = req.body;

    if (!temporaryPassword || temporaryPassword.length < 8) {
      return res.status(400).json({ error: 'Temporary password must be at least 8 characters long.' });
    }

    const targetUser = await db.select().from(users).where(eq(users.id, targetId)).limit(1);
    if (targetUser.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const hash = await hashPassword(temporaryPassword);

    await db
      .update(users)
      .set({
        passwordHash: hash,
        mustChangePassword: true, // Forces change password on next login
        failedLoginAttempts: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, targetId));

    // Revoke existing sessions so user is forced to re-login with temporary password
    await revokeAllUserSessions(targetId);

    await logAudit({
      actor,
      action: 'reset_password',
      targetType: 'user',
      targetId: targetUser[0].email,
      details: `Password reset by administrator for ${targetUser[0].email}.`,
      req,
    });

    return res.json({
      success: true,
      message: 'Password reset successfully. The user will be required to change it at next login.',
    });
  } catch (err: any) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// ----------------------------------------------------
// 4. Role Management
// ----------------------------------------------------
adminRouter.get('/roles', async (_req, res) => {
  try {
    const allRoles = await db.select().from(roles).orderBy(roles.id);
    return res.json({ roles: allRoles });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch roles.' });
  }
});

adminRouter.patch('/roles/:id', requirePermission('manage_roles'), async (req: AuthRequest, res) => {
  try {
    const roleId = parseInt(req.params.id, 10);
    const { permissions, description } = req.body;
    const actor = req.user!;

    const targetRole = await db.select().from(roles).where(eq(roles.id, roleId)).limit(1);
    if (targetRole.length === 0) {
      return res.status(404).json({ error: 'Role not found.' });
    }

    // Administrator permissions cannot be modified
    if (targetRole[0].name === 'Administrator') {
      return res.status(400).json({ error: 'Administrator role permissions cannot be altered.' });
    }

    await db
      .update(roles)
      .set({
        permissions: Array.isArray(permissions) ? permissions : targetRole[0].permissions,
        description: description !== undefined ? description : targetRole[0].description,
      })
      .where(eq(roles.id, roleId));

    await logAudit({
      actor,
      action: 'update_role_permissions',
      targetType: 'role',
      targetId: targetRole[0].name,
      details: `Updated permissions for role ${targetRole[0].name}.`,
      req,
    });

    return res.json({ success: true, message: `Role ${targetRole[0].name} permissions updated.` });
  } catch (err: any) {
    console.error('Update role error:', err);
    return res.status(500).json({ error: 'Failed to update role.' });
  }
});

// ----------------------------------------------------
// 5. Settings, Categories & Reference Data
// ----------------------------------------------------
adminRouter.get('/settings', requirePermission('manage_settings'), async (_req, res) => {
  try {
    const allSettings = await db.select().from(settings);
    const allCategories = await db.select().from(complaintCategories).orderBy(complaintCategories.sortOrder);
    const allProgrammes = await db.select().from(programmes).orderBy(programmes.sortOrder);

    return res.json({
      settings: allSettings,
      categories: allCategories,
      programmes: allProgrammes,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to load settings.' });
  }
});

adminRouter.patch('/settings', requirePermission('manage_settings'), async (req: AuthRequest, res) => {
  try {
    const actor = req.user!;
    const { settingsMap } = req.body;

    if (!settingsMap || typeof settingsMap !== 'object') {
      return res.status(400).json({ error: 'settingsMap object is required.' });
    }

    for (const [key, value] of Object.entries(settingsMap)) {
      await db
        .insert(settings)
        .values({
          key,
          value: String(value),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: String(value),
            updatedAt: new Date(),
          },
        });
    }

    await logAudit({
      actor,
      action: 'update_settings',
      targetType: 'setting',
      details: `Updated institutional configuration keys: ${Object.keys(settingsMap).join(', ')}`,
      req,
    });

    return res.json({ success: true, message: 'Settings saved successfully.' });
  } catch (err: any) {
    console.error('Save settings error:', err);
    return res.status(500).json({ error: 'Failed to save settings.' });
  }
});

// Category toggle / add
adminRouter.post('/categories', requirePermission('manage_categories'), async (req: AuthRequest, res) => {
  try {
    const actor = req.user!;
    const { key, name, description, active } = req.body;

    if (!key || !name) {
      return res.status(400).json({ error: 'Category key and display name are required.' });
    }

    const cleanKey = key.trim().toUpperCase().replace(/\s+/g, '_');

    await db.insert(complaintCategories).values({
      key: cleanKey,
      name: name.trim(),
      description: description ? description.trim() : '',
      active: active !== undefined ? active : true,
    });

    await logAudit({
      actor,
      action: 'create_category',
      targetType: 'category',
      targetId: cleanKey,
      details: `Added complaint category ${name}.`,
      req,
    });

    return res.json({ success: true, message: 'Category added successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to add category. Key may already exist.' });
  }
});

adminRouter.patch('/categories/:id', requirePermission('manage_categories'), async (req: AuthRequest, res) => {
  try {
    const catId = parseInt(req.params.id, 10);
    const { name, description, active, sortOrder } = req.body;
    const actor = req.user!;

    await db
      .update(complaintCategories)
      .set({
        name,
        description,
        active,
        sortOrder,
      })
      .where(eq(complaintCategories.id, catId));

    await logAudit({
      actor,
      action: 'update_category',
      targetType: 'category',
      targetId: String(catId),
      details: 'Updated category parameters.',
      req,
    });

    return res.json({ success: true, message: 'Category updated.' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update category.' });
  }
});

// ----------------------------------------------------
// 6. Audit Trail
// ----------------------------------------------------
adminRouter.get('/audit-logs', requirePermission('manage_users'), async (req, res) => {
  try {
    const { page = '1', limit = '30', search } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 30));
    const offset = (pageNum - 1) * limitNum;

    let whereClause = undefined;
    if (search && String(search).trim()) {
      const s = `%${String(search).trim()}%`;
      whereClause = or(
        ilike(auditLogs.action, s),
        ilike(auditLogs.actorName, s),
        ilike(auditLogs.actorEmail, s),
        ilike(auditLogs.targetId, s),
        ilike(auditLogs.details, s)
      );
    }

    const countRes = await db
      .select({ count: sql<number>`count(*)` })
      .from(auditLogs)
      .where(whereClause);
    const totalCount = Number(countRes[0]?.count || 0);

    const logs = await db
      .select()
      .from(auditLogs)
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limitNum)
      .offset(offset);

    return res.json({
      logs,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum),
      currentPage: pageNum,
    });
  } catch (err: any) {
    console.error('Audit logs error:', err);
    return res.status(500).json({ error: 'Failed to fetch audit logs.' });
  }
});

// ----------------------------------------------------
// 7. Staff In-App Notifications
// ----------------------------------------------------
adminRouter.get('/notifications', async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const notifs = await db
      .select()
      .from(notifications)
      .where(eq(notifications.recipientUserId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    return res.json({ notifications: notifs });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

adminRouter.patch('/notifications/mark-read', async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const { id } = req.body;

    if (id) {
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(and(eq(notifications.id, id), eq(notifications.recipientUserId, user.id)));
    } else {
      // Mark all read
      await db
        .update(notifications)
        .set({ isRead: true })
        .where(eq(notifications.recipientUserId, user.id));
    }

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update notifications.' });
  }
});
