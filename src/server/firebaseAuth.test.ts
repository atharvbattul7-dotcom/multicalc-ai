import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyOwnerTokenWithVerifier } from './firebaseAuth';
import { OWNER_EMAIL } from '../config/owner';

test('rejects missing Authorization header with 401', async () => {
  const res = await verifyOwnerTokenWithVerifier(undefined, async () => ({
    uid: 'u1',
    email: OWNER_EMAIL,
    email_verified: true,
  }));
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 401);
});

test('rejects invalid or expired Firebase ID token with 401', async () => {
  const res = await verifyOwnerTokenWithVerifier('Bearer bad.token.here', async () => {
    throw new Error('Token expired');
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 401);
});

test('rejects spoofed owner email when email_verified is false with 403', async () => {
  const res = await verifyOwnerTokenWithVerifier('Bearer valid.token', async () => ({
    uid: 'attacker-uid',
    email: OWNER_EMAIL,
    email_verified: false,
  }));
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 403);
});

test('rejects any other verified Google account with 403', async () => {
  const res = await verifyOwnerTokenWithVerifier('Bearer valid.token', async () => ({
    uid: 'other-uid',
    email: 'stranger@gmail.com',
    email_verified: true,
  }));
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 403);
});

test('accepts verified authorized owner account', async () => {
  const res = await verifyOwnerTokenWithVerifier('Bearer valid.token', async () => ({
    uid: 'owner-uid',
    email: OWNER_EMAIL.toUpperCase(),
    email_verified: true,
  }));
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.uid, 'owner-uid');
    assert.equal(res.email, OWNER_EMAIL);
  }
});
