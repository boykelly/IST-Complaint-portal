import crypto from 'crypto';
import { Request, Response, Router } from 'express';
import fs from 'fs';
import path from 'path';
import { db } from '../../db/index.ts';
import {
  academicPeriods,
  complaintActivities,
  complaintAttachments,
  complaintCategories,
  complaintNatures,
  complaintResponses,
  complaints,
  programmes,
  settings,
  users,
} from '../../db/schema.ts';
import { and, desc, eq, sql } from 'drizzle-orm';
import { broadcastToStaff, createStaffNotification } from '../notification.ts';
import { checkRateLimit, resetRateLimit } from '../rateLimit.ts';
import { UPLOAD_DIR, upload, validateFileHeader } from '../storage.ts';

export const publicRouter = Router();

// Helper to hash tracking code with SHA-256
export function hashTrackingCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

// Helper to generate reference number (e.g. IST-2026-000101)
export async function generateReferenceNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  // Get count of complaints for current year
  const countRes = await db
    .select({ count: sql<number>`count(*)` })
    .from(complaints);
  const nextNum = Number(countRes[0]?.count || 0) + 1;
  const padded = String(nextNum).padStart(6, '0');
  return `IST-${currentYear}-${padded}`;
}

// Helper to generate tracking code (e.g. TRK-8F92-K4X9-2M7B)
export function generateTrackingCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // exclude easily confused chars like 0, 1, I, O
  const getRandomPart = (len: number) => {
    let res = '';
    const bytes = crypto.randomBytes(len);
    for (let i = 0; i < len; i++) {
      res += chars[bytes[i] % chars.length];
    }
    return res;
  };
  return `TRK-${getRandomPart(4)}-${getRandomPart(4)}-${getRandomPart(4)}`;
}

// 1. Public Configuration & Reference Data
publicRouter.get('/config', async (_req, res) => {
  try {
    const settingsList = await db.select().from(settings);
    const settingsMap: Record<string, string> = {};
    settingsList.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    const categoriesList = await db
      .select()
      .from(complaintCategories)
      .where(eq(complaintCategories.active, true))
      .orderBy(complaintCategories.sortOrder);

    const programmesList = await db
      .select()
      .from(programmes)
      .where(eq(programmes.active, true))
      .orderBy(programmes.sortOrder);

    const periodsList = await db
      .select()
      .from(academicPeriods)
      .where(eq(academicPeriods.active, true))
      .orderBy(academicPeriods.sortOrder);

    // Extract unique levels and semesters
    const levels = Array.from(new Set(periodsList.map((p) => p.level)));
    const semesters = Array.from(new Set(periodsList.map((p) => p.semester)));

    return res.json({
      settings: settingsMap,
      categories: categoriesList,
      programmes: programmesList,
      levels: levels.length > 0 ? levels : ['Level 100', 'Level 200', 'Level 300', 'Level 400'],
      semesters: semesters.length > 0 ? semesters : ['First Semester', 'Second Semester'],
    });
  } catch (err: any) {
    console.error('Failed to fetch public config:', err);
    return res.status(500).json({ error: 'Failed to load portal configuration.' });
  }
});

// 2. Submit Public Complaint
publicRouter.post(
  '/complaints',
  upload.array('attachments', 5),
  async (req: Request, res: Response) => {
    try {
      const clientIp =
        (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';

      // Honeypot check: field `portal_verification_code` should be empty
      if (req.body.portal_verification_code) {
        console.warn(`[Spam bot detected] Honeypot filled from IP: ${clientIp}`);
        return res.status(200).json({
          success: true,
          reference: 'IST-2026-999999',
          trackingCode: 'TRK-XXXX-XXXX-XXXX',
        });
      }

      // Rate limit submissions by IP (max 10 submissions per 10 mins)
      const ipRate = await checkRateLimit(
        `submit:ip:${clientIp}`,
        10,
        10 * 60 * 1000,
        30 * 60 * 1000
      );
      if (!ipRate.allowed) {
        return res.status(429).json({
          error: `Too many submissions from this connection. Please try again in ${ipRate.retryAfterSeconds} seconds.`,
        });
      }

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
        natureKeys: rawNatureKeys,
        othersSpecification,
        confirmAccuracy,
      } = req.body;

      // Validation
      if (!studentName || !studentName.trim()) {
        return res.status(400).json({ error: 'Name of student is required.' });
      }
      if (!indexNumber || !indexNumber.trim()) {
        return res.status(400).json({ error: 'Index number is required.' });
      }
      if (!phoneNumber || !phoneNumber.trim()) {
        return res.status(400).json({ error: 'Phone number is required.' });
      }
      if (!academicYearLevel) {
        return res.status(400).json({ error: 'Academic year/level is required.' });
      }
      if (!semester) {
        return res.status(400).json({ error: 'Semester is required.' });
      }
      if (!statement || !statement.trim()) {
        return res.status(400).json({ error: 'Statement of complaint is required.' });
      }
      if (confirmAccuracy !== 'true' && confirmAccuracy !== true) {
        return res.status(400).json({
          error: 'You must confirm that the information provided is accurate.',
        });
      }

      // Parse nature keys
      let natureKeys: string[] = [];
      if (Array.isArray(rawNatureKeys)) {
        natureKeys = rawNatureKeys;
      } else if (typeof rawNatureKeys === 'string') {
        try {
          natureKeys = JSON.parse(rawNatureKeys);
        } catch {
          natureKeys = [rawNatureKeys];
        }
      }

      if (natureKeys.length === 0) {
        return res.status(400).json({
          error: 'Please select at least one Nature of Complaint checkbox.',
        });
      }

      const isOthersSelected = natureKeys.includes('OTHERS');
      if (isOthersSelected && (!othersSpecification || !othersSpecification.trim())) {
        return res.status(400).json({
          error:
            "Please specify the nature of your complaint in 'Specify Nature of Complaint'.",
        });
      }

      // Check rate limit per index number (max 5 per hour)
      const cleanIndex = indexNumber.trim().toUpperCase();
      const indexRate = await checkRateLimit(
        `submit:idx:${cleanIndex}`,
        5,
        60 * 60 * 1000,
        60 * 60 * 1000
      );
      if (!indexRate.allowed) {
        return res.status(429).json({
          error: `Multiple complaints have already been submitted under index number ${cleanIndex} recently. Please allow some time before submitting again or check existing status.`,
        });
      }

      // Validate uploaded attachments
      const uploadedFiles = (req.files as Express.Multer.File[]) || [];
      for (const file of uploadedFiles) {
        const isValid = validateFileHeader(file.path, file.mimetype);
        if (!isValid) {
          // Clean up invalid files
          uploadedFiles.forEach((f) => {
            if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
          });
          return res.status(400).json({
            error: `File '${file.originalname}' failed security signature verification. Executable or modified binaries are blocked.`,
          });
        }
      }

      // Generate Reference & Tracking Code
      const reference = await generateReferenceNumber();
      const trackingCode = generateTrackingCode();
      const trackingCodeHash = hashTrackingCode(trackingCode);

      // Insert Complaint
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
          department: department ? department.trim() : 'Information Systems and Technology Department',
          courseCode: courseCode ? courseCode.trim().toUpperCase() : null,
          courseTitle: courseTitle ? courseTitle.trim() : null,
          academicYearLevel,
          semester,
          statement: statement.trim(),
          status: 'Submitted',
          source: 'online',
          isOthersSelected,
          othersSpecification: isOthersSelected ? othersSpecification.trim() : null,
        })
        .returning();

      const complaint = insertedComplaints[0];

      // Insert Nature Join Records
      const categories = await db.select().from(complaintCategories);
      const catMap = new Map(categories.map((c) => [c.key, c.name]));

      for (const key of natureKeys) {
        const label = catMap.get(key) || key;
        await db.insert(complaintNatures).values({
          complaintId: complaint.id,
          natureKey: key,
          natureLabel: label,
        });
      }

      // Insert Attachments
      for (const file of uploadedFiles) {
        await db.insert(complaintAttachments).values({
          complaintId: complaint.id,
          originalFileName: file.originalname,
          storedFileName: file.filename,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploaderType: 'student',
          uploaderName: studentName.trim(),
        });
      }

      // Insert Initial Activity Record
      await db.insert(complaintActivities).values({
        complaintId: complaint.id,
        actorType: 'student',
        actorName: studentName.trim(),
        action: 'submitted',
        details: 'Complaint submitted online via student portal.',
        newStatus: 'Submitted',
      });

      // Broadcast In-App Notification to Secretary and HOD
      await broadcastToStaff({
        roleNames: ['Administrator', 'Head of Department', 'Secretary'],
        title: 'New Complaint Received',
        message: `New complaint ${reference} from ${studentName.trim()} (${cleanIndex}) - ${natureKeys.join(', ')}`,
        complaintReference: reference,
        complaintId: complaint.id,
      });

      return res.json({
        success: true,
        reference,
        trackingCode,
        message: 'Complaint submitted successfully.',
        submittedAt: complaint.createdAt,
      });
    } catch (err: any) {
      console.error('Complaint submission error:', err);
      return res.status(500).json({
        error: 'Failed to process complaint submission. Please try again.',
      });
    }
  }
);

// 3. Track Complaint (Public Lookup)
publicRouter.post('/complaints/track', async (req, res) => {
  try {
    const { reference, trackingCode } = req.body;
    const clientIp =
      (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';

    if (!reference || !trackingCode) {
      return res.status(400).json({
        error: 'Both Complaint Reference Number and Tracking Code are required.',
      });
    }

    // Rate limit failed track attempts (lock after 5 failed tries in 10 mins)
    const rateCheck = await checkRateLimit(
      `track:fail:ip:${clientIp}`,
      6,
      10 * 60 * 1000,
      15 * 60 * 1000
    );
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: `Too many unsuccessful tracking lookups. For your protection, lookups are paused for ${rateCheck.retryAfterSeconds} seconds.`,
      });
    }

    const cleanRef = reference.trim().toUpperCase();
    const hashed = hashTrackingCode(trackingCode);

    // Query complaint matching both reference and tracking hash
    const complaintRecords = await db
      .select()
      .from(complaints)
      .where(and(eq(complaints.reference, cleanRef), eq(complaints.trackingCodeHash, hashed)))
      .limit(1);

    // Generic error message if wrong reference or wrong tracking code
    if (complaintRecords.length === 0) {
      return res.status(404).json({
        error:
          'No matching complaint found with the provided reference number and tracking code. Please verify your credentials and try again.',
      });
    }

    // Valid lookup: reset fail counter
    await resetRateLimit(`track:fail:ip:${clientIp}`);

    const complaint = complaintRecords[0];

    // Fetch natures
    const natures = await db
      .select()
      .from(complaintNatures)
      .where(eq(complaintNatures.complaintId, complaint.id));

    // Fetch student-visible activities (status changes and public responses)
    const activities = await db
      .select({
        id: complaintActivities.id,
        action: complaintActivities.action,
        actorType: complaintActivities.actorType,
        actorName: complaintActivities.actorName,
        previousStatus: complaintActivities.previousStatus,
        newStatus: complaintActivities.newStatus,
        details: complaintActivities.details,
        createdAt: complaintActivities.createdAt,
      })
      .from(complaintActivities)
      .where(eq(complaintActivities.complaintId, complaint.id))
      .orderBy(complaintActivities.createdAt);

    // Fetch public responses (both staff and student responses)
    const responses = await db
      .select({
        id: complaintResponses.id,
        senderType: complaintResponses.senderType,
        senderName: complaintResponses.senderName,
        message: complaintResponses.message,
        isInformationRequest: complaintResponses.isInformationRequest,
        createdAt: complaintResponses.createdAt,
      })
      .from(complaintResponses)
      .where(eq(complaintResponses.complaintId, complaint.id))
      .orderBy(complaintResponses.createdAt);

    // Fetch attachments (safe metadata)
    const attachments = await db
      .select({
        id: complaintAttachments.id,
        originalFileName: complaintAttachments.originalFileName,
        fileSize: complaintAttachments.fileSize,
        mimeType: complaintAttachments.mimeType,
        uploaderType: complaintAttachments.uploaderType,
        createdAt: complaintAttachments.createdAt,
      })
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, complaint.id))
      .orderBy(complaintAttachments.createdAt);

    // Mask private staff identity: show official title like "Department Review Officer"
    const sanitizedActivities = activities.map((a) => {
      if (a.actorType === 'staff') {
        return {
          ...a,
          actorName: 'Departmental Review Officer',
        };
      }
      return a;
    });

    const sanitizedResponses = responses.map((r) => {
      if (r.senderType === 'staff') {
        return {
          ...r,
          senderName: r.senderName || 'Information Systems and Technology Department',
        };
      }
      return r;
    });

    // Provide a student session token for tracking actions
    const trackToken = crypto
      .createHmac('sha256', 'atu-track-secret')
      .update(`${complaint.id}:${complaint.reference}`)
      .digest('hex');

    return res.json({
      success: true,
      complaint: {
        id: complaint.id,
        reference: complaint.reference,
        studentName: complaint.studentName,
        indexNumber: complaint.indexNumber,
        phoneNumber: complaint.phoneNumber,
        email: complaint.email,
        programme: complaint.programme,
        department: complaint.department,
        courseCode: complaint.courseCode,
        courseTitle: complaint.courseTitle,
        academicYearLevel: complaint.academicYearLevel,
        semester: complaint.semester,
        statement: complaint.statement,
        status: complaint.status,
        isOthersSelected: complaint.isOthersSelected,
        othersSpecification: complaint.othersSpecification,
        createdAt: complaint.createdAt,
        updatedAt: complaint.updatedAt,
        natures: natures.map((n) => ({ key: n.natureKey, label: n.natureLabel })),
        attachments,
        timeline: sanitizedActivities,
        responses: sanitizedResponses,
      },
      trackToken,
    });
  } catch (err: any) {
    console.error('Track error:', err);
    return res.status(500).json({ error: 'Failed to retrieve complaint status.' });
  }
});

// 4. Student Reply / Add Information
publicRouter.post(
  '/complaints/:reference/reply',
  upload.array('attachments', 3),
  async (req: Request, res: Response) => {
    try {
      const { reference } = req.params;
      const { trackingCode, message } = req.body;

      if (!message || !message.trim()) {
        return res.status(400).json({ error: 'Reply message cannot be empty.' });
      }

      if (!trackingCode) {
        return res.status(401).json({ error: 'Tracking code is required to post a reply.' });
      }

      const cleanRef = reference.trim().toUpperCase();
      const hashed = hashTrackingCode(trackingCode);

      const complaintRecords = await db
        .select()
        .from(complaints)
        .where(and(eq(complaints.reference, cleanRef), eq(complaints.trackingCodeHash, hashed)))
        .limit(1);

      if (complaintRecords.length === 0) {
        return res.status(404).json({ error: 'Invalid complaint reference or tracking code.' });
      }

      const complaint = complaintRecords[0];

      // Validate uploaded attachments
      const uploadedFiles = (req.files as Express.Multer.File[]) || [];
      for (const file of uploadedFiles) {
        const isValid = validateFileHeader(file.path, file.mimetype);
        if (!isValid) {
          uploadedFiles.forEach((f) => {
            if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
          });
          return res.status(400).json({
            error: `File '${file.originalname}' failed security verification.`,
          });
        }
      }

      // Insert response
      await db.insert(complaintResponses).values({
        complaintId: complaint.id,
        senderType: 'student',
        senderName: complaint.studentName,
        message: message.trim(),
        isInformationRequest: false,
      });

      // Insert attachments if any
      for (const file of uploadedFiles) {
        await db.insert(complaintAttachments).values({
          complaintId: complaint.id,
          originalFileName: file.originalname,
          storedFileName: file.filename,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploaderType: 'student',
          uploaderName: complaint.studentName,
        });
      }

      // If status was Pending Student Information, update status back to Under Review
      let statusUpdated = false;
      if (complaint.status === 'Pending Student Information') {
        await db
          .update(complaints)
          .set({
            status: 'Under Review',
            updatedAt: new Date(),
          })
          .where(eq(complaints.id, complaint.id));
        statusUpdated = true;
      }

      // Insert activity
      await db.insert(complaintActivities).values({
        complaintId: complaint.id,
        actorType: 'student',
        actorName: complaint.studentName,
        action: 'student_replied',
        details: statusUpdated
          ? 'Student submitted requested information. Status automatically resumed to Under Review.'
          : 'Student posted a supplementary message/attachment.',
        previousStatus: complaint.status,
        newStatus: statusUpdated ? 'Under Review' : complaint.status,
      });

      // Notify assigned staff or HOD/Secretary
      if (complaint.assignedToUserId) {
        await createStaffNotification({
          recipientUserId: complaint.assignedToUserId,
          title: 'Student Replied to Information Request',
          message: `${complaint.studentName} replied to complaint ${cleanRef}`,
          complaintReference: cleanRef,
          complaintId: complaint.id,
        });
      } else {
        await broadcastToStaff({
          roleNames: ['Administrator', 'Head of Department', 'Secretary'],
          title: 'Student Replied to Complaint',
          message: `${complaint.studentName} replied on ${cleanRef}`,
          complaintReference: cleanRef,
          complaintId: complaint.id,
        });
      }

      return res.json({
        success: true,
        message: 'Your reply and attachments have been received by the department.',
      });
    } catch (err: any) {
      console.error('Student reply error:', err);
      return res.status(500).json({ error: 'Failed to post reply. Please try again.' });
    }
  }
);
