export type PrivateEnv = {
	DATABASE_URL: string;
	OPENAI_API_KEY: string;
	TWILIO_ACCOUNT_SID: string;
	TWILIO_AUTH_TOKEN: string;
	TWILIO_PHONE_NUMBER: string;
	STRIPE_SECRET_KEY: string;
	STRIPE_WEBHOOK_SECRET: string;
	PUBLIC_APP_URL: string;
};

const defaults: PrivateEnv = {
	DATABASE_URL: 'postgresql://loved:loved@127.0.0.1:5432/loved_ones',
	OPENAI_API_KEY: 'sk-openai-mock',
	TWILIO_ACCOUNT_SID: 'AC_mock',
	TWILIO_AUTH_TOKEN: 'token_mock',
	TWILIO_PHONE_NUMBER: '+15550001111',
	STRIPE_SECRET_KEY: 'sk_test_mock',
	STRIPE_WEBHOOK_SECRET: 'whsec_mock',
	PUBLIC_APP_URL: 'http://localhost:5173'
};

export let DATABASE_URL = defaults.DATABASE_URL;
export let OPENAI_API_KEY = defaults.OPENAI_API_KEY;
export let TWILIO_ACCOUNT_SID = defaults.TWILIO_ACCOUNT_SID;
export let TWILIO_AUTH_TOKEN = defaults.TWILIO_AUTH_TOKEN;
export let TWILIO_PHONE_NUMBER = defaults.TWILIO_PHONE_NUMBER;
export let STRIPE_SECRET_KEY = defaults.STRIPE_SECRET_KEY;
export let STRIPE_WEBHOOK_SECRET = defaults.STRIPE_WEBHOOK_SECRET;
export let PUBLIC_APP_URL = defaults.PUBLIC_APP_URL;

export function setPrivateEnv(patch: Partial<PrivateEnv>) {
	if (patch.DATABASE_URL !== undefined) DATABASE_URL = patch.DATABASE_URL;
	if (patch.OPENAI_API_KEY !== undefined) OPENAI_API_KEY = patch.OPENAI_API_KEY;
	if (patch.TWILIO_ACCOUNT_SID !== undefined) TWILIO_ACCOUNT_SID = patch.TWILIO_ACCOUNT_SID;
	if (patch.TWILIO_AUTH_TOKEN !== undefined) TWILIO_AUTH_TOKEN = patch.TWILIO_AUTH_TOKEN;
	if (patch.TWILIO_PHONE_NUMBER !== undefined) TWILIO_PHONE_NUMBER = patch.TWILIO_PHONE_NUMBER;
	if (patch.STRIPE_SECRET_KEY !== undefined) STRIPE_SECRET_KEY = patch.STRIPE_SECRET_KEY;
	if (patch.STRIPE_WEBHOOK_SECRET !== undefined)
		STRIPE_WEBHOOK_SECRET = patch.STRIPE_WEBHOOK_SECRET;
	if (patch.PUBLIC_APP_URL !== undefined) PUBLIC_APP_URL = patch.PUBLIC_APP_URL;
}

export function resetPrivateEnv() {
	setPrivateEnv(defaults);
}

/** Live view of the private env, matching `$env/dynamic/private`. */
export const env = {
	get DATABASE_URL() {
		return DATABASE_URL;
	},
	get OPENAI_API_KEY() {
		return OPENAI_API_KEY;
	},
	get TWILIO_ACCOUNT_SID() {
		return TWILIO_ACCOUNT_SID;
	},
	get TWILIO_AUTH_TOKEN() {
		return TWILIO_AUTH_TOKEN;
	},
	get TWILIO_PHONE_NUMBER() {
		return TWILIO_PHONE_NUMBER;
	},
	get STRIPE_SECRET_KEY() {
		return STRIPE_SECRET_KEY;
	},
	get STRIPE_WEBHOOK_SECRET() {
		return STRIPE_WEBHOOK_SECRET;
	},
	get PUBLIC_APP_URL() {
		return PUBLIC_APP_URL;
	}
};
