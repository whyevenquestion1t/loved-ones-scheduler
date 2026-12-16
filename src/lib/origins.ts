const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function localOrigin(origin: string): boolean {
	return LOCAL_ORIGIN.test(origin);
}

/** Exact origins from a comma-separated `CORS_ORIGINS` value. */
export function configuredOrigins(raw: string | undefined): string[] {
	if (!raw) {
		return [];
	}
	const origins: string[] = [];
	for (const part of raw.split(',')) {
		const origin = part.trim();
		if (origin) {
			origins.push(origin);
		}
	}
	return origins;
}

export function isAllowedCorsOrigin(
	origin: string | null,
	configured: string | undefined
): boolean {
	if (!origin) {
		return false;
	}
	if (localOrigin(origin)) {
		return true;
	}
	return configuredOrigins(configured).includes(origin);
}
