import {resolveHostedPreview, sanitizeHttpOrigin} from '../src/preview/hostedConfig';

test('sanitizeHttpOrigin keeps http origins and drops credentials and other schemes', () => {
  expect(sanitizeHttpOrigin(' https://pr-4.preview.example.com/api ')).toBe(
    'https://pr-4.preview.example.com',
  );
  expect(sanitizeHttpOrigin('http://localhost:3000')).toBe(
    'http://localhost:3000',
  );
  expect(sanitizeHttpOrigin('javascript:alert(1)')).toBeNull();
  expect(sanitizeHttpOrigin('https://user:pass@example.com')).toBeNull();
  expect(sanitizeHttpOrigin('')).toBeNull();
  expect(sanitizeHttpOrigin(null)).toBeNull();
});

test('the dev preview stays in memory unless a local API is requested', () => {
  expect(
    resolveHostedPreview({
      querySource: null,
      localApiOrigin: null,
      dev: true,
    }),
  ).toEqual({apiBaseUrl: 'http://localhost:5173', dataSource: 'preview'});

  expect(
    resolveHostedPreview({
      querySource: 'api',
      localApiOrigin: 'http://127.0.0.1:5173',
      dev: true,
    }),
  ).toEqual({apiBaseUrl: 'http://127.0.0.1:5173', dataSource: 'api'});
});

test('runtime configuration overrides the build and a query cannot retarget it', () => {
  expect(
    resolveHostedPreview({
      runtimeApiBaseUrl: 'https://pr-4-api.preview.example.com/health',
      buildApiBaseUrl: 'https://baked.example.com',
      runtimeDataSource: 'api',
      querySource: 'preview',
      dev: false,
    }),
  ).toEqual({
    apiBaseUrl: 'https://pr-4-api.preview.example.com',
    dataSource: 'preview',
  });

  expect(
    resolveHostedPreview({
      buildApiBaseUrl: 'https://pr-4.preview.example.com',
      buildDataSource: 'api',
      dev: false,
    }),
  ).toEqual({
    apiBaseUrl: 'https://pr-4.preview.example.com',
    dataSource: 'api',
  });

  expect(
    resolveHostedPreview({
      querySource: 'api',
      dev: false,
    }),
  ).toEqual({apiBaseUrl: 'http://localhost:5173', dataSource: 'preview'});
});
