type LinkingModule = typeof import('../src/navigation/linking');

function loadLinking(origin?: string): LinkingModule {
  let loaded: LinkingModule | undefined;
  jest.isolateModules(() => {
    const host = globalThis as {location?: {origin: string}};
    if (origin === undefined) {
      delete host.location;
    } else {
      host.location = {origin};
    }
    loaded = require('../src/navigation/linking') as LinkingModule;
  });
  if (!loaded) {
    throw new Error('linking module did not load');
  }
  return loaded;
}

afterEach(() => {
  delete (globalThis as {location?: unknown}).location;
});

test('web paths match the preview routes', () => {
  const {linking} = loadLinking();
  expect(linking.prefixes).toEqual(['lovedones://']);
  expect(linking.config).toEqual({
    screens: {
      Success: 'success',
      Main: {
        screens: {
          Home: '',
          Write: {
            path: 'schedule',
            screens: {
              ScheduleForm: '',
              SchedulePreview: 'preview',
            },
          },
          Letters: 'dashboard',
        },
      },
    },
  });
});

test('a browser origin is accepted beside the app scheme', () => {
  const {linking} = loadLinking('http://127.0.0.1:4173');
  expect(linking.prefixes).toEqual(['http://127.0.0.1:4173', 'lovedones://']);
});

test('a null origin does not become a prefix', () => {
  const {linking} = loadLinking('null');
  expect(linking.prefixes).toEqual(['lovedones://']);
});
