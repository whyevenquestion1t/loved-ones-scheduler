import {fireEvent, screen, within} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getPreviewApi} from '../../src/api/preview';
import {MessagesScreen} from '../../src/screens/MessagesScreen';
import {configureApp} from '../../src/config';
import {renderScreen} from '../../test-utils/renderScreen';

function letters(navigation = {navigate: jest.fn()}) {
  return (
    <MessagesScreen navigation={navigation as never} route={{} as never} />
  );
}

test('waits to read storage before showing the email gate', async () => {
  (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(
    () => new Promise(() => undefined),
  );
  await renderScreen(letters(), {initialEmail: undefined});
  expect(screen.getByText('Gathering your letters…')).toBeTruthy();
  expect(screen.queryByRole('button', {name: 'Show letters'})).toBeNull();
});

test('the email gate rejects a blank address and opens an empty shelf', async () => {
  await renderScreen(letters());
  expect(
    screen.getByText('Enter the email you used when you scheduled a message.'),
  ).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Show letters'}));
  expect(screen.getByText('Enter your email')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Email'), '   ');
  await fireEvent.press(screen.getByRole('button', {name: 'Show letters'}));
  expect(screen.getByText('Enter your email')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Email'), '  ada@example.com  ');
  await fireEvent.press(screen.getByRole('button', {name: 'Show letters'}));
  expect(await screen.findByText('No letters yet')).toBeTruthy();
  expect(screen.getByText("You haven't scheduled a message yet.")).toBeTruthy();
  expect(screen.getByText('ada@example.com')).toBeTruthy();
});

test('an unknown account and a forced failure stay on the error state', async () => {
  const first = await renderScreen(letters(), {initialEmail: 'nobody@example.com'});
  expect(await screen.findByText('User not found')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', {name: 'Try again'}));
  expect(await screen.findByText('User not found')).toBeTruthy();
  await first.unmount();

  await renderScreen(letters(), {initialEmail: 'error@example.com'});
  expect(await screen.findByText('Failed to load messages')).toBeTruthy();
});

test('shows Maya’s letters, filters them, and returns to the gate', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(letters(navigation), {
    initialEmail: 'maya@example.com',
    latencyMs: 200,
  });

  expect(screen.getByText('Gathering your letters…')).toBeTruthy();
  expect(await screen.findByText('Birthday for Elena Voss')).toBeTruthy();
  expect(screen.getByText('2 upcoming · 1 sent · $5.00')).toBeTruthy();
  expect(screen.getByText('Anniversary for Jonah Hale')).toBeTruthy();
  expect(screen.getByText("Mother's Day for Ruth Adler")).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Sent', selected: false}));
  expect(screen.getByText("Mother's Day for Ruth Adler")).toBeTruthy();
  expect(screen.queryByText('Birthday for Elena Voss')).toBeNull();
  expect(screen.getByRole('button', {name: 'Sent', selected: true})).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Paid'}));
  expect(screen.getByText('Birthday for Elena Voss')).toBeTruthy();
  expect(screen.queryByText('Anniversary for Jonah Hale')).toBeNull();

  await fireEvent.press(screen.getByRole('button', {name: 'Upcoming'}));
  expect(screen.getByText('Birthday for Elena Voss')).toBeTruthy();
  expect(screen.getByText('Anniversary for Jonah Hale')).toBeTruthy();
  expect(screen.queryByText("Mother's Day for Ruth Adler")).toBeNull();
  expect(screen.queryByText('Thank You for Samir Shah')).toBeNull();

  await fireEvent.press(screen.getByRole('button', {name: 'All'}));
  expect(screen.getByText('Christmas for Leo Hart')).toBeTruthy();
  expect(screen.queryByText('No message text yet.')).toBeNull();
  expect(screen.getByText(/Guerrero/)).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Write'}));
  expect(navigation.navigate).toHaveBeenCalledWith('Write', {
    screen: 'ScheduleForm',
  });

  await fireEvent.press(screen.getByRole('button', {name: 'Use a different email'}));
  expect(
    await screen.findByText(
      'Enter the email you used when you scheduled a message.',
    ),
  ).toBeTruthy();
});

test('an account with only a cancelled letter has an empty sent filter', async () => {
  await renderScreen(letters(), {initialEmail: 'noah@example.com'});
  expect(await screen.findByText('Thank You for Chris Pell')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', {name: 'Sent'}));
  expect(screen.getByText('Nothing in this view')).toBeTruthy();
  expect(screen.getByText('No messages match this filter.')).toBeTruthy();
  expect(screen.queryByRole('button', {name: 'Write a message'})).toBeNull();
});

test('cancel and send-now dialogs dismiss, confirm, and report failures', async () => {
  await renderScreen(letters(), {initialEmail: 'maya@example.com'});
  expect(await screen.findByText('Birthday for Elena Voss')).toBeTruthy();

  const elena = screen.getByText('Birthday for Elena Voss');
  await fireEvent.press(within(elena.parent!).getByRole('button', {name: 'Cancel'}));
  const cancelDialog = screen.getByTestId('confirm-dialog');
  expect(within(cancelDialog).getByText('Cancel this message?')).toBeTruthy();
  await fireEvent.press(within(cancelDialog).getByRole('button', {name: 'Keep it'}));
  expect(screen.queryByTestId('confirm-dialog')).toBeNull();
  expect(getPreviewApi()).toBeTruthy();
  const stillPaid = (await getPreviewApi().listMessages('maya@example.com'))
    .messages.find(item => item.id === 'msg_elena');
  expect(stillPaid?.status).toBe('PAID');

  await fireEvent.press(within(elena.parent!).getByRole('button', {name: 'Send now'}));
  let dialog = screen.getByTestId('confirm-dialog');
  expect(within(dialog).getByText('Send this now?')).toBeTruthy();
  expect(within(dialog).getByText(/Elena Voss will receive it immediately/)).toBeTruthy();
  await fireEvent.press(within(dialog).getByRole('button', {name: 'Not yet'}));
  expect(screen.queryByTestId('confirm-dialog')).toBeNull();

  const sendFailure = new Error('line busy');
  jest.spyOn(getPreviewApi(), 'sendMessageNow').mockRejectedValueOnce(sendFailure);
  await fireEvent.press(within(elena.parent!).getByRole('button', {name: 'Send now'}));
  dialog = screen.getByTestId('confirm-dialog');
  await fireEvent.press(within(dialog).getByRole('button', {name: 'Send now'}));
  expect(await screen.findByText('line busy')).toBeTruthy();

  await fireEvent.press(within(elena.parent!).getByRole('button', {name: 'Send now'}));
  dialog = screen.getByTestId('confirm-dialog');
  await fireEvent.press(within(dialog).getByRole('button', {name: 'Send now'}));
  expect(await screen.findByText('Message sent')).toBeTruthy();

  const jonah = screen.getByText('Anniversary for Jonah Hale');
  const cancelFailure = new Error('already queued');
  jest.spyOn(getPreviewApi(), 'cancelMessage').mockRejectedValueOnce(cancelFailure);
  await fireEvent.press(within(jonah.parent!).getByRole('button', {name: 'Cancel'}));
  dialog = screen.getByTestId('confirm-dialog');
  await fireEvent.press(within(dialog).getByRole('button', {name: 'Cancel message'}));
  expect(await screen.findByText('already queued')).toBeTruthy();

  await fireEvent.press(within(jonah.parent!).getByRole('button', {name: 'Cancel'}));
  dialog = screen.getByTestId('confirm-dialog');
  await fireEvent.press(within(dialog).getByRole('button', {name: 'Cancel message'}));
  expect(await screen.findByText('Message cancelled')).toBeTruthy();
});

test('a refresh failure keeps the letters on screen', async () => {
  await renderScreen(letters(), {initialEmail: 'maya@example.com'});
  expect(await screen.findByText('Birthday for Elena Voss')).toBeTruthy();
  configureApp({messagesError: 'network down'});

  await fireEvent.press(screen.getByRole('button', {name: 'Refresh'}));
  expect(await screen.findByText('network down')).toBeTruthy();
  expect(screen.getByText('Birthday for Elena Voss')).toBeTruthy();
});

test('the empty shelf can start a message', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(letters(navigation), {initialEmail: 'ada@example.com'});
  expect(await screen.findByText('No letters yet')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', {name: 'Write a message'}));
  expect(navigation.navigate).toHaveBeenCalledWith('Write', {
    screen: 'ScheduleForm',
  });
});
