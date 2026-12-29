import { afterEach, expect, it, vi } from 'vitest';
import { createOtpSender, showsCodeOnScreen } from '.';

const wa = {
  WHATSAPP_PHONE_NUMBER_ID: '123',
  WHATSAPP_ACCESS_TOKEN: 'token',
  WHATSAPP_API_VERSION: 'v23.0',
};
const sms = { MSG91_AUTH_KEY: 'key', MSG91_OTP_TEMPLATE_ID: 'tpl' };
const reply = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });
const bodyOf = (request: ReturnType<typeof vi.fn>, call: number) =>
  JSON.parse(request.mock.calls[call]?.[1].body);

afterEach(() => vi.restoreAllMocks());

it('sends the WhatsApp authentication template', async () => {
  const request = vi.fn().mockResolvedValue(reply(200));
  await createOtpSender({ OTP_PROVIDER: 'whatsapp', ...wa }, request).send(
    '+919876543210',
    '123456',
  );
  expect(request.mock.calls[0]?.[0]).toBe('https://graph.facebook.com/v23.0/123/messages');
  expect(bodyOf(request, 0)).toMatchObject({ to: '919876543210', template: { name: 'otp_login' } });
});

it('falls back to SMS when WhatsApp fails', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const request = vi
    .fn()
    .mockResolvedValueOnce(reply(500))
    .mockResolvedValueOnce(reply(200, { type: 'success' }));
  await createOtpSender({ OTP_PROVIDER: 'whatsapp', ...wa, ...sms }, request).send(
    '+919876543210',
    '123456',
  );
  expect(bodyOf(request, 1).recipients).toEqual([{ mobiles: '919876543210', otp: '123456' }]);
  expect(JSON.stringify(warn.mock.calls)).not.toMatch(/9876543210|123456/);
});

it('treats an MSG91 error with HTTP 200 as a failure', async () => {
  const request = vi.fn().mockResolvedValue(reply(200, { type: 'error' }));
  const sender = createOtpSender({ OTP_PROVIDER: 'msg91', ...sms }, request);
  await expect(sender.send('+919876543210', '123456')).rejects.toThrow(/MSG91/);
});

it('refuses the console sender on a real server', () => {
  const env = { OTP_PROVIDER: 'console', NODE_ENV: 'production' };
  expect(() => createOtpSender({ ...env, APP_BASE_URL: 'https://gym.example' })).toThrow(
    /localhost/,
  );
  expect(() =>
    createOtpSender({ ...env, APP_BASE_URL: 'http://localhost.evil.example' }),
  ).toThrow();
  expect(() => createOtpSender({ ...env, APP_BASE_URL: 'http://127.0.0.1:3100' })).not.toThrow();
});

it('names missing settings', () => {
  expect(() => createOtpSender({})).toThrow(/OTP_PROVIDER/);
  expect(() => createOtpSender({ OTP_PROVIDER: 'msg91' })).toThrow(/MSG91_AUTH_KEY/);
});

it('shows codes on screen only in local development', () => {
  const env = {
    OTP_PROVIDER: 'console',
    NODE_ENV: 'development',
    APP_BASE_URL: 'http://localhost:3000',
  };
  expect(showsCodeOnScreen(env)).toBe(true);
  expect(showsCodeOnScreen({ ...env, NODE_ENV: 'production' })).toBe(false);
  expect(showsCodeOnScreen({ ...env, OTP_PROVIDER: 'whatsapp' })).toBe(false);
  expect(showsCodeOnScreen({ ...env, APP_BASE_URL: 'https://gym.example' })).toBe(false);
});
