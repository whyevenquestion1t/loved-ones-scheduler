import type { Message, MessageStatus } from '../api/types';

export type MessageFilter = 'all' | 'upcoming' | 'sent' | 'paid';

export const STATUS_LABEL: Record<MessageStatus, string> = {
  PENDING: 'Pending',
  PAID: 'Paid',
  SCHEDULED: 'Scheduled',
  SENT: 'Sent',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

export function isUpcoming(message: Message, now = new Date()): boolean {
  return (
    new Date(message.scheduledFor).getTime() > now.getTime() &&
    (message.status === 'PAID' || message.status === 'SCHEDULED')
  );
}

export function canCancel(status: MessageStatus): boolean {
  return status === 'PAID' || status === 'SCHEDULED';
}

export function canSendNow(message: Message, now = new Date()): boolean {
  return (
    message.status === 'PAID' &&
    new Date(message.scheduledFor).getTime() > now.getTime()
  );
}

export function filterMessages(
  messages: Message[],
  filter: MessageFilter,
  now = new Date(),
): Message[] {
  switch (filter) {
    case 'upcoming':
      return messages.filter(message => isUpcoming(message, now));
    case 'sent':
      return messages.filter(message => message.status === 'SENT');
    case 'paid':
      return messages.filter(message => message.status === 'PAID');
    default:
      return messages;
  }
}

export function messageStats(messages: Message[], now = new Date()) {
  return {
    upcoming: messages.filter(message => isUpcoming(message, now)).length,
    sent: messages.filter(message => message.status === 'SENT').length,
    total: messages.length,
    spentCents: messages.reduce(
      (sum, message) => sum + (message.payment?.amount ?? 0),
      0,
    ),
  };
}
