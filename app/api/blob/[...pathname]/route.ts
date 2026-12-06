import { NextRequest, NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getBlobConfig() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const rawAccess = (process.env.BLOB_ACCESS || 'private').trim().toLowerCase();
  const access: 'private' | 'public' = rawAccess === 'public' ? 'public' : 'private';
  return { token: token && token.length > 0 ? token : undefined, access };
}

export async function GET(
  request: NextRequest,
  context: { params: { pathname: string[] } },
) {
  const segments = context.params?.pathname || [];
  let pathname: string;
  try {
    pathname = segments.map((s) => decodeURIComponent(s)).join('/').trim();
  } catch {
    return NextResponse.json({ message: 'Malformed storage path' }, { status: 400 });
  }

  if (
    !pathname ||
    pathname.includes('..') ||
    pathname.startsWith('/') ||
    segments.some((s) => s === '..' || s === '.')
  ) {
    return NextResponse.json({ message: 'Invalid storage path' }, { status: 400 });
  }

  const { token, access } = getBlobConfig();
  if (!token) {
    // Graceful fallback to backend storage proxy if frontend token is unset
    const storageBase = (
      process.env.NEXT_PUBLIC_STORAGE_URL || 'http://localhost:6162'
    ).replace(/\/+$/, '');
    const qs = request.nextUrl.search || '';
    return NextResponse.redirect(`${storageBase}/storage/blob/${pathname}${qs}`, 307);
  }

  try {
    const ifNoneMatch = request.headers.get('if-none-match') || undefined;
    const result = await get(pathname, {
      access,
      token,
      ifNoneMatch,
    });

    if (!result) {
      return NextResponse.json({ message: 'Stored file not found' }, { status: 404 });
    }

    if (result.statusCode === 304) {
      return new NextResponse(null, { status: 304 });
    }

    const headers = new Headers();
    headers.set('Content-Type', result.blob.contentType || 'application/octet-stream');
    headers.set('Cache-Control', 'private, max-age=3600');
    headers.set('X-Content-Type-Options', 'nosniff');

    if (result.blob.etag) {
      headers.set('ETag', result.blob.etag);
    }
    if (typeof result.blob.size === 'number') {
      headers.set('Content-Length', String(result.blob.size));
    }

    const download = request.nextUrl.searchParams.get('download');
    if (download === '1' || download === 'true') {
      const filename = path.posix.basename(result.blob.pathname);
      headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    }

    return new NextResponse(result.stream, {
      status: 200,
      headers,
    });
  } catch (err: any) {
    if (err?.name === 'BlobNotFoundError') {
      return NextResponse.json({ message: 'Stored file not found' }, { status: 404 });
    }
    console.error('[api/blob] Failed to stream blob:', err?.message || err);
    return NextResponse.json({ message: 'Failed to load stored file' }, { status: 500 });
  }
}

