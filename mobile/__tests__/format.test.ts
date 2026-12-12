import {
  daysFromNow,
  formatMoney,
  formatWhen,
  parseScheduleInput,
  toLocalInputValue,
} from '../src/domain/format';

test('parses schedule input and formats money', () => {
  expect(parseScheduleInput('')).toBeNull();
  expect(parseScheduleInput('   ')).toBeNull();
  expect(parseScheduleInput('not-a-date')).toBeNull();
  const parsed = parseScheduleInput('2026-06-20T09:30');
  expect(parsed).toBeInstanceOf(Date);
  expect(parsed?.getFullYear()).toBe(2026);
  expect(parsed?.getMonth()).toBe(5);
  expect(parsed?.getDate()).toBe(20);

  expect(formatMoney(0)).toBe('$0.00');
  expect(formatMoney(100)).toBe('$1.00');
  expect(formatMoney(250)).toBe('$2.50');
});

test('formats a local date and returns unusable input unchanged', () => {
  const value = '2026-06-20T09:30';
  expect(formatWhen(value)).toContain('Jun');
  expect(formatWhen(value)).toContain('20');
  expect(formatWhen(value, 'long')).toContain('June');
  expect(formatWhen(value, 'long')).toContain('2026');
  expect(formatWhen('nope')).toBe('nope');
  expect(toLocalInputValue(new Date(2026, 5, 20, 9, 5))).toBe('2026-06-20T09:05');
});

test('builds an ISO time a number of days from now', () => {
  const iso = daysFromNow(3, 15, 45);
  const date = new Date(iso);
  const expected = new Date();
  expected.setDate(expected.getDate() + 3);
  expected.setHours(15, 45, 0, 0);
  expect(date.getTime()).toBe(expected.getTime());
});
