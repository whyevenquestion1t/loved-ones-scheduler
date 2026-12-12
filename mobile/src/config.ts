import type { ScheduleDraft } from './domain/schedule';

export type DataSource = 'api' | 'preview';

export type AppConfig = {
  /** Origin of the SvelteKit server, without a trailing slash. */
  apiBaseUrl: string;
  /**
   * `api` talks to the SvelteKit server.
   * `preview` uses an in-memory sample account so the UI can run without
   * Postgres, OpenAI, Stripe, or Twilio.
   */
  dataSource: DataSource;
  /** Artificial delay used by the preview data source. */
  latencyMs: number;
  /** When set, the preview message list fails with this message. */
  messagesError: string | null;
  /**
   * `undefined` loads the saved email. `null` starts signed out.
   * A string skips storage and opens that account immediately.
   */
  initialEmail: string | null | undefined;
  initialDraft: ScheduleDraft | null;
  /** Public web origin Stripe should return to. Native builds can set this. */
  webOrigin?: string;
};

const defaults: AppConfig = {
  apiBaseUrl: 'http://localhost:5173',
  dataSource: 'api',
  latencyMs: 0,
  messagesError: null,
  initialEmail: undefined,
  initialDraft: null,
};

let current: AppConfig = {...defaults};

export function configureApp(partial: Partial<AppConfig>) {
  current = {...current, ...partial};
}

export function getConfig(): AppConfig {
  return current;
}

export function resetConfig() {
  current = {...defaults};
}

export function currentWebOrigin(): string | undefined {
  const origin = (globalThis as {location?: {origin?: string}}).location
    ?.origin;
  if (!origin || origin === 'null') {
    return undefined;
  }
  return origin;
}
