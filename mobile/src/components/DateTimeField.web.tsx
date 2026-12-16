import { createElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, space } from '../theme/tokens';
import { fonts, type } from '../theme/type';
import type { DateTimeFieldProps } from './dateFieldShared';

export function DateTimeField({
  label,
  value,
  onChange,
  error,
  minimum,
}: DateTimeFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {createElement('input', {
        type: 'datetime-local',
        value,
        min: minimum,
        'aria-label': label,
        onChange: (event: Event) => {
          const target = event.currentTarget as HTMLInputElement;
          onChange(target.value);
        },
        style: {
          width: '100%',
          boxSizing: 'border-box',
          border: 'none',
          borderBottom: `1px solid ${error ? colors.danger : colors.lineStrong}`,
          background: 'transparent',
          padding: '12px 0',
          fontFamily: fonts.body,
          fontSize: 16,
          lineHeight: '24px',
          color: value ? colors.ink : colors.placeholder,
          outline: 'none',
          borderRadius: 0,
        },
      })}
      {error ? <Text style={styles.error}>{error}</Text> : null}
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
  error: {
    ...type.meta,
    color: colors.danger,
  },
});
