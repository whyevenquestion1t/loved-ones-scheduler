import { getConfig } from '../config';
import { composePreviewMessage } from '../domain/compose';
import { daysFromNow } from '../domain/format';
import type { ScheduleDraft } from '../domain/schedule';
import { ApiError } from './errors';
import type {
  LovedOnesApi,
  Message,
  PaymentSuccessDetails,
} from './types';

type PreviewUser = {
  id: string;
  email: string;
  name: string;
};

type StoredMessage = Message & {userId: string};

type PreviewState = {
  users: PreviewUser[];
  messages: StoredMessage[];
  sessions: Map<string, PaymentSuccessDetails>;
  sequence: number;
};

function completedPayment(daysAgo: number) {
  return {
    amount: 100,
    status: 'COMPLETED' as const,
    createdAt: daysFromNow(-daysAgo, 12, 15),
  };
}

function createState(): PreviewState {
  return {
    users: [
      {id: 'user_maya', email: 'maya@example.com', name: 'Maya Ellison'},
      {id: 'user_ada', email: 'ada@example.com', name: 'Ada Moreno'},
      {id: 'user_noah', email: 'noah@example.com', name: 'Noah Pell'},
    ],
    messages: [
      {
        id: 'msg_elena',
        userId: 'user_maya',
        recipientName: 'Elena Voss',
        recipientPhone: '+1 (415) 555-0148',
        occasion: 'Birthday',
        personalNote: 'The garden in the thin light on Guerrero.',
        generatedMessage:
          'Elena, happy birthday. I still think about the garden you kept alive in that thin light on Guerrero. I hope this year gives some of that quiet back to you.',
        scheduledFor: daysFromNow(40, 9, 0),
        status: 'PAID',
        createdAt: daysFromNow(-12, 14, 10),
        payment: completedPayment(12),
      },
      {
        id: 'msg_jonah',
        userId: 'user_maya',
        recipientName: 'Jonah Hale',
        recipientPhone: '+1 (503) 555-0172',
        occasion: 'Anniversary',
        generatedMessage:
          'Jonah, another year and I would still take the long way home if you were walking it. Happy anniversary.',
        scheduledFor: daysFromNow(18, 18, 30),
        status: 'SCHEDULED',
        createdAt: daysFromNow(-30, 8, 5),
        payment: completedPayment(30),
      },
      {
        id: 'msg_ruth',
        userId: 'user_maya',
        recipientName: 'Ruth Adler',
        recipientPhone: '+1 (206) 555-0119',
        occasion: "Mother's Day",
        generatedMessage:
          "Ruth, happy Mother's Day. You taught me to call, not just to remember. This is me, calling.",
        scheduledFor: daysFromNow(-20, 10, 0),
        status: 'SENT',
        createdAt: daysFromNow(-40, 16, 45),
        sentAt: daysFromNow(-20, 10, 1),
        payment: completedPayment(40),
      },
      {
        id: 'msg_samir',
        userId: 'user_maya',
        recipientName: 'Samir Shah',
        recipientPhone: '+1 (347) 555-0164',
        occasion: 'Thank You',
        generatedMessage:
          'Samir, thank you for sitting with me when I had nothing useful to say.',
        scheduledFor: daysFromNow(6, 15, 0),
        status: 'CANCELLED',
        createdAt: daysFromNow(-4, 11, 20),
        payment: completedPayment(4),
      },
      {
        id: 'msg_priya',
        userId: 'user_maya',
        recipientName: 'Priya Raman',
        recipientPhone: '+1 (737) 555-0186',
        occasion: 'Get Well Soon',
        generatedMessage:
          "Priya, don't rush the mending. The soup can wait, and so can I. Feel better.",
        scheduledFor: daysFromNow(-2, 8, 30),
        status: 'FAILED',
        createdAt: daysFromNow(-3, 19, 5),
        payment: completedPayment(3),
      },
      {
        id: 'msg_leo',
        userId: 'user_maya',
        recipientName: 'Leo Hart',
        recipientPhone: '+1 (312) 555-0133',
        occasion: 'Christmas',
        generatedMessage:
          "Leo, merry Christmas. The year was louder than either of us wanted. I'm glad we still get this morning.",
        scheduledFor: daysFromNow(200, 8, 0),
        status: 'PENDING',
        createdAt: daysFromNow(-1, 21, 12),
        payment: null,
      },
      {
        id: 'msg_noah',
        userId: 'user_noah',
        recipientName: 'Chris Pell',
        recipientPhone: '+1 (617) 555-0104',
        occasion: 'Thank You',
        generatedMessage:
          'Chris, thank you for the train ride and for not making a speech about it.',
        scheduledFor: daysFromNow(12, 11, 0),
        status: 'CANCELLED',
        createdAt: daysFromNow(-2, 9, 40),
        payment: completedPayment(2),
      },
    ],
    sessions: new Map(),
    sequence: 1,
  };
}

function pause(): Promise<void> {
  const latency = getConfig().latencyMs;
  if (!latency) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    setTimeout(resolve, latency);
  });
}

function findUser(state: PreviewState, email: string): PreviewUser | undefined {
  const needle = email.trim().toLowerCase();
  return state.users.find(user => user.email.toLowerCase() === needle);
}

function toPublic(item: StoredMessage): Message {
  return {
    id: item.id,
    recipientName: item.recipientName,
    recipientPhone: item.recipientPhone,
    occasion: item.occasion,
    personalNote: item.personalNote,
    generatedMessage: item.generatedMessage,
    scheduledFor: item.scheduledFor,
    status: item.status,
    createdAt: item.createdAt,
    sentAt: item.sentAt,
    payment: item.payment,
  };
}

function remember(state: PreviewState, draft: ScheduleDraft): string {
  const email = draft.form.senderEmail.trim().toLowerCase();
  let user = findUser(state, email);
  if (!user) {
    user = {
      id: `user_${state.sequence}`,
      email,
      name: draft.form.senderName.trim(),
    };
    state.sequence += 1;
    state.users.push(user);
  } else if (draft.form.senderName.trim()) {
    user.name = draft.form.senderName.trim();
  }

  const sessionId = `preview_${state.sequence}`;
  state.sequence += 1;
  const details: PaymentSuccessDetails = {
    recipientName: draft.form.recipientName.trim(),
    occasion: draft.form.occasion,
    scheduledFor: draft.form.scheduledFor,
    generatedMessage: draft.generatedMessage,
  };
  state.sessions.set(sessionId, details);
  state.messages.push({
    id: `msg_${state.sequence}`,
    userId: user.id,
    recipientName: details.recipientName,
    recipientPhone: draft.form.recipientPhone.trim(),
    occasion: details.occasion,
    personalNote: draft.form.personalNote.trim() || null,
    generatedMessage: details.generatedMessage,
    scheduledFor: details.scheduledFor,
    status: 'PAID',
    createdAt: new Date().toISOString(),
    payment: {
      amount: 100,
      status: 'COMPLETED',
      createdAt: new Date().toISOString(),
    },
  });
  state.sequence += 1;
  return sessionId;
}

function createApi(state: PreviewState): LovedOnesApi {
  return {
    async generateMessage(input) {
      await pause();
      if (
        !input.senderName.trim() ||
        !input.recipientName.trim() ||
        !input.occasion
      ) {
        throw new ApiError('Missing required fields', 400);
      }
      return {
        message: composePreviewMessage({
          recipientName: input.recipientName,
          occasion: input.occasion,
          personalNote: input.personalNote,
        }),
      };
    },

    async createPayment(input) {
      await pause();
      if (
        !input.senderEmail.trim() ||
        !input.recipientName.trim() ||
        !input.recipientPhone.trim() ||
        !input.occasion ||
        !input.scheduledFor ||
        !input.generatedMessage.trim()
      ) {
        throw new ApiError('Missing required fields', 400);
      }
      const sessionId = remember(state, {
        form: input,
        generatedMessage: input.generatedMessage,
      });
      return {sessionUrl: `preview://checkout?session_id=${sessionId}`};
    },

    async getPaymentSuccess(sessionId) {
      await pause();
      const details = state.sessions.get(sessionId);
      if (!details) {
        throw new ApiError('No metadata found for this session', 404);
      }
      return details;
    },

    async listMessages(email) {
      await pause();
      const forced = getConfig().messagesError;
      if (forced || email.trim().toLowerCase() === 'error@example.com') {
        throw new ApiError(forced || 'Failed to load messages', 500);
      }
      const user = findUser(state, email);
      if (!user) {
        throw new ApiError('User not found', 404);
      }
      const messages = state.messages
        .filter(item => item.userId === user.id)
        .map(toPublic)
        .sort(
          (a, b) =>
            new Date(b.scheduledFor).getTime() -
            new Date(a.scheduledFor).getTime(),
        );
      return {messages};
    },

    async cancelMessage(messageId, email) {
      await pause();
      const user = findUser(state, email);
      const item = state.messages.find(
        entry => entry.id === messageId && entry.userId === user?.id,
      );
      if (
        !item ||
        (item.status !== 'PAID' && item.status !== 'SCHEDULED')
      ) {
        throw new ApiError('Message not found or cannot be cancelled', 404);
      }
      item.status = 'CANCELLED';
    },

    async sendMessageNow(messageId, email) {
      await pause();
      const user = findUser(state, email);
      const item = state.messages.find(
        entry => entry.id === messageId && entry.userId === user?.id,
      );
      if (!item || item.status !== 'PAID') {
        throw new ApiError(
          'Message not found or not eligible for immediate sending',
          404,
        );
      }
      item.status = 'SENT';
      item.sentAt = new Date().toISOString();
    },
  };
}

const holder: {state: PreviewState; api: LovedOnesApi} = {
  state: createState(),
  api: createApi(createState()),
};

function sync() {
  holder.api = createApi(holder.state);
}

sync();

export function getPreviewApi(): LovedOnesApi {
  return holder.api;
}

export function resetPreviewApi() {
  holder.state = createState();
  sync();
}

export function seedPreviewSession(draft: ScheduleDraft): string {
  return remember(holder.state, draft);
}
