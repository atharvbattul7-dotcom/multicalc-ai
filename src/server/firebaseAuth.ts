import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';
import { isAuthorizedOwnerEmail, OWNER_EMAIL } from '../config/owner';

export interface DecodedOwnerToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

export type VerifyOwnerResult =
  | { ok: true; uid: string; email: string }
  | { ok: false; status: 401 | 403 | 500; error: string };

function readConfiguredProjectId(): string | null {
  const fromEnv =
    process.env.FIREBASE_PROJECT_ID?.trim() || process.env.GOOGLE_CLOUD_PROJECT?.trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as { projectId?: unknown };
        if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
          return parsed.projectId.trim();
        }
      }
    } catch {
      // continue checking fallback candidates
    }
  }

  return null;
}

function getAllowedOwnerEmail(): string {
  const fromEnv = process.env.OWNER_EMAIL?.trim().toLowerCase();
  return fromEnv || OWNER_EMAIL.toLowerCase();
}

function getAdminAuth() {
  const projectId = readConfiguredProjectId();
  if (!projectId) {
    throw new Error('Firebase projectId is not configured on the server.');
  }
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export function extractBearerToken(authHeader: string | null | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(\S+)$/);
  return match ? match[1] : null;
}

/**
 * Pure verifier helper suitable for deterministic unit tests and production routes.
 */
export async function verifyOwnerTokenWithVerifier(
  authHeader: string | null | undefined,
  verifyIdTokenFn: (token: string) => Promise<DecodedOwnerToken>,
  allowedEmail = getAllowedOwnerEmail()
): Promise<VerifyOwnerResult> {
  const token = extractBearerToken(authHeader);
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication required. Please sign in with the authorized owner Google account.',
    };
  }

  let decoded: DecodedOwnerToken;
  try {
    decoded = await verifyIdTokenFn(token);
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Your sign-in session is invalid or expired. Please sign in again.',
    };
  }

  if (!decoded.email || decoded.email_verified !== true) {
    return {
      ok: false,
      status: 403,
      error: 'Verified Google email required. Access denied.',
    };
  }

  const normalized = decoded.email.trim().toLowerCase();
  const isOwner =
    normalized === allowedEmail.trim().toLowerCase() &&
    (allowedEmail.trim().toLowerCase() !== OWNER_EMAIL.toLowerCase() ||
      isAuthorizedOwnerEmail(decoded.email, decoded.email_verified));

  if (!isOwner) {
    return {
      ok: false,
      status: 403,
      error: 'Access denied. Only the authorized owner can use this studio.',
    };
  }

  return { ok: true, uid: decoded.uid, email: normalized };
}

/**
 * Verifies a Firebase ID token using only the projectId (no IAM role required).
 */
export async function verifyOwnerRequest(
  authHeader: string | null | undefined
): Promise<VerifyOwnerResult> {
  let adminAuth;
  try {
    adminAuth = getAdminAuth();
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Server authentication setup error.',
    };
  }

  return verifyOwnerTokenWithVerifier(authHeader, (token) => adminAuth.verifyIdToken(token));
}
