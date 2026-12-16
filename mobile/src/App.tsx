import {
  NavigationContainer,
  DefaultTheme,
  type Theme,
} from '@react-navigation/native';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  SafeAreaProvider,
  type Metrics,
} from 'react-native-safe-area-context';
import { linking } from './navigation/linking';
import { RootNavigator } from './navigation/RootNavigator';
import { DraftProvider } from './state/DraftContext';
import { SessionProvider } from './state/SessionContext';
import { ToastProvider } from './state/ToastContext';
import { colors } from './theme/tokens';

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.paper,
    card: colors.paper,
    text: colors.ink,
    border: colors.line,
    primary: colors.accent,
    notification: colors.accent,
  },
};

type Props = {
  initialMetrics?: Metrics;
};

export default function App({initialMetrics}: Props) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialMetrics}>
        <StatusBar barStyle="dark-content" />
        <ToastProvider>
          <SessionProvider>
            <DraftProvider>
              <NavigationContainer theme={navigationTheme} linking={linking}>
                <RootNavigator />
              </NavigationContainer>
            </DraftProvider>
          </SessionProvider>
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.paper,
  },
});
