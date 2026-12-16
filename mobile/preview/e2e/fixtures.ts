import { test as base, expect } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', error => {
      errors.push(error.message);
    });
    page.on('console', message => {
      if (message.type() !== 'error') {
        return;
      }
      const text = message.text();
      if (/favicon\.ico/i.test(text)) {
        return;
      }
      errors.push(text);
    });
    await use(page);
    expect(errors, errors.join('\n')).toEqual([]);
  },
});

export { expect };
