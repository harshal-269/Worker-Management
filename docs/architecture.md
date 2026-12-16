# Architecture

LocalWorker uses a frontend-backend architecture. The React application presents public pages and role-specific workspaces. It communicates with the Spring Boot REST API through a shared Axios client. The backend applies authentication, authorization, validation, business rules, and persistence operations.

## Frontend

The frontend is organized around:
- Public authentication and landing pages.
- Customer, worker, and administrator dashboards.
- Shared UI, dashboard, theme, payment, and booking components.
- API client and API service modules.
- Reusable hooks, TypeScript types, and utility functions.

Protected routes improve navigation and user experience. They are not a security boundary; the backend must independently authorize protected requests.

## Backend

The backend follows a layered structure:

- **Controllers** expose REST endpoints.
- **DTOs** define request and response contracts.
- **Services** implement application and domain workflows.
- **Repositories** access persistent data through Spring Data JPA.
- **Models** represent identity, workers, services, bookings, billing, notifications, and payments.
- **Security** provides JWT authentication, OAuth login, and request authorization.
- **Payment components** encapsulate simulated workflows, Razorpay Test Mode operations, checkout verification, webhook validation, and reconciliation.
- **Storage** handles uploaded-file operations.

## Domain workflow

A customer selects a worker and service and creates a booking. The worker can accept or reject the request, then start and complete the job. The worker submits itemized charges; the customer reviews and approves or rejects the bill. An eligible approved bill can proceed to the configured payment workflow.

Administrators manage users, worker approval, and service records.

## Source layout

- `frontend/src/pages`: public pages and role-specific screens.
- `frontend/src/components`: shared UI, dashboard, theme, payment, and order components.
- `frontend/src/api`: Axios client and API service modules.
- `backend/src/main/java/com/localworker/backend`: controllers, DTOs, services, repositories, models, security, configuration, payment, and storage.
- `backend/src/test`: automated backend tests.

## Persistence and deployment

The backend uses Spring Data JPA and Hibernate with MySQL-compatible database configuration. The project is developed against MySQL and has a TiDB deployment configuration. The frontend and backend can be deployed separately; database credentials and provider secrets remain on the server side.

The backend includes a Dockerfile. The frontend includes Vercel SPA rewrite configuration.

## Payment boundary

The project includes simulated payment workflows and a Razorpay Test Mode provider integration. These are distinct from real-money settlement. The current Razorpay configuration explicitly disables live mode.
