import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173';
const out = process.env.SCREENSHOT_DIR ?? '/opt/cursor/artifacts';

await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

async function settle() {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
}

async function fitContent() {
  const scroll = page.getByTestId('screen-scroll');
  if ((await scroll.count()) === 0) {
    return;
  }
  const contentHeight = await scroll.evaluate(node => node.scrollHeight);
  const clientHeight = await scroll.evaluate(node => node.clientHeight);
  const chrome = 844 - clientHeight;
  const height = Math.max(844, Math.ceil(contentHeight + chrome + 8));
  await page.setViewportSize({ width: 390, height: Math.min(height, 7000) });
  await page.waitForTimeout(80);
}

async function phoneFrame() {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(80);
}

async function shot(name, { full = true } = {}) {
  await settle();
  if (full) {
    await fitContent();
  } else {
    await phoneFrame();
  }
  await page.screenshot({ path: `${out}/${name}.png` });
  await phoneFrame();
  console.log(name);
}

async function open(path) {
  await phoneFrame();
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await settle();
}

await open('/');
await page.getByText('Never miss a special moment.').waitFor();
await shot('01-home');

await open('/schedule');
await page.getByText('Write a message').waitFor();
await shot('02-schedule-empty');

await page.getByRole('button', { name: 'Preview the message' }).click();
await page.getByText('Your name is required').waitFor();
await shot('03-schedule-errors');

await open('/schedule?filled=1');
await page.waitForFunction(() =>
  [...document.querySelectorAll('input')].some(input =>
    input.value.includes('Maya Ellison'),
  ),
);
await shot('04-schedule-filled');

await page.getByRole('button', { name: 'Occasion' }).click();
await page.getByText('Anniversary').waitFor();
await shot('05-schedule-occasion', { full: false });

await open('/schedule/preview');
await page.getByText('Read it back').waitFor();
await shot('06-schedule-preview');

await open('/dashboard?email=');
await page.getByText('Enter the email you used').waitFor();
await shot('07-messages-gate');

await open('/dashboard?email=maya@example.com&latency=4000');
await page.getByText('Gathering your letters…').waitFor();
await shot('08-messages-loading', { full: false });

await open('/dashboard?email=maya@example.com');
await page.getByText('Birthday for Elena Voss').waitFor();
await shot('09-messages-populated');

await page.getByRole('button', { name: 'Sent' }).click();
await page.getByText("Mother's Day for Ruth Adler").waitFor();
await shot('10-messages-sent');

await open('/dashboard?email=ada@example.com');
await page.getByText('No letters yet').waitFor();
await shot('11-messages-empty');

await open('/dashboard?email=noah@example.com');
await page.getByText('Thank You for Chris Pell').waitFor();
await page.getByRole('button', { name: 'Sent' }).click();
await page.getByText('Nothing in this view').waitFor();
await shot('12-messages-filter-empty');

await open('/dashboard?email=error@example.com');
await page.getByText('Failed to load messages').waitFor();
await shot('13-messages-error');

await open('/dashboard?email=maya@example.com');
await page.getByText('Birthday for Elena Voss').waitFor();
await page.getByRole('button', { name: 'Cancel' }).first().click();
await page.getByText('Cancel this message?').waitFor();
await shot('14-dialog-cancel', { full: false });

await page.getByRole('button', { name: 'Keep it' }).click();
await page.getByText('Cancel this message?').waitFor({state: 'hidden'});
await page
  .getByTestId('screen-scroll')
  .getByRole('button', {name: 'Send now'})
  .click();
await page.getByText('Send this now?').waitFor();
await shot('15-dialog-send', { full: false });

await open('/success?details=1&latency=4000');
await page.getByText('Confirming your payment…').waitFor();
await shot('16-success-loading', { full: false });

await open('/success?details=1');
await page.getByText('What happens next').waitFor();
await shot('17-success');

await open('/success');
await page.getByText('It’s set.').waitFor();
await shot('18-success-plain');

await browser.close();
