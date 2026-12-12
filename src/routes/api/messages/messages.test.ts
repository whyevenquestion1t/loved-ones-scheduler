import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, jsonRequest, readJson } from '../../../test/events';
import { prismaMock, twilioCreate } from '../../../test/mocks';

let GET: RequestHandler;
let POST: RequestHandler;
let DELETE: RequestHandler;

const user = { id: 'user_1', email: 'maya@example.com', name: 'Maya' };
const paidMessage = {
	id: 'msg_1',
	userId: 'user_1',
	status: 'PAID',
	recipientName: 'Elena Voss',
	recipientPhone: '4155550148',
	generatedMessage: 'Hello Elena',
	user: { email: 'maya@example.com' }
};

beforeAll(async () => {
	const route = await import('./+server');
	GET = route.GET;
	POST = route.POST;
	DELETE = route.DELETE;
});

describe('GET /api/messages', () => {
	it('requires an email and a known user', async () => {
		const missing = await readJson(
			await GET(asEvent(new Request('http://localhost:5173/api/messages')))
		);
		expect(missing).toEqual({ status: 400, body: { error: 'Email parameter is required' } });

		prismaMock.user.findUnique.mockResolvedValue(null);
		const unknown = await readJson(
			await GET(
				asEvent(new Request('http://localhost:5173/api/messages?email=missing@example.com'))
			)
		);
		expect(unknown).toEqual({ status: 404, body: { error: 'User not found' } });
	});

	it('returns the user messages, optionally filtered by status', async () => {
		const messages = [{ id: 'msg_1', status: 'PAID' }];
		prismaMock.user.findUnique.mockResolvedValue(user);
		prismaMock.message.findMany.mockResolvedValue(messages);

		const all = await readJson(
			await GET(asEvent(new Request('http://localhost:5173/api/messages?email=maya@example.com')))
		);
		expect(all).toEqual({ status: 200, body: { messages } });
		expect(prismaMock.message.findMany).toHaveBeenCalledWith({
			where: { userId: 'user_1' },
			orderBy: { scheduledFor: 'desc' },
			include: {
				payment: { select: { amount: true, status: true, createdAt: true } }
			}
		});

		await GET(
			asEvent(new Request('http://localhost:5173/api/messages?email=maya@example.com&status=SENT'))
		);
		expect(prismaMock.message.findMany).toHaveBeenLastCalledWith(
			expect.objectContaining({ where: { userId: 'user_1', status: 'SENT' } })
		);
	});

	it('hides database failures', async () => {
		prismaMock.user.findUnique.mockRejectedValue(new Error('db down'));
		const result = await readJson(
			await GET(asEvent(new Request('http://localhost:5173/api/messages?email=maya@example.com')))
		);
		expect(result).toEqual({ status: 500, body: { error: 'Failed to fetch messages' } });
	});
});

describe('DELETE /api/messages', () => {
	it('requires both identifiers and a known user', async () => {
		const missing = await readJson(
			await DELETE(
				asEvent(new Request('http://localhost:5173/api/messages?email=maya@example.com'))
			)
		);
		expect(missing).toEqual({
			status: 400,
			body: { error: 'messageId and email parameters are required' }
		});

		prismaMock.user.findUnique.mockResolvedValue(null);
		const unknown = await readJson(
			await DELETE(
				asEvent(
					new Request(
						'http://localhost:5173/api/messages?email=missing@example.com&messageId=msg_1'
					)
				)
			)
		);
		expect(unknown).toEqual({ status: 404, body: { error: 'User not found' } });
	});

	it('cancels a message the scheduler accepts', async () => {
		prismaMock.user.findUnique.mockResolvedValue(user);
		prismaMock.message.findFirst.mockResolvedValue({ id: 'msg_1' });
		prismaMock.message.update.mockResolvedValue({});

		const result = await readJson(
			await DELETE(
				asEvent(
					new Request('http://localhost:5173/api/messages?email=maya@example.com&messageId=msg_1')
				)
			)
		);
		expect(result).toEqual({
			status: 200,
			body: { success: true, message: 'Message cancelled successfully' }
		});
		expect(prismaMock.message.update).toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'CANCELLED' }
		});
	});

	it('404s when the message cannot be cancelled', async () => {
		prismaMock.user.findUnique.mockResolvedValue(user);
		prismaMock.message.findFirst.mockResolvedValue(null);
		const result = await readJson(
			await DELETE(
				asEvent(
					new Request(
						'http://localhost:5173/api/messages?email=maya@example.com&messageId=msg_sent'
					)
				)
			)
		);
		expect(result).toEqual({
			status: 404,
			body: { error: 'Message not found or cannot be cancelled' }
		});
	});

	it('returns 500 when the user lookup throws', async () => {
		prismaMock.user.findUnique.mockRejectedValue(new Error('db down'));
		const result = await readJson(
			await DELETE(
				asEvent(
					new Request('http://localhost:5173/api/messages?email=maya@example.com&messageId=msg_1')
				)
			)
		);
		expect(result).toEqual({ status: 500, body: { error: 'Failed to cancel message' } });
	});
});

describe('POST /api/messages', () => {
	it('requires a message id and email', async () => {
		const missing = await readJson(
			await POST(
				asEvent(jsonRequest('http://localhost:5173/api/messages', { email: 'maya@example.com' }))
			)
		);
		expect(missing).toEqual({ status: 400, body: { error: 'messageId and email are required' } });

		const alsoMissing = await readJson(
			await POST(asEvent(jsonRequest('http://localhost:5173/api/messages', { messageId: 'msg_1' })))
		);
		expect(alsoMissing.status).toBe(400);
	});

	it('404s for an unknown user or a message that is not paid', async () => {
		prismaMock.user.findUnique.mockResolvedValueOnce(null);
		const unknown = await readJson(
			await POST(
				asEvent(
					jsonRequest('http://localhost:5173/api/messages', {
						messageId: 'msg_1',
						email: 'missing@example.com'
					})
				)
			)
		);
		expect(unknown).toEqual({ status: 404, body: { error: 'User not found' } });

		prismaMock.user.findUnique.mockResolvedValueOnce(user);
		prismaMock.message.findFirst.mockResolvedValueOnce(null);
		const ineligible = await readJson(
			await POST(
				asEvent(
					jsonRequest('http://localhost:5173/api/messages', {
						messageId: 'msg_1',
						email: 'maya@example.com'
					})
				)
			)
		);
		expect(ineligible).toEqual({
			status: 404,
			body: { error: 'Message not found or not eligible for immediate sending' }
		});
		expect(prismaMock.message.findFirst).toHaveBeenCalledWith({
			where: { id: 'msg_1', userId: 'user_1', status: 'PAID' }
		});
	});

	it('sends a paid message now', async () => {
		prismaMock.user.findUnique.mockResolvedValue(user);
		prismaMock.message.findFirst.mockResolvedValue(paidMessage);
		prismaMock.message.findUnique.mockResolvedValue(paidMessage);
		prismaMock.message.update.mockResolvedValue({});

		const result = await readJson(
			await POST(
				asEvent(
					jsonRequest('http://localhost:5173/api/messages', {
						messageId: 'msg_1',
						email: 'maya@example.com'
					})
				)
			)
		);

		expect(result).toEqual({
			status: 200,
			body: { success: true, message: 'Message sent successfully' }
		});
		expect(twilioCreate).toHaveBeenCalledWith(
			expect.objectContaining({ body: 'Hello Elena', to: '+14155550148' })
		);
	});

	it('returns 500 when the scheduler cannot send', async () => {
		prismaMock.user.findUnique.mockResolvedValue(user);
		prismaMock.message.findFirst.mockResolvedValue(paidMessage);
		prismaMock.message.findUnique.mockResolvedValue(null);

		const result = await readJson(
			await POST(
				asEvent(
					jsonRequest('http://localhost:5173/api/messages', {
						messageId: 'msg_1',
						email: 'maya@example.com'
					})
				)
			)
		);
		expect(result).toEqual({ status: 500, body: { error: 'Failed to send message' } });
	});

	it('returns 500 for invalid JSON or a database error', async () => {
		const broken = await readJson(
			await POST(
				asEvent(
					new Request('http://localhost:5173/api/messages', {
						method: 'POST',
						body: '{',
						headers: { 'content-type': 'application/json' }
					})
				)
			)
		);
		expect(broken).toEqual({ status: 500, body: { error: 'Failed to send message' } });

		prismaMock.user.findUnique.mockRejectedValue(new Error('db down'));
		const failed = await readJson(
			await POST(
				asEvent(
					jsonRequest('http://localhost:5173/api/messages', {
						messageId: 'msg_1',
						email: 'maya@example.com'
					})
				)
			)
		);
		expect(failed.status).toBe(500);
	});
});
