import {fireEvent, render, screen} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Text} from 'react-native';
import {Button} from '../src/components/Button';
import {resetConfig} from '../src/config';
import {sampleDraft} from '../src/preview/sampleDraft';
import {useDraft} from '../src/state/DraftContext';
import {useSession} from '../src/state/SessionContext';
import {useToast} from '../src/state/ToastContext';
import {renderScreen} from '../test-utils/renderScreen';

function DraftProbe() {
  const {draft, setDraft, updateForm, resetDraft} = useDraft();
  return (
    <>
      <Text testID="draft-message">{draft.generatedMessage || 'empty'}</Text>
      <Text testID="draft-name">{draft.form.senderName || 'blank'}</Text>
      <Button
        label="Save draft"
        onPress={() => setDraft(sampleDraft(new Date('2026-06-01T12:00:00')))}
      />
      <Button
        label="Rename"
        onPress={() => updateForm({...draft.form, senderName: 'Ada'})}
      />
      <Button label="Reset draft" onPress={resetDraft} />
    </>
  );
}

function SessionProbe() {
  const {email, ready, setEmail, clearEmail} = useSession();
  return (
    <>
      <Text testID="session">
        {ready ? `ready:${email ?? 'none'}` : 'loading'}
      </Text>
      <Button label="Save email" onPress={() => setEmail('  Maya@Example.com ')} />
      <Button label="Clear email" onPress={() => clearEmail()} />
    </>
  );
}

function ToastProbe() {
  const {showToast} = useToast();
  return (
    <>
      <Button label="Show success" onPress={() => showToast('Saved')} />
      <Button label="Show error" onPress={() => showToast('Nope', 'error')} />
    </>
  );
}

test('draft state starts empty, updates, and resets', async () => {
  await renderScreen(<DraftProbe />);
  expect(screen.getByTestId('draft-message')).toHaveTextContent('empty');
  await fireEvent.press(screen.getByRole('button', {name: 'Save draft'}));
  expect(screen.getByTestId('draft-name')).toHaveTextContent('Maya Ellison');
  expect(screen.getByTestId('draft-message')).not.toHaveTextContent('empty');
  await fireEvent.press(screen.getByRole('button', {name: 'Rename'}));
  expect(screen.getByTestId('draft-name')).toHaveTextContent('Ada');
  await fireEvent.press(screen.getByRole('button', {name: 'Reset draft'}));
  expect(screen.getByTestId('draft-message')).toHaveTextContent('empty');
  expect(screen.getByTestId('draft-name')).toHaveTextContent('blank');
});

test('draft can start from the preview sample', async () => {
  const draft = sampleDraft();
  await renderScreen(<DraftProbe />, {initialDraft: draft});
  expect(screen.getByTestId('draft-message')).toHaveTextContent(
    draft.generatedMessage,
  );
});

test('useDraft, useSession, and useToast require their providers', async () => {
  await expect(render(<DraftProbe />)).rejects.toThrow(
    'useDraft must be used within DraftProvider',
  );
  await expect(render(<SessionProbe />)).rejects.toThrow(
    'useSession must be used within SessionProvider',
  );
  await expect(render(<ToastProbe />)).rejects.toThrow(
    'useToast must be used within ToastProvider',
  );
});

test('session loads storage, trims the saved email, and can sign out', async () => {
  await AsyncStorage.setItem('lovedones.email', 'stored@example.com');
  resetConfig();
  await renderScreen(<SessionProbe />, {initialEmail: undefined});
  expect(await screen.findByText('ready:stored@example.com')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Save email'}));
  expect(await screen.findByText('ready:Maya@Example.com')).toBeTruthy();
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'lovedones.email',
    'Maya@Example.com',
  );

  await fireEvent.press(screen.getByRole('button', {name: 'Clear email'}));
  expect(await screen.findByText('ready:none')).toBeTruthy();
  expect(AsyncStorage.removeItem).toHaveBeenCalledWith('lovedones.email');
});

test('a storage failure still opens the gate', async () => {
  (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('disk'));
  await renderScreen(<SessionProbe />, {initialEmail: undefined});
  expect(await screen.findByText('ready:none')).toBeTruthy();
});

test('an initial email is ready immediately and is written through', async () => {
  await renderScreen(<SessionProbe />, {initialEmail: 'maya@example.com'});
  expect(screen.getByTestId('session')).toHaveTextContent('ready:maya@example.com');
  expect(await screen.findByText('ready:maya@example.com')).toBeTruthy();
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'lovedones.email',
    'maya@example.com',
  );
});

test('toasts replace one another and dismiss on press', async () => {
  await renderScreen(<ToastProbe />);
  await fireEvent.press(screen.getByRole('button', {name: 'Show success'}));
  expect(screen.getByRole('alert')).toHaveTextContent('Saved');
  await fireEvent.press(screen.getByRole('button', {name: 'Show error'}));
  expect(screen.getByRole('alert')).toHaveTextContent('Nope');
  expect(screen.queryByText('Saved')).toBeNull();
  await fireEvent.press(screen.getByRole('alert'));
  expect(screen.queryByRole('alert')).toBeNull();
});
