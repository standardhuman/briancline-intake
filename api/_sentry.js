// Error reporting for the API functions (Sentry project sailorskillscom/briancline-intake).
// Files in api/ that start with "_" are helpers, not routes.
// The DSN is not a secret (it only allows sending events); SENTRY_DSN overrides it.
import * as Sentry from '@sentry/node';

const DSN = process.env.SENTRY_DSN
  || 'https://cabd3bcc27a700a1fe0e45338dc5fc6f@o4508967351877632.ingest.us.sentry.io/4512592557768704';

let initialized = false;

function init() {
  if (initialized) return;
  Sentry.init({
    dsn: DSN,
    environment: process.env.VERCEL_ENV || 'development',
    // Only report from Vercel deployments, never from local runs or tests.
    enabled: Boolean(process.env.VERCEL),
    // Form answers are personal data: no request bodies, cookies or IPs.
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
  initialized = true;
}

/** Report an error with a few non-personal tags, then wait briefly so it is sent before the function freezes. */
export async function reportError(error, tags = {}) {
  try {
    init();
    Sentry.withScope((scope) => {
      for (const [key, value] of Object.entries(tags)) scope.setTag(key, String(value));
      Sentry.captureException(error);
    });
    await Sentry.flush(2000);
  } catch {
    // Reporting must never break the request.
  }
}
