const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

function httpUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname);
}

function isStripeHost(hostname: string): boolean {
  return hostname === 'stripe.com' || hostname.endsWith('.stripe.com');
}

/** Local preview may target only this machine. Anything else is ignored. */
export function localApiOrigin(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  const url = httpUrl(value);
  if (!url || !isLocalHost(url.hostname)) {
    return null;
  }
  return url.origin;
}

/** Checkout may open Stripe, or a local server during development. */
export function isCheckoutUrl(value: string): boolean {
  const url = httpUrl(value);
  if (!url) {
    return false;
  }
  if (url.protocol === 'https:' && isStripeHost(url.hostname)) {
    return true;
  }
  return isLocalHost(url.hostname);
}
