import { expect, it, vi } from 'vitest';
import {
  announcement,
  blockedReason,
  canSendAutomatically,
  feeRequest,
  inQuietHours,
  localTime,
  mustWait,
  renderText,
  sendTemplate,
  TEMPLATES,
  WhatsAppRefused,
  whatsAppLink,
} from '.';

const env = {
  WHATSAPP_PHONE_NUMBER_ID: '123',
  WHATSAPP_ACCESS_TOKEN: 'secret-token',
  WHATSAPP_API_VERSION: 'v23.0',
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const fee = {
  gymName: 'Iron House',
  upiId: 'gym@bank',
  amountInr: 1500,
  name: 'Asha',
  planName: 'Monthly',
  dueDate: '3 Jan 2027',
};

it.each([
  ['21:29', false],
  ['21:30', true],
  ['00:00', true],
  ['05:59', true],
  ['06:00', false],
])('at %s quiet hours are %s', (time, quiet) => expect(inQuietHours(time)).toBe(quiet));

it('uses the time in the gym timezone', () => {
  expect(localTime(new Date('2026-12-29T18:30:00Z'), 'Asia/Kolkata')).toBe('00:00');
});

it('blocks people who refused, paused or have no real number', () => {
  const now = new Date('2026-12-29T06:00:00Z');
  const ok = { phone: '+919876543210', hasConsent: true };
  expect(blockedReason(ok, now)).toBeNull();
  expect(blockedReason({ ...ok, hasConsent: false }, now)).toMatch(/agree/);
  expect(blockedReason({ ...ok, phone: '+910000000101' }, now)).toMatch(/number/);
  expect(blockedReason({ ...ok, pausedUntil: new Date('2027-01-01') }, now)).toMatch(/Paused/);
});

it('waits at night and after three messages a day', () => {
  expect(mustWait('10:00', 2, null)).toBe(false);
  expect(mustWait('10:00', 3, null)).toBe(true);
  expect(mustWait('22:00', 0, null)).toBe(true);
  expect(mustWait('22:00', 0, { quietHoursStart: '23:00', quietHoursEnd: '05:00' })).toBe(false);
});

it('has a value for every variable, and no text that Meta would refuse', () => {
  for (const { body } of Object.values(TEMPLATES)) {
    expect(body).not.toMatch(/^\{\{|\}\}$/);
  }
  for (const m of [announcement('NEWS', 'A', 'G', 'Hi'), feeRequest(fee)]) {
    expect(renderText(m)).not.toMatch(/\{\{|undefined/);
    expect(new Set(TEMPLATES[m.template].body.match(/\{\{\d\}\}/g)).size).toBe(m.params.length);
  }
});

it('keeps an announcement on one line, as Meta requires', () => {
  const m = announcement('OFFER', 'Asha', 'Iron House', 'Closed\n\nMonday    only');
  expect(m).toEqual({
    template: 'gym_offer',
    params: ['Asha', 'Iron House', 'Closed Monday only'],
  });
});

it('makes a link that opens WhatsApp', () => {
  expect(whatsAppLink('+919876543210', 'a & b')).toBe(
    'https://wa.me/919876543210?text=a%20%26%20b',
  );
});

it('uploads the QR code, then sends the fee template', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(reply(200, { id: 'media-1' }))
    .mockResolvedValueOnce(reply(200, { messages: [{ id: 'wamid.1' }] }));
  expect(await sendTemplate('+919876543210', feeRequest(fee), env, request)).toBe('wamid.1');
  expect(request.mock.calls[0]?.[0]).toBe('https://graph.facebook.com/v23.0/123/media');
  expect((request.mock.calls[0]?.[1].body.get('file') as Blob).size).toBeGreaterThan(500);
  const body = JSON.parse(request.mock.calls[1]?.[1].body);
  expect(body).toMatchObject({ to: '919876543210', template: { name: 'fee_upi_request' } });
  expect(body.template.components[0].parameters[0].image.id).toBe('media-1');
  expect(body.template.components[1].parameters).toHaveLength(6);
});

it('reports a refusal without the phone number or token', async () => {
  const request = vi
    .fn()
    .mockResolvedValue(reply(400, { error: { code: 131026, message: 'to 919876543210' } }));
  const error = await sendTemplate(
    '+919876543210',
    announcement('NEWS', 'A', 'G', 'Hi'),
    env,
    request,
  ).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(WhatsAppRefused);
  expect(String(error)).toContain('131026');
  expect(String(error)).not.toMatch(/9876543210|secret/);
});

it('knows when WhatsApp is connected', () => {
  expect(canSendAutomatically(env)).toBe(true);
  expect(canSendAutomatically({ ...env, WHATSAPP_ACCESS_TOKEN: '' })).toBe(false);
});
