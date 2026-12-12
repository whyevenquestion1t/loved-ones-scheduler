import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  formatWhen,
  parseScheduleInput,
  toLocalInputValue,
} from '../domain/format';
import { colors, radius, space } from '../theme/tokens';
import { type } from '../theme/type';
import type { DateTimeFieldProps } from './dateFieldShared';

export function DateTimeField({
  label,
  value,
  onChange,
  error,
  minimum,
}: DateTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const [androidMode, setAndroidMode] = useState<'date' | 'time'>('date');
  const current = parseScheduleInput(value) ?? new Date();
  const minimumDate = parseScheduleInput(minimum) ?? undefined;

  function commit(date: Date) {
    onChange(toLocalInputValue(date));
  }

  function onPickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') {
      if (event.type === 'dismissed' || !selected) {
        setOpen(false);
        setAndroidMode('date');
        return;
      }
      if (androidMode === 'date') {
        const next = new Date(current);
        next.setFullYear(
          selected.getFullYear(),
          selected.getMonth(),
          selected.getDate(),
        );
        commit(next);
        setAndroidMode('time');
        return;
      }
      const next = new Date(current);
      next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
      commit(next);
      setOpen(false);
      setAndroidMode('date');
      return;
    }

    if (selected) {
      commit(selected);
    }
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.control, error ? styles.controlError : null]}>
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? formatWhen(value, 'long') : 'Choose a date and time'}
        </Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {open && Platform.OS === 'android' ? (
        <DateTimePicker
          value={current}
          mode={androidMode}
          minimumDate={androidMode === 'date' ? minimumDate : undefined}
          onChange={onPickerChange}
        />
      ) : null}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.sheet} onPress={() => undefined}>
              <DateTimePicker
                value={current}
                mode="datetime"
                display="spinner"
                minimumDate={minimumDate}
                onChange={onPickerChange}
                themeVariant="light"
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpen(false)}
                style={styles.done}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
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
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
    paddingHorizontal: space.lg,
  },
  done: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.sm,
  },
  doneLabel: {
    ...type.medium,
    color: colors.accent,
  },
});
