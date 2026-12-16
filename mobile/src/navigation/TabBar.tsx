import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';
import type { TabParamList } from './types';

const labels: Record<keyof TabParamList, string> = {
  Home: 'Home',
  Write: 'Write',
  Letters: 'Letters',
};

export function TabBar({state, navigation}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, {paddingBottom: Math.max(insets.bottom, space.sm)}]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = labels[route.name as keyof TabParamList] ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{selected: focused}}
            accessibilityLabel={label}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={styles.item}>
            <Text style={[styles.label, focused ? styles.labelOn : styles.labelOff]}>
              {label}
            </Text>
            <View style={[styles.mark, focused && styles.markOn]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    paddingTop: space.sm,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  label: {
    ...type.tab,
  },
  labelOn: {
    color: colors.ink,
  },
  labelOff: {
    color: colors.inkFaint,
  },
  mark: {
    width: 16,
    height: 2,
    backgroundColor: 'transparent',
  },
  markOn: {
    backgroundColor: colors.accent,
  },
});
