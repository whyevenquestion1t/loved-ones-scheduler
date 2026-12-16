import type { ScheduleForm } from '../domain/schedule';
import type {
  CreatePaymentInput,
  LovedOnesApi,
  Message,
  PaymentSuccessDetails,
} from './types';
import { request } from './http';

/**
 * The dashboard filters "upcoming" and "sent" on the client.
 * The API only accepts real message statuses, and the original web app
 * sent those words through as a status query.
 */
export const liveApi: LovedOnesApi = {
  generateMessage(input: ScheduleForm) {
    return request<{message: string}>('/api/generate-message', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  createPayment(input: CreatePaymentInput) {
    return request<{sessionUrl: string}>('/api/create-payment', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getPaymentSuccess(sessionId: string) {
    const query = new URLSearchParams({session_id: sessionId});
    return request<PaymentSuccessDetails>(`/api/payment-success?${query}`);
  },

  async listMessages(email: string) {
    const query = new URLSearchParams({email});
    return request<{messages: Message[]}>(`/api/messages?${query}`);
  },

  async cancelMessage(messageId: string, email: string) {
    const query = new URLSearchParams({messageId, email});
    await request<{success: boolean}>(`/api/messages?${query}`, {
      method: 'DELETE',
    });
  },

  async sendMessageNow(messageId: string, email: string) {
    await request<{success: boolean}>('/api/messages', {
      method: 'POST',
      body: JSON.stringify({messageId, email}),
    });
  },
};
