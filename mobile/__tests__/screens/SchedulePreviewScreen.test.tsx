import {fireEvent, screen, waitFor} from '@testing-library/react-native';
import {Linking} from 'react-native';
import {getApi} from '../../src/api';
import {getPreviewApi} from '../../src/api/preview';
import {emptyForm} from '../../src/domain/schedule';
import {sampleDraft} from '../../src/preview/sampleDraft';
import {SchedulePreviewScreen} from '../../src/screens/SchedulePreviewScreen';
import {renderScreen} from '../../test-utils/renderScreen';

jest.mock('../../src/api', () => {
  const actual = jest.requireActual('../../src/api');
  return {
    ...actual,
    getApi: jest.fn(() => actual.getApi()),
  };
});

const getApiMock = getApi as jest.MockedFunction<typeof getApi>;

function previewNavigation() {
  const navigate = jest.fn();
  const rootNavigate = jest.fn();
  const navigation = {
    navigate,
    getParent: jest.fn(() => ({
      getParent: () => ({navigate: rootNavigate}),
    })),
  };
  return {navigation, navigate, rootNavigate};
}

beforeEach(() => {
  const actual = jest.requireActual('../../src/api') as typeof import('../../src/api');
  getApiMock.mockImplementation(() => actual.getApi());
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('asks for the details when there is no message yet', async () => {
  const {navigation, navigate} = previewNavigation();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: {form: emptyForm, generatedMessage: ''}},
  );

  expect(screen.getByText('Nothing to read yet')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', {name: 'Write a message'}));
  expect(navigate).toHaveBeenCalledWith('ScheduleForm');
});

test('reads the message back and returns to the form', async () => {
  const draft = sampleDraft();
  const {navigation, navigate} = previewNavigation();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: draft},
  );

  expect(screen.getByText('Step 2 of 2')).toBeTruthy();
  expect(screen.getByText('Read it back')).toBeTruthy();
  expect(screen.getByText(draft.form.recipientName)).toBeTruthy();
  expect(screen.getByText(draft.form.recipientPhone)).toBeTruthy();
  expect(screen.getByText(draft.form.occasion)).toBeTruthy();
  expect(screen.getByText(draft.generatedMessage)).toBeTruthy();
  expect(screen.getByText('$1.00, charged when you confirm.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Edit details'}));
  expect(navigate).toHaveBeenCalledWith('ScheduleForm');
});

test('a preview checkout opens the success screen with the new session', async () => {
  const draft = sampleDraft();
  const {navigation, rootNavigate} = previewNavigation();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: draft},
  );

  await fireEvent.press(screen.getByRole('button', {name: 'Pay $1 and schedule'}));
  await waitFor(() => expect(rootNavigate).toHaveBeenCalled());
  const [screenName, params] = rootNavigate.mock.calls[0];
  expect(screenName).toBe('Success');
  const details = await getPreviewApi().getPaymentSuccess(params.sessionId);
  expect(details.recipientName).toBe(draft.form.recipientName);
  expect(details.generatedMessage).toBe(draft.generatedMessage);
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test('refuses a checkout url that is not Stripe or local', async () => {
  getApiMock.mockReturnValue({
    ...getPreviewApi(),
    createPayment: async () => ({sessionUrl: 'https://attacker.example/pay'}),
  });
  const {navigation, rootNavigate} = previewNavigation();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: sampleDraft()},
  );

  await fireEvent.press(screen.getByRole('button', {name: 'Pay $1 and schedule'}));
  expect(await screen.findByText('Could not open the payment page.')).toBeTruthy();
  expect(Linking.openURL).not.toHaveBeenCalled();
  expect(rootNavigate).not.toHaveBeenCalled();
});

test('opens an allowlisted Stripe checkout', async () => {
  const sessionUrl = 'https://checkout.stripe.com/c/pay_123';
  getApiMock.mockReturnValue({
    ...getPreviewApi(),
    createPayment: async () => ({sessionUrl}),
  });
  const {navigation} = previewNavigation();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: sampleDraft(), webOrigin: 'http://127.0.0.1:4173'},
  );

  await fireEvent.press(screen.getByRole('button', {name: 'Pay $1 and schedule'}));
  await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith(sessionUrl));
});

test('shows the payment error and leaves the message on screen', async () => {
  getApiMock.mockReturnValue({
    ...getPreviewApi(),
    createPayment: async () => {
      throw new Error('card declined');
    },
  });
  const {navigation} = previewNavigation();
  const draft = sampleDraft();
  await renderScreen(
    <SchedulePreviewScreen navigation={navigation as never} route={{} as never} />,
    {initialDraft: draft},
  );

  await fireEvent.press(screen.getByRole('button', {name: 'Pay $1 and schedule'}));
  expect(await screen.findByText('card declined')).toBeTruthy();
  expect(screen.getByText(draft.generatedMessage)).toBeTruthy();
  expect(screen.getByRole('button', {name: 'Pay $1 and schedule'})).toBeTruthy();
});
