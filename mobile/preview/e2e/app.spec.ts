import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

function futureStamp() {
  const date = new Date();
  date.setDate(date.getDate() + 45);
  date.setHours(10, 30, 0, 0);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

async function fillWrite(page: Page) {
  await page.getByLabel('Your name').fill('Maya Ellison');
  await page.getByLabel('Your email').fill('maya@example.com');
  await page.getByLabel('Recipient’s name').fill('Nora Quinn');
  await page.getByLabel('Recipient’s phone').fill('+1 (415) 555-0199');
  await page.getByRole('button', { name: 'Occasion' }).click();
  await page.getByRole('button', { name: 'Birthday', exact: true }).click();
  await page.getByLabel('Send date and time').fill(futureStamp());
  await page.getByLabel('Personal note').fill('The blue kettle');
}

test('home introduces the service and opens the form', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Never miss a special moment.')).toBeVisible();
  await expect(page.getByText('How it works')).toBeVisible();
  await expect(page.getByText('Sarah M.')).toBeVisible();
  await page.getByRole('button', { name: 'Write a message' }).click();
  await expect(page.getByText('Step 1 of 2')).toBeVisible();

  await page.goto('/');
  await page.getByRole('button', { name: 'Begin' }).click();
  await expect(page.getByText('Write a message').first()).toBeVisible();
  await expect(page).toHaveURL(/\/schedule/);
});

test('the write form explains what is missing and rejects a bad email', async ({ page }) => {
  await page.goto('/schedule');
  await page.getByRole('button', { name: 'Preview the message' }).click();
  await expect(page.getByText('Your name is required')).toBeVisible();
  await expect(page.getByText('Email is required')).toBeVisible();
  await expect(page.getByText('Recipient name is required')).toBeVisible();
  await expect(page.getByText('Phone number is required')).toBeVisible();
  await expect(page.getByText('Please select an occasion')).toBeVisible();
  await expect(page.getByText('Please select when to send the message')).toBeVisible();

  await page.getByLabel('Your email').fill('not-an-email');
  await expect(page.getByText('Email is required')).toHaveCount(0);
  await page.getByRole('button', { name: 'Preview the message' }).click();
  await expect(page.getByText('Invalid email address')).toBeVisible();
  await expect(page.getByText('Your name is required')).toBeVisible();
});

test('a letter can be written, paid in preview, and managed from the shelf', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Write a message' }).click();
  await fillWrite(page);
  await page.getByRole('button', { name: 'Preview the message' }).click();

  await expect(page.getByText('Read it back')).toBeVisible();
  await expect(page.getByText('Nora Quinn', { exact: true })).toBeVisible();
  await expect(page.getByText(/Nora Quinn, happy birthday/)).toBeVisible();
  await expect(page.getByText('$1.00, charged when you confirm.')).toBeVisible();

  await page.getByRole('button', { name: 'Pay $1 and schedule' }).click();
  await expect(page.getByText('It’s set.')).toBeVisible();
  await expect(page.getByText('Nora Quinn', { exact: true })).toBeVisible();
  await expect(page.getByText(/charged \$1\.00/)).toBeVisible();

  await page.getByRole('button', { name: 'Back home' }).click();
  await expect(
    page.locator('text="Never miss a special moment." >> visible=true'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Letters' }).click();
  await expect(page.getByText('Birthday for Nora Quinn')).toBeVisible();
  await expect(page.getByText('maya@example.com')).toBeVisible();

  const nora = page.getByText('Birthday for Nora Quinn', { exact: true });
  await nora.locator('..').getByRole('button', { name: 'Cancel' }).click();
  const dialog = page.getByTestId('confirm-dialog');
  await expect(dialog.getByText('Cancel this message?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep it' }).click();
  await expect(dialog).toBeHidden();

  await nora.locator('..').getByRole('button', { name: 'Send now' }).click();
  await expect(page.getByTestId('confirm-dialog').getByText('Send this now?')).toBeVisible();
  await page.getByTestId('confirm-dialog').getByRole('button', { name: 'Send now' }).click();
  await expect(page.getByRole('alert')).toHaveText('Message sent');

  await page.getByRole('button', { name: 'Sent' }).click();
  await expect(page.getByText('Birthday for Nora Quinn')).toBeVisible();
  await page.getByRole('button', { name: 'Upcoming' }).click();
  await expect(page.getByText('Birthday for Nora Quinn')).toHaveCount(0);
});

test('a filled draft can be previewed from its url', async ({ page }) => {
  await page.goto('/schedule?filled=1');
  await expect(page.getByLabel('Your name')).toHaveValue('Maya Ellison');
  await expect(page.getByLabel('Recipient’s name')).toHaveValue('Elena Voss');
  await page.getByRole('button', { name: 'Preview the message' }).click();
  await expect(page.getByText('Read it back')).toBeVisible();
  await page.getByRole('button', { name: 'Edit details' }).click();
  await expect(page.locator('text="Step 1 of 2" >> visible=true')).toBeVisible();
});

test('letters cover loading, empty, filtered, and failed shelves', async ({ page }) => {
  await page.goto('/dashboard?email=maya@example.com&latency=1000');
  await expect(page.getByText('Gathering your letters…')).toBeVisible();
  await expect(page.getByText('Birthday for Elena Voss')).toBeVisible();
  await expect(page.getByText('2 upcoming · 1 sent · $5.00')).toBeVisible();

  await page.getByRole('button', { name: 'Sent' }).click();
  await expect(page.getByText("Mother's Day for Ruth Adler")).toBeVisible();
  await expect(page.getByText('Birthday for Elena Voss')).toHaveCount(0);

  await page.getByRole('button', { name: 'Paid' }).click();
  await expect(page.getByText('Birthday for Elena Voss')).toBeVisible();
  await expect(page.getByText('Anniversary for Jonah Hale')).toHaveCount(0);

  const elena = page.getByText('Birthday for Elena Voss', { exact: true });
  await elena.locator('..').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Cancel this message?')).toBeVisible();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.getByText('Cancel this message?')).toBeHidden();

  await page.getByRole('button', { name: 'Use a different email' }).click();
  await expect(
    page.getByText('Enter the email you used when you scheduled a message.'),
  ).toBeVisible();

  await page.goto('/dashboard?email=');
  await page.getByRole('button', { name: 'Show letters' }).click();
  await expect(page.getByText('Enter your email')).toBeVisible();
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByRole('button', { name: 'Show letters' }).click();
  await expect(page.getByText('No letters yet')).toBeVisible();
  await page.getByRole('button', { name: 'Write a message' }).click();
  await expect(page.getByText('Step 1 of 2')).toBeVisible();

  await page.goto('/dashboard?email=noah@example.com');
  await expect(page.getByText('Thank You for Chris Pell')).toBeVisible();
  await page.getByRole('button', { name: 'Sent' }).click();
  await expect(page.getByText('Nothing in this view')).toBeVisible();
  await expect(page.getByText('No messages match this filter.')).toBeVisible();

  await page.goto('/dashboard?email=error@example.com');
  await expect(page.getByText('Failed to load messages')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Failed to load messages')).toBeVisible();
});

test('success confirms a checkout with and without message details', async ({ page }) => {
  await page.goto('/success');
  await expect(page.getByText('It’s set.')).toBeVisible();
  await expect(page.getByText('Confirming your payment…')).toHaveCount(0);
  await expect(page.getByText('What happens next')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'support@loved-ones.app' })).toBeVisible();

  await page.goto('/success?details=1');
  await expect(page.getByText('It’s set.')).toBeVisible();
  await expect(page.getByText('Elena Voss', { exact: true })).toBeVisible();
  await expect(page.getByText('What happens next')).toBeVisible();
  await expect(page.getByText(/charged \$1\.00/)).toBeVisible();
  await page.getByRole('button', { name: 'Write another' }).click();
  await expect(page.getByLabel('Your name')).toHaveValue('');
  await expect(page.getByText('Step 1 of 2')).toBeVisible();
});
