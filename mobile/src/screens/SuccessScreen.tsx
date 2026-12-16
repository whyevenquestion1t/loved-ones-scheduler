import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { getApi, type PaymentSuccessDetails } from '../api';
import { Button } from '../components/Button';
import { Letter } from '../components/Letter';
import { Screen } from '../components/Screen';
import { formatWhen } from '../domain/format';
import type { RootParamList } from '../navigation/types';
import { useDraft } from '../state/DraftContext';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = NativeStackScreenProps<RootParamList, 'Success'>;

function readSessionFromLocation(): string | null {
  const search = (globalThis as {location?: {search?: string}}).location?.search;
  if (!search) {
    return null;
  }
  return new URLSearchParams(search).get('session_id');
}

export function SuccessScreen({navigation, route}: Props) {
  const {resetDraft} = useDraft();
  const sessionId = route.params?.sessionId ?? readSessionFromLocation();
  const [details, setDetails] = useState<PaymentSuccessDetails | null>(null);
  const [loading, setLoading] = useState(Boolean(sessionId));

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    let cancelled = false;
    getApi()
      .getPaymentSuccess(sessionId)
      .then(next => {
        if (!cancelled) {
          setDetails(next);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetails(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  function writeAnother() {
    resetDraft();
    navigation.navigate('Main', {
      screen: 'Write',
      params: {screen: 'ScheduleForm'},
    });
  }

  return (
    <Screen bottomInset>
      <Text style={styles.kicker}>Scheduled</Text>
      <Text style={styles.title}>It’s set.</Text>
      <Text style={styles.dek}>
        Your message has been scheduled and will be delivered at the time you
        chose.
      </Text>

      {loading ? (
        <Text style={styles.loading}>Confirming your payment…</Text>
      ) : details ? (
        <View style={styles.details}>
          <Fact label="Recipient" value={details.recipientName} />
          <Fact label="Occasion" value={details.occasion} />
          <Fact
            label="Scheduled for"
            value={formatWhen(details.scheduledFor, 'long')}
          />
          <Letter>{details.generatedMessage}</Letter>
          <View style={styles.next}>
            <Text style={type.medium}>What happens next</Text>
            <Text style={type.body}>
              The message is in the schedule. We send it by text at that time,
              and you’ll get an email when it has been delivered.
            </Text>
          </View>
          <Text style={styles.receipt}>
            A receipt is on its way to your email. Your card was charged $1.00.
          </Text>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button label="Write another" onPress={writeAnother} />
        <Button
          label="Back home"
          variant="secondary"
          onPress={() => navigation.navigate('Main', {screen: 'Home'})}
        />
      </View>

      <View style={styles.support}>
        <Text style={styles.supportCopy}>
          Need to change something after it’s scheduled?
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL('mailto:support@loved-ones.app')}>
          <Text style={styles.supportLink}>support@loved-ones.app</Text>
        </Pressable>
      </View>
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
  kicker: {
    ...type.label,
    color: colors.sage,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  title: {
    ...type.title,
    marginTop: space.sm,
  },
  dek: {
    ...type.body,
    marginTop: space.md,
  },
  loading: {
    ...type.body,
    marginTop: space.xxl,
  },
  details: {
    marginTop: space.xxl,
    gap: space.lg,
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
  next: {
    gap: space.sm,
  },
  receipt: {
    ...type.meta,
    color: colors.inkSoft,
  },
  actions: {
    marginTop: space.xxl,
    gap: space.sm,
  },
  support: {
    marginTop: space.xxl,
    gap: space.xs,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  supportCopy: {
    ...type.meta,
  },
  supportLink: {
    ...type.medium,
    color: colors.accent,
  },
});
