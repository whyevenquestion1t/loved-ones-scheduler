import { json } from '@sveltejs/kit';
import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import { env } from '$env/dynamic/private';
import { configuredOrigins, localOrigin } from '$lib/origins';
import type { RequestHandler } from './$types';

const stripe = new Stripe(env.STRIPE_SECRET_KEY ?? '', {
	apiVersion: '2023-10-16'
});

const prisma = new PrismaClient();

function resolveAppOrigin(requested: unknown): string {
	const fallback = (env.PUBLIC_APP_URL ?? 'http://localhost:5173').replace(/\/$/, '');
	if (typeof requested !== 'string' || !requested.trim()) {
		return fallback;
	}
	try {
		const parsed = new URL(requested);
		const allowedProtocol = parsed.protocol === 'http:' || parsed.protocol === 'https:';
		const local = localOrigin(parsed.origin);
		const sameApp = parsed.origin === new URL(fallback).origin;
		const extra = configuredOrigins(process.env.CORS_ORIGINS).includes(parsed.origin);
		if (allowedProtocol && (local || sameApp || extra)) {
			return parsed.origin;
		}
	} catch {
		return fallback;
	}
	return fallback;
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const {
			senderName,
			senderEmail,
			recipientName,
			recipientPhone,
			occasion,
			scheduledFor,
			personalNote,
			generatedMessage,
			returnOrigin
		} = await request.json();

		// Validate required fields
		if (
			!senderEmail ||
			!recipientName ||
			!recipientPhone ||
			!occasion ||
			!scheduledFor ||
			!generatedMessage
		) {
			return json({ error: 'Missing required fields' }, { status: 400 });
		}

		// Create or find user
		const user = await prisma.user.upsert({
			where: { email: senderEmail },
			update: { name: senderName },
			create: { email: senderEmail, name: senderName }
		});

		const appOrigin = resolveAppOrigin(returnOrigin);

		// Create Stripe checkout session
		const session = await stripe.checkout.sessions.create({
			payment_method_types: ['card'],
			line_items: [
				{
					price_data: {
						currency: 'usd',
						product_data: {
							name: `Scheduled Message - ${occasion}`,
							description: `Message to ${recipientName} scheduled for ${new Date(
								scheduledFor
							).toLocaleDateString()}`
						},
						unit_amount: 100 // $1.00 in cents
					},
					quantity: 1
				}
			],
			mode: 'payment',
			success_url: `${appOrigin}/success?session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: `${appOrigin}/schedule`,
			customer_email: senderEmail,
			metadata: {
				userId: user.id,
				recipientName,
				recipientPhone,
				occasion,
				scheduledFor,
				personalNote: personalNote || '',
				generatedMessage
			}
		});

		return json({ sessionUrl: session.url });
	} catch (error) {
		console.error('Error creating payment:', error);
		return json({ error: 'Failed to create payment session' }, { status: 500 });
	}
};
