import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space } from '../theme/tokens';
import { type } from '../theme/type';
import { Button } from './Button';

type Props = {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  dismissLabel: string;
  tone?: 'default' | 'danger';
  onConfirm: () => void;
  onDismiss: () => void;
};

export function Dialog({
  visible,
  title,
  body,
  confirmLabel,
  dismissLabel,
  tone = 'default',
  onConfirm,
  onDismiss,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}>
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        <Pressable
          testID="confirm-dialog"
          style={styles.card}
          onPress={() => undefined}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          <View style={styles.actions}>
            <Button label={dismissLabel} variant="secondary" onPress={onDismiss} />
            <Button
              label={confirmLabel}
              variant={tone === 'danger' ? 'dangerSolid' : 'primary'}
              onPress={onConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.xl,
    gap: space.md,
  },
  title: {
    ...type.heading,
  },
  body: {
    ...type.body,
  },
  actions: {
    marginTop: space.sm,
    gap: space.sm,
  },
});
