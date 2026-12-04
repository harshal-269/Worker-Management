LOCALWORKER PHASE 8 — SEARCH AND BOOKING MANAGEMENT
Apply after Phase 6.1. Phase 7 is skipped.
Extract into D:\Spark 6.0\Worker-Management (repository root), overwrite matching files.
Back up or commit existing changes first. No database reset, schema migration, credentials or environment changes required.
Restart backend using existing IntelliJ local profile; frontend: npm run build, npm run dev.

Changes: 5 bookings per page, newest booking ID first, existing customer group/status filters, worker status filters, searchable account booking numbers, compact padding. Worker discovery adds available-only, rating, maximum visiting charge and sorting; six workers per page. Price comes from active service offerings; when all services selected, lowest offered visiting charge is used, not final bill. Existing name/service/location filters retained. Pagination and discovery filtering are client-side; server-side paged search is deferred. Account statistics already use authenticated account-specific booking lists and are retained. Existing backend ownership checks and TiDB native locking retained. Display number is the count of account bookings with internal ID <= current ID; cancellations/rejections do not renumber. Permanent deletion of historical rows or out-of-order transaction visibility can affect derived numbering; not a persisted sequence. Internal IDs still used for all actions, admin and some review/notification references. No changes to billing workflow.

Verification: TypeScript project build (tsc -b) passed with archived dependencies. Full Vite build blocked by missing Linux Rolldown native binding in archived dependencies. Maven compile blocked by unavailable Maven wrapper download. No runtime, database, browser or integration tests executed here. Do not deploy before local verification.

LOCAL CHECKLIST
1. Sign in as two customers and two workers. Create interleaved bookings. Each account sees its own list and starts at 1 if no history; existing history counts too. Compare counts to database records.
2. Verify newest-created booking first even when appointment is earlier. Create >5 bookings; next/previous, search and status filters work, no duplicate cards. Cancel/reject and verify number remains unchanged.
3. Verify details, accept/reject/start/complete, reschedule, cancellation, bill approval, reviews and notifications still work. Check cross-account booking detail and action requests are denied by existing authorization.
4. Find workers: service/location/name, available-only, rating, price, sort and six-per-page. Check visiting charge against worker offering. Unknown prices excluded by price cap; unrated workers excluded by positive rating threshold.
5. Test mobile and dark mode. Run local frontend build and backend compile/tests. Only then commit to development, push, merge main, deploy and verify production with TiDB.
