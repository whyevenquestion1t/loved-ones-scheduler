import { beforeAll, describe, expect, it } from 'vitest';
import type { RequestHandler } from './$types';
import { asEvent, readJson } from '../../../test/events';

let GET: RequestHandler;

beforeAll(async () => {
	GET = (await import('./+server')).GET;
});

describe('GET /api/health', () => {
	it('answers probes without authentication or a request body', async () => {
		const response = await GET(asEvent(new Request('http://localhost:3000/api/health')));
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await readJson(response)).toEqual({
			status: 200,
			body: { status: 'ok', service: 'loved-ones-scheduler' }
		});
	});
});
