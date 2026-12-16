import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage, getApi } from '../api';
import { isCheckoutUrl } from '../api/allowlist';
import { Button } from '../components/Button';
import { Letter } from '../components/Letter';
import { Screen } from '../components/Screen';
import { currentWebOrigin, getConfig } from '../config';
import { formatWhen } from '../domain/format';
import type { RootParamList, WriteStackParamList } from '../navigation/types';
import { useDraft } from '../state/DraftContext';
import { useToast } from '../state/ToastContext';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = NativeStackScreenProps<WriteStackParamList, 'SchedulePreview'>;

export function SchedulePreviewScreen({navigation}: Props) {
  const {draft, resetDraft} = useDraft();
  const {showToast} = useToast();
  const [submitting, setSubmitting] = useState(false);
  const {form, generatedMessage} = draft;

  async function pay() {
    if (!generatedMessage) {
      return;
    }
    setSubmitting(true);
    try {
      const returnOrigin =
        getConfig().webOrigin ??
        (Platform.OS === 'web' ? currentWebOrigin() : undefined);
      const {sessionUrl} = await getApi().createPayment({
        ...form,
        generatedMessage,
        returnOrigin,
      });
      if (sessionUrl.startsWith('preview:')) {
        const sessionId =
          new URL(sessionUrl).searchParams.get('session_id') ?? undefined;
        resetDraft();
        navigation
          .getParent()
          ?.getParent<NativeStackNavigationProp<RootParamList>>()
          ?.navigate('Success', {sessionId});
        return;
      }
      if (!isCheckoutUrl(sessionUrl)) {
        showToast('Could not open the payment page.', 'error');
        return;
      }
      await Linking.openURL(sessionUrl);
    } catch (error) {
      showToast(
        errorMessage(error, 'Failed to process payment. Please try again.'),
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!generatedMessage) {
    return (
      <Screen bottomInset>
        <Text style={type.title}>Nothing to read yet</Text>
        <Text style={styles.dek}>
          Write the details first, then come back to the message.
        </Text>
        <Button
          label="Write a message"
          onPress={() => navigation.navigate('ScheduleForm')}
        />
      </Screen>
    );
  }

  return (
    <Screen bottomInset>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('ScheduleForm')}
        style={styles.back}>
        <Text style={styles.backLabel}>Edit details</Text>
      </Pressable>
      <Text style={styles.kicker}>Step 2 of 2</Text>
      <Text style={styles.title}>Read it back</Text>
      <Text style={styles.dek}>
        This is the text that will be sent. One dollar is charged when you
        schedule it.
      </Text>

      <View style={styles.facts}>
        <Fact label="To" value={form.recipientName} />
        <Fact label="Phone" value={form.recipientPhone} />
        <Fact label="Occasion" value={form.occasion} />
        <Fact label="Send" value={formatWhen(form.scheduledFor, 'long')} />
      </View>

      <Letter>{generatedMessage}</Letter>

      <Text style={styles.price}>$1.00, charged when you confirm.</Text>
      <Button
        label={submitting ? 'Opening checkout…' : 'Pay $1 and schedule'}
        onPress={pay}
        loading={submitting}
        disabled={submitting}
      />
    </Screen>
  );
}

function Fact({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  backLabel: {
    ...type.medium,
    color: colors.accent,
  },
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
    marginBottom: space.xl,
  },
  facts: {
    gap: space.md,
    marginBottom: space.xl,
  },
  fact: {
    gap: 2,
  },
  factLabel: {
    ...type.label,
    color: colors.inkFaint,
  },
  factValue: {
    ...type.bodyInk,
  },
  price: {
    ...type.meta,
    color: colors.inkSoft,
    marginTop: space.lg,
    marginBottom: space.lg,
  },
});
