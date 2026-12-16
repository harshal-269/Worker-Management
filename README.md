# LocalWorker

**A full-stack service marketplace connecting customers with local professionals.**

LocalWorker helps customers discover service professionals, book services, track jobs, review itemized bills, and manage payment records. Workers can manage service offerings, handle bookings, update job progress, and submit bills. Administrators manage users, worker approvals, and the service catalog.

Built with **Java 21, Spring Boot, React, TypeScript, and MySQL/TiDB**.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Application Workflow](#application-workflow)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security](#security)
- [Payment Integration](#payment-integration)
- [Documentation](#documentation)
- [Project Status](#project-status)
- [License](#license)
- [Author](#author)

## Overview

Coordinating local services often involves finding a professional, agreeing on a schedule, tracking the work, and settling the final bill. LocalWorker brings these activities into one role-based application.

| Role | What they can do |
|---|---|
| **Customer** | Discover workers, create bookings, track jobs, review bills, manage payment records, and submit reviews. |
| **Worker** | Manage a profile and service offerings, respond to bookings, update job progress, prepare bills, and view job and earnings records. |
| **Administrator** | Manage users, review worker approvals, manage services, and access administrative overview information. |

## Features

### Authentication and account management
- Customer and worker registration with email OTP verification.
- Login and logout with JWT-based API authentication.
- Google OAuth 2.0 sign-in.
- Refresh-token session handling using secure cookies.
- Forgot-password and OTP-based password reset.
- Role-based route protection and server-side authorization.

### Customer workspace
- Browse and search available service professionals.
- View worker profiles, service offerings, and reviews.
- Create and manage service bookings.
- Track booking status and booking history.
- Cancel or request rescheduling when permitted.
- Review itemized bills submitted by workers.
- Approve or reject submitted bills.
- View payment records and test receipts.
- Generate invoice documents.
- Manage profile information and notifications.

### Worker workspace
- Manage worker profile information.
- Add, update, and remove service offerings.
- View incoming booking requests.
- Accept or reject bookings.
- Start and complete jobs.
- Submit itemized service charges and bills.
- View job history, customer information, reviews, and earnings records.

### Administrator workspace
- Manage customer and worker accounts.
- Approve, suspend, and reactivate workers.
- Manage service categories and service records.
- Access administrative overview information.

### Booking and billing
- Booking lifecycle and status-transition validation.
- Safeguards against conflicting booking requests.
- Transactional booking operations.
- Itemized charges associated with bookings.
- Customer approval or rejection of submitted bills.
- Server-side ownership and eligibility checks.

### Payments and notifications
- Payment records and payment-attempt history.
- Simulated payment workflows for development and testing.
- Razorpay Test Mode checkout integration.
- Checkout verification and webhook processing.
- Payment status validation and reconciliation support.
- In-app notifications and unread notification counts.

### User experience
- Separate customer, worker, and administrator workspaces.
- Responsive layouts and light/dark themes.
- Search, filtering, sorting, and pagination in supported views.
- PDF invoice and receipt generation.

## Application Workflow

The primary booking and billing journey:

```mermaid
flowchart TD
    A[Customer discovers a worker] --> B[Customer creates a booking]
    B --> C[PENDING]
    C -->|Worker accepts| D[ACCEPTED]
    C -->|Worker rejects| X[REJECTED]
    D --> E[IN_PROGRESS]
    E --> F[COMPLETED]
    F --> G[Worker submits itemized bill]
    G --> H[Customer reviews bill]
    H -->|Approve| I[Payment workflow]
    H -->|Reject| J[Bill requires revision]
    I --> K[Payment status and receipt]
```

Bookings may also be cancelled or rescheduled when the applicable business rules allow it.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS 4, CSS |
| Routing | React Router |
| HTTP client | Axios |
| Icons | Lucide React |
| PDF generation | jsPDF |
| Backend | Java 21, Spring Boot 4.1.1 |
| Security | Spring Security, JWT, Google OAuth 2.0 |
| Persistence | Spring Data JPA, Hibernate |
| Database | MySQL 8, TiDB |
| Build tools | Maven Wrapper, npm |
| Backend packaging | Docker |
| Deployment configuration | Render, Vercel, TiDB |

## Architecture

LocalWorker uses a frontend-backend architecture. The React application communicates with the Spring Boot REST API. The backend is responsible for authentication, authorization, validation, business workflows, and persistence.

```mermaid
flowchart TB
    subgraph Client["Frontend — React + TypeScript"]
        UI[Public Pages and Role Dashboards]
        API[Axios API Client]
        UI --> API
    end

    subgraph Server["Backend — Spring Boot"]
        SEC[Spring Security and JWT]
        CTRL[REST Controllers]
        SVC[Service Layer]
        REPO[Spring Data JPA Repositories]
        PAY[Payment and Webhook Components]
        SEC --> CTRL
        CTRL --> SVC
        SVC --> REPO
        SVC --> PAY
    end

    DB[(MySQL / TiDB)]
    API -->|REST over HTTP/HTTPS| SEC
    REPO --> DB
```

### Backend layers

- **Controllers:** Expose REST endpoints and handle HTTP requests.
- **DTOs:** Define request and response data structures.
- **Services:** Implement business rules and application workflows.
- **Repositories:** Handle persistence through Spring Data JPA.
- **Models:** Represent users, workers, bookings, charges, payments, and related entities.
- **Security:** Implements JWT authentication, OAuth login, and request authorization.
- **Payment components:** Handle gateway communication, checkout verification, webhook validation, and payment-state processing.
- **Storage:** Encapsulates uploaded-file storage operations.

## Repository Structure

```text
Worker-Management/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/localworker/backend/
│   │   │   │   ├── config/
│   │   │   │   ├── controller/
│   │   │   │   ├── dto/
│   │   │   │   ├── exception/
│   │   │   │   ├── model/
│   │   │   │   ├── payment/
│   │   │   │   ├── repository/
│   │   │   │   ├── security/
│   │   │   │   ├── service/
│   │   │   │   └── storage/
│   │   │   └── resources/
│   │   └── test/
│   ├── Dockerfile
│   ├── mvnw
│   ├── mvnw.cmd
│   └── pom.xml
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── types/
│   │   └── utils/
│   ├── package.json
│   ├── vite.config.ts
│   └── vercel.json
│
├── docs/
│   ├── architecture.md
│   ├── api-reference.md
│   ├── database.md
│   ├── deployment.md
│   ├── payment-workflow.md
│   ├── setup.md
│   └── testing.md
│
├── CHANGELOG.md
└── README.md
```

## Getting Started

### Prerequisites

- Java Development Kit (JDK) 21.
- Node.js and npm.
- MySQL 8 or a compatible TiDB database.
- Git.
- Google OAuth credentials if Google sign-in is required.
- Email provider credentials if OTP email functionality is required.

### 1. Clone the repository

```bash
git clone https://github.com/harshal-269/Worker-Management.git
cd Worker-Management
```

### 2. Create the database

For local MySQL:

```sql
CREATE DATABASE localworker_db;
```

The application uses Spring Data JPA and currently configures Hibernate schema updates. Review schema changes carefully before using this approach in production; it is not a replacement for a reviewed database migration strategy.

### 3. Configure environment variables

Configure the backend variables listed below in your local environment or IDE run configuration. Do not commit credentials.

### 4. Start the backend

From the repository root:

```cmd
cd backend
mvnw.cmd spring-boot:run
```

On macOS/Linux:

```bash
cd backend
./mvnw spring-boot:run
```

The backend listens on port `8080` by default.

### 5. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite is configured for:

```text
http://localhost:5174
```

The frontend API client defaults to `http://localhost:8080/api`. Override it with `VITE_API_BASE_URL` when needed.

## Environment Configuration

Never commit API keys, passwords, OAuth secrets, webhook secrets, or private configuration files.

### Backend variables

| Variable | Purpose |
|---|---|
| `DB_URL` | JDBC database connection URL |
| `DB_USERNAME` | Database username |
| `DB_PASSWORD` | Database password |
| `JWT_SECRET` | Secret used for JWT signing |
| `FRONTEND_URL` | Frontend origin used by CORS and redirects |
| `FILE_UPLOAD_DIR` | File upload storage directory |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SPRING_MAIL_HOST` | SMTP host |
| `SPRING_MAIL_PORT` | SMTP port |
| `SPRING_MAIL_USERNAME` | Email account username |
| `SPRING_MAIL_PASSWORD` | Email account password or app password |
| `GOOGLE_SCRIPT_URL` | Production email-provider integration URL |
| `RAZORPAY_KEY_ID` | Razorpay Test Mode key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Mode key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signature verification secret |

The production profile can use the hosting platform's `PORT` variable. Some integrations are optional for local development, but their corresponding features will not work until valid credentials and callback URLs are configured.

### Frontend variables

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend API base URL, e.g. `http://localhost:8080/api` |

Only public configuration belongs in frontend environment variables. Never put private credentials in `VITE_*` variables because they are exposed to the browser.

## Running the Application

Start the backend and frontend in separate terminals. Verify that the configured frontend origin is allowed by backend CORS settings and that the API base URL points to the running backend.

Frontend checks, from `frontend/`:

```bash
npm run lint
npm run build
```

Backend tests, from `backend/`:

```cmd
mvnw.cmd test
```

On macOS/Linux:

```bash
./mvnw test
```

## Testing

The backend test suite includes tests for payment validation, amount safety, payment lifecycle behavior, provider response mapping, signature verification, and reconciliation.

Run the full backend test suite:

```cmd
mvnw.cmd test
```

Run frontend linting and production compilation:

```bash
npm run lint
npm run build
```

Execute these commands from their respective `backend/` and `frontend/` directories. Report test results only for the branch and code version actually tested.

## Deployment

The repository contains a Dockerfile for the Spring Boot backend and Vercel configuration for the Vite frontend. The intended hosting arrangement is:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render (Docker) |
| Database | TiDB |

Before deploying:

1. Configure backend environment variables securely.
2. Set the frontend API base URL.
3. Set the production frontend origin and verify CORS.
4. Configure database connectivity and TLS.
5. Configure OAuth redirect URLs.
6. Verify email-provider configuration.
7. Verify health checks and application logs.
8. Test authentication, booking, billing, and payment workflows with test accounts.

See [Deployment Documentation](docs/deployment.md) for additional guidance.

## Security

Security-related implementation includes:

- Spring Security request authorization.
- JWT authentication for REST APIs.
- Role-based access control.
- Google OAuth 2.0 login.
- Refresh-token session handling.
- Password hashing.
- Server-side ownership and workflow validation.
- Payment amount and signature validation.
- CORS configuration for configured frontend origins.

Keep credentials outside source control. A list of security features should not be interpreted as a completed independent security audit.

## Payment Integration

The project contains two distinct payment paths:

1. **Simulated payment workflows** for exercising payment states, attempts, and receipts during development.
2. **Razorpay Test Mode integration**, including provider order creation, checkout verification, and webhook processing.

The backend configuration explicitly keeps live mode disabled. Test transactions and simulated records do not represent real-money settlement, and test earnings are not actual income. Do not use test credentials for live transactions.

See [Payment Workflow Documentation](docs/payment-workflow.md).

## Documentation

| Document | Description |
|---|---|
| [Architecture](docs/architecture.md) | Application components and responsibilities |
| [API Reference](docs/api-reference.md) | Backend REST endpoint inventory |
| [Database Design](docs/database.md) | Domain models and conceptual relationships |
| [Local Setup](docs/setup.md) | Local development instructions |
| [Deployment](docs/deployment.md) | Hosting configuration and release checklist |
| [Payment Workflow](docs/payment-workflow.md) | Simulated payments and Razorpay Test Mode |
| [Testing](docs/testing.md) | Test commands and regression checklist |
| [Changelog](CHANGELOG.md) | Development milestones |

## Project Status

LocalWorker is an actively developed portfolio project. Core authentication, role-based workspaces, service booking, job management, billing, and payment test workflows are implemented.

The project continues to receive incremental improvements. Further work includes expanding worker scheduling capabilities, independent database concurrency verification, and a complete production-readiness review.

## License

This project is **proprietary** and is provided under an **All Rights Reserved** notice. No permission is granted to copy, modify, redistribute, or create derivative works from this repository without prior written permission from the copyright holder. See the [`LICENSE`](LICENSE) file for the full notice.

## Author

**Harshal Darandale**

- GitHub: [@harshal-269](https://github.com/harshal-269)
- Repository: [Worker-Management](https://github.com/harshal-269/Worker-Management)

---

Built as a full-stack engineering project to explore secure REST API development, role-based workflows, transactional business logic, payment integration, and modern frontend development.
