// Checks behind the scheduled uptime run (api/uptime-check.js). Kept separate so it can be
// tested with a stubbed fetch. Files in api/ that start with "_" are helpers, not routes.
export const BASE_URL = 'https://intake.briancline.co';

export const CHECKS = [
  { label: 'intake page', path: '/', status: 200, text: 'Tell me how your business runs' },
  { label: 'thank-you page', path: '/thank-you.html', status: 200, text: 'Thanks for reaching out' },
  // GET is refused by design; a 405 proves the submit function is deployed and running.
  { label: 'submit function', path: '/api/submit', status: 405 },
];

async function checkOnce(check, fetchImpl, base) {
  try {
    const res = await fetchImpl(base + check.path, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: { 'user-agent': 'intake-uptime-check' },
    });
    if (res.status !== check.status) return { ok: false, detail: `status ${res.status}, expected ${check.status}` };
    if (check.text && !(await res.text()).includes(check.text)) return { ok: false, detail: `missing "${check.text}"` };
    return { ok: true, detail: `status ${res.status}` };
  } catch (error) {
    return { ok: false, detail: error?.name === 'TimeoutError' ? 'timed out after 15 s' : `request failed: ${error?.message || error}` };
  }
}

/** Runs every check, trying a failing one once more after a short pause. */
export async function runUptimeChecks({ fetchImpl = fetch, base = BASE_URL, retryDelayMs = 5000 } = {}) {
  const results = [];
  for (const check of CHECKS) {
    let result = await checkOnce(check, fetchImpl, base);
    if (!result.ok) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      result = await checkOnce(check, fetchImpl, base);
    }
    results.push({ label: check.label, url: base + check.path, ...result });
  }
  return { ok: results.every((r) => r.ok), results };
}
