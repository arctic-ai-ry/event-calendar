# Event Calendar

![Tier](https://img.shields.io/badge/tier-sandbox-013047)
![Visibility](https://img.shields.io/badge/visibility-private-06547f)
![LLM Mode](https://img.shields.io/badge/LLM-BYOK%20%2F%20Mock-17b588)
![License](https://img.shields.io/badge/license-MIT-06547f)

Tapahtumakalenteri tekoälytapahtumille verkkosivuille — siten, että myös yhdistyksen ulkopuoliset järjestäjät voivat lähettää omia tapahtumiaan kalenteriin.

An **Arctic AI Association (`Arctic AI ry`)** `sandbox` project scaffolded from `templates/starter-app` (TypeScript, Vite, React, Tailwind CSS v4, Vitest, Oxc, `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui`). See [SPEC.md](./SPEC.md) for the initial specification and [project.yaml](./project.yaml) for metadata.

## Quickstart

```bash
npm install
npm start
```

(`npm run dev` also starts the Vite dev server.) No API key is required to run locally or pass tests — mock mode is enabled by default.

## Verification

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:coverage # optional v8 coverage report
npm run build
```

## Embedding on a Website (e.g. `arcai.fi`)

Use `?lang=` (`fi` default, or `en`) and `?embed=1` to hide the standalone header, navigation, and language switcher so the host website owns page chrome and SEO.

### 1. Google Workspace Calendars & Service Account

- Create two calendars: **Public** (`approved` events) and **Pending** (new external submissions).
- Create a Google Cloud service account with the Calendar API enabled, and share both calendars with the service account email.
- Share both calendars with authorized reviewers in Google Workspace (**approve** = move Pending → Public; **reject** = delete).

### 2. Deploy Frontend + Server API (Secrets Server-Side Only)

Build the static frontend (`npm run build` → `dist/`) and host `/api/events` on a Node/serverless runtime (ideally same origin, e.g. `events.arcai.fi`), configured with:

- `EVENT_STORE=google-calendar`
- `GOOGLE_CALENDAR_PUBLIC_ID`
- `GOOGLE_CALENDAR_PENDING_ID`
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`
- `GOOGLE_CALENDAR_CACHE_TTL_MS=60000`
- `ALLOW_API_MODERATION=false` _(default in prod / `google-calendar` mode)_
- `VITE_ENABLE_REVIEW_UI=false` _(default in prod builds)_

Never expose service account keys or LLM keys via `VITE_*` variables.

### 3. Embed Snippets (`<iframe>`)

```html
<!-- Finnish public events list (/tapahtumat/) -->
<iframe
  src="https://events.arcai.fi/?lang=fi&embed=1"
  title="Arctic AI Tapahtumat"
  style="width: 100%; border: 0; min-height: 600px;"
></iframe>

<!-- Finnish event submission form (/tapahtumat/ilmoita/) -->
<iframe
  src="https://events.arcai.fi/?lang=fi&embed=1#submit"
  title="Ilmoita tapahtuma"
  style="width: 100%; border: 0; min-height: 760px;"
></iframe>
```

Use `?lang=en&embed=1` on English pages (e.g. `/en/events/`). For best SEO later, Astro can fetch `GET /api/events` directly and render the cards natively.

### 4. Pre-Launch Checklist

- [ ] Auto-load from `GET /api/events` and send submissions directly to `POST /api/events` in production builds (instead of starting on local synthetic fixtures).
- [ ] Add basic spam protection on `POST /api/events` (honeypot field + server-side rate limit).
- [ ] Optional: emit iframe height via `postMessage` so embedded views auto-resize without scrollbars.

## Live LLM Calls (Optional, Server-Side BYOK)

To test against a real OpenAI-compatible endpoint without exposing keys to the browser:

1. Copy `.env.example` to `.env` and fill in `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, and `LLM_MODE=live`.
2. Start the local Node API server in one terminal:
   ```bash
   npm run dev:api
   ```
3. Start the Vite frontend in another terminal (`npm run dev`). Vite proxies `/api/*` to `http://127.0.0.1:8787`, keeping `LLM_API_KEY` strictly on the server.

## Next Steps

- [ ] Review and refine [SPEC.md](./SPEC.md) (especially moderation & embed requirements).
- [ ] Use the `spec-tdd` skill to write failing tests for the first calendar feature before implementing.
- [ ] Update `.github/CODEOWNERS` before promoting from `sandbox` to `published`.
- [ ] On GitHub, enable a `main` branch ruleset requiring `security / Secret scan (gitleaks)` and `ci / Node checks` to pass.

## License

[MIT](./LICENSE) — © 2026 Arctic AI ry.
