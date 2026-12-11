# Architecture

The frontend uses role-specific dashboards, shared UI components, hooks and an Axios API client. Protected routes and refresh handling support authenticated navigation. Backend controllers delegate to services, repositories and JPA models. Authorization must be enforced on the server, not only by frontend routes.

## Domain workflow
Customer selects a worker and service, creates a booking, and tracks its status. Worker accepts, starts and completes the job. Itemized charges form a bill; customer approval precedes simulated payment. Administrators manage service categories and worker approval.

## Source layout
- `frontend/src/pages`: dashboards and authentication pages.
- `frontend/src/components`: shared UI, order identity, payment and progress components.
- `frontend/src/api`: HTTP client and API helpers.
- `backend/src/main/java/com/localworker/backend`: controllers, services, repositories, models, security, configuration, payment adapters and storage.
- `backend/src/test`: automated tests.

The hosted design separates frontend and backend; database and credentials remain server-side. The external payment adapter is not an active gateway.
