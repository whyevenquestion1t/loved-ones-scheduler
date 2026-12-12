import { minimumScheduleInput, toLocalInputValue } from '../src/domain/format';
import { emptyForm } from '../src/domain/schedule';
import { hasErrors, validateScheduleForm } from '../src/domain/validation';

const now = new Date('2026-06-01T12:00:00');

function futureForm() {
  return {
    ...emptyForm,
    senderName: 'Maya Ellison',
    senderEmail: 'maya@example.com',
    recipientName: 'Elena Voss',
    recipientPhone: '+1 (415) 555-0148',
    occasion: 'Birthday',
    scheduledFor: toLocalInputValue(new Date('2026-06-20T09:30:00')),
    personalNote: 'The garden.',
  };
}

test('requires every field the scheduler asks for', () => {
  const errors = validateScheduleForm(emptyForm, now);
  expect(errors.senderName).toBe('Your name is required');
  expect(errors.senderEmail).toBe('Email is required');
  expect(errors.recipientName).toBe('Recipient name is required');
  expect(errors.recipientPhone).toBe('Phone number is required');
  expect(errors.occasion).toBe('Please select an occasion');
  expect(errors.scheduledFor).toBe('Please select when to send the message');
  expect(hasErrors(errors)).toBe(true);
});

test('rejects a malformed email and a time that is not in the future', () => {
  const errors = validateScheduleForm(
    {
      ...futureForm(),
      senderEmail: 'not-an-email',
      scheduledFor: toLocalInputValue(new Date('2026-06-01T11:00:00')),
    },
    now,
  );
  expect(errors.senderEmail).toBe('Invalid email address');
  expect(errors.scheduledFor).toBe('Please select a future date and time');
});

test('accepts a complete future message and leaves the note optional', () => {
  const form = futureForm();
  form.personalNote = '';
  expect(validateScheduleForm(form, now)).toEqual({});
});

test('suggests a minimum send time thirty minutes ahead', () => {
  expect(minimumScheduleInput(now)).toBe('2026-06-01T12:30');
});
