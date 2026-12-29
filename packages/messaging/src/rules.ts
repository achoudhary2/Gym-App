import { MAX_PROACTIVE_MESSAGES_PER_DAY, normalizeIndianMobile } from '@fitcore/shared';

/** HH:mm in the given timezone. */
export const localTime = (now: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);

export function inQuietHours(time: string, start = '21:30', end = '06:00'): boolean {
  if (start === end) return false;
  return start < end ? time >= start && time < end : time >= start || time < end;
}

export interface Recipient {
  phone: string;
  hasConsent: boolean;
  pausedUntil?: Date | null;
}

/** Why someone cannot get a WhatsApp message at all, or null when they can. */
export function blockedReason(r: Recipient, now: Date): string | null {
  if (!r.hasConsent) return 'Did not agree to these WhatsApp messages';
  if (!normalizeIndianMobile(r.phone)) return 'No valid mobile number';
  if (r.pausedUntil && r.pausedUntil > now) return 'Paused messages';
  return null;
}

/** True when an automatic message must wait: at night, or after today's limit. */
export const mustWait = (
  time: string,
  sentToday: number,
  quiet: { quietHoursStart: string; quietHoursEnd: string } | null,
) =>
  inQuietHours(time, quiet?.quietHoursStart, quiet?.quietHoursEnd) ||
  sentToday >= MAX_PROACTIVE_MESSAGES_PER_DAY;
