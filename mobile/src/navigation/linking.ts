import type { LinkingOptions } from '@react-navigation/native';
import type { RootParamList } from './types';

function prefixes(): string[] {
  const origin = (globalThis as {location?: {origin?: string}}).location
    ?.origin;
  if (origin && origin !== 'null') {
    return [origin, 'lovedones://'];
  }
  return ['lovedones://'];
}

export const linking: LinkingOptions<RootParamList> = {
  prefixes: prefixes(),
  config: {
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
  },
};
