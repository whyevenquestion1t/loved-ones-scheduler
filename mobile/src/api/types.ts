import type { ScheduleForm } from '../domain/schedule';

export type MessageStatus =
  | 'PENDING'
  | 'PAID'
  | 'SCHEDULED'
  | 'SENT'
  | 'FAILED'
  | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export type MessagePayment = {
  amount: number;
  status: PaymentStatus;
  createdAt: string;
};

export type Message = {
  id: string;
  recipientName: string;
  recipientPhone: string;
  occasion: string;
  personalNote?: string | null;
  generatedMessage: string | null;
  scheduledFor: string;
  status: MessageStatus;
  createdAt: string;
  sentAt?: string | null;
  payment?: MessagePayment | null;
};

export type PaymentSuccessDetails = {
  recipientName: string;
  occasion: string;
  scheduledFor: string;
  generatedMessage: string;
};

export type CreatePaymentInput = ScheduleForm & {
  generatedMessage: string;
  returnOrigin?: string;
};

export type LovedOnesApi = {
  generateMessage(input: ScheduleForm): Promise<{message: string}>;
  createPayment(input: CreatePaymentInput): Promise<{sessionUrl: string}>;
  getPaymentSuccess(sessionId: string): Promise<PaymentSuccessDetails>;
  listMessages(email: string): Promise<{messages: Message[]}>;
  cancelMessage(messageId: string, email: string): Promise<void>;
  sendMessageNow(messageId: string, email: string): Promise<void>;
};
