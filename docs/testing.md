# Testing and verification

## Commands
Backend (from backend directory):
```cmd
mvnw.cmd test
```
Frontend (from frontend directory):
```cmd
npm run lint
npm run build
```

The developer previously reported 72 passing offline payment tests and successful frontend lint/build. The latest functional checks were also reported successful. These are developer-reported results, not an independent audit or fresh execution by the documentation author.

## Regression checklist
- Customer: registration, login, worker discovery, booking, cancellation, bill review, test payment and PDF.
- Worker: offerings, job transitions, bill submission and test earnings.
- Admin: worker approval, category management and oversight.
- Security: role boundaries, refresh/logout, unauthorized access and conflicting payment actions.
- Database: concurrent booking and payment requests, retries, rollback and persistence on MySQL and TiDB (pending independent verification).

Use fictional accounts and test data. External gateway connectivity and settlement are not covered by offline tests. Historical verification material is under `verification/`.
