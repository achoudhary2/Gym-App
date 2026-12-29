export const UPI_ID = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

interface Fee {
  gymName: string;
  upiId: string;
  amountInr: number;
}

/** Link that UPI apps understand. Shown as a QR code. */
export function upiLink({ gymName, upiId, amountInr }: Fee, note: string): string {
  const fields = { pa: upiId, pn: gymName, am: amountInr.toFixed(2), cu: 'INR', tn: note };
  const query = Object.entries(fields).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return `upi://pay?${query.join('&')}`;
}

/**
 * Opens WhatsApp with a fee message filled in; a person presses send. Returns null without the
 * member's consent. Quiet hours are left to the sender, because nothing goes out by itself.
 */
export function feeReminderLink(
  fee: Fee & {
    phone: string;
    name: string;
    planName: string;
    dueDate: string;
    hasConsent: boolean;
  },
): string | null {
  if (!fee.hasConsent) return null;
  const amount = `Rs ${fee.amountInr.toLocaleString('en-IN')}`;
  const text = [
    `Hi ${fee.name}, your ${fee.planName} fee at ${fee.gymName} is ${amount}, due ${fee.dueDate}.`,
    `Pay by UPI to: ${fee.upiId}`,
    'Please send a screenshot here after paying. Thank you!',
  ].join('\n\n');
  return `https://wa.me/${fee.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
