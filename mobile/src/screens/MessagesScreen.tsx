import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage, getApi, type Message } from '../api';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { Letter } from '../components/Letter';
import { Screen } from '../components/Screen';
import { TextField } from '../components/TextField';
import { formatMoney, formatWhen } from '../domain/format';
import {
  STATUS_LABEL,
  canCancel,
  canSendNow,
  filterMessages,
  messageStats,
  type MessageFilter,
} from '../domain/messages';
import type { TabParamList } from '../navigation/types';
import { useSession } from '../state/SessionContext';
import { useToast } from '../state/ToastContext';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = BottomTabScreenProps<TabParamList, 'Letters'>;

type Pending =
  | {kind: 'cancel'; message: Message}
  | {kind: 'send'; message: Message};

const filters: {id: MessageFilter; label: string}[] = [
  {id: 'all', label: 'All'},
  {id: 'upcoming', label: 'Upcoming'},
  {id: 'sent', label: 'Sent'},
  {id: 'paid', label: 'Paid'},
];

export function MessagesScreen({navigation}: Props) {
  const {email, ready, setEmail, clearEmail} = useSession();
  const {showToast} = useToast();
  const [emailInput, setEmailInput] = useState('');
  const [gateError, setGateError] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [pending, setPending] = useState<Pending | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      if (!email) {
        return;
      }
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const data = await getApi().listMessages(email);
        setMessages(data.messages);
      } catch (err) {
        const message = errorMessage(err, 'Failed to load messages');
        if (mode === 'refresh') {
          showToast(message, 'error');
        } else {
          setMessages([]);
          setError(message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [email, showToast],
  );

  useEffect(() => {
    if (!ready || !email) {
      return;
    }
    load('initial').catch(() => undefined);
  }, [ready, email, load]);

  async function submitEmail() {
    const next = emailInput.trim();
    if (!next) {
      setGateError('Enter your email');
      return;
    }
    setGateError('');
    setLoading(true);
    await setEmail(next);
  }

  async function confirmPending() {
    if (!pending || !email) {
      return;
    }
    setActing(true);
    try {
      if (pending.kind === 'cancel') {
        await getApi().cancelMessage(pending.message.id, email);
        showToast('Message cancelled', 'success');
      } else {
        await getApi().sendMessageNow(pending.message.id, email);
        showToast('Message sent', 'success');
      }
      setPending(null);
      await load('refresh');
    } catch (err) {
      showToast(
        errorMessage(
          err,
          pending.kind === 'cancel'
            ? 'Failed to cancel message'
            : 'Failed to send message',
        ),
        'error',
      );
    } finally {
      setActing(false);
    }
  }

  function write() {
    navigation.navigate('Write', {screen: 'ScheduleForm'});
  }

  if (!ready) {
    return (
      <Screen>
        <Text style={type.title}>Your letters</Text>
        <Text style={styles.dek}>Gathering your letters…</Text>
      </Screen>
    );
  }

  if (!email) {
    return (
      <Screen>
        <Text style={type.title}>Your letters</Text>
        <Text style={styles.dek}>
          Enter the email you used when you scheduled a message.
        </Text>
        <View style={styles.gate}>
          <TextField
            label="Email"
            value={emailInput}
            onChangeText={value => {
              setEmailInput(value);
              setGateError('');
            }}
            error={gateError}
            placeholder="maya@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Button label="Show letters" onPress={submitEmail} />
        </View>
      </Screen>
    );
  }

  const visible = filterMessages(messages, filter);
  const stats = messageStats(messages);

  return (
    <Screen
      refresh={
        error
          ? undefined
          : {refreshing, onRefresh: () => load('refresh')}
      }>
      <View style={styles.headerRow}>
        <Text style={type.title}>Your letters</Text>
        <Pressable accessibilityRole="button" onPress={write} style={styles.write}>
          <Text style={styles.writeLabel}>Write</Text>
        </Pressable>
      </View>
      <Text style={styles.account}>{email}</Text>

      {loading ? (
        <Text style={styles.dek}>Gathering your letters…</Text>
      ) : error ? (
        <View style={styles.stack}>
          <Text style={styles.error}>{error}</Text>
          <Button label="Try again" onPress={() => load('initial')} />
        </View>
      ) : (
        <>
          <Text style={styles.stats}>
            {stats.upcoming} upcoming · {stats.sent} sent ·{' '}
            {formatMoney(stats.spentCents)}
          </Text>
          <View style={styles.filters}>
            {filters.map(item => {
              const selected = filter === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityState={{selected}}
                  onPress={() => setFilter(item.id)}
                  style={styles.filter}>
                  <Text style={[styles.filterLabel, selected && styles.filterOn]}>
                    {item.label}
                  </Text>
                  <View style={[styles.filterMark, selected && styles.filterMarkOn]} />
                </Pressable>
              );
            })}
          </View>

          {visible.length === 0 ? (
            <View style={styles.stack}>
              <Text style={type.heading}>
                {filter === 'all' ? 'No letters yet' : 'Nothing in this view'}
              </Text>
              <Text style={type.body}>
                {filter === 'all'
                  ? "You haven't scheduled a message yet."
                  : 'No messages match this filter.'}
              </Text>
              {filter === 'all' ? (
                <Button label="Write a message" onPress={write} />
              ) : null}
            </View>
          ) : (
            <View style={styles.list}>
              {visible.map(item => (
                <MessageRow
                  key={item.id}
                  message={item}
                  onCancel={() => setPending({kind: 'cancel', message: item})}
                  onSend={() => setPending({kind: 'send', message: item})}
                />
              ))}
            </View>
          )}

          <View style={styles.footer}>
            <Button
              label="Refresh"
              variant="text"
              onPress={() => load('refresh')}
            />
            <Button
              label="Use a different email"
              variant="text"
              onPress={() => {
                setFilter('all');
                setMessages([]);
                setEmailInput('');
                clearEmail().catch(() => undefined);
              }}
            />
          </View>
        </>
      )}

      <Dialog
        visible={pending !== null}
        title={
          pending?.kind === 'cancel' ? 'Cancel this message?' : 'Send this now?'
        }
        body={
          pending?.kind === 'cancel'
            ? 'It will not be sent. This cannot be undone.'
            : `${pending?.message.recipientName ?? 'They'} will receive it immediately.`
        }
        confirmLabel={
          acting
            ? 'Working…'
            : pending?.kind === 'cancel'
              ? 'Cancel message'
              : 'Send now'
        }
        dismissLabel={pending?.kind === 'cancel' ? 'Keep it' : 'Not yet'}
        tone={pending?.kind === 'cancel' ? 'danger' : 'default'}
        onConfirm={() => {
          if (!acting) {
            confirmPending().catch(() => undefined);
          }
        }}
        onDismiss={() => {
          if (!acting) {
            setPending(null);
          }
        }}
      />
    </Screen>
  );
}

function MessageRow({
  message,
  onCancel,
  onSend,
}: {
  message: Message;
  onCancel: () => void;
  onSend: () => void;
}) {
  const showSend = canSendNow(message);
  const showCancel = canCancel(message.status);
  return (
    <View style={styles.row}>
      <Text style={type.heading}>
        {message.occasion} for {message.recipientName}
      </Text>
      <Text style={[styles.status, {color: statusColor(message.status)}]}>
        {STATUS_LABEL[message.status]}
      </Text>
      <View style={styles.meta}>
        <Meta label="To" value={message.recipientPhone} />
        <Meta label="Scheduled" value={formatWhen(message.scheduledFor)} />
        {message.sentAt ? (
          <Meta label="Sent" value={formatWhen(message.sentAt)} />
        ) : null}
        <Meta label="Added" value={formatWhen(message.createdAt)} />
      </View>
      {message.generatedMessage ? (
        <Letter>{message.generatedMessage}</Letter>
      ) : (
        <Text style={type.meta}>No message text yet.</Text>
      )}
      {showSend || showCancel ? (
        <View style={styles.actions}>
          {showSend ? (
            <Button label="Send now" variant="text" onPress={onSend} />
          ) : null}
          {showCancel ? (
            <Button label="Cancel" variant="danger" onPress={onCancel} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Meta({label, value}: {label: string; value: string}) {
  return (
    <Text style={styles.metaLine}>
      <Text style={styles.metaLabel}>{label} </Text>
      {value}
    </Text>
  );
}

function statusColor(status: Message['status']): string {
  switch (status) {
    case 'SENT':
      return colors.sage;
    case 'FAILED':
      return colors.danger;
    case 'CANCELLED':
      return colors.inkFaint;
    case 'PENDING':
      return colors.amber;
    default:
      return colors.inkSoft;
  }
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.md,
  },
  write: {
    minHeight: 44,
    justifyContent: 'center',
  },
  writeLabel: {
    ...type.medium,
    color: colors.accent,
  },
  account: {
    ...type.meta,
    color: colors.inkFaint,
    marginTop: space.xs,
  },
  dek: {
    ...type.body,
    marginTop: space.md,
  },
  gate: {
    marginTop: space.xxl,
    gap: space.xl,
  },
  stack: {
    marginTop: space.xxl,
    gap: space.md,
  },
  error: {
    ...type.body,
    color: colors.danger,
  },
  stats: {
    ...type.medium,
    marginTop: space.xl,
  },
  filters: {
    flexDirection: 'row',
    gap: space.lg,
    marginTop: space.lg,
    marginBottom: space.sm,
  },
  filter: {
    minHeight: 44,
    justifyContent: 'center',
  },
  filterLabel: {
    ...type.medium,
    color: colors.inkFaint,
  },
  filterOn: {
    color: colors.ink,
  },
  filterMark: {
    height: 1,
    marginTop: 6,
    backgroundColor: 'transparent',
  },
  filterMarkOn: {
    backgroundColor: colors.accent,
  },
  list: {
    marginTop: space.md,
  },
  row: {
    paddingVertical: space.xl,
    gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  status: {
    ...type.label,
  },
  meta: {
    gap: 2,
    marginBottom: space.sm,
  },
  metaLine: {
    ...type.meta,
  },
  metaLabel: {
    ...type.label,
    color: colors.ink,
  },
  actions: {
    flexDirection: 'row',
    gap: space.xl,
    marginTop: space.sm,
  },
  footer: {
    marginTop: space.xl,
    gap: space.xs,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
});
