import { describe, expect, it } from 'vitest';
import { configuredOrigins, isAllowedCorsOrigin, localOrigin } from './origins';

describe('configured origins', () => {
	it('splits, trims, and drops empty entries', () => {
		expect(configuredOrigins(undefined)).toEqual([]);
		expect(configuredOrigins('')).toEqual([]);
		expect(
			configuredOrigins(' https://pr-12.preview.example.com, ,https://preview.example.com ')
		).toEqual(['https://pr-12.preview.example.com', 'https://preview.example.com']);
	});

	it('allows localhost and exact configured origins only', () => {
		const configured = 'https://pr-12.preview.example.com, https://preview.example.com';
		expect(localOrigin('http://localhost:5173')).toBe(true);
		expect(localOrigin('https://127.0.0.1:4173')).toBe(true);
		expect(isAllowedCorsOrigin('http://localhost', configured)).toBe(true);
		expect(isAllowedCorsOrigin('https://pr-12.preview.example.com', configured)).toBe(true);
		expect(isAllowedCorsOrigin('https://preview.example.com', configured)).toBe(true);
		expect(isAllowedCorsOrigin('https://pr-12.preview.example.com.evil.test', configured)).toBe(
			false
		);
		expect(isAllowedCorsOrigin('https://attacker.example', configured)).toBe(false);
		expect(isAllowedCorsOrigin('http://localhost.evil.com', configured)).toBe(false);
		expect(isAllowedCorsOrigin(null, configured)).toBe(false);
		expect(isAllowedCorsOrigin('https://pr-12.preview.example.com', undefined)).toBe(false);
	});
});
