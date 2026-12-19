/**
 * Single authorized owner email allowed to access MultiCalc AI in Private Mode.
 * Enforced on both client auth gate, server-side Firebase ID token verification,
 * and Firestore security rules.
 */
export const OWNER_EMAIL = 'battulatharv1@gmail.com';

export function isAuthorizedOwnerEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (!email || !emailVerified) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL.toLowerCase();
}
