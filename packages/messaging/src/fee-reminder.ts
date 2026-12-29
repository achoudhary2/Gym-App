export const UPI_ID = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/;

export interface Fee {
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
