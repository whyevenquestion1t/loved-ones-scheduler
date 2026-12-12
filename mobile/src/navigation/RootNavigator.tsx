import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/HomeScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { ScheduleFormScreen } from '../screens/ScheduleFormScreen';
import { SchedulePreviewScreen } from '../screens/SchedulePreviewScreen';
import { SuccessScreen } from '../screens/SuccessScreen';
import { colors } from '../theme/tokens';
import { TabBar } from './TabBar';
import type { RootParamList, TabParamList, WriteStackParamList } from './types';

function renderTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} />;
}

const Root = createNativeStackNavigator<RootParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();
const Write = createNativeStackNavigator<WriteStackParamList>();

const stackOptions = {
  headerShown: false,
  contentStyle: {backgroundColor: colors.paper},
} as const;

function WriteStack() {
  return (
    <Write.Navigator screenOptions={stackOptions}>
      <Write.Screen name="ScheduleForm" component={ScheduleFormScreen} />
      <Write.Screen name="SchedulePreview" component={SchedulePreviewScreen} />
    </Write.Navigator>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        sceneStyle: {backgroundColor: colors.paper},
      }}
      tabBar={renderTabBar}>
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Write" component={WriteStack} />
      <Tabs.Screen name="Letters" component={MessagesScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  return (
    <Root.Navigator screenOptions={stackOptions}>
      <Root.Screen name="Main" component={MainTabs} />
      <Root.Screen name="Success" component={SuccessScreen} />
    </Root.Navigator>
  );
}
