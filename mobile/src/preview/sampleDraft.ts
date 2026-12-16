import { composePreviewMessage } from '../domain/compose';
import { toLocalInputValue } from '../domain/format';
import type { ScheduleDraft, ScheduleForm } from '../domain/schedule';

export function sampleDraft(now = new Date()): ScheduleDraft {
  const when = new Date(now);
  when.setDate(when.getDate() + 21);
  when.setHours(9, 30, 0, 0);
  const form: ScheduleForm = {
    senderName: 'Maya Ellison',
    senderEmail: 'maya@example.com',
    recipientName: 'Elena Voss',
    recipientPhone: '+1 (415) 555-0148',
    occasion: 'Birthday',
    scheduledFor: toLocalInputValue(when),
    personalNote: 'She kept a garden in a thin apartment on Guerrero.',
  };
  return {
    form,
    generatedMessage: composePreviewMessage(form),
  };
}
