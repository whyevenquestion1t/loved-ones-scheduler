import type { NavigatorScreenParams } from '@react-navigation/native';

export type WriteStackParamList = {
  ScheduleForm: undefined;
  SchedulePreview: undefined;
};

export type TabParamList = {
  Home: undefined;
  Write: NavigatorScreenParams<WriteStackParamList> | undefined;
  Letters: undefined;
};

export type RootParamList = {
  Main: NavigatorScreenParams<TabParamList> | undefined;
  Success: {sessionId?: string} | undefined;
};
