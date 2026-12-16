import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Process health for Kubernetes liveness and readiness probes.
 * It does not call the database or other vendors, so a dependency blip
 * does not restart a process that is still serving.
 */
export const GET: RequestHandler = () => {
	return json(
		{ status: 'ok', service: 'loved-ones-scheduler' },
		{
			headers: {
				'cache-control': 'no-store'
			}
		}
	);
};
