export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:6162/api';
export const STORAGE_BASE = process.env.NEXT_PUBLIC_STORAGE_URL || 'http://localhost:6162';

/**
 * Safely converts any stored path (Vercel Blob proxy path, external URL, or legacy local path)
 * into a reachable URL. Private Vercel Blob paths ("storage/blob/...") stream same-origin
 * through Next.js /api/blob/* (which transparently falls back to STORAGE_BASE if needed).
 */
export function resolveStorageUrl(rawPath?: string | null): string {
  if (!rawPath) return '';
  const normalized = rawPath.replace(/\\/g, '/').trim();
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const blobMatch = normalized.match(/(?:^|\/)storage\/blob\/(.+)$/i);
  if (blobMatch && blobMatch[1]) {
    return `/api/blob/${blobMatch[1].replace(/^\/+/, '')}`;
  }

  const storageMatch = normalized.match(/(?:^|\/)((?:storage|uploads)\/.+)$/i);
  const rel = storageMatch
    ? storageMatch[1]
    : normalized.replace(/^\/+/, '').replace(/^backend\//i, '');

  const base = STORAGE_BASE.replace(/\/+$/, '');
  return `${base}/${rel.replace(/^\/+/, '')}`;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('omr_token');
}

export async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Don't set Content-Type if sending FormData (browser sets boundary automatically)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const targetUrl = url.startsWith('http') ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
  const response = await fetch(targetUrl, {
    ...options,
    headers,
  });

  if (response.status === 401 && typeof window !== 'undefined') {
    // If token invalid, redirect to login
    localStorage.removeItem('omr_token');
    localStorage.removeItem('omr_user');
  }

  if (!response.ok) {
    let errMsg = `Request failed (${response.status})`;
    try {
      const errJson = await response.json();
      errMsg = errJson.message || errMsg;
    } catch (_) {}
    throw new Error(errMsg);
  }

  return response.json();
}

