import { describe, expect, it } from 'vitest';
import { setPrivateEnv } from '../test/private-env';
import { twilioCreate, twilioFactory } from '../test/mocks';

describe('phone helpers', () => {
	it('formats US numbers and leaves international values intact', async () => {
		const { formatPhoneNumber, validatePhoneNumber } = await import('./twilio');

		expect(formatPhoneNumber('(415) 555-0148')).toBe('+14155550148');
		expect(formatPhoneNumber('14155550148')).toBe('+14155550148');
		expect(formatPhoneNumber('+14155550148')).toBe('+14155550148');
		expect(formatPhoneNumber('+442079460123')).toBe('+442079460123');
		expect(formatPhoneNumber('442079460123')).toBe('+442079460123');

		expect(validatePhoneNumber('(415) 555-0148')).toBe(true);
		expect(validatePhoneNumber('1-415-555-0148')).toBe(true);
		expect(validatePhoneNumber('415555014')).toBe(false);
		expect(validatePhoneNumber('24155550148')).toBe(false);
		expect(validatePhoneNumber('+442079460123')).toBe(false);
	});
});

describe('sendSMS', () => {
	it('reports configuration errors, sends once, and reuses the client', async () => {
		setPrivateEnv({ TWILIO_PHONE_NUMBER: '' });
		const { sendSMS } = await import('./twilio');

		const missingPhone = await sendSMS({ to: '4155550148', message: 'Hi' });
		expect(missingPhone).toEqual({
			success: false,
			error: 'Twilio phone number not configured'
		});
		expect(twilioFactory).not.toHaveBeenCalled();

		setPrivateEnv({
			TWILIO_PHONE_NUMBER: '+15550001111',
			TWILIO_ACCOUNT_SID: '',
			TWILIO_AUTH_TOKEN: ''
		});
		const missingCreds = await sendSMS({ to: '4155550148', message: 'Hi' });
		expect(missingCreds).toEqual({
			success: false,
			error: 'Twilio credentials not configured'
		});

		setPrivateEnv({ TWILIO_ACCOUNT_SID: 'AC_mock', TWILIO_AUTH_TOKEN: 'token_mock' });
		twilioCreate.mockResolvedValueOnce({ sid: 'SM1' });
		const sent = await sendSMS({ to: '(415) 555-0148', message: 'Hello' });
		expect(sent).toEqual({ success: true, messageId: 'SM1' });
		expect(twilioFactory).toHaveBeenCalledTimes(1);
		expect(twilioFactory).toHaveBeenCalledWith('AC_mock', 'token_mock');
		expect(twilioCreate).toHaveBeenCalledWith({
			body: 'Hello',
			from: '+15550001111',
			to: '+14155550148'
		});

		twilioCreate.mockResolvedValueOnce({ sid: 'SM2' });
		const again = await sendSMS({ to: '14155550100', message: 'Again' });
		expect(again.messageId).toBe('SM2');
		expect(twilioFactory).toHaveBeenCalledTimes(1);
		expect(twilioCreate).toHaveBeenLastCalledWith({
			body: 'Again',
			from: '+15550001111',
			to: '+14155550100'
		});

		twilioCreate.mockRejectedValueOnce(new Error('carrier down'));
		await expect(sendSMS({ to: '4155550148', message: 'x' })).resolves.toEqual({
			success: false,
			error: 'carrier down'
		});

		twilioCreate.mockRejectedValueOnce('nope');
		await expect(sendSMS({ to: '4155550148', message: 'x' })).resolves.toEqual({
			success: false,
			error: 'Unknown error'
		});
		expect(console.error).toHaveBeenCalled();
	});
});
