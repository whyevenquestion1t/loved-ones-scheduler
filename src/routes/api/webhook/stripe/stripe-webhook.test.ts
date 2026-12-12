import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, readJson } from '../../../../test/events';
import { prismaMock, stripeMock } from '../../../../test/mocks';

let POST: RequestHandler;

const metadata = {
	userId: 'user_1',
	recipientName: 'Elena Voss',
	recipientPhone: '+14155550148',
	occasion: 'Birthday',
	personalNote: '',
	generatedMessage: 'Elena, happy birthday.',
	scheduledFor: '2026-07-01T09:00:00.000Z'
};

beforeAll(async () => {
	POST = (await import('./+server')).POST;
});

function webhook(body: string, signature?: string) {
	const headers = new Headers();
	if (signature) headers.set('stripe-signature', signature);
	return POST(
		asEvent(
			new Request('http://localhost:5173/api/webhook/stripe', {
				method: 'POST',
				headers,
				body
			})
		)
	);
}

describe('POST /api/webhook/stripe', () => {
	it('rejects a missing or invalid signature', async () => {
		const missing = await readJson(await webhook('{}'));
		expect(missing).toEqual({ status: 400, body: { error: 'Missing stripe signature' } });
		expect(stripeMock.webhooks.constructEvent).not.toHaveBeenCalled();

		stripeMock.webhooks.constructEvent.mockImplementation(() => {
			throw new Error('bad signature');
		});
		const invalid = await readJson(await webhook('{}', 'sig_bad'));
		expect(invalid).toEqual({ status: 400, body: { error: 'Invalid signature' } });
		expect(stripeMock.webhooks.constructEvent).toHaveBeenCalledWith('{}', 'sig_bad', 'whsec_mock');
	});

	it('records a paid checkout as a completed payment and a paid message', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'checkout.session.completed',
			data: {
				object: {
					id: 'cs_test_123',
					payment_status: 'paid',
					metadata
				}
			}
		});
		prismaMock.payment.create.mockResolvedValue({ id: 'pay_1' });
		prismaMock.message.create.mockResolvedValue({ id: 'msg_1' });

		const result = await readJson(await webhook('raw-body', 'sig_ok'));

		expect(result).toEqual({ status: 200, body: { received: true } });
		expect(prismaMock.payment.create).toHaveBeenCalledWith({
			data: {
				userId: 'user_1',
				stripePaymentId: 'cs_test_123',
				amount: 100,
				status: 'COMPLETED'
			}
		});
		expect(prismaMock.message.create).toHaveBeenCalledWith({
			data: {
				userId: 'user_1',
				recipientName: 'Elena Voss',
				recipientPhone: '+14155550148',
				occasion: 'Birthday',
				personalNote: null,
				generatedMessage: 'Elena, happy birthday.',
				scheduledFor: new Date('2026-07-01T09:00:00.000Z'),
				status: 'PAID',
				paymentId: 'pay_1'
			}
		});
		expect(console.log).toHaveBeenCalledWith('Message scheduled successfully:', 'msg_1');
	});

	it('keeps a personal note when the checkout included one', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'checkout.session.completed',
			data: {
				object: {
					id: 'cs_note',
					payment_status: 'paid',
					metadata: { ...metadata, personalNote: 'The garden' }
				}
			}
		});
		prismaMock.payment.create.mockResolvedValue({ id: 'pay_2' });
		prismaMock.message.create.mockResolvedValue({ id: 'msg_2' });

		await webhook('raw', 'sig');
		expect(prismaMock.message.create.mock.calls[0][0].data.personalNote).toBe('The garden');
	});

	it('ignores a checkout that is not paid', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'checkout.session.completed',
			data: { object: { id: 'cs_unpaid', payment_status: 'unpaid', metadata } }
		});
		const result = await readJson(await webhook('raw', 'sig'));
		expect(result.body).toEqual({ received: true });
		expect(prismaMock.payment.create).not.toHaveBeenCalled();
		expect(prismaMock.message.create).not.toHaveBeenCalled();
	});

	it('marks the payment and its messages failed', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'payment_intent.payment_failed',
			data: { object: { id: 'pi_failed' } }
		});
		prismaMock.payment.updateMany.mockResolvedValue({ count: 1 });
		prismaMock.message.updateMany.mockResolvedValue({ count: 1 });

		const result = await readJson(await webhook('raw', 'sig'));
		expect(result.body).toEqual({ received: true });
		expect(prismaMock.payment.updateMany).toHaveBeenCalledWith({
			where: { stripePaymentId: 'pi_failed' },
			data: { status: 'FAILED' }
		});
		expect(prismaMock.message.updateMany).toHaveBeenCalledWith({
			where: { payment: { stripePaymentId: 'pi_failed' } },
			data: { status: 'FAILED' }
		});
	});

	it('acknowledges events it does not handle', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'customer.created',
			data: { object: {} }
		});
		const result = await readJson(await webhook('raw', 'sig'));
		expect(result).toEqual({ status: 200, body: { received: true } });
		expect(console.log).toHaveBeenCalledWith('Unhandled event type: customer.created');
		expect(prismaMock.payment.create).not.toHaveBeenCalled();
	});

	it('returns 500 when recording the checkout throws', async () => {
		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'checkout.session.completed',
			data: { object: { id: 'cs_paid', payment_status: 'paid', metadata: null } }
		});
		const missingMeta = await readJson(await webhook('raw', 'sig'));
		expect(missingMeta).toEqual({ status: 500, body: { error: 'Webhook processing failed' } });

		stripeMock.webhooks.constructEvent.mockReturnValue({
			type: 'checkout.session.completed',
			data: { object: { id: 'cs_paid', payment_status: 'paid', metadata } }
		});
		prismaMock.payment.create.mockRejectedValue(new Error('db down'));
		const failed = await readJson(await webhook('raw', 'sig'));
		expect(failed.status).toBe(500);
	});
});
