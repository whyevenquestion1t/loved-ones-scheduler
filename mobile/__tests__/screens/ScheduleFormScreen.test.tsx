import {fireEvent, screen, waitFor} from '@testing-library/react-native';
import {Text} from 'react-native';
import {getPreviewApi} from '../../src/api/preview';
import {composePreviewMessage} from '../../src/domain/compose';
import {sampleDraft} from '../../src/preview/sampleDraft';
import {ScheduleFormScreen} from '../../src/screens/ScheduleFormScreen';
import {useDraft} from '../../src/state/DraftContext';
import {renderScreen} from '../../test-utils/renderScreen';

function DraftEcho() {
  const {draft} = useDraft();
  return <Text testID="draft-message">{draft.generatedMessage}</Text>;
}

function form(navigation = {navigate: jest.fn()}) {
  return (
    <>
      <ScheduleFormScreen navigation={navigation as never} route={{} as never} />
      <DraftEcho />
    </>
  );
}

test('shows every validation error and clears a field once it is edited', async () => {
  await renderScreen(form());
  await fireEvent.press(screen.getByRole('button', {name: 'Preview the message'}));

  expect(screen.getByText('Your name is required')).toBeTruthy();
  expect(screen.getByText('Email is required')).toBeTruthy();
  expect(screen.getByText('Recipient name is required')).toBeTruthy();
  expect(screen.getByText('Phone number is required')).toBeTruthy();
  expect(screen.getByText('Please select an occasion')).toBeTruthy();
  expect(screen.getByText('Please select when to send the message')).toBeTruthy();

  await fireEvent.changeText(screen.getByLabelText('Your name'), 'Maya');
  expect(screen.queryByText('Your name is required')).toBeNull();
  expect(screen.getByText('Email is required')).toBeTruthy();
});

test('rejects a bad email and a time that has already passed', async () => {
  const draft = sampleDraft();
  draft.form.senderEmail = 'not-an-email';
  draft.form.scheduledFor = '2000-01-01T09:00';
  await renderScreen(form(), {initialDraft: draft});

  await fireEvent.press(screen.getByRole('button', {name: 'Preview the message'}));
  expect(screen.getByText('Invalid email address')).toBeTruthy();
  expect(screen.getByText('Please select a future date and time')).toBeTruthy();
});

test('selects an occasion and submits a preview', async () => {
  const navigation = {navigate: jest.fn()};
  const draft = sampleDraft();
  draft.form.occasion = '';
  draft.form.personalNote = 'The garden.';
  await renderScreen(form(navigation), {initialDraft: draft});

  await fireEvent.press(screen.getByRole('button', {name: 'Preview the message'}));
  expect(screen.getByText('Please select an occasion')).toBeTruthy();
  expect(navigation.navigate).not.toHaveBeenCalled();

  await fireEvent.press(screen.getByRole('button', {name: 'Occasion'}));
  await fireEvent.press(screen.getByRole('button', {name: 'Birthday'}));
  expect(screen.getByText('Birthday')).toBeTruthy();
  expect(screen.queryByText('Please select an occasion')).toBeNull();

  await fireEvent.press(screen.getByRole('button', {name: 'Preview the message'}));
  const expected = composePreviewMessage({
    ...draft.form,
    occasion: 'Birthday',
  });
  await waitFor(() => {
    expect(navigation.navigate).toHaveBeenCalledWith('SchedulePreview');
  });
  expect(screen.getByTestId('draft-message')).toHaveTextContent(expected);
});

test('surfaces a generation failure without leaving the form', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(form(navigation), {initialDraft: sampleDraft()});
  jest
    .spyOn(getPreviewApi(), 'generateMessage')
    .mockRejectedValueOnce(new Error('model down'));

  await fireEvent.press(screen.getByRole('button', {name: 'Preview the message'}));
  expect(await screen.findByText('model down')).toBeTruthy();
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(screen.getByRole('button', {name: 'Preview the message'})).toBeTruthy();
});
