/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry, Platform } from 'react-native';
import App from './src/App';
import { name as appName } from './app.json';
import { configureApp, getConfig } from './src/config';

// The Android emulator reaches the host machine at 10.0.2.2, not localhost.
if (
  Platform.OS === 'android' &&
  getConfig().apiBaseUrl === 'http://localhost:5173'
) {
  configureApp({apiBaseUrl: 'http://10.0.2.2:5173'});
}

AppRegistry.registerComponent(appName, () => App);
