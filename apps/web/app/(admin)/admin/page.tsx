import type { FeeStatus } from '@fitcore/core';
import { getPrisma } from '@fitcore/db';
import { feeReminderLink, upiLink } from '@fitcore/messaging';
import Image from 'next/image';
import QRCode from 'qrcode';
import { assignPlan, markPaid, saveUpiId } from '@/app/actions';
import { ActionForm } from '@/components/action-form';
import { HealthCheck } from '@/components/health-check';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { listMembers } from '@/lib/fees';
import { GOAL_LABEL, rupees, shortDate } from '@/lib/labels';
import { requirePageRole } from '@/lib/require-role';

export const metadata = { title: 'Members · FitCore Gym' };

const STATUS: Record<FeeStatus, { label: string; dot: string }> = {
  PAID: { label: 'Paid', dot: 'bg-plate-green' },
  DUE_SOON: { label: 'Due soon', dot: 'bg-plate-yellow' },
  OVERDUE: { label: 'Overdue', dot: 'bg-plate-red' },
  EXPIRED: { label: 'Expired', dot: 'bg-ink dark:bg-white' },
};
const ORDER = ['OVERDUE', 'EXPIRED', 'DUE_SOON', 'NONE', 'PAID'];

export default async function AdminPage() {
  const user = await requirePageRole('OWNER');
  const prisma = getPrisma();
  const [{ gym, members }, plans] = await Promise.all([
    listMembers(prisma, user),
    prisma.membershipPlan.findMany({
      where: { gymId: user.gymId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
  ]);
  const { upiId } = gym;
  const rows = await Promise.all(
    members.map(async (m) => {
      const fee = m.fee;
      if (!fee || !upiId || fee.status === 'PAID') return { ...m, link: null, qr: null };
      const bill = { gymName: gym.name, upiId, amountInr: fee.amountInr };
      return {
        ...m,
        link: feeReminderLink({
          ...bill,
          phone: m.phone,
          name: m.name,
          planName: fee.planName,
          dueDate: shortDate(fee.paidUntil),
          hasConsent: m.hasConsent,
        }),
        qr: await QRCode.toDataURL(upiLink(bill, `${fee.planName} fee`), { width: 360, margin: 2 }),
      };
    }),
  );
  rows.sort(
    (a, b) => ORDER.indexOf(a.fee?.status ?? 'NONE') - ORDER.indexOf(b.fee?.status ?? 'NONE'),
  );
  const owing = rows.filter((m) => m.fee && m.fee.status !== 'PAID').length;

  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="display text-4xl sm:text-5xl">Members and fees</h1>
      <p className="mt-2 text-lg text-muted-foreground">
        {members.length} members, {owing} with a fee to collect
      </p>

      <section aria-labelledby="upi" className="mt-8 rounded-xl border bg-card p-5">
        <h2 id="upi" className="text-xl font-semibold">
          Gym UPI ID
        </h2>
        <p className="mt-1 mb-4 text-muted-foreground">
          {upiId
            ? 'Fees are paid straight to this ID. Check your UPI app before you mark a fee as paid.'
            : 'Add your UPI ID to send fee messages and show payment QR codes.'}
        </p>
        <ActionForm action={saveUpiId} label="Save UPI ID">
          <Input
            key={upiId}
            name="upiId"
            aria-label="Gym UPI ID"
            placeholder="name@bank"
            defaultValue={upiId ?? ''}
            autoComplete="off"
            className="h-10 max-w-xs"
          />
        </ActionForm>
      </section>

      <ul className="mt-8 divide-y rounded-xl border bg-card">
        {rows.map((m) => (
          <li key={m.id} className="p-5" aria-label={m.name}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div>
                <h2 className="text-lg font-semibold">{m.name}</h2>
                <p className="text-muted-foreground">
                  {m.phone} · {GOAL_LABEL[m.goal]}
                </p>
              </div>
              {m.fee ? (
                <div className="sm:text-right">
                  <p className="flex items-center gap-2 font-semibold sm:justify-end">
                    <span aria-hidden className={`size-3 rounded-sm ${STATUS[m.fee.status].dot}`} />
                    {STATUS[m.fee.status].label}
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    {m.fee.planName}, {rupees(m.fee.amountInr)}. Paid until{' '}
                    {shortDate(m.fee.paidUntil)}
                  </p>
                </div>
              ) : (
                <ActionForm action={assignPlan} fields={{ memberId: m.id }} label="Add plan">
                  <select
                    name="planId"
                    required
                    defaultValue=""
                    aria-label={`Membership plan for ${m.name}`}
                    className="h-10 rounded-md border bg-card px-3"
                  >
                    <option value="" disabled>
                      Choose a plan
                    </option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}, {rupees(p.priceInr.toNumber())}
                      </option>
                    ))}
                  </select>
                </ActionForm>
              )}
            </div>
            {m.fee && m.fee.status !== 'PAID' && (
              <div className="mt-4 flex flex-wrap items-start gap-2">
                {m.link && (
                  <a href={m.link} target="_blank" rel="noreferrer" className={buttonVariants()}>
                    Send UPI on WhatsApp
                  </a>
                )}
                <ActionForm
                  action={markPaid}
                  fields={{ subscriptionId: m.fee.subscriptionId, paidUntil: m.fee.paidUntil }}
                  label="Mark as paid"
                  variant="outline"
                />
                {m.qr && (
                  <details className="group">
                    <summary
                      className={buttonVariants({
                        variant: 'outline',
                        className: 'cursor-pointer list-none',
                      })}
                    >
                      Payment QR
                    </summary>
                    <Image
                      src={m.qr}
                      alt={`UPI QR code for ${rupees(m.fee.amountInr)}`}
                      width={180}
                      height={180}
                      unoptimized
                      className="mt-3 rounded-md"
                    />
                  </details>
                )}
                {upiId && !m.hasConsent && (
                  <p className="self-center text-sm text-muted-foreground">
                    Did not agree to WhatsApp messages
                  </p>
                )}
              </div>
            )}
            {m.needsReview && <HealthCheck memberId={m.id} flags={m.medicalFlags} />}
          </li>
        ))}
      </ul>
    </main>
  );
}
