# intake.briancline.co

Brian's custom software intake page: one static page (Vite + Tailwind) plus two Vercel functions. Positioning: custom software that replaces a business's patchwork of tools, website included; builds from $2,500, subscription from $99/mo.

## Layout
- `index.html`: the whole page and form. `src/main.js`: form handling, uploads, analytics calls. `src/analytics.js`: PostHog privacy wrapper ported from the briancline.co repo (keep them in step).
- `api/submit.js`: emails each inquiry to Brian through Resend, from `intake@briancline.co` (briancline.co is the verified Resend domain). Spam trap field `fax`. `api/upload.js`: images and audio only, 4 MB max, to Vercel Blob (public).
- `api/_sentry.js`: error reporting to Sentry project `sailorskillscom/briancline-intake`; production issues email Brian.
- `api/uptime-check.js` + `api/_uptime.js`: uptime check every 10 minutes on Vercel Schedules (`vercel.json` `schedules.intake-uptime`, private function target). A failure is reported to Sentry, whose production alert emails Brian (one email per new or reappeared issue; resolve it after an outage). `.github/workflows/uptime.yml` is now manual-only.

## Deploys
Vercel project `intake-form` is connected to git: a push to `main` deploys production, a push to any other branch makes a protected preview. Never push `main` without Brian's go. `RESEND_API_KEY` is set for Production only, so outside production `api/submit.js` skips the email and goes straight to the thank-you page (set `INTAKE_SEND_EMAIL=1` to force a send). To test Sentry on a preview, use the upload endpoint or a thrown error, not a missing key.

## Commands
- `npm ci -s && npx vite build 2>&1 | tail -3`
- `npx vite preview --port 4317` (no `/api` or `/tide` locally; mock `/api/submit` in Playwright)

## Testing notes
- Send at most one real test inquiry at a time, labelled "TEST from Claude, please ignore", with Brian's own address as the contact. It reaches only his inbox.
- PostHog ignores headless browsers. In Playwright, set a normal desktop userAgent and mask `navigator.webdriver` and `navigator.userAgentData`, or no events are sent. PostHog ingestion can lag several minutes.
- Use Playwright's bundled Chromium only.
