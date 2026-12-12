import { liveApi } from '../src/api/live';
import { ApiError } from '../src/api/errors';
import { configureApp, resetConfig } from '../src/config';

const fetchMock = jest.fn();

beforeEach(() => {
  resetConfig();
  configureApp({apiBaseUrl: 'http://localhost:5173/'});
  fetchMock.mockReset();
  globalThis.fetch = fetchMock as typeof fetch;
});

afterAll(() => {
  resetConfig();
});

test('loads messages for an email without sending a status filter', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify({messages: []}),
  });

  await liveApi.listMessages('maya@example.com');

  expect(fetchMock).toHaveBeenCalledWith(
    'http://localhost:5173/api/messages?email=maya%40example.com',
    expect.objectContaining({headers: expect.any(Object)}),
  );
});

test('surfaces the server error message', async () => {
  fetchMock.mockResolvedValue({
    ok: false,
    status: 404,
    text: async () => JSON.stringify({error: 'User not found'}),
  });

  await expect(liveApi.listMessages('missing@example.com')).rejects.toEqual(
    expect.any(ApiError),
  );
  await expect(liveApi.listMessages('missing@example.com')).rejects.toMatchObject(
    {message: 'User not found', status: 404},
  );
});

test('posts a cancellation and an immediate send', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify({success: true}),
  });

  await liveApi.cancelMessage('msg_1', 'maya@example.com');
  await liveApi.sendMessageNow('msg_1', 'maya@example.com');

  expect(fetchMock.mock.calls[0][0]).toContain('messageId=msg_1');
  expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
  expect(fetchMock.mock.calls[1][1].method).toBe('POST');
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    messageId: 'msg_1',
    email: 'maya@example.com',
  });
});

test('create payment includes the return origin', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    text: async () => JSON.stringify({sessionUrl: 'https://checkout.stripe.com/c/pay_123'}),
  });

  const result = await liveApi.createPayment({
    senderName: 'Maya',
    senderEmail: 'maya@example.com',
    recipientName: 'Elena',
    recipientPhone: '+14155550148',
    occasion: 'Birthday',
    scheduledFor: '2026-07-01T09:00',
    personalNote: '',
    generatedMessage: 'Elena, happy birthday.',
    returnOrigin: 'http://localhost:4173',
  });

  expect(result.sessionUrl).toContain('stripe.com');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).returnOrigin).toBe(
    'http://localhost:4173',
  );
});

test('a network failure is a readable error', async () => {
  fetchMock.mockRejectedValue(new Error('offline'));
  await expect(liveApi.listMessages('maya@example.com')).rejects.toMatchObject({
    status: 0,
  });
});
