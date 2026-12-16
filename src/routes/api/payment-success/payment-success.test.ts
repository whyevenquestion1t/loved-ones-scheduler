import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, readJson } from '../../../test/events';
import { stripeMock } from '../../../test/mocks';

let GET: RequestHandler;

beforeAll(async () => {
	GET = (await import('./+server')).GET;
});

function get(url: string) {
	return GET(asEvent(new Request(url)));
}

describe('GET /api/payment-success', () => {
	it('requires a session id', async () => {
		const result = await readJson(await get('http://localhost:5173/api/payment-success'));
		expect(result).toEqual({ status: 400, body: { error: 'Missing session_id parameter' } });
		expect(stripeMock.checkout.sessions.retrieve).not.toHaveBeenCalled();
	});

	it('returns the message stored on the checkout session', async () => {
		stripeMock.checkout.sessions.retrieve.mockResolvedValue({
			metadata: {
				recipientName: 'Elena Voss',
				occasion: 'Birthday',
				scheduledFor: '2026-07-01T09:00:00.000Z',
				generatedMessage: 'Elena, happy birthday.'
			}
		});

		const result = await readJson(
			await get('http://localhost:5173/api/payment-success?session_id=cs_test_123')
		);

		expect(stripeMock.checkout.sessions.retrieve).toHaveBeenCalledWith('cs_test_123');
		expect(result).toEqual({
			status: 200,
			body: {
				recipientName: 'Elena Voss',
				occasion: 'Birthday',
				scheduledFor: '2026-07-01T09:00:00.000Z',
				generatedMessage: 'Elena, happy birthday.'
			}
		});
	});

	it('404s when the session has no metadata', async () => {
		stripeMock.checkout.sessions.retrieve.mockResolvedValue({ metadata: null });
		const result = await readJson(
			await get('http://localhost:5173/api/payment-success?session_id=cs_empty')
		);
		expect(result).toEqual({ status: 404, body: { error: 'No metadata found for this session' } });
	});

	it('hides Stripe failures behind a generic error', async () => {
		stripeMock.checkout.sessions.retrieve.mockRejectedValue(new Error('no such session'));
		const result = await readJson(
			await get('http://localhost:5173/api/payment-success?session_id=cs_missing')
		);
		expect(result).toEqual({ status: 500, body: { error: 'Failed to fetch payment details' } });
	});
});
