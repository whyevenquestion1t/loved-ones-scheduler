import { parseScheduleInput } from './format';
import type { ScheduleErrors, ScheduleForm } from './schedule';

const emailPattern = /^\S+@\S+$/i;

export function validateScheduleForm(
  form: ScheduleForm,
  now = new Date(),
): ScheduleErrors {
  const errors: ScheduleErrors = {};

  if (!form.senderName.trim()) {
    errors.senderName = 'Your name is required';
  }

  if (!form.senderEmail.trim()) {
    errors.senderEmail = 'Email is required';
  } else if (!emailPattern.test(form.senderEmail.trim())) {
    errors.senderEmail = 'Invalid email address';
  }

  if (!form.recipientName.trim()) {
    errors.recipientName = 'Recipient name is required';
  }

  if (!form.recipientPhone.trim()) {
    errors.recipientPhone = 'Phone number is required';
  }

  if (!form.occasion) {
    errors.occasion = 'Please select an occasion';
  }

  if (!form.scheduledFor) {
    errors.scheduledFor = 'Please select when to send the message';
  } else {
    const selected = parseScheduleInput(form.scheduledFor);
    if (!selected) {
      errors.scheduledFor = 'Please select when to send the message';
    } else if (selected.getTime() <= now.getTime()) {
      errors.scheduledFor = 'Please select a future date and time';
    }
  }

  return errors;
}

export function hasErrors(errors: ScheduleErrors): boolean {
  return Object.keys(errors).length > 0;
}
