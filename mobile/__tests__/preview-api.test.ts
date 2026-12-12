import { ApiError } from '../src/api/errors';
import {
  getPreviewApi,
  resetPreviewApi,
  seedPreviewSession,
} from '../src/api/preview';
import { composePreviewMessage } from '../src/domain/compose';
import { sampleDraft } from '../src/preview/sampleDraft';
import { configureApp, resetConfig } from '../src/config';

beforeEach(() => {
  resetConfig();
  configureApp({dataSource: 'preview', latencyMs: 0, messagesError: null});
  resetPreviewApi();
});

test('maya has a mixed shelf of letters and ada has none', async () => {
  const api = getPreviewApi();
  const maya = await api.listMessages('maya@example.com');
  const ada = await api.listMessages('ada@example.com');

  expect(maya.messages.map(item => item.status).sort()).toEqual([
    'CANCELLED',
    'FAILED',
    'PAID',
    'PENDING',
    'SCHEDULED',
    'SENT',
  ]);
  expect(ada.messages).toEqual([]);
  expect(
    maya.messages.find(item => item.recipientName === 'Elena Voss')
      ?.generatedMessage,
  ).toContain('Guerrero');
});

test('unknown and error addresses match the API failures', async () => {
  const api = getPreviewApi();
  await expect(api.listMessages('nobody@example.com')).rejects.toMatchObject({
    message: 'User not found',
    status: 404,
  });
  await expect(api.listMessages('error@example.com')).rejects.toBeInstanceOf(
    ApiError,
  );
});

test('cancel and send now only apply to eligible messages', async () => {
  const api = getPreviewApi();
  await api.cancelMessage('msg_jonah', 'maya@example.com');
  await api.sendMessageNow('msg_elena', 'maya@example.com');
  const {messages} = await api.listMessages('maya@example.com');
  expect(messages.find(item => item.id === 'msg_jonah')?.status).toBe(
    'CANCELLED',
  );
  expect(messages.find(item => item.id === 'msg_elena')?.status).toBe('SENT');
  await expect(
    api.sendMessageNow('msg_ruth', 'maya@example.com'),
  ).rejects.toMatchObject({status: 404});
});

test('scheduling in preview records a paid letter and a success session', async () => {
  const api = getPreviewApi();
  const draft = sampleDraft(new Date('2026-06-01T12:00:00'));
  const generated = await api.generateMessage(draft.form);
  expect(generated.message).toBe(composePreviewMessage(draft.form));

  const payment = await api.createPayment({
    ...draft.form,
    generatedMessage: generated.message,
  });
  const sessionId = new URL(payment.sessionUrl).searchParams.get('session_id');
  expect(sessionId).toBeTruthy();
  const details = await api.getPaymentSuccess(sessionId!);
  expect(details.recipientName).toBe('Elena Voss');
  const {messages} = await api.listMessages('maya@example.com');
  expect(messages.some(item => item.generatedMessage === generated.message)).toBe(
    true,
  );
});

test('a seeded checkout can be read back by session id', async () => {
  const sessionId = seedPreviewSession(
    sampleDraft(new Date('2026-06-01T12:00:00')),
  );
  const details = await getPreviewApi().getPaymentSuccess(sessionId);
  expect(details.occasion).toBe('Birthday');
});
