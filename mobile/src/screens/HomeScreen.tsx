import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import type { TabParamList } from '../navigation/types';
import { colors, space } from '../theme/tokens';
import { type } from '../theme/type';

type Props = BottomTabScreenProps<TabParamList, 'Home'>;

const ideas = [
  {
    title: 'Written for them',
    body: 'A short message composed for the occasion, with the detail you add woven in.',
  },
  {
    title: 'On the day you choose',
    body: 'Schedule it months or years ahead. It goes by text at that time, not when you remember.',
  },
  {
    title: 'One dollar',
    body: 'No subscription and no account fee. You pay for the message you send.',
  },
  {
    title: 'Yours to manage',
    body: 'See what is scheduled, send one early, or cancel it before it goes out.',
  },
];

const steps = [
  {
    title: 'Tell us who it’s for',
    body: 'The person, the occasion, and when the message should arrive.',
  },
  {
    title: 'Read it before you pay',
    body: 'You see the message first. Nothing is sent until you schedule it.',
  },
  {
    title: 'We deliver it',
    body: 'A text goes out at the time you chose. You get an email when it has.',
  },
];

const notes = [
  {
    quote:
      'I never forgot my mom’s birthday again! The AI message was so personal and touching.',
    name: 'Sarah M.',
  },
  {
    quote:
      'Perfect for busy people like me. Set it and forget it — the messages are always on time!',
    name: 'Mike R.',
  },
  {
    quote:
      'The AI writes better anniversary messages than I do. My wife was so surprised and happy!',
    name: 'David L.',
  },
];

export function HomeScreen({navigation}: Props) {
  function write() {
    navigation.navigate('Write', {screen: 'ScheduleForm'});
  }

  return (
    <Screen>
      <Text style={type.wordmark}>Loved Ones</Text>
      <Text style={styles.display}>Never miss a special moment.</Text>
      <Text style={styles.dek}>
        A short message, written for someone you love, and sent by text when
        you choose. One dollar. No subscription.
      </Text>
      <Button label="Write a message" onPress={write} />

      <View style={styles.section}>
        {ideas.map(idea => (
          <View key={idea.title} style={styles.block}>
            <Text style={type.heading}>{idea.title}</Text>
            <Text style={type.body}>{idea.body}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.kicker}>How it works</Text>
        {steps.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <Text style={styles.stepIndex}>{index + 1}</Text>
            <View style={styles.stepCopy}>
              <Text style={type.medium}>{step.title}</Text>
              <Text style={type.body}>{step.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.kicker}>From people who use it</Text>
        {notes.map(note => (
          <View key={note.name} style={styles.note}>
            <Text style={type.serif}>{note.quote}</Text>
            <Text style={styles.noteName}>{note.name}</Text>
          </View>
        ))}
      </View>

      <View style={styles.close}>
        <Text style={type.title}>Ready when you are.</Text>
        <Text style={type.body}>
          One dollar a message. Schedule the next one before the date sneaks up.
        </Text>
        <Button label="Begin" onPress={write} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  display: {
    ...type.display,
    marginTop: space.xxl,
  },
  dek: {
    ...type.body,
    marginTop: space.lg,
    marginBottom: space.xl,
  },
  section: {
    marginTop: space.xxxl,
    gap: space.xl,
  },
  block: {
    gap: space.sm,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  kicker: {
    ...type.label,
    color: colors.inkFaint,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  step: {
    flexDirection: 'row',
    gap: space.lg,
  },
  stepIndex: {
    ...type.heading,
    color: colors.accent,
    width: 24,
  },
  stepCopy: {
    flex: 1,
    gap: space.xs,
  },
  note: {
    gap: space.sm,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  noteName: {
    ...type.label,
    color: colors.ink,
  },
  close: {
    marginTop: space.xxxl,
    gap: space.lg,
    paddingTop: space.xl,
    borderTopWidth: 1,
    borderTopColor: colors.lineStrong,
  },
});
