export type HostedDataSource = 'api' | 'preview';

export function sanitizeHttpOrigin(value: string | null | undefined): string | null {
  if (!value || !value.trim()) {
    return null;
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    if (url.username || url.password) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the API origin and data source for the web preview.
 * Query-string API hosts stay on the dev allowlist. Build-time and
 * container runtime values are operator configuration, so they may be
 * any http(s) origin.
 */
export function resolveHostedPreview(input: {
  runtimeApiBaseUrl?: string | null;
  buildApiBaseUrl?: string | null;
  runtimeDataSource?: string | null;
  buildDataSource?: string | null;
  querySource?: string | null;
  localApiOrigin?: string | null;
  dev: boolean;
}): {apiBaseUrl: string; dataSource: HostedDataSource} {
  const runtimeApi = sanitizeHttpOrigin(input.runtimeApiBaseUrl);
  const buildApi = sanitizeHttpOrigin(input.buildApiBaseUrl);
  const configuredApi = runtimeApi || buildApi;
  const apiBaseUrl =
    input.localApiOrigin || configuredApi || 'http://localhost:5173';

  if (input.querySource === 'preview') {
    return {apiBaseUrl, dataSource: 'preview'};
  }
  if (input.querySource === 'api' && (input.dev || configuredApi)) {
    return {apiBaseUrl, dataSource: 'api'};
  }

  const requested = (input.runtimeDataSource || input.buildDataSource || '')
    .trim()
    .toLowerCase();
  if (requested === 'api' || requested === 'preview') {
    return {apiBaseUrl, dataSource: requested};
  }
  if (configuredApi) {
    return {apiBaseUrl, dataSource: 'api'};
  }
  return {apiBaseUrl, dataSource: 'preview'};
}
