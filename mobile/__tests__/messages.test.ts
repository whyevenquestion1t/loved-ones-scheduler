import type { Message } from '../src/api/types';
import {
  canCancel,
  canSendNow,
  filterMessages,
  isUpcoming,
  messageStats,
} from '../src/domain/messages';

const now = new Date('2026-06-01T12:00:00Z');

function message(overrides: Partial<Message>): Message {
  return {
    id: 'msg',
    recipientName: 'Elena',
    recipientPhone: '+1 415 555 0148',
    occasion: 'Birthday',
    generatedMessage: 'Hello',
    scheduledFor: '2026-07-01T16:00:00.000Z',
    status: 'PAID',
    createdAt: '2026-05-01T16:00:00.000Z',
    payment: {
      amount: 100,
      status: 'COMPLETED',
      createdAt: '2026-05-01T16:00:00.000Z',
    },
    ...overrides,
  };
}

test('upcoming messages are paid or scheduled and still in the future', () => {
  const paid = message({status: 'PAID'});
  const scheduled = message({id: 'b', status: 'SCHEDULED'});
  const sent = message({
    id: 'c',
    status: 'SENT',
    scheduledFor: '2026-05-01T16:00:00.000Z',
  });
  const pending = message({id: 'd', status: 'PENDING', payment: null});

  expect(isUpcoming(paid, now)).toBe(true);
  expect(isUpcoming(scheduled, now)).toBe(true);
  expect(isUpcoming(sent, now)).toBe(false);
  expect(isUpcoming(pending, now)).toBe(false);
  expect(canSendNow(paid, now)).toBe(true);
  expect(canSendNow(scheduled, now)).toBe(false);
  expect(canCancel('PAID')).toBe(true);
  expect(canCancel('SCHEDULED')).toBe(true);
  expect(canCancel('SENT')).toBe(false);
});

test('filters and totals follow the dashboard rules', () => {
  const messages = [
    message({id: 'paid'}),
    message({id: 'scheduled', status: 'SCHEDULED'}),
    message({
      id: 'sent',
      status: 'SENT',
      scheduledFor: '2026-05-01T16:00:00.000Z',
    }),
    message({id: 'cancelled', status: 'CANCELLED'}),
  ];

  expect(filterMessages(messages, 'upcoming', now).map(item => item.id)).toEqual([
    'paid',
    'scheduled',
  ]);
  expect(filterMessages(messages, 'sent', now).map(item => item.id)).toEqual([
    'sent',
  ]);
  expect(filterMessages(messages, 'paid', now).map(item => item.id)).toEqual([
    'paid',
  ]);
  expect(messageStats(messages, now)).toEqual({
    upcoming: 2,
    sent: 1,
    total: 4,
    spentCents: 400,
  });
});
