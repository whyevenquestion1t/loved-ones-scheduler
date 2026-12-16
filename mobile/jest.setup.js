/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  const storage = {
    getItem: jest.fn(async key => (store.has(key) ? store.get(key) : null)),
    setItem: jest.fn(async (key, value) => {
      store.set(key, String(value));
    }),
    removeItem: jest.fn(async key => {
      store.delete(key);
    }),
    clear: jest.fn(async () => {
      store.clear();
    }),
    getAllKeys: jest.fn(async () => Array.from(store.keys())),
  };
  return {__esModule: true, default: storage};
});

jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  const {View} = require('react-native');
  function DateTimePicker(props) {
    return React.createElement(View, {...props, testID: 'date-time-picker'});
  }
  return {__esModule: true, default: DateTimePicker};
});

const {resetConfig} = require('./src/config');
const {resetPreviewApi} = require('./src/api/preview');

function asyncStorage() {
  const loaded = require('@react-native-async-storage/async-storage');
  return loaded.default || loaded;
}

beforeEach(async () => {
  resetConfig();
  resetPreviewApi();
  const storage = asyncStorage();
  await storage.clear();
  storage.getItem.mockClear();
  storage.setItem.mockClear();
  storage.removeItem.mockClear();
});
