# LocalWorker

**A full-stack service marketplace for connecting customers with local service professionals.**

LocalWorker provides separate workspaces for customers, workers, and administrators. Customers can discover professionals, book services, track jobs, review bills, and view payment records. Workers can manage services, respond to bookings, update job progress, and submit bills. Administrators manage users, worker approvals, and the service catalog.

**Live Demo:** [workermanagement.vercel.app](https://workermanagement.vercel.app/)  
**Built with:** Java 21 · Spring Boot · React · TypeScript · MySQL/TiDB

---

## Features

| Customer | Worker | Administrator |
|---|---|---|
| Discover service professionals | Manage profile and services | Manage customer and worker accounts |
| Create and track bookings | Accept or reject bookings | Approve, suspend, and reactivate workers |
| Cancel or request rescheduling | Update job progress | Manage service categories and services |
| Review and approve bills | Submit itemized bills | View administrative overview |
| View payment records and invoices | View job history and earnings records | |

**Platform capabilities**
- JWT authentication, Google OAuth 2.0, email OTP verification, and password reset.
- Role-based authorization and protected workspaces.
- Booking lifecycle and business-rule validation.
- Itemized billing with customer approval or rejection.
- Simulated payment workflows and Razorpay Test Mode checkout.
- Checkout verification and payment webhook processing.
- In-app notifications, responsive layouts, and light/dark themes.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| UI and utilities | React Router, Axios, Lucide React, jsPDF |
| Backend | Java 21, Spring Boot 4.1.1 |
| Security | Spring Security, JWT, Google OAuth 2.0 |
| Persistence | Spring Data JPA, Hibernate |
| Database | MySQL 8, TiDB |
| Build and deployment | Maven Wrapper, npm, Docker, Vercel, Render |

## Architecture

The React frontend communicates with the Spring Boot REST API. The backend handles authentication, authorization, validation, business workflows, payment processing, and persistence.

```mermaid
flowchart LR
    U[Customer / Worker / Admin] --> FE[React + TypeScript]
    FE -->|REST API| BE[Spring Boot]
    BE --> SEC[Security and Authorization]
    BE --> SVC[Business Services]
    SVC --> DB[(MySQL / TiDB)]
    SVC --> PAY[Payment Integration]
    PAY --> RZ[Razorpay Test Mode]
```

## Getting Started

### Prerequisites

- JDK 21
- Node.js and npm
- MySQL 8 or compatible TiDB database
- Git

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

### 3. Configure the backend

Set the required environment variables in your IDE run configuration or local environment. Never commit credentials.

| Variable | Purpose |
|---|---|
| `DB_URL` | JDBC database connection URL |
| `DB_USERNAME` / `DB_PASSWORD` | Database credentials |
| `JWT_SECRET` | JWT signing secret |
| `FRONTEND_URL` | Frontend origin for CORS and redirects |
| `FILE_UPLOAD_DIR` | File upload directory |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |
| `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT` | SMTP server configuration |
| `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` | SMTP credentials |
| `GOOGLE_SCRIPT_URL` | Email-provider integration URL |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay Test Mode credentials |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook signature verification secret |

Some integrations are optional for local development. Features that depend on them require valid credentials and callback URLs.

### 4. Run the backend

From the repository root:

**Windows (PowerShell or Command Prompt):**
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

**macOS / Linux:**
```bash
cd backend
./mvnw spring-boot:run
```

The backend runs on port `8080` by default.

### 5. Run the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The Vite development server is configured for [http://localhost:5174](http://localhost:5174).

The frontend API client defaults to `http://localhost:8080/api`. Set `VITE_API_BASE_URL` to override it.

> **Security:** Never put private credentials in `VITE_*` variables. Frontend environment variables are exposed to the browser.

## Testing

Run backend tests from `backend/`:

**Windows:**
```powershell
.\mvnw.cmd test
```

**macOS / Linux:**
```bash
./mvnw test
```

Run frontend checks from `frontend/`:

```bash
npm run lint
npm run build
```

Run these commands against the branch you intend to verify; this README does not imply that the current checkout has been tested.

## Payments

LocalWorker includes two separate payment paths:

- **Simulated payments** for development and testing of payment states, attempts, and receipts.
- **Razorpay Test Mode** for provider order creation, checkout verification, and webhook processing.

Live payment mode is disabled. Test transactions and simulated records do not represent real-money settlement or actual earnings.

See [Payment Workflow](docs/payment-workflow.md) for details.

## Deployment

The intended deployment setup is:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render (Docker) |
| Database | TiDB |

See [Deployment Guide](docs/deployment.md) for configuration and release considerations.

## Documentation

- [Architecture](docs/architecture.md)
- [API Reference](docs/api-reference.md)
- [Database Design](docs/database.md)
- [Local Setup](docs/setup.md)
- [Deployment Guide](docs/deployment.md)
- [Payment Workflow](docs/payment-workflow.md)
- [Testing Guide](docs/testing.md)
- [Changelog](CHANGELOG.md)

## Project Status

LocalWorker is an actively developed portfolio project. Core authentication, role-based workspaces, service booking, job management, billing, and payment test workflows are implemented. Worker scheduling enhancements and a broader production-readiness review remain ongoing work.

## License

**All Rights Reserved.** This repository is proprietary. No permission is granted to copy, modify, redistribute, or create derivative works without prior written permission from the copyright holder. See [LICENSE](LICENSE).

## Author

**Harshal Darandale** · [GitHub](https://github.com/harshal-269)

---

*Built to explore secure REST API development, role-based workflows, transactional business logic, payment integration, and modern frontend engineering.*
