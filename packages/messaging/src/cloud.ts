import { parseEnv } from '@fitcore/shared';
import QRCode from 'qrcode';
import { z } from 'zod';
import type { Outgoing } from './templates';

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;
const TIMEOUT_MS = 15_000;

const configSchema = z.object({
  WHATSAPP_PHONE_NUMBER_ID: z.string().min(1),
  WHATSAPP_ACCESS_TOKEN: z.string().min(1),
  WHATSAPP_API_VERSION: z.string().regex(/^v\d+\.\d+$/),
});

/** True when the gym's WhatsApp Business account is connected, so the app can send by itself. */
export const canSendAutomatically = (env: Env = process.env) => configSchema.safeParse(env).success;

/** WhatsApp answered and refused, so nothing was sent. Other errors leave it unknown. */
export class WhatsAppRefused extends Error {}

/** Sends one template message through the WhatsApp Cloud API and returns WhatsApp's message id. */
export async function sendTemplate(
  phone: string,
  message: Outgoing,
  env: Env = process.env,
  request: Fetch = fetch,
): Promise<string> {
  const config = parseEnv(configSchema, env);
  const call = async (path: string, body: FormData | string) => {
    const response = await request(
      `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}/${path}`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${config.WHATSAPP_ACCESS_TOKEN}`,
          ...(typeof body === 'string' && { 'content-type': 'application/json' }),
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    const data: unknown = await response.json().catch(() => null);
    if (response.ok) return data;
    // Meta's error text can repeat the phone number, so only its code is kept.
    const code = z.object({ error: z.object({ code: z.number() }) }).safeParse(data);
    throw new WhatsAppRefused(
      `WhatsApp refused it (${code.success ? `error ${code.data.error.code}` : `HTTP ${response.status}`})`,
    );
  };

  const components: object[] = [];
  if (message.qr) {
    const png = await QRCode.toBuffer(message.qr, { width: 720, margin: 4 });
    const form = new FormData();
    form.set('messaging_product', 'whatsapp');
    form.set('type', 'image/png');
    form.set('file', new Blob([new Uint8Array(png)], { type: 'image/png' }), 'upi-qr.png');
    const { id } = z.object({ id: z.string() }).parse(await call('media', form));
    components.push({ type: 'header', parameters: [{ type: 'image', image: { id } }] });
  }
  components.push({
    type: 'body',
    parameters: message.params.map((text) => ({ type: 'text', text })),
  });

  const sent = await call(
    'messages',
    JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone.replace(/\D/g, ''),
      type: 'template',
      template: { name: message.template, language: { code: 'en' }, components },
    }),
  );
  return z.object({ messages: z.array(z.object({ id: z.string() })).min(1) }).parse(sent)
    .messages[0]!.id;
}
