# Finance professional UX

User accepted the previously proposed finance improvements and authorized implementation. Preserve summary / ledger / plan and all existing accounting, refund, undo, migration and synchronization semantics. Do not add bank connections or household permissions.

- Salary-cycle available estimate first, with explicit date range and bank-balance caveat; surface actual net spend and remaining commitments with calculation drill-down. Weekly budget stays distinct.
- Quick expense keeps amount and category primary, optional subtype and specialized details. Existing draft/retry/duplicate protection remains intact.
- Ledger groups dates, shows count, offers bounded rendering with load-more and reset, retains search/type/date filters and correction/undo focus.
- Obligations show remaining amount, due date and overdue/partial/paid state, with named actions and explicit recurring-template scope.
- Cycle review compares previous recorded spending without asserting records are complete; separates expected, received, reserved and transferred funds.
- Protection view measures serialized finance data (an estimate, not Firestore billing/limit measurement), explains single-document growth and offers existing full backup. No silent deletion or unsafe archival.
- Preserve local/pending/cloud-confirmed states; retain conflict and recovery UI.
- Responsive RTL, semantic icons with labels, readable contrast and keyboard focus.

Validation: meaningful browser regressions, existing finance/period/year/undo/storage/sync coverage, full test suite, responsive checks and independent whole-change review. Actual personal balances and authenticated cross-device sessions are outside automated verification.
