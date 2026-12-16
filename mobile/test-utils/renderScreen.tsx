import {render} from '@testing-library/react-native';
import type {ReactElement, ReactNode} from 'react';
import {SafeAreaProvider, type Metrics} from 'react-native-safe-area-context';
import {resetPreviewApi} from '../src/api/preview';
import {configureApp, resetConfig, type AppConfig} from '../src/config';
import {DraftProvider} from '../src/state/DraftContext';
import {SessionProvider} from '../src/state/SessionContext';
import {ToastProvider} from '../src/state/ToastContext';

const metrics: Metrics = {
  insets: {top: 47, left: 0, right: 0, bottom: 34},
  frame: {x: 0, y: 0, width: 390, height: 844},
};

type Options = Partial<AppConfig> & {
  preservePreview?: boolean;
};

export function renderScreen(ui: ReactElement, options: Options = {}) {
  const {preservePreview, ...config} = options;
  resetConfig();
  configureApp({
    dataSource: 'preview',
    latencyMs: 0,
    messagesError: null,
    initialEmail: null,
    initialDraft: null,
    ...config,
  });
  if (!preservePreview) {
    resetPreviewApi();
  }
  const Wrapper = ({children}: {children: ReactNode}) => (
    <SafeAreaProvider initialMetrics={metrics}>
      <ToastProvider>
        <SessionProvider>
          <DraftProvider>{children}</DraftProvider>
        </SessionProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
  return render(ui, {wrapper: Wrapper});
}
