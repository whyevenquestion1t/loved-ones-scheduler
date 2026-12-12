import { afterEach, beforeEach, vi } from 'vitest';
import { resetPrivateEnv } from './private-env';

type CronJob = {
	expression: string;
	callback: () => Promise<void>;
};

const h = vi.hoisted(() => {
	const twilioCreate = vi.fn(async () => ({ sid: 'SM_default' }));
	const twilioFactory = vi.fn((_accountSid?: string, _authToken?: string) => ({
		messages: { create: twilioCreate }
	}));
	return {
		prismaMock: {
			user: {
				upsert: vi.fn(),
				findUnique: vi.fn()
			},
			message: {
				findMany: vi.fn(),
				findUnique: vi.fn(),
				findFirst: vi.fn(),
				update: vi.fn(),
				updateMany: vi.fn(),
				create: vi.fn(),
				groupBy: vi.fn()
			},
			payment: {
				create: vi.fn(),
				updateMany: vi.fn()
			}
		},
		stripeMock: {
			checkout: {
				sessions: {
					create: vi.fn(),
					retrieve: vi.fn()
				}
			},
			webhooks: {
				constructEvent: vi.fn()
			}
		},
		openaiCreate: vi.fn(),
		twilioCreate,
		twilioFactory,
		cronJobs: [] as CronJob[]
	};
});

vi.mock('@prisma/client', () => ({
	PrismaClient: class PrismaClient {
		constructor() {
			return h.prismaMock;
		}
	}
}));

vi.mock('stripe', () => ({
	default: class Stripe {
		constructor() {
			return h.stripeMock;
		}
	}
}));

vi.mock('openai', () => ({
	default: class OpenAI {
		chat = {
			completions: {
				create: h.openaiCreate
			}
		};
	}
}));

vi.mock('twilio', () => ({
	default: (accountSid: string, authToken: string) => h.twilioFactory(accountSid, authToken)
}));

vi.mock('node-cron', () => {
	const schedule = (expression: string, callback: () => Promise<void>) => {
		h.cronJobs.push({ expression, callback });
		return { stop() {} };
	};
	return { default: { schedule }, schedule };
});

export const prismaMock = h.prismaMock;
export const stripeMock = h.stripeMock;
export const openaiCreate = h.openaiCreate;
export const twilioCreate = h.twilioCreate;
export const twilioFactory = h.twilioFactory;
export const cronJobs = h.cronJobs;

export function resetExternalMocks() {
	for (const model of Object.values(h.prismaMock)) {
		for (const method of Object.values(model)) {
			method.mockReset();
		}
	}
	h.stripeMock.checkout.sessions.create.mockReset();
	h.stripeMock.checkout.sessions.retrieve.mockReset();
	h.stripeMock.webhooks.constructEvent.mockReset();
	h.openaiCreate.mockReset();
	h.twilioCreate.mockReset();
	h.twilioCreate.mockResolvedValue({ sid: 'SM_default' });
	h.twilioFactory.mockClear();
	resetPrivateEnv();
}

beforeEach(() => {
	resetExternalMocks();
	vi.spyOn(console, 'log').mockImplementation(() => {});
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
	vi.mocked(console.log).mockRestore();
	vi.mocked(console.error).mockRestore();
});
