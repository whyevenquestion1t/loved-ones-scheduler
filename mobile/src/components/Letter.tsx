import { StyleSheet, Text, View } from 'react-native';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = {
  children: string;
};

export function Letter({children}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.mark} accessible={false}>
        “
      </Text>
      <Text selectable style={styles.text}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderLeftWidth: 2,
    borderLeftColor: colors.accent,
    paddingTop: space.md,
    paddingBottom: space.lg,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  mark: {
    ...type.heading,
    color: colors.accent,
    lineHeight: 22,
  },
  text: {
    ...type.serif,
  },
});
