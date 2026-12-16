import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { errorMessage, getApi } from '../api';
import { Button } from '../components/Button';
import { DateTimeField } from '../components/DateTimeField';
import { OptionField } from '../components/OptionField';
import { Screen } from '../components/Screen';
import { TextField } from '../components/TextField';
import { minimumScheduleInput } from '../domain/format';
import type { ScheduleErrors, ScheduleForm } from '../domain/schedule';
import { hasErrors, validateScheduleForm } from '../domain/validation';
import type { WriteStackParamList } from '../navigation/types';
import { useDraft } from '../state/DraftContext';
import { useSession } from '../state/SessionContext';
import { useToast } from '../state/ToastContext';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = NativeStackScreenProps<WriteStackParamList, 'ScheduleForm'>;

export function ScheduleFormScreen({navigation}: Props) {
  const {draft, setDraft} = useDraft();
  const {setEmail} = useSession();
  const {showToast} = useToast();
  const [form, setForm] = useState<ScheduleForm>(draft.form);
  const [errors, setErrors] = useState<ScheduleErrors>({});

  useEffect(() => {
    setForm(draft.form);
    setErrors({});
  }, [draft]);
  const [submitting, setSubmitting] = useState(false);
  const minimum = useMemo(() => minimumScheduleInput(), []);

  function update<K extends keyof ScheduleForm>(key: K, value: ScheduleForm[K]) {
    setForm(current => ({...current, [key]: value}));
    setErrors(current => {
      if (!current[key]) {
        return current;
      }
      const next = {...current};
      delete next[key];
      return next;
    });
  }

  async function generate() {
    const nextErrors = validateScheduleForm(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await getApi().generateMessage(form);
      setDraft({form, generatedMessage: result.message});
      await setEmail(form.senderEmail);
      navigation.navigate('SchedulePreview');
    } catch (error) {
      showToast(
        errorMessage(error, 'Failed to generate message. Please try again.'),
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.kicker}>Step 1 of 2</Text>
      <Text style={styles.title}>Write a message</Text>
      <Text style={styles.dek}>
        Tell us who it’s for. You’ll read the message before anything is
        charged.
      </Text>

      <View style={styles.form}>
        <TextField
          label="Your name"
          value={form.senderName}
          onChangeText={value => update('senderName', value)}
          error={errors.senderName}
          placeholder="Maya Ellison"
          autoCapitalize="words"
          autoComplete="name"
        />
        <TextField
          label="Your email"
          value={form.senderEmail}
          onChangeText={value => update('senderEmail', value)}
          error={errors.senderEmail}
          placeholder="maya@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <TextField
          label="Recipient’s name"
          value={form.recipientName}
          onChangeText={value => update('recipientName', value)}
          error={errors.recipientName}
          placeholder="Elena Voss"
          autoCapitalize="words"
          autoComplete="name"
        />
        <TextField
          label="Recipient’s phone"
          value={form.recipientPhone}
          onChangeText={value => update('recipientPhone', value)}
          error={errors.recipientPhone}
          placeholder="+1 (415) 555-0148"
          keyboardType="phone-pad"
          autoComplete="tel"
        />
        <OptionField
          label="Occasion"
          value={form.occasion}
          onChange={value => update('occasion', value)}
          error={errors.occasion}
        />
        <DateTimeField
          label="Send date and time"
          value={form.scheduledFor}
          onChange={value => update('scheduledFor', value)}
          error={errors.scheduledFor}
          minimum={minimum}
        />
        <TextField
          label="Personal note"
          value={form.personalNote}
          onChangeText={value => update('personalNote', value)}
          placeholder="A detail only you would know"
          hint="Optional. It is woven into the message."
          multiline
        />
        <Button
          label={submitting ? 'Writing…' : 'Preview the message'}
          onPress={generate}
          loading={submitting}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kicker: {
    ...type.label,
    color: colors.inkFaint,
  },
  title: {
    ...type.title,
    marginTop: space.sm,
  },
  dek: {
    ...type.body,
    marginTop: space.md,
  },
  form: {
    marginTop: space.xxl,
    gap: space.xl,
  },
});
