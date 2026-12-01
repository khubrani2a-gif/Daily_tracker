# Finance v204 implementation plan
Spec: ../specs/2026-12-01-finance-professional-v204.md

1. Add failing user-visible regressions for primary summary, grouped bounded ledger, obligation labels, review comparison and growth estimate.
2. Enhance existing index.html rendering and styles, retaining stable field IDs and monetary helpers; preserve all current quick-entry data behavior.
3. Add optional date/pay disclosure, practical movement descriptions, review and protection diagnostics. Update existing UI tests only for intentional interactions.
4. Run targeted regression tests and full npm test, responsive visual checks and independent review. Fix findings and retest affected behavior.
5. Update release only after validation, document remaining cloud-size architectural limitation. Commit, PR and publish through existing CI gates when ready.

## Decisions / verification ledger
- User already approved the concrete proposal: no additional design approval gate.
- Existing published v203 is baseline; isolated worktree /workspace/finance-v204.
- No accounting algorithm changes and no deletion/archival of user records.
- Cloud single-document redesign is not silently bundled: expose growth truthfully; a full migration requires separate proven protocol. Existing save status already separates local/pending/cloud confirmation.
- Review focus: money invariance, ledger filters/focus/load-more, large-data responsiveness, accessible RTL and persistence failures.
- Implemented with stable IDs; existing two UI interactions updated to open optional timing.
- Reviewer findings fixed with regressions: paid-history routing, beyond-first-page target focus, refund negative styling. Shared card uses --paper.
- Focused 36/36, release/PWA 48/48; full suite running. Report in docs/reviews/2026-12-01-finance-professional-v204.md.
