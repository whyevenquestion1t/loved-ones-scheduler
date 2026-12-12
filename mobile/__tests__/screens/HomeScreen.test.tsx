import {fireEvent, screen} from '@testing-library/react-native';
import {HomeScreen} from '../../src/screens/HomeScreen';
import {renderScreen} from '../../test-utils/renderScreen';

test('explains the service and starts a message from either call to action', async () => {
  const navigation = {navigate: jest.fn()};
  await renderScreen(
    <HomeScreen navigation={navigation as never} route={{} as never} />,
  );

  expect(screen.getByText('Loved Ones')).toBeTruthy();
  expect(screen.getByText('Never miss a special moment.')).toBeTruthy();
  expect(screen.getByText('Written for them')).toBeTruthy();
  expect(screen.getByText('On the day you choose')).toBeTruthy();
  expect(screen.getByText('One dollar')).toBeTruthy();
  expect(screen.getByText('Yours to manage')).toBeTruthy();
  expect(screen.getByText('How it works')).toBeTruthy();
  expect(screen.getByText('Tell us who it’s for')).toBeTruthy();
  expect(screen.getByText('From people who use it')).toBeTruthy();
  expect(screen.getByText('Sarah M.')).toBeTruthy();
  expect(screen.getByText('Mike R.')).toBeTruthy();
  expect(screen.getByText('David L.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', {name: 'Write a message'}));
  await fireEvent.press(screen.getByRole('button', {name: 'Begin'}));

  expect(navigation.navigate).toHaveBeenCalledTimes(2);
  expect(navigation.navigate).toHaveBeenCalledWith('Write', {
    screen: 'ScheduleForm',
  });
});
