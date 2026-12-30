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
