export function asEvent<Event>(request: Request): Event {
	return {
		request,
		url: new URL(request.url)
	} as Event;
}

export function jsonRequest(
	url: string,
	body: unknown,
	init: { method?: string; headers?: Record<string, string> } = {}
): Request {
	return new Request(url, {
		method: init.method ?? 'POST',
		headers: {
			'content-type': 'application/json',
			...(init.headers ?? {})
		},
		body: JSON.stringify(body)
	});
}

export async function readJson(response: Response): Promise<{ status: number; body: unknown }> {
	return { status: response.status, body: await response.json() };
}
