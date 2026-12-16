import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radius } from '../theme/tokens';
import { type } from '../theme/type';

type Variant = 'primary' | 'secondary' | 'text' | 'danger' | 'dangerSolid';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
}: Props) {
  const quiet = variant === 'text' || variant === 'danger';
  const onFilled =
    variant === 'primary' || variant === 'dangerSolid';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: disabled || loading, busy: loading}}
      disabled={disabled || loading}
      onPress={onPress}
      style={({pressed}) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'dangerSolid' && styles.dangerSolid,
        variant === 'secondary' && styles.secondary,
        quiet && styles.quiet,
        (disabled || loading) && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={onFilled ? colors.onAccent : colors.accent} />
      ) : (
        <Text
          style={[
            type.button,
            onFilled && styles.primaryLabel,
            variant === 'secondary' && styles.secondaryLabel,
            variant === 'text' && styles.textLabel,
            variant === 'danger' && styles.dangerLabel,
          ]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: colors.accent,
  },
  dangerSolid: {
    backgroundColor: colors.danger,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  quiet: {
    minHeight: 44,
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
    borderRadius: 0,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.72,
  },
  primaryLabel: {
    color: colors.onAccent,
  },
  secondaryLabel: {
    color: colors.ink,
  },
  textLabel: {
    color: colors.sage,
  },
  dangerLabel: {
    color: colors.danger,
  },
});
