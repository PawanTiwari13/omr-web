import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);
const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

function getBlobConfig() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const rawAccess = (process.env.BLOB_ACCESS || 'private').trim().toLowerCase();
  const access: 'private' | 'public' = rawAccess === 'public' ? 'public' : 'private';
  return { token: token && token.length > 0 ? token : undefined, access };
}

function sanitizeSegment(value: string, fallback: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || fallback;
}

export async function POST(request: NextRequest) {
  const { token, access } = getBlobConfig();
  if (!token) {
    return NextResponse.json(
      { message: 'Frontend Vercel Blob storage is not configured', fallbackRequired: true },
      { status: 503 },
    );
  }

  // Verify caller JWT against backend /api/auth/me so only authenticated users can upload
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ message: 'Authentication required' }, { status: 401 });
  }

  const backendApiBase = (
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:6162/api'
  ).replace(/\/+$/, '');

  let authenticatedUser: { id: string; role: string };
  try {
    const meRes = await fetch(`${backendApiBase}/auth/me`, {
      method: 'GET',
      headers: { Authorization: authHeader },
      cache: 'no-store',
    });
    if (!meRes.ok) {
      return NextResponse.json({ message: 'Invalid or expired session' }, { status: 401 });
    }
    authenticatedUser = await meRes.json();
  } catch (err: any) {
    console.error('[api/blob/upload] Auth verification failed:', err?.message || err);
    return NextResponse.json(
      { message: 'Unable to verify session with backend API' },
      { status: 502 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ message: 'Expected multipart/form-data payload' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ message: 'No file provided' }, { status: 400 });
  }

  if (file.size <= 0) {
    return NextResponse.json({ message: 'Uploaded file is empty' }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json({ message: 'File size exceeds the 15 MB limit' }, { status: 413 });
  }

  const ext = path.extname(file.name || '').toLowerCase().replace('.', '');
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      { message: `Unsupported file format .${ext || 'unknown'}. Allowed: PDF, JPG, JPEG, PNG` },
      { status: 400 },
    );
  }

  const examId = sanitizeSegment(String(formData.get('examId') || 'exam'), 'exam');
  const userId = sanitizeSegment(authenticatedUser.id || 'user', 'user');
  const contentType = file.type || MIME_BY_EXT[ext] || 'application/octet-stream';
  const blobPathname = `submissions/${examId}_${userId}_${Date.now()}.${ext}`;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const blob = await put(blobPathname, buffer, {
      access,
      token,
      contentType,
      addRandomSuffix: true,
    });

    const storedPath =
      access === 'private'
        ? `storage/blob/${blob.pathname.replace(/^\/+/, '')}`
        : blob.url;

    return NextResponse.json({
      storedPath,
      pathname: blob.pathname,
      fileType: ext.toUpperCase(),
      fileSize: file.size,
      contentType,
    });
  } catch (err: any) {
    console.error('[api/blob/upload] Vercel Blob upload error:', err?.message || err);
    return NextResponse.json(
      { message: err?.message || 'Failed to upload file to Vercel Blob' },
      { status: 500 },
    );
  }
}

