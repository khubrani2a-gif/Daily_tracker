# Finance v205

The summary shows an equal daily share of the recorded cycle estimate. Quick entry remembers a day-scoped draft in the same tab, offers favorites and recent amounts, and displays the weekly impact before saving. Privacy covers the finance view on this device, not exports or device access. Amount revisions are recorded on local edits. Only ordinary unlinked purchases with unchanged revisions allow direct reversal.

Plan tools include one-week transfers, seasonal additions, optional previous-week surplus, a 90-day fixed-payment calendar and in-app reminders. Installment totals use the planned schedule, not a lender statement. Receipts are compressed JPEGs synced with payments. Comparisons use equal elapsed days. Suggested limits average 12 completed weeks with at least six active weeks, assuming complete records.

## Storage contract

Small ledgers retain the legacy document. From 180,000 serialized bytes, a transaction reads the owner-scoped legacy document and page manifest, merges by existing record revisions, and atomically writes changed pages and their SHA-256 hashes. Reads validate page content before adoption. No new rules or cross-user paths. The legacy document is retained for reconciliation. Older apps cannot display the complete paged ledger, so update all devices before using it. A rollback to v204 is not a safe way to view migrated accounts. Full restore goes through the paged writer with the existing restoration epoch.

Limits still apply. The manifest supports 400 pages and the writer rejects a page above 800,000 bytes. A very large first migration or restore can exceed Firestore request limits. Unused old pages are not automatically purged. Verified local snapshots and external copies remain important. Personal production accounts were not used for testing.

## Checks

The synthetic browser suite exercises 12,000 movements across a decade, changed transaction pages, incomplete snapshots, calendar, receipt, budget conservation, history, drafts and privacy. The Firestore emulator exercises real SDK transport across two contexts, concurrent edits and a 4,500-row ledger exceeding one document. Existing long-term storage scenarios include five years with 9,125 purchases and ten years of daily data.
