import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { occasions } from '../domain/schedule';
import { colors, radius, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

export function OptionField({label, value, onChange, error}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.control, error ? styles.controlError : null]}>
        <Text style={value ? styles.value : styles.placeholder}>
          {value || 'Select an occasion'}
        </Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>Occasion</Text>
            <ScrollView>
              {occasions.map(occasion => {
                const selected = occasion === value;
                return (
                  <Pressable
                    key={occasion}
                    accessibilityRole="button"
                    accessibilityState={{selected}}
                    onPress={() => {
                      onChange(occasion);
                      setOpen(false);
                    }}
                    style={[styles.option, selected && styles.optionSelected]}>
                    <Text
                      style={[
                        styles.optionLabel,
                        selected && styles.optionLabelSelected,
                      ]}>
                      {occasion}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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
  control: {
    minHeight: 48,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.lineStrong,
  },
  controlError: {
    borderBottomColor: colors.danger,
  },
  value: {
    ...type.bodyInk,
  },
  placeholder: {
    ...type.bodyInk,
    color: colors.placeholder,
  },
  error: {
    ...type.meta,
    color: colors.danger,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.xl,
    paddingBottom: space.xxl,
    paddingHorizontal: space.xl,
  },
  sheetTitle: {
    ...type.heading,
    marginBottom: space.md,
  },
  option: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  optionSelected: {
    borderBottomColor: colors.accent,
  },
  optionLabel: {
    ...type.bodyInk,
    color: colors.inkSoft,
  },
  optionLabelSelected: {
    color: colors.ink,
    fontFamily: type.medium.fontFamily,
  },
});
