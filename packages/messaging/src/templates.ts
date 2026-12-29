import { z } from 'zod';
import { type Fee, upiLink } from './fee-reminder';

/** What is stored for each message, so it can be sent later exactly as it was written. */
export const outgoingSchema = z.object({
  template: z.enum(['gym_announcement', 'gym_offer', 'fee_upi_request']),
  params: z.array(z.string().min(1)),
  /** UPI link that is sent as a QR picture above the text. */
  qr: z.string().optional(),
});
export type Outgoing = z.infer<typeof outgoingSchema>;

export const MAX_ANNOUNCEMENT = 600;

/**
 * The texts to register with Meta, word for word. Meta refuses a text that starts or ends with a
 * variable. fee_upi_request also needs an image header.
 */
export const TEMPLATES = {
  gym_announcement: {
    category: 'UTILITY',
    body: 'Hi {{1}}, a message from {{2}}:\n\n{{3}}\n\nYou can turn these messages off in your profile.',
  },
  gym_offer: {
    category: 'MARKETING',
    body: 'Hi {{1}}, an offer from {{2}}:\n\n{{3}}\n\nYou can turn offers off in your profile.',
  },
  fee_upi_request: {
    category: 'UTILITY',
    body: 'Hi {{1}}, your {{2}} fee at {{3}} is Rs {{4}}. It is due on {{5}}.\n\nPay by UPI to {{6}} or scan the QR code. Please send a screenshot after paying. Thank you!',
  },
} as const;

/** Meta refuses line breaks, tabs and long runs of spaces inside a variable. */
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export const announcement = (
  kind: 'NEWS' | 'OFFER',
  name: string,
  gymName: string,
  message: string,
): Outgoing => ({
  template: kind === 'OFFER' ? 'gym_offer' : 'gym_announcement',
  params: [name, gymName, message].map(oneLine),
});

export const feeRequest = (
  fee: Fee & { name: string; planName: string; dueDate: string },
): Outgoing => ({
  template: 'fee_upi_request',
  params: [
    fee.name,
    fee.planName,
    fee.gymName,
    fee.amountInr.toLocaleString('en-IN'),
    fee.dueDate,
    fee.upiId,
  ].map(oneLine),
  qr: upiLink(fee, `${fee.planName} fee`),
});

/** The message as the member reads it. */
export const renderText = ({ template, params }: Outgoing) =>
  TEMPLATES[template].body.replace(/\{\{(\d)\}\}/g, (_, n) => params[Number(n) - 1] ?? '');

/** Opens WhatsApp with the message filled in; a person presses send. */
export const whatsAppLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
