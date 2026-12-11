<div align="center">

# LocalWorker

**A full-stack platform for local service discovery, booking and job management.**

`React` · `TypeScript` · `Java 21` · `Spring Boot` · `MySQL / TiDB`

[Architecture](docs/architecture.md) · [Setup](docs/setup.md) · [API](docs/api-reference.md) · [Testing](docs/testing.md)

</div>

## Overview
LocalWorker connects customers with local service professionals and provides separate customer, worker and administrator workspaces. It covers the journey from service discovery to booking, job completion, billing and simulated payment records.

## Features
| Customer | Worker | Administrator |
| --- | --- | --- |
| Discover workers and book services | Manage service offerings | Manage service categories |
| Track orders and review bills | Accept and complete jobs | Review worker approvals |
| Review workers and download test documents | Submit itemized bills and view test earnings | Monitor platform activity |

Authentication includes email OTP registration, Google OAuth, JWT access tokens and refresh sessions. Booking safeguards include overlap checks and transaction locking.

## Architecture
```mermaid
flowchart LR
    A[React and TypeScript] -->|REST API| B[Spring Boot]
    B --> C[MySQL or TiDB]
    B --> D[Authentication and email]
    B --> E[Offline payment workflow]
```

## Technology stack
- Frontend: React, TypeScript, Vite, Tailwind CSS, Axios, Lucide, jsPDF.
- Backend: Java 21, Spring Boot, Spring Security, JPA, Maven.
- Database: MySQL locally; TiDB for hosted environments.
- Hosting architecture: Vercel frontend and Render backend.

## Getting started
Clone the repository and follow the [local setup guide](docs/setup.md). Keep credentials outside Git.

## Documentation
| Guide | Contents |
| --- | --- |
| [Architecture](docs/architecture.md) | Components and responsibilities |
| [API reference](docs/api-reference.md) | Controller route inventory |
| [Database](docs/database.md) | Domain relationships and persistence |
| [Setup](docs/setup.md) | Local development |
| [Deployment](docs/deployment.md) | Hosting and release checks |
| [Payment workflow](docs/payment-workflow.md) | Simulation and limitations |
| [Testing](docs/testing.md) | Verification checklist |
| [Changelog](CHANGELOG.md) | Development milestones |

## Project status
Portfolio and development demonstration. Payment records, earnings and PDFs are test artifacts, not evidence of real settlement. External Razorpay connectivity is disabled. Database concurrency verification and advanced worker scheduling remain outstanding. No claim of production certification is made.

## Author
[Harshal Darandale](https://github.com/harshal-269)
