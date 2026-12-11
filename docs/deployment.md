# Deployment

Target architecture: Vercel for the Vite frontend, Render for the Dockerized Spring Boot backend, TiDB for persistent database storage.

Configure frontend build from `frontend`, build command `npm run build`, output `dist`, and `VITE_API_BASE_URL` pointing to the hosted backend API. Configure the backend from `backend/Dockerfile` with the prod profile and private server environment variables. Verify database TLS, frontend origin, OAuth redirects, email delivery and cookie settings. Do not expose credentials through Vite variables or Git.

Release checklist: review staged diff, run tests and frontend lint/build, review secrets and dependencies, verify database backups and migration behavior, push development, review changes before merging main, then verify hosted login, booking and billing with test accounts.

Hosted services and current deployment health were not independently verified for this documentation. Keep payment features clearly test-only; real payment activation is outside this release.
