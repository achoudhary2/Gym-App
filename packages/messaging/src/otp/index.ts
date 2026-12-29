import { parseEnv } from '@fitcore/shared';
import { z } from 'zod';

/**
 * Sends a login code. These messages skip the consent and quiet-hours checks that apply to all
 * other messages: the person asked for the code a moment ago and cannot sign in without it.
 */
export interface OtpSender {
  send(phone: string, code: string): Promise<void>;
}

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;
const TIMEOUT_MS = 8_000;

export const consoleSender: OtpSender = {
  async send(phone, code) {
    console.log(`\n[otp] login code for ${phone}: ${code}\n`);
  },
};

async function post(
  request: Fetch,
  service: string,
  url: string,
  headers: Record<string, string>,
  body: unknown,
) {
  const response = await request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // Response bodies can repeat the phone number, so only the status is reported.
  if (!response.ok) throw new Error(`${service} refused the login code (HTTP ${response.status})`);
  return response;
}

const whatsAppEnv = z.object({
  WHATSAPP_PHONE_NUMBER_ID: z.string().min(1),
  WHATSAPP_ACCESS_TOKEN: z.string().min(1),
  WHATSAPP_API_VERSION: z.string().regex(/^v\d+\.\d+$/),
});

export function whatsAppSender(env: Env, request: Fetch = fetch): OtpSender {
  const config = parseEnv(whatsAppEnv, env);
  return {
    async send(phone, code) {
      const parameters = [{ type: 'text', text: code }];
      await post(
        request,
        'WhatsApp',
        `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        { authorization: `Bearer ${config.WHATSAPP_ACCESS_TOKEN}` },
        {
          messaging_product: 'whatsapp',
          to: phone.slice(1),
          type: 'template',
          template: {
            name: 'otp_login',
            language: { code: 'en' },
            components: [
              { type: 'body', parameters },
              { type: 'button', sub_type: 'url', index: '0', parameters }, // "Copy code" button
            ],
          },
        },
      );
    },
  };
}

const msg91Env = z.object({
  MSG91_AUTH_KEY: z.string().min(1),
  MSG91_OTP_TEMPLATE_ID: z.string().min(1),
});

export function msg91Sender(env: Env, request: Fetch = fetch): OtpSender {
  const config = parseEnv(msg91Env, env);
  return {
    async send(phone, code) {
      const response = await post(
        request,
        'MSG91',
        'https://control.msg91.com/api/v5/flow',
        { authkey: config.MSG91_AUTH_KEY },
        {
          template_id: config.MSG91_OTP_TEMPLATE_ID,
          recipients: [{ mobiles: phone.slice(1), otp: code }],
        },
      );
      // MSG91 can answer HTTP 200 with { type: "error" }.
      const result = (await response.json().catch(() => null)) as { type?: string } | null;
      if (result?.type !== 'success') throw new Error('MSG91 refused the login code');
    },
  };
}

export function withFallback(first: OtpSender, second: OtpSender): OtpSender {
  return {
    async send(phone, code) {
      try {
        await first.send(phone, code);
      } catch (error) {
        console.warn('[otp] trying the fallback:', error instanceof Error ? error.message : error);
        await second.send(phone, code);
      }
    },
  };
}

const isLocal = (url = '') => /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(url);

/** True only while developing on this machine: codes may then be shown on the sign-in page. */
export const showsCodeOnScreen = (env: Env = process.env) =>
  env.OTP_PROVIDER === 'console' && env.NODE_ENV === 'development' && isLocal(env.APP_BASE_URL);

export function createOtpSender(env: Env = process.env, request: Fetch = fetch): OtpSender {
  switch (env.OTP_PROVIDER) {
    case 'console':
      // Printing codes on a real server would let anyone who can read its logs sign in.
      if (env.NODE_ENV === 'production' && !isLocal(env.APP_BASE_URL)) {
        throw new Error('OTP_PROVIDER=console is only allowed on localhost');
      }
      return consoleSender;
    case 'whatsapp': {
      const whatsApp = whatsAppSender(env, request);
      return env.MSG91_AUTH_KEY ? withFallback(whatsApp, msg91Sender(env, request)) : whatsApp;
    }
    case 'msg91':
      return msg91Sender(env, request);
    default:
      throw new Error('OTP_PROVIDER must be console, whatsapp or msg91');
  }
}
