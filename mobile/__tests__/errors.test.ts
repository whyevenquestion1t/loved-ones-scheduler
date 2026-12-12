import {ApiError, errorMessage, isRecord} from '../src/api/errors';

test('ApiError keeps the status and errorMessage prefers a real message', () => {
  const error = new ApiError('User not found', 404);
  expect(error).toBeInstanceOf(Error);
  expect(error.name).toBe('ApiError');
  expect(error.status).toBe(404);
  expect(errorMessage(error, 'fallback')).toBe('User not found');
  expect(errorMessage(new Error(''), 'fallback')).toBe('fallback');
  expect(errorMessage('nope', 'fallback')).toBe('fallback');
  expect(errorMessage(null, 'fallback')).toBe('fallback');
});

test('isRecord accepts objects and rejects null', () => {
  expect(isRecord({error: 'nope'})).toBe(true);
  expect(isRecord([])).toBe(true);
  expect(isRecord(null)).toBe(false);
  expect(isRecord('nope')).toBe(false);
});
