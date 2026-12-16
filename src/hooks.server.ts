import type { Handle } from '@sveltejs/kit';
import { isAllowedCorsOrigin } from '$lib/origins';

function corsHeaders(origin: string | null): Headers {
	const headers = new Headers();
	if (!origin || !isAllowedCorsOrigin(origin, process.env.CORS_ORIGINS)) {
		return headers;
	}
	headers.set('Access-Control-Allow-Origin', origin);
	headers.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
	headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept');
	headers.set('Access-Control-Max-Age', '86400');
	headers.set('Vary', 'Origin');
	return headers;
}

function withCors(response: Response, origin: string | null): Response {
	const extra = corsHeaders(origin);
	if (!extra.has('Access-Control-Allow-Origin')) {
		return response;
	}
	const headers = new Headers(response.headers);
	extra.forEach((value, key) => {
		if (key === 'vary') {
			headers.append(key, value);
		} else {
			headers.set(key, value);
		}
	});
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

console.log('Server hooks initialized...');

export const handle: Handle = async ({ event, resolve }) => {
	const origin = event.request.headers.get('origin');

	if (event.request.method === 'OPTIONS' && event.url.pathname.startsWith('/api/')) {
		return new Response(null, { status: 204, headers: corsHeaders(origin) });
	}

	const response = await resolve(event);
	if (event.url.pathname.startsWith('/api/')) {
		return withCors(response, origin);
	}
	return response;
};

process.on('SIGTERM', () => {
	console.log('Received SIGTERM, shutting down gracefully...');
	process.exit(0);
});

process.on('SIGINT', () => {
	console.log('Received SIGINT, shutting down gracefully...');
	process.exit(0);
});
