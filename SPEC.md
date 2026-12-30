# SPEC: Event Calendar

- **Owner:** `@sz1521`
- **Tier:** `sandbox`
- **Status:** `SPEC Draft`
- **Last Updated:** `2026-12-30`

## 1. Problem & Goal

Build a web-based event calendar for AI events (`tapahtumakalenteri tekoälytapahtumille`) that can be displayed on the website and allows **external organizers** (outside Arctic AI ry) to submit their own events for inclusion.

Expected outcome:

- Visitors can browse and filter upcoming AI events (date, location/online, organizer, topic/tags).
- Both Arctic AI ry and external organizers can submit an event proposal through a structured submission form.
- External submissions enter a moderation queue (`pending`) before being published (`approved`), keeping the public calendar trustworthy and spam-free.

## 2. Non-Goals

- No user accounts, SSO, or payment processing in the initial `sandbox` milestone.
- No production database or email notifications yet (start with an in-memory / mock store and synthetic fixtures).
- No live LLM calls in PR CI; optional LLM assistance (e.g., summarizing event descriptions or checking formatting) must stay behind mock mode by default.

## 3. Data & Security Boundaries

- **Data types used:** Public/synthetic AI event metadata (title, description, start/end datetime, timezone, location or online URL, organizer name, event URL, tags, moderation status).
- **PII / confidential data:** `None` in code, tests, fixtures, or local dev (synthetic organizer names and placeholder contact addresses only).
  - Note: If a future `published` version collects submitter email addresses for moderation follow-up, add a GDPR privacy notice, data minimization, retention policy, and keep submitter emails strictly private (never exposed on the public calendar API).
- **External APIs / models:** Optional OpenAI-compatible endpoint configured via `LLM_BASE_URL`, `LLM_MODEL`, and `LLM_API_KEY` (server-side / Node only).
- **Untrusted input & prompt injection hygiene:** Treat all externally submitted event text as untrusted data. Validate lengths, URL schemes (`https:` / `http:` only), and date ranges on both client and server; never render raw HTML from submissions.
- **Human-in-the-loop actions:** Association reviewers explicitly approve or reject externally submitted events before they appear in the public calendar.

## 4. API / Model Contract

Planned event model (to be implemented test-first in the first feature PR):

```ts
export type EventStatus = 'pending' | 'approved' | 'rejected';

export interface CalendarEvent {
  id: string;
  title: string;
  summary: string;
  startsAt: string; // ISO-8601
  endsAt?: string; // ISO-8601
  location: string; // City/venue or "Online"
  organizer: string;
  isExternal: boolean;
  url: string; // https:// or http://
  tags: string[];
  status: EventStatus;
}
```

Planned endpoints / contracts:

- `GET /api/events` — returns `approved` upcoming events (supports optional filtering by tag, search query, or date range).
- `POST /api/events` — validates and records a new submission with `status: 'pending'` (external submissions cannot self-approve).
- Starter template `POST /api/generate` / `generateText()` remains available in mock mode for optional AI drafting/tagging assistance.

## 5. UI Sketch & Design Tokens

- **Core views / states:**
  1. **Public calendar view:** Upcoming approved events list/grid with search & filter controls (e.g., tag, online vs. in-person, date order). Empty, loading, and error states.
  2. **Submit event form:** Structured form for external and internal organizers with inline validation and confirmation banner stating the submission is pending review.
  3. **Moderation preview (sandbox):** Simple view/filter to inspect `pending` synthetic submissions and toggle `approved` / `rejected`.
- **Shared primitives reused:** `@arctic-ai-ry/tokens`, `@arctic-ai-ry/ui` (`Card`, `Button`, `Badge`, `StatusBanner`).
- **Accessibility notes:** Semantic HTML, labeled form fields with accessible error messages, keyboard focus styles, light/dark mode support via `@arctic-ai-ry/tokens/tokens.css`.

## 6. Acceptance Criteria & Test Cases (Write First)

Existing starter-app baseline tests:

- **Contract / Logic (`src/tests/llm.test.ts`):** Mock mode defaults, env-var resolution, OpenAI-compatible client contract.
- **Validation / Security (`src/tests/llm.test.ts`, `src/tests/server.test.ts`):** Empty prompts, required `LLM_MODEL`/`LLM_BASE_URL` in live mode, browser live-mode guard, `POST /api/generate` method/JSON/size validation.
- **Core UI Flow (`src/tests/app.test.tsx`):** Mock prompt execution, empty prompt alert, `/api/generate` success badge update, and non-JSON proxy error banner.

First feature test cases to write before implementing the calendar:

- **Validation & Security:** Reject blank title, invalid URL scheme (e.g., `javascript:`), and `endsAt` before `startsAt`.
- **Moderation boundary:** New external submissions always default to `status: 'pending'` even if the payload sends `status: 'approved'`.
- **Public filtering:** `GET /api/events` returns only `approved` events, sorted chronologically by `startsAt`.
- **UI flow:** Submitting a valid event shows a confirmation banner (`pending review`); filtering updates the visible event list.

- [x] Starter template baseline tests pass in mock mode with zero API keys set
- [x] Uses only synthetic data
- [x] First calendar feature tests written failing first (Red → Green via `spec-tdd`)
- [x] Passes `typecheck`, `lint`, `format:check`, `test`, `build`, and secret scanning
- [ ] Documents setup and `.env.example` variables
