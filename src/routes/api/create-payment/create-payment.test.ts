import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, jsonRequest, readJson } from '../../../test/events';
import { prismaMock, stripeMock } from '../../../test/mocks';
import { setPrivateEnv } from '../../../test/private-env';

let POST: RequestHandler;

const body = {
	senderName: 'Maya Ellison',
	senderEmail: 'maya@example.com',
	recipientName: 'Elena Voss',
	recipientPhone: '+1 (415) 555-0148',
	occasion: 'Birthday',
	scheduledFor: '2026-07-01T09:00:00.000Z',
	personalNote: 'The garden',
	generatedMessage: 'Elena, happy birthday.',
	returnOrigin: 'http://127.0.0.1:4173'
};

beforeAll(async () => {
	POST = (await import('./+server')).POST;
});

async function post(payload: unknown) {
	const response = await POST(
		asEvent(jsonRequest('http://localhost:5173/api/create-payment', payload))
	);
	return readJson(response);
}

describe('POST /api/create-payment', () => {
	it('rejects each missing required field', async () => {
		for (const field of [
			'senderEmail',
			'recipientName',
			'recipientPhone',
			'occasion',
			'scheduledFor',
			'generatedMessage'
		]) {
			const blank = await post({ ...body, [field]: '' });
			expect(blank.status).toBe(400);
			expect(blank.body).toEqual({ error: 'Missing required fields' });

			const omitted = { ...body };
			delete omitted[field as keyof typeof omitted];
			const missing = await post(omitted);
			expect(missing.status).toBe(400);
		}
		expect(prismaMock.user.upsert).not.toHaveBeenCalled();
		expect(stripeMock.checkout.sessions.create).not.toHaveBeenCalled();
	});

	it('returns a checkout session and keeps a local return origin', async () => {
		prismaMock.user.upsert.mockResolvedValue({ id: 'user_1', email: body.senderEmail });
		stripeMock.checkout.sessions.create.mockResolvedValue({
			url: 'https://checkout.stripe.com/c/pay_123'
		});

		const result = await post(body);

		expect(result).toEqual({
			status: 200,
			body: { sessionUrl: 'https://checkout.stripe.com/c/pay_123' }
		});
		expect(prismaMock.user.upsert).toHaveBeenCalledWith({
			where: { email: 'maya@example.com' },
			update: { name: 'Maya Ellison' },
			create: { email: 'maya@example.com', name: 'Maya Ellison' }
		});
		expect(stripeMock.checkout.sessions.create).toHaveBeenCalledWith({
			payment_method_types: ['card'],
			line_items: [
				{
					price_data: {
						currency: 'usd',
						product_data: {
							name: 'Scheduled Message - Birthday',
							description: `Message to Elena Voss scheduled for ${new Date(
								body.scheduledFor
							).toLocaleDateString()}`
						},
						unit_amount: 100
					},
					quantity: 1
				}
			],
			mode: 'payment',
			success_url: 'http://127.0.0.1:4173/success?session_id={CHECKOUT_SESSION_ID}',
			cancel_url: 'http://127.0.0.1:4173/schedule',
			customer_email: 'maya@example.com',
			metadata: {
				userId: 'user_1',
				recipientName: 'Elena Voss',
				recipientPhone: '+1 (415) 555-0148',
				occasion: 'Birthday',
				scheduledFor: body.scheduledFor,
				personalNote: 'The garden',
				generatedMessage: 'Elena, happy birthday.'
			}
		});
	});

	it('allows a missing name and note and falls back when the origin is unsafe', async () => {
		prismaMock.user.upsert.mockResolvedValue({ id: 'user_2', email: body.senderEmail });
		stripeMock.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/x' });

		const result = await post({
			senderEmail: body.senderEmail,
			recipientName: body.recipientName,
			recipientPhone: body.recipientPhone,
			occasion: body.occasion,
			scheduledFor: body.scheduledFor,
			generatedMessage: body.generatedMessage,
			returnOrigin: 'https://attacker.example/phish'
		});

		expect(result.status).toBe(200);
		const payload = stripeMock.checkout.sessions.create.mock.calls[0][0];
		expect(payload.success_url).toBe(
			'http://localhost:5173/success?session_id={CHECKOUT_SESSION_ID}'
		);
		expect(payload.cancel_url).toBe('http://localhost:5173/schedule');
		expect(payload.metadata.personalNote).toBe('');
		expect(prismaMock.user.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				update: { name: undefined },
				create: { email: 'maya@example.com', name: undefined }
			})
		);
	});

	it('accepts the configured app origin and rejects everything else', async () => {
		setPrivateEnv({ PUBLIC_APP_URL: 'https://loved.example/' });
		prismaMock.user.upsert.mockResolvedValue({ id: 'user_1' });
		stripeMock.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/x' });

		await post({ ...body, returnOrigin: 'https://loved.example/schedule' });
		expect(stripeMock.checkout.sessions.create.mock.calls[0][0].success_url).toBe(
			'https://loved.example/success?session_id={CHECKOUT_SESSION_ID}'
		);

		stripeMock.checkout.sessions.create.mockClear();
		await post({ ...body, returnOrigin: '  http://localhost:4173' });
		expect(stripeMock.checkout.sessions.create.mock.calls[0][0].cancel_url).toBe(
			'http://localhost:4173/schedule'
		);

		for (const returnOrigin of [
			'javascript:alert(1)',
			'http://localhost.evil.com',
			'   ',
			12,
			'not a url'
		]) {
			stripeMock.checkout.sessions.create.mockClear();
			await post({ ...body, returnOrigin });
			expect(stripeMock.checkout.sessions.create.mock.calls[0][0].cancel_url).toBe(
				'https://loved.example/schedule'
			);
		}
	});

	it('accepts a return origin listed in CORS_ORIGINS', async () => {
		const previous = process.env.CORS_ORIGINS;
		process.env.CORS_ORIGINS = 'https://pr-12.preview.example.com';
		try {
			setPrivateEnv({ PUBLIC_APP_URL: 'https://loved.example' });
			prismaMock.user.upsert.mockResolvedValue({ id: 'user_1' });
			stripeMock.checkout.sessions.create.mockResolvedValue({
				url: 'https://checkout.stripe.com/x'
			});

			await post({ ...body, returnOrigin: 'https://pr-12.preview.example.com/schedule' });
			expect(stripeMock.checkout.sessions.create.mock.calls[0][0].success_url).toBe(
				'https://pr-12.preview.example.com/success?session_id={CHECKOUT_SESSION_ID}'
			);

			stripeMock.checkout.sessions.create.mockClear();
			await post({ ...body, returnOrigin: 'https://pr-12.preview.example.com.evil.test' });
			expect(stripeMock.checkout.sessions.create.mock.calls[0][0].success_url).toBe(
				'https://loved.example/success?session_id={CHECKOUT_SESSION_ID}'
			);
		} finally {
			if (previous === undefined) {
				delete process.env.CORS_ORIGINS;
			} else {
				process.env.CORS_ORIGINS = previous;
			}
		}
	});

	it('strips a trailing slash from the fallback app url', async () => {
		setPrivateEnv({ PUBLIC_APP_URL: 'http://localhost:5173/' });
		prismaMock.user.upsert.mockResolvedValue({ id: 'user_1' });
		stripeMock.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.stripe.com/x' });

		await post({ ...body, returnOrigin: '' });
		expect(stripeMock.checkout.sessions.create.mock.calls[0][0].success_url).toBe(
			'http://localhost:5173/success?session_id={CHECKOUT_SESSION_ID}'
		);
	});

	it('returns a generic error when checkout cannot be created', async () => {
		prismaMock.user.upsert.mockResolvedValue({ id: 'user_1' });
		stripeMock.checkout.sessions.create.mockRejectedValue(new Error('stripe down'));

		const result = await post(body);
		expect(result).toEqual({ status: 500, body: { error: 'Failed to create payment session' } });

		const request = new Request('http://localhost:5173/api/create-payment', {
			method: 'POST',
			body: '{',
			headers: { 'content-type': 'application/json' }
		});
		const broken = await readJson(await POST(asEvent(request)));
		expect(broken.status).toBe(500);
	});
});
