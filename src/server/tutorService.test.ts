import test from 'node:test';
import assert from 'node:assert/strict';
import { handleTutorRequest } from './tutorService';

test('handleTutorRequest rejects empty question with 400', async () => {
  const res = await handleTutorRequest({ question: '   ' }, { client: null });
  assert.equal(res.status, 400);
  assert.ok(res.body.error?.includes('Please enter'));
});

test('handleTutorRequest rejects oversized question with 400', async () => {
  const res = await handleTutorRequest({ question: 'x'.repeat(2005) }, { client: null });
  assert.equal(res.status, 400);
  assert.ok(res.body.error?.includes('too long'));
});

test('handleTutorRequest returns 503 honestly when GEMINI_API_KEY client is unconfigured', async () => {
  const res = await handleTutorRequest(
    { question: 'Compute the Jacobian of polar coordinates.', topic: 'jacobian', mode: 'solution' },
    { client: null }
  );
  assert.equal(res.status, 503);
  assert.ok(res.body.error?.includes('GEMINI_API_KEY'));
});
