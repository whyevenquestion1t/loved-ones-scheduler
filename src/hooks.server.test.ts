import type { Handle, RequestEvent } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const termBefore = process.listeners('SIGTERM').slice();
const intBefore = process.listeners('SIGINT').slice();

let handle: Handle = () => {
	throw new Error('hooks not loaded');
};

beforeAll(async () => {
	handle = (await import('./hooks.server')).handle;
});

afterAll(() => {
	for (const listener of process.listeners('SIGTERM')) {
		if (!termBefore.includes(listener)) {
			process.removeListener('SIGTERM', listener);
		}
	}
	for (const listener of process.listeners('SIGINT')) {
		if (!intBefore.includes(listener)) {
			process.removeListener('SIGINT', listener);
		}
	}
});

function request(method: string, path: string, origin?: string) {
	const headers = new Headers();
	if (origin) headers.set('origin', origin);
	return {
		request: new Request(`http://localhost:5173${path}`, { method, headers }),
		url: new URL(`http://localhost:5173${path}`)
	} as RequestEvent;
}

describe('API CORS', () => {
	it('answers a local preflight without calling the route', async () => {
		const resolve = vi.fn();
		const response = await handle({
			event: request('OPTIONS', '/api/messages', 'http://127.0.0.1:4173'),
			resolve
		});

		expect(resolve).not.toHaveBeenCalled();
		expect(response.status).toBe(204);
		expect(response.headers.get('access-control-allow-origin')).toBe('http://127.0.0.1:4173');
		expect(response.headers.get('access-control-allow-methods')).toBe('GET, POST, DELETE, OPTIONS');
		expect(response.headers.get('access-control-allow-headers')).toBe('Content-Type, Accept');
		expect(response.headers.get('access-control-max-age')).toBe('86400');
		expect(response.headers.get('vary')).toBe('Origin');
	});

	it('allows localhost with and without a port, including https', async () => {
		for (const origin of ['http://localhost', 'http://localhost:5173', 'https://localhost:4173']) {
			const response = await handle({
				event: request('OPTIONS', '/api/generate-message', origin),
				resolve: vi.fn()
			});
			expect(response.headers.get('access-control-allow-origin')).toBe(origin);
		}
	});

	it('does not reflect a foreign or lookalike origin', async () => {
		for (const origin of [
			'https://attacker.example',
			'http://localhost.evil.com',
			'http://127.0.0.1.evil.com'
		]) {
			const response = await handle({
				event: request('OPTIONS', '/api/messages', origin),
				resolve: vi.fn()
			});
			expect(response.status).toBe(204);
			expect(response.headers.get('access-control-allow-origin')).toBeNull();
		}
	});

	it('omits CORS headers when the request has no origin', async () => {
		const response = await handle({
			event: request('OPTIONS', '/api/messages'),
			resolve: vi.fn()
		});
		expect(response.headers.get('access-control-allow-origin')).toBeNull();
	});

	it('leaves non-API preflights to the router', async () => {
		const inner = new Response('page', { status: 200 });
		const resolve = vi.fn(async () => inner);
		const response = await handle({
			event: request('OPTIONS', '/schedule', 'http://localhost:5173'),
			resolve
		});
		expect(resolve).toHaveBeenCalledOnce();
		expect(response).toBe(inner);
		expect(response.headers.get('access-control-allow-origin')).toBeNull();
	});

	it('adds CORS to API responses and keeps the body and status', async () => {
		const resolve = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 201 }));
		const response = await handle({
			event: request('POST', '/api/messages', 'http://localhost:5173'),
			resolve
		});
		expect(response.status).toBe(201);
		expect(await response.json()).toEqual({ ok: true });
		expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
	});

	it('appends Vary instead of replacing an existing value', async () => {
		const resolve = vi.fn(
			async () => new Response('ok', { headers: { Vary: 'Accept', 'X-Test': '1' } })
		);
		const response = await handle({
			event: request('GET', '/api/messages', 'http://localhost:4173'),
			resolve
		});
		expect(response.headers.get('x-test')).toBe('1');
		expect(response.headers.get('vary')).toContain('Accept');
		expect(response.headers.get('vary')).toContain('Origin');
	});

	it('does not add CORS to API calls from another site or to non-API pages', async () => {
		const foreign = await handle({
			event: request('GET', '/api/messages', 'https://loved.example'),
			resolve: async () => new Response('secret')
		});
		expect(foreign.headers.get('access-control-allow-origin')).toBeNull();
		expect(await foreign.text()).toBe('secret');

		const page = await handle({
			event: request('GET', '/dashboard', 'http://localhost:5173'),
			resolve: async () => new Response('dash')
		});
		expect(page.headers.get('access-control-allow-origin')).toBeNull();
	});

	it('reflects an origin listed in CORS_ORIGINS and nothing lookalike', async () => {
		const previous = process.env.CORS_ORIGINS;
		process.env.CORS_ORIGINS = ' https://pr-12.preview.example.com, https://preview.example.com ';
		try {
			const allowed = await handle({
				event: request('GET', '/api/health', 'https://pr-12.preview.example.com'),
				resolve: async () => new Response('ok')
			});
			expect(allowed.headers.get('access-control-allow-origin')).toBe(
				'https://pr-12.preview.example.com'
			);
			expect(await allowed.text()).toBe('ok');

			const lookalike = await handle({
				event: request('OPTIONS', '/api/messages', 'https://pr-12.preview.example.com.evil.test'),
				resolve: vi.fn()
			});
			expect(lookalike.headers.get('access-control-allow-origin')).toBeNull();

			const other = await handle({
				event: request('GET', '/api/messages', 'https://preview.example.com'),
				resolve: async () => new Response('ok')
			});
			expect(other.headers.get('access-control-allow-origin')).toBe('https://preview.example.com');
		} finally {
			if (previous === undefined) {
				delete process.env.CORS_ORIGINS;
			} else {
				process.env.CORS_ORIGINS = previous;
			}
		}
	});

	it('ignores paths that only look like the API prefix', async () => {
		const response = await handle({
			event: request('GET', '/apiv2/messages', 'http://localhost:5173'),
			resolve: async () => new Response('nope')
		});
		expect(response.headers.get('access-control-allow-origin')).toBeNull();
	});
});

describe('process signals', () => {
	it('shuts down on SIGTERM and SIGINT', () => {
		const exit = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
		try {
			process.emit('SIGTERM');
			process.emit('SIGINT');
			expect(console.log).toHaveBeenCalledWith('Received SIGTERM, shutting down gracefully...');
			expect(console.log).toHaveBeenCalledWith('Received SIGINT, shutting down gracefully...');
			expect(exit).toHaveBeenCalledTimes(2);
			expect(exit).toHaveBeenCalledWith(0);
		} finally {
			exit.mockRestore();
		}
	});
});
