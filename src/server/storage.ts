import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Allowed MIME types
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const randomHex = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomHex}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new Error(
          'Invalid file type. Only PDF, JPEG, PNG, WEBP, and Word documents are permitted.'
        )
      );
    }
    cb(null, true);
  },
});

/**
 * Validates file magic bytes to verify content matches the claimed file type
 */
export function validateFileHeader(filePath: string, declaredMime: string): boolean {
  try {
    const buffer = Buffer.alloc(12);
    const fd = fs.openSync(filePath, 'r');
    fs.readSync(fd, buffer, 0, 12, 0);
    fs.closeSync(fd);

    // PDF magic bytes: %PDF
    if (declaredMime === 'application/pdf') {
      return buffer.slice(0, 4).toString() === '%PDF';
    }

    // JPEG magic bytes: FF D8 FF
    if (declaredMime === 'image/jpeg') {
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }

    // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
    if (declaredMime === 'image/png') {
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }

    // WebP magic bytes: RIFF....WEBP
    if (declaredMime === 'image/webp') {
      return (
        buffer.slice(0, 4).toString() === 'RIFF' &&
        buffer.slice(8, 12).toString() === 'WEBP'
      );
    }

    // DOCX / ZIP magic bytes: PK (0x50, 0x4B)
    if (
      declaredMime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return buffer[0] === 0x50 && buffer[1] === 0x4b;
    }

    // Default allow for DOC if passes mimetype check
    return true;
  } catch (err) {
    console.error('File validation error:', err);
    return false;
  }
}
