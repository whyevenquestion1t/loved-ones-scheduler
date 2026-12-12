import {fireEvent, screen, waitFor} from '@testing-library/react-native';
import {Linking, Text} from 'react-native';
import {resetPreviewApi, seedPreviewSession} from '../../src/api/preview';
import {sampleDraft} from '../../src/preview/sampleDraft';
import {SuccessScreen} from '../../src/screens/SuccessScreen';
import {useDraft} from '../../src/state/DraftContext';
import {renderScreen} from '../../test-utils/renderScreen';

function DraftEcho() {
  const {draft} = useDraft();
  return (
    <Text testID="draft-message">{draft.generatedMessage || 'empty-draft'}</Text>
  );
}

function success(
  navigation: {navigate: jest.Mock},
  params?: {sessionId?: string},
) {
  return (
    <>
      <SuccessScreen
        navigation={navigation as never}
        route={{params} as never}
      />
      <DraftEcho />
    </>
  );
}

beforeEach(() => {
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete (globalThis as {location?: unknown}).location;
});

test('confirms a schedule even when checkout did not return details', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(success(navigation));
  expect(screen.getByText('It’s set.')).toBeTruthy();
  expect(screen.queryByText('Confirming your payment…')).toBeNull();
  expect(screen.queryByText('What happens next')).toBeNull();

  await fireEvent.press(screen.getByRole('button', {name: 'Back home'}));
  expect(navigation.navigate).toHaveBeenCalledWith('Main', {screen: 'Home'});
  await fireEvent.press(
    screen.getByRole('link', {name: 'support@loved-ones.app'}),
  );
  expect(Linking.openURL).toHaveBeenCalledWith('mailto:support@loved-ones.app');
});

test('loads the paid message and can start another', async () => {
  resetPreviewApi();
  const draft = sampleDraft(new Date('2026-06-01T12:00:00'));
  const sessionId = seedPreviewSession(draft);
  const navigation = {navigate: jest.fn()};
  await renderScreen(success(navigation, {sessionId}), {
    preservePreview: true,
    latencyMs: 300,
    initialDraft: draft,
  });

  expect(screen.getByText('Confirming your payment…')).toBeTruthy();
  expect(await screen.findByText('Elena Voss')).toBeTruthy();
  expect(screen.getByText('Birthday')).toBeTruthy();
  expect(screen.getAllByText(draft.generatedMessage)).toHaveLength(2);
  expect(screen.getByText('What happens next')).toBeTruthy();
  expect(screen.getByText(/charged \$1\.00/)).toBeTruthy();
  expect(screen.queryByText('Confirming your payment…')).toBeNull();

  await fireEvent.press(screen.getByRole('button', {name: 'Write another'}));
  expect(screen.getByTestId('draft-message')).toHaveTextContent('empty-draft');
  expect(navigation.navigate).toHaveBeenCalledWith('Main', {
    screen: 'Write',
    params: {screen: 'ScheduleForm'},
  });
});

test('drops the loading state when the session cannot be read', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(success(navigation, {sessionId: 'missing'}), {latencyMs: 50});
  expect(screen.getByText('Confirming your payment…')).toBeTruthy();
  await waitFor(() => {
    expect(screen.queryByText('Confirming your payment…')).toBeNull();
  });
  expect(screen.getByText('It’s set.')).toBeTruthy();
  expect(screen.queryByText('What happens next')).toBeNull();
});

test('reads the session id from the page address', async () => {
  resetPreviewApi();
  const draft = sampleDraft();
  const sessionId = seedPreviewSession(draft);
  (globalThis as {location?: {search: string}}).location = {
    search: `?session_id=${sessionId}`,
  };
  await renderScreen(success({navigate: jest.fn()}), {preservePreview: true});
  expect(await screen.findByText(draft.generatedMessage)).toBeTruthy();
});
