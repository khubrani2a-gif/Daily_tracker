# Finance professional UX v204

## Delivered
- Cycle-first dashboard with explicit period, estimated/received basis, signed available, net spending and remaining commitments; weekly budget remains independent.
- Main expense action visible before summary; optional timing/payment disclosure preserves drafts, duplicate checks, retry and monetary undo.
- Ledger groups days, renders 50 records initially, loads more, resets filters and reveals targeted older records. Payments have a distinct named type; financial amount calculations are unchanged.
- Obligations show remaining amount, due date, partial/late state and named payment action. Paid items open payment history; recurring-template menus say their scope.
- Cycle review includes equal-duration recorded-spending comparison and explicit completeness caveat.
- Data protection shows serialized JSON size and a growth notice with the existing external backup flow. Local/pending/cloud-confirmed sync semantics remain unchanged.

## Verification evidence
- Existing simple-finance baseline: 15/15.
- New behavior regressions were observed failing before fixes: summary order, bounded ledger, old-record reveal, optional timing, overdue and paid actions, comparison, growth, refund color and payment filtering.
- Latest focused professional/simple/ledger suite: 36/36.
- Release/PWA contract checks: 48/48.
- 6 finance surfaces × 2 themes × 4 widths (320, 390, 820, 1440): no overlay horizontal overflow. Axe WCAG A/AA scan: zero reported violations on 12 surface/theme combinations. Automated scans do not prove universal accessibility.
- Synthetic local render/search sample: 1,000 / 10,000 / 20,000 records retained; measured render 25/48/33 ms and search 9/27/15 ms on this machine. Not a mobile performance guarantee or cloud load test.
- Independent review caught and resolved paid-action routing, undefined background token, old-row paging focus and refund danger-color semantics.
- Full suite and CI results are recorded in the pull request once complete.

- Additional regression confirmed imported payment-method markup was inserted into payment-history HTML; the history now escapes it as text.

## Boundaries
No personal account data was edited for verification. Authenticated real-device sync and bank reconciliation are not verified. Finance still uses one Firestore document (1 MiB document limit); JSON sizes of the synthetic 10k/20k samples were ~1.69/3.37 MB. JSON is not Firestore's exact serialized size. This release measures and warns; it does not claim indefinite cloud capacity or migrate/archive records. Existing storage/sync failure guards remain required.
