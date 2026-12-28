import { getPrisma } from '@fitcore/db';
import { normalizeIndianMobile } from '@fitcore/shared';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { verifyOtp } from './otp';
import { verifyStaffLogin } from './staff-login';

const otpInput = z.object({ phone: z.string().max(20), code: z.string().regex(/^\d{6}$/) });
const staffInput = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      id: 'phone-otp',
      credentials: { phone: {}, code: {} },
      async authorize(raw) {
        const input = otpInput.safeParse(raw);
        const phone = input.success ? normalizeIndianMobile(input.data.phone) : null;
        if (!input.success || !phone) return null;
        const user = await verifyOtp(getPrisma(), phone, input.data.code);
        return user && { id: user.id };
      },
    }),
    Credentials({
      id: 'staff-password',
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const input = staffInput.safeParse(raw);
        if (!input.success) return null;
        const user = await verifyStaffLogin(getPrisma(), input.data.email, input.data.password);
        return user && { id: user.id };
      },
    }),
  ],
  logger: {
    // A mistyped code or password is normal use, not a server error.
    error(error) {
      if (!(error instanceof CredentialsSignin)) console.error('[auth]', error);
    },
  },
  callbacks: {
    // The cookie holds only the user id. Role and status are read from the database each time,
    // so disabling someone or changing their role takes effect at once.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
