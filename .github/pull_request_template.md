## Summary

<!-- Briefly describe what changed and why. -->

## Related Spec / Issue

<!-- Link the relevant SPEC.md section or issue number. -->

## Checklist

- [ ] **Synthetic data only:** No PII, member lists, or partner-confidential data included.
- [ ] **No secrets:** No API keys, tokens, or `.env` files committed.
- [ ] **Tests first:** Spec tests added/updated before implementation (no weakened or skipped tests).
- [ ] **Test evidence (RED → GREEN):** _(Briefly note the failing test before coding and passing count after, if applicable.)_
- [ ] **Zero-cost CI:** Tests pass with no `LLM_API_KEY` set (mock mode).
- [ ] **Design tokens:** UI changes reuse `@arctic-ai-ry/tokens` and `@arctic-ai-ry/ui` where applicable.
- [ ] **Verification:** Ran `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, and `npm run build` locally.
