type ComposeInput = {
  recipientName: string;
  occasion: string;
  personalNote?: string;
};

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function leadFor(occasion: string, recipient: string): string {
  switch (occasion) {
    case 'Birthday':
      return `${recipient}, happy birthday. I hope the day feels like yours, unhurried and warm.`;
    case 'Anniversary':
      return `${recipient}, another year of choosing each other. I'm glad it's you.`;
    case "Valentine's Day":
      return `${recipient}, you are my favorite person to love, on this day and the ordinary ones.`;
    case 'Christmas':
      return `${recipient}, merry Christmas. I'm grateful you are in my life.`;
    case 'New Year':
      return `${recipient}, happy new year. I hope it brings you something gentle and good.`;
    case 'Graduation':
      return `${recipient}, congratulations. That work was yours, and it shows.`;
    case "Mother's Day":
      return `${recipient}, happy Mother's Day. Thank you for the care that doesn't announce itself.`;
    case "Father's Day":
      return `${recipient}, happy Father's Day. I notice what you do, even when I don't say it enough.`;
    case 'Get Well Soon':
      return `${recipient}, I'm thinking of you. Rest. I'll be here when you're ready.`;
    case 'Congratulations':
      return `${recipient}, congratulations. This is yours, and I'm proud of you.`;
    case 'Thank You':
      return `${recipient}, thank you. It mattered more than a quick note usually can say.`;
    default:
      return `${recipient}, I wanted you to have a few words from me today.`;
  }
}

export function composePreviewMessage(input: ComposeInput): string {
  const recipient = clean(input.recipientName);
  const note = input.personalNote ? clean(input.personalNote) : '';
  const lead = leadFor(input.occasion, recipient);
  const message = note ? `${lead} ${note}` : lead;
  if (message.length <= 320) {
    return message;
  }
  return `${message.slice(0, 319).trimEnd()}…`;
}
