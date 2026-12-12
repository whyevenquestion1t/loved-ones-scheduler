import {getApi} from '../src/api';
import {liveApi} from '../src/api/live';
import {getPreviewApi} from '../src/api/preview';
import {
  configureApp,
  currentWebOrigin,
  getConfig,
  resetConfig,
} from '../src/config';

afterEach(() => {
  resetConfig();
  delete (globalThis as {location?: unknown}).location;
});

test('configureApp merges and resetConfig restores the defaults', () => {
  configureApp({apiBaseUrl: 'http://127.0.0.1:9999', dataSource: 'preview'});
  configureApp({latencyMs: 25});
  expect(getConfig()).toMatchObject({
    apiBaseUrl: 'http://127.0.0.1:9999',
    dataSource: 'preview',
    latencyMs: 25,
    messagesError: null,
  });
  resetConfig();
  expect(getConfig().dataSource).toBe('api');
  expect(getConfig().apiBaseUrl).toBe('http://localhost:5173');
});

test('getApi follows the configured data source', () => {
  configureApp({dataSource: 'preview'});
  expect(getApi()).toBe(getPreviewApi());
  configureApp({dataSource: 'api'});
  expect(getApi()).toBe(liveApi);
});

test('currentWebOrigin reads a real browser origin only', () => {
  const host = globalThis as {location?: {origin?: string}};
  expect(currentWebOrigin()).toBeUndefined();
  host.location = {origin: 'http://127.0.0.1:4173'};
  expect(currentWebOrigin()).toBe('http://127.0.0.1:4173');
  host.location = {origin: 'null'};
  expect(currentWebOrigin()).toBeUndefined();
  host.location = {};
  expect(currentWebOrigin()).toBeUndefined();
});
