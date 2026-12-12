import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, jsonRequest, readJson } from '../../../test/events';
import { openaiCreate } from '../../../test/mocks';

let POST: RequestHandler;

const body = {
	senderName: 'Maya Ellison',
	recipientName: 'Elena Voss',
	occasion: 'Birthday',
	personalNote: 'The garden on Guerrero'
};

beforeAll(async () => {
	POST = (await import('./+server')).POST;
});

async function post(payload: unknown) {
	return readJson(
		await POST(asEvent(jsonRequest('http://localhost:5173/api/generate-message', payload)))
	);
}

describe('POST /api/generate-message', () => {
	it('rejects a missing name, recipient, or occasion', async () => {
		for (const field of ['senderName', 'recipientName', 'occasion']) {
			const result = await post({ ...body, [field]: '' });
			expect(result).toEqual({ status: 400, body: { error: 'Missing required fields' } });
		}
		expect(openaiCreate).not.toHaveBeenCalled();
	});

	it('asks for one short SMS and returns the trimmed text', async () => {
		openaiCreate.mockResolvedValue({
			choices: [{ message: { content: '  Elena, happy birthday.  ' } }]
		});

		const result = await post(body);

		expect(result).toEqual({ status: 200, body: { message: 'Elena, happy birthday.' } });
		const request = openaiCreate.mock.calls[0][0];
		expect(request.model).toBe('gpt-3.5-turbo');
		expect(request.max_tokens).toBe(200);
		expect(request.temperature).toBe(0.8);
		expect(request.messages[0]).toEqual({
			role: 'system',
			content:
				'You are a skilled writer who creates heartfelt, personal messages for special occasions. Your messages are warm, genuine, and appropriate for SMS delivery.'
		});
		expect(request.messages[1].role).toBe('user');
		expect(request.messages[1].content).toContain(
			'birthday message from Maya Ellison to Elena Voss'
		);
		expect(request.messages[1].content).toContain('Personal note: The garden on Guerrero');
		expect(request.messages[1].content).toContain('under 160 characters');
	});

	it('omits the personal-note line when there is no note', async () => {
		openaiCreate.mockResolvedValue({ choices: [{ message: { content: 'Hello Elena' } }] });
		const result = await post({
			senderName: body.senderName,
			recipientName: body.recipientName,
			occasion: body.occasion
		});
		expect(result.status).toBe(200);
		expect(openaiCreate.mock.calls[0][0].messages[1].content).not.toContain('Personal note:');
	});

	it('fails closed when the model returns nothing or the request is unusable', async () => {
		for (const completion of [
			{ choices: [] },
			{ choices: [{ message: { content: '   ' } }] },
			{ choices: [{ message: {} }] }
		]) {
			openaiCreate.mockResolvedValueOnce(completion);
			const result = await post(body);
			expect(result).toEqual({ status: 500, body: { error: 'Failed to generate message' } });
		}

		openaiCreate.mockRejectedValueOnce(new Error('openai down'));
		const failed = await post(body);
		expect(failed.status).toBe(500);

		const request = new Request('http://localhost:5173/api/generate-message', {
			method: 'POST',
			body: 'not-json',
			headers: { 'content-type': 'application/json' }
		});
		const broken = await readJson(await POST(asEvent(request)));
		expect(broken).toEqual({ status: 500, body: { error: 'Failed to generate message' } });
	});
});
