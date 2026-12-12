import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  autoComplete?: 'email' | 'name' | 'tel' | 'off';
};

export function TextField({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  hint,
  multiline = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete = 'off',
}: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={keyboardType !== 'email-address'}
        autoComplete={autoComplete}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          multiline && styles.multiline,
          error ? styles.inputError : null,
        ]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.ink,
  },
  input: {
    ...type.bodyInk,
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
    color: colors.ink,
  },
  multiline: {
    minHeight: 96,
    lineHeight: 24,
  },
  inputError: {
    borderBottomColor: colors.danger,
  },
  error: {
    ...type.meta,
    color: colors.danger,
  },
  hint: {
    ...type.meta,
    color: colors.inkFaint,
  },
});
