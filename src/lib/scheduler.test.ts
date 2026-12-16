import { afterEach, describe, expect, it, vi } from 'vitest';
import { cronJobs, prismaMock, twilioCreate } from '../test/mocks';
import { getNextScheduledMessages, isMessageDue, messageScheduler } from './scheduler';

const dueMessage = {
	id: 'msg_1',
	recipientName: 'Elena Voss',
	recipientPhone: '(415) 555-0148',
	generatedMessage: 'Hello Elena',
	scheduledFor: new Date('2026-07-01T09:00:00.000Z'),
	userId: 'user_1',
	status: 'PAID',
	user: { email: 'maya@example.com', name: 'Maya' }
};

function tick() {
	const job = cronJobs[cronJobs.length - 1];
	if (!job) throw new Error('scheduler did not register a cron job');
	return job.callback();
}

describe('message scheduler', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('checks for due messages every minute', () => {
		expect(cronJobs).toHaveLength(1);
		expect(cronJobs[0].expression).toBe('* * * * *');
	});

	it('is due only inside the buffer around the scheduled time', () => {
		const scheduled = new Date('2026-06-01T12:00:00.000Z');
		vi.useFakeTimers();

		vi.setSystemTime(new Date('2026-06-01T11:59:00.000Z'));
		expect(isMessageDue(scheduled)).toBe(true);
		vi.setSystemTime(new Date('2026-06-01T12:01:59.000Z'));
		expect(isMessageDue(scheduled)).toBe(true);

		vi.setSystemTime(new Date('2026-06-01T11:58:00.000Z'));
		expect(isMessageDue(scheduled)).toBe(false);
		vi.setSystemTime(new Date('2026-06-01T12:02:00.000Z'));
		expect(isMessageDue(scheduled)).toBe(false);
		vi.setSystemTime(new Date('2026-06-01T11:51:00.000Z'));
		expect(isMessageDue(scheduled, 10)).toBe(true);
		vi.setSystemTime(new Date('2026-06-01T11:49:00.000Z'));
		expect(isMessageDue(scheduled, 10)).toBe(false);
		vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));
		expect(isMessageDue(scheduled, 0)).toBe(false);
	});

	it('loads paid messages inside a five minute window and sends each one', async () => {
		const second = { ...dueMessage, id: 'msg_2', recipientPhone: '14155550100' };
		prismaMock.message.findMany.mockResolvedValue([dueMessage, second]);
		prismaMock.message.update.mockResolvedValue({});

		await tick();

		const query = prismaMock.message.findMany.mock.calls[0][0];
		expect(query.where.status).toBe('PAID');
		expect(query.include).toEqual({ user: true });
		const start = query.where.scheduledFor.gte as Date;
		const end = query.where.scheduledFor.lte as Date;
		expect(end.getTime() - start.getTime()).toBe(5 * 60 * 1000);

		expect(twilioCreate).toHaveBeenCalledTimes(2);
		expect(twilioCreate).toHaveBeenNthCalledWith(1, {
			body: 'Hello Elena',
			from: '+15550001111',
			to: '+14155550148'
		});
		expect(prismaMock.message.update).toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'SCHEDULED' }
		});
		expect(prismaMock.message.update).toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'SENT', sentAt: expect.any(Date) }
		});
		expect(console.log).toHaveBeenCalledWith(
			'Would send confirmation email for message msg_1 to maya@example.com'
		);
		expect(console.log).toHaveBeenCalledWith('Found 2 messages to process');
	});

	it('does not start a second pass while the first is still running', async () => {
		let release: (rows: unknown[]) => void = () => {};
		prismaMock.message.findMany.mockImplementation(
			() =>
				new Promise((resolve) => {
					release = resolve;
				})
		);

		const first = tick();
		expect(prismaMock.message.findMany).toHaveBeenCalledTimes(1);
		await tick();
		expect(prismaMock.message.findMany).toHaveBeenCalledTimes(1);

		release([]);
		await first;
		prismaMock.message.findMany.mockResolvedValue([]);
		await tick();
		expect(prismaMock.message.findMany).toHaveBeenCalledTimes(2);
	});

	it('marks a message failed when Twilio rejects it', async () => {
		prismaMock.message.findMany.mockResolvedValue([dueMessage]);
		prismaMock.message.update.mockResolvedValue({});
		twilioCreate.mockRejectedValueOnce(new Error('carrier down'));

		await tick();

		expect(prismaMock.message.update).toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'FAILED' }
		});
		expect(prismaMock.message.update).not.toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: expect.objectContaining({ status: 'SENT' })
		});
	});

	it('marks a message failed when the confirmation step throws', async () => {
		prismaMock.message.findMany.mockResolvedValue([{ ...dueMessage, user: undefined }]);
		prismaMock.message.update.mockResolvedValue({});

		await tick();

		expect(twilioCreate).toHaveBeenCalledTimes(1);
		expect(prismaMock.message.update).toHaveBeenLastCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'FAILED' }
		});
	});

	it('recovers when the status update fails, including a failed failure write', async () => {
		prismaMock.message.findMany.mockResolvedValue([dueMessage]);
		prismaMock.message.update.mockRejectedValueOnce(new Error('db down'));
		prismaMock.message.update.mockResolvedValueOnce({});

		await tick();
		expect(prismaMock.message.update).toHaveBeenLastCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'FAILED' }
		});

		prismaMock.message.update.mockRejectedValue(new Error('still down'));
		await tick();
		expect(console.error).toHaveBeenCalledWith(
			'Failed to update message status:',
			expect.any(Error)
		);
	});

	it('clears the running flag after a query error so the next minute can try again', async () => {
		prismaMock.message.findMany.mockRejectedValueOnce(new Error('db down'));
		await tick();
		expect(console.error).toHaveBeenCalledWith(
			'Error processing scheduled messages:',
			expect.any(Error)
		);

		prismaMock.message.findMany.mockResolvedValue([]);
		await tick();
		expect(console.log).toHaveBeenCalledWith('Found 0 messages to process');
	});

	it('sends a paid message immediately and refuses the other cases', async () => {
		prismaMock.message.findUnique.mockResolvedValueOnce(null);
		await expect(messageScheduler.sendMessageNow('missing')).resolves.toBe(false);

		prismaMock.message.findUnique.mockResolvedValueOnce({ ...dueMessage, status: 'PENDING' });
		await expect(messageScheduler.sendMessageNow('msg_1')).resolves.toBe(false);
		expect(twilioCreate).not.toHaveBeenCalled();

		prismaMock.message.findUnique.mockResolvedValueOnce(dueMessage);
		prismaMock.message.update.mockResolvedValue({});
		await expect(messageScheduler.sendMessageNow('msg_1')).resolves.toBe(true);
		expect(twilioCreate).toHaveBeenCalledTimes(1);

		prismaMock.message.findUnique.mockRejectedValueOnce(new Error('db down'));
		await expect(messageScheduler.sendMessageNow('msg_1')).resolves.toBe(false);
	});

	it('lists upcoming messages for a user', async () => {
		const rows = [{ id: 'msg_1' }];
		prismaMock.message.findMany.mockResolvedValue(rows);
		await expect(messageScheduler.getUpcomingMessages('user_1')).resolves.toBe(rows);
		expect(prismaMock.message.findMany).toHaveBeenCalledWith({
			where: {
				userId: 'user_1',
				status: { in: ['PAID', 'SCHEDULED'] },
				scheduledFor: { gt: expect.any(Date) }
			},
			orderBy: { scheduledFor: 'asc' }
		});
	});

	it('cancels a paid or scheduled message owned by the user', async () => {
		prismaMock.message.findFirst.mockResolvedValueOnce(null);
		await expect(messageScheduler.cancelMessage('msg_1', 'user_1')).resolves.toBe(false);
		expect(prismaMock.message.update).not.toHaveBeenCalled();

		prismaMock.message.findFirst.mockResolvedValueOnce({ id: 'msg_1' });
		prismaMock.message.update.mockResolvedValueOnce({});
		await expect(messageScheduler.cancelMessage('msg_1', 'user_1')).resolves.toBe(true);
		expect(prismaMock.message.findFirst).toHaveBeenCalledWith({
			where: {
				id: 'msg_1',
				userId: 'user_1',
				status: { in: ['PAID', 'SCHEDULED'] }
			}
		});
		expect(prismaMock.message.update).toHaveBeenCalledWith({
			where: { id: 'msg_1' },
			data: { status: 'CANCELLED' }
		});

		prismaMock.message.findFirst.mockRejectedValueOnce(new Error('db down'));
		await expect(messageScheduler.cancelMessage('msg_1', 'user_1')).resolves.toBe(false);
	});

	it('counts messages by status', async () => {
		prismaMock.message.groupBy.mockResolvedValueOnce([
			{ status: 'PAID', _count: { status: 2 } },
			{ status: 'SENT', _count: { status: 4 } }
		]);
		await expect(messageScheduler.getMessageStats()).resolves.toEqual({ PAID: 2, SENT: 4 });

		prismaMock.message.groupBy.mockResolvedValueOnce([]);
		await expect(messageScheduler.getMessageStats()).resolves.toEqual({});
	});

	it('lists the next paid messages', async () => {
		prismaMock.message.findMany.mockResolvedValue([]);
		await getNextScheduledMessages();
		expect(prismaMock.message.findMany).toHaveBeenCalledWith({
			where: { status: 'PAID', scheduledFor: { gt: expect.any(Date) } },
			orderBy: { scheduledFor: 'asc' },
			take: 10,
			include: { user: { select: { email: true, name: true } } }
		});

		await getNextScheduledMessages(3);
		expect(prismaMock.message.findMany).toHaveBeenLastCalledWith(
			expect.objectContaining({ take: 3 })
		);
	});
});
