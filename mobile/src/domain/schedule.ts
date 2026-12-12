export const occasions = [
  'Birthday',
  'Anniversary',
  "Valentine's Day",
  'Christmas',
  'New Year',
  'Graduation',
  "Mother's Day",
  "Father's Day",
  'Get Well Soon',
  'Congratulations',
  'Thank You',
  'Other',
] as const;

export type Occasion = (typeof occasions)[number];

export type ScheduleForm = {
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientPhone: string;
  occasion: string;
  scheduledFor: string;
  personalNote: string;
};

export type ScheduleDraft = {
  form: ScheduleForm;
  generatedMessage: string;
};

export const emptyForm: ScheduleForm = {
  senderName: '',
  senderEmail: '',
  recipientName: '',
  recipientPhone: '',
  occasion: '',
  scheduledFor: '',
  personalNote: '',
};

export type ScheduleErrors = Partial<Record<keyof ScheduleForm, string>>;
