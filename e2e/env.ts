export const PORT = 3100;
export const BASE_URL = `http://127.0.0.1:${PORT}`;
export const STAFF_PASSWORD = 'e2e-staff-password';

const url = new URL(process.env.DATABASE_URL ?? 'postgresql://unset');
export const ADMIN_URL = url.toString();
url.pathname = '/fitcore_e2e';

/** Everything runs on its own database, never the development one. */
export const testEnv = {
  DATABASE_URL: url.toString(),
  AUTH_SECRET: 'e2e-only-secret-e2e-only-secret-e2e',
  AUTH_TRUST_HOST: 'true',
  APP_BASE_URL: BASE_URL,
  OTP_PROVIDER: 'console',
  SEED_STAFF_PASSWORD: STAFF_PASSWORD,
  DEEPSEEK_API_KEY: '', // tests never call the real AI service
  WHATSAPP_ACCESS_TOKEN: '', // and never send real WhatsApp messages
};
