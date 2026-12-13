// Scheduled uptime check for intake.briancline.co (Vercel Schedules, private function target:
// it has no public URL and only Vercel's scheduler can invoke it). A failed check is reported
// to Sentry (project briancline-intake); the "Intake production" alert rule emails Brian.
import { handleSchedule } from '@vercel/schedules';
import { runUptimeChecks } from './_uptime.js';
import { reportError } from './_sentry.js';

export const POST = handleSchedule(async (metadata) => {
  const { ok, results } = await runUptimeChecks();
  console.log(`[uptime] ${metadata.executionId} ${ok ? 'ok' : 'FAILED'}: ` +
    results.map((r) => `${r.label} ${r.ok ? 'ok' : r.detail}`).join('; '));
  if (ok) return;

  const failed = results.filter((r) => !r.ok);
  const error = new Error(`Intake uptime check failed: ${failed.map((r) => `${r.label} (${r.detail})`).join('; ')}`);
  error.name = 'IntakeUptimeError';
  await reportError(error, { route: 'uptime-check', failed: failed.map((r) => r.label).join(',') });
  // Throwing marks the run as failed in Vercel's schedule history too.
  throw error;
});
