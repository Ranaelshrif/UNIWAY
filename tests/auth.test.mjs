import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-key';
globalThis.window = { location: { origin: 'http://localhost:3000' } };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function mockFetch(handler) {
  globalThis.fetch = async (url, init) => handler(String(url), init || {});
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('translateAuthError: over_email_send_rate_limit', async () => {
  const { translateAuthError } = await import('../src/auth/authService.js');
  assert.match(translateAuthError('over_email_send_rate_limit'), /تم إرسال رابط للتو/);
});

test('translateAuthError: user already registered', async () => {
  const { translateAuthError } = await import('../src/auth/authService.js');
  assert.match(translateAuthError('User already registered'), /مسجَّل بالفعل/);
});

test('translateAuthError: network error', async () => {
  const { translateAuthError } = await import('../src/auth/authService.js');
  assert.match(translateAuthError('Failed to fetch'), /تعذر الاتصال/);
});

test('signUpWithRole: success returns user with identities', async () => {
  mockFetch(() => jsonResponse({
    user: { id: 'u1', email: 'a@b.com', identities: [{ id: 'i1' }] },
    session: null,
  }, 200));
  const { signUpWithRole } = await import('../src/auth/authService.js');
  const { data, error } = await signUpWithRole({ email: 'a@b.com', password: 'secret1', role: 'student', fullName: 'Test' });
  assert.equal(error, null);
  assert.equal(data.user.id, 'u1');
  assert.equal(data.user.identities.length, 1);
});

test('signUpWithRole: duplicate email returns no error but empty identities', async () => {
  mockFetch(() => jsonResponse({
    user: { id: 'u1', email: 'a@b.com', identities: [] },
    session: null,
  }, 200));
  const { signUpWithRole } = await import('../src/auth/authService.js');
  const { data, error } = await signUpWithRole({ email: 'a@b.com', password: 'secret1', role: 'student', fullName: 'Test' });
  assert.equal(error, null);
  assert.equal(data.user.identities.length, 0);
});

test('signUpWithRole: rate limit returns error', async () => {
  mockFetch(() => jsonResponse({ error: 'over_email_send_rate_limit', error_description: 'over_email_send_rate_limit' }, 429));
  const { signUpWithRole } = await import('../src/auth/authService.js');
  const { data, error } = await signUpWithRole({ email: 'a@b.com', password: 'secret1', role: 'student', fullName: 'Test' });
  assert.ok(error, 'expected error');
  assert.match(error.message, /over_email_send_rate_limit/i);
});

test('resendConfirmation: success', async () => {
  mockFetch(() => jsonResponse({}, 200));
  const { resendConfirmation } = await import('../src/auth/authService.js');
  const { error } = await resendConfirmation('a@b.com');
  assert.equal(error, null);
});

test('resendConfirmation: rate limit returns error', async () => {
  mockFetch(() => jsonResponse({ error: 'over_email_send_rate_limit' }, 429));
  const { resendConfirmation } = await import('../src/auth/authService.js');
  const { error } = await resendConfirmation('a@b.com');
  assert.ok(error);
});

test('handleAuthCallbackUrl: signup success with tokens', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  // mock setSession via fetch? supabase client setSession uses fetch to /auth/v1/token? Actually setSession validates locally-ish; mock fetch to be safe
  mockFetch(() => jsonResponse({ access_token: 'at', refresh_token: 'rt', user: { id: 'u1' } }, 200));
  const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1MSIsImV4cCI6OTk5OTk5OTk5OX0.sig';
  const url = 'com.uniway.app://auth-callback#access_token=' + jwt + '&refresh_token=rt&type=signup';
  const res = await handleAuthCallbackUrl(url);
  assert.ok(res);
  assert.equal(res.type, 'signup');
});

test('handleAuthCallbackUrl: expired link returns error', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  const url = 'com.uniway.app://auth-callback?error=access_denied&error_code=otp_expired&error_description=Token+has+expired';
  const res = await handleAuthCallbackUrl(url);
  assert.ok(res);
  assert.equal(res.type, 'error');
  assert.match(res.message, /انتهت صلاحية/);
});

test('handleAuthCallbackUrl: ignores non-native urls', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  const res = await handleAuthCallbackUrl('https://example.com/callback#access_token=x');
  assert.equal(res, null);
});

test('handleAuthCallbackUrl: PKCE code without verifier returns error gracefully', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  mockFetch(() => jsonResponse({ error: 'invalid_grant' }, 400));
  const url = 'com.uniway.app://auth-callback?code=abc123';
  const res = await handleAuthCallbackUrl(url);
  assert.ok(res);
  assert.equal(res.type, 'error');
});

test('handleAuthCallbackUrl: PKCE code error param returns error', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  const url = 'com.uniway.app://auth-callback?error=access_denied&error_description=User+cancelled';
  const res = await handleAuthCallbackUrl(url);
  assert.ok(res);
  assert.equal(res.type, 'error');
});


test('handleAuthCallbackUrl: recovery link returns recovery', async () => {
  const { handleAuthCallbackUrl } = await import('../src/auth/authService.js');
  const jwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1MSIsImV4cCI6OTk5OTk5OTk5OX0.sig';
  mockFetch(() => jsonResponse({ access_token: jwt, refresh_token: 'rt', user: { id: 'u1' } }, 200));
  const url = 'com.uniway.app://auth-callback#access_token=' + jwt + '&refresh_token=rt&type=recovery';
  const res = await handleAuthCallbackUrl(url);
  assert.ok(res);
  assert.equal(res.type, 'recovery');
});
