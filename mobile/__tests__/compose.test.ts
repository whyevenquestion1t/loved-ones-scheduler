import {composePreviewMessage} from '../src/domain/compose';

const fragments: Record<string, string> = {
  Birthday: 'happy birthday',
  Anniversary: 'choosing each other',
  "Valentine's Day": 'favorite person to love',
  Christmas: 'merry Christmas',
  'New Year': 'happy new year',
  Graduation: 'That work was yours',
  "Mother's Day": "happy Mother's Day",
  "Father's Day": "happy Father's Day",
  'Get Well Soon': "I'm thinking of you",
  Congratulations: "I'm proud of you",
  'Thank You': 'thank you',
  Housewarming: 'a few words from me',
};

test('writes a lead for every occasion and weaves in a cleaned note', () => {
  for (const [occasion, fragment] of Object.entries(fragments)) {
    const message = composePreviewMessage({
      recipientName: '  Elena   Voss ',
      occasion,
      personalNote: '  the   garden ',
    });
    expect(message.startsWith('Elena Voss,')).toBe(true);
    expect(message).toContain(fragment);
    expect(message.endsWith('the garden')).toBe(true);
  }
});

test('leaves the note off when it is blank and caps a long message', () => {
  expect(
    composePreviewMessage({recipientName: 'Elena', occasion: 'Birthday'}),
  ).toBe(
    'Elena, happy birthday. I hope the day feels like yours, unhurried and warm.',
  );

  const message = composePreviewMessage({
    recipientName: 'Elena',
    occasion: 'Birthday',
    personalNote: 'word '.repeat(80),
  });
  expect(message.endsWith('…')).toBe(true);
  expect(message.length).toBeLessThanOrEqual(320);
});
