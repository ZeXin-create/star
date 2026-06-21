export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (process.env.NEXT_RUNTIME === "nodejs" && dsn) {
    const Sentry = await import("@sentry/node");
    Sentry.init({
      dsn,
      environment: process.env.ENVIRONMENT ?? process.env.NODE_ENV,
      tracesSampleRate: 0.1,
    });
  }
}
