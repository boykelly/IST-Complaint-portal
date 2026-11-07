import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './src/db/index.ts';
import { complaintAttachments, complaints } from './src/db/schema.ts';
import { seedDatabase } from './src/db/seed.ts';
import { getSessionUser, SESSION_COOKIE_NAME } from './src/server/auth.ts';
import { adminRouter } from './src/server/routes/adminRoutes.ts';
import { authRouter } from './src/server/routes/authRoutes.ts';
import { hashTrackingCode, publicRouter } from './src/server/routes/publicRoutes.ts';
import { UPLOAD_DIR } from './src/server/storage.ts';
import { eq } from 'drizzle-orm';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body Parsers & Cookie Parser
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Auto-seed database if needed on startup
seedDatabase().catch((err) => {
  console.error('[Startup] Seed error:', err);
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/public', publicRouter);
app.use('/api/admin', adminRouter);

// Secure Attachment Serving
app.get('/api/attachments/:id', async (req: Request, res: Response) => {
  try {
    const attachmentId = parseInt(req.params.id, 10);
    if (isNaN(attachmentId)) {
      return res.status(400).json({ error: 'Invalid attachment ID.' });
    }

    const attachmentRecords = await db
      .select()
      .from(complaintAttachments)
      .where(eq(complaintAttachments.id, attachmentId))
      .limit(1);

    if (attachmentRecords.length === 0) {
      return res.status(404).json({ error: 'Attachment not found.' });
    }

    const att = attachmentRecords[0];

    // Authorization Check:
    // 1. Staff session
    const sessionId = req.cookies?.[SESSION_COOKIE_NAME] || (req.headers['x-session-token'] as string);
    let isAuthorized = false;

    if (sessionId) {
      const staffUser = await getSessionUser(sessionId);
      if (staffUser && staffUser.active) {
        isAuthorized = true;
      }
    }

    // 2. Student tracking token or code verification
    if (!isAuthorized) {
      const trackToken =
        (req.headers['x-track-token'] as string) || (req.query.trackToken as string);
      const trackingCode = req.query.code as string;

      const complaintRecords = await db
        .select()
        .from(complaints)
        .where(eq(complaints.id, att.complaintId))
        .limit(1);

      if (complaintRecords.length > 0) {
        const c = complaintRecords[0];
        if (trackToken) {
          const expectedToken = crypto
            .createHmac('sha256', 'atu-track-secret')
            .update(`${c.id}:${c.reference}`)
            .digest('hex');
          if (trackToken === expectedToken) {
            isAuthorized = true;
          }
        } else if (trackingCode) {
          const hash = hashTrackingCode(trackingCode);
          if (hash === c.trackingCodeHash) {
            isAuthorized = true;
          }
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({ error: 'Unauthorized to access this attachment.' });
    }

    const filePath = path.join(UPLOAD_DIR, att.storedFileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Attachment file not found on disk.' });
    }

    res.setHeader('Content-Type', att.mimeType || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(att.originalFileName)}"`
    );
    const stream = fs.createReadStream(filePath);
    return stream.pipe(res);
  } catch (err: any) {
    console.error('Attachment streaming error:', err);
    return res.status(500).json({ error: 'Failed to stream attachment.' });
  }
});

// Vite Integration (Dev middleware or static dist)
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ATU Complaint Portal] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
