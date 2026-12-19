import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  auth,
  googleProvider,
  recordOwnerSignIn,
  testFirestoreConnection,
} from '../lib/firebase';
import { isAuthorizedOwnerEmail } from '../config/owner';

export interface OwnerSessionContextValue {
  user: User;
  getIdToken: () => Promise<string>;
  signOutOwner: () => Promise<void>;
}

interface OwnerAuthGateProps {
  children: (session: OwnerSessionContextValue) => ReactNode;
}

export function OwnerAuthGate({ children }: OwnerAuthGateProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setError(null);

      if (nextUser && isAuthorizedOwnerEmail(nextUser.email, nextUser.emailVerified)) {
        void testFirestoreConnection();
        void recordOwnerSignIn();
      }
    });
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'This domain is not yet authorized in Firebase Authentication. Add your live domain under Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        setError(
          err instanceof Error
            ? `Sign-in failed: ${err.message}`
            : 'Unable to complete Google sign-in. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out right now.');
    } finally {
      setBusy(false);
    }
  }, []);

  const getIdToken = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Authentication required. Please sign in again.');
    }
    return current.getIdToken();
  }, []);

  if (!authReady) {
    return (
      <div className="studio-grid-bg flex min-h-screen items-center justify-center px-4 text-slate-100">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 px-8 py-7 text-center shadow-2xl"
        >
          <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
          <p className="text-sm font-medium text-slate-200">Checking private access…</p>
        </div>
      </div>
    );
  }

  // Not signed in — show Private Owner Lock Screen
  if (!user) {
    return (
      <div className="studio-grid-bg flex min-h-screen items-center justify-center px-4 py-10 text-slate-100">
        <div
          data-testid="owner-lock-screen"
          className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#0B1120]/95 p-6 shadow-2xl sm:p-8"
        >
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-600/20 font-mono text-lg font-bold text-violet-300">
              Σ
            </span>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">MultiCalc AI</h1>
              <p className="text-xs text-slate-400">Private Engineering Mathematics Studio</p>
            </div>
          </div>

          <div className="mb-6 rounded-xl border border-violet-500/30 bg-violet-600/10 p-4">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-violet-300" />
              <div>
                <h2 className="text-sm font-semibold text-white">Owner-Only Private Mode</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  This website is currently locked for private use. Only the authorized owner can
                  sign in and access the studio modules.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            data-testid="google-signin-btn"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Opening Google Sign-In…
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Sign in with Google
              </>
            )}
          </button>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
            Access is verified on both the browser and the server. Unauthorized accounts are
            automatically blocked.
          </p>
        </div>
      </div>
    );
  }

  // Signed in with a different or unverified Google account — block completely!
  if (!isAuthorizedOwnerEmail(user.email, user.emailVerified)) {
    return (
      <div className="studio-grid-bg flex min-h-screen items-center justify-center px-4 py-10 text-slate-100">
        <div
          data-testid="owner-access-denied"
          className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#0B1120]/95 p-6 shadow-2xl sm:p-8"
        >
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/15 text-rose-300">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-bold text-white">Access Denied</h1>
              <p className="text-xs text-rose-300">Unauthorized Account</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">
            You are signed in as{' '}
            <span className="font-mono font-medium text-white">
              {user.email || 'an unknown account'}
            </span>
            . This MultiCalc AI workspace is restricted strictly to the authorized owner.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              Sign Out &amp; Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, getIdToken, signOutOwner: handleSignOut })}</>;
}
