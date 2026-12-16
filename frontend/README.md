# LocalWorker Frontend

The LocalWorker frontend is a React single-page application built with React 19, TypeScript, and Vite. It provides public authentication pages and role-specific customer, worker, and administrator workspaces.

For the complete product overview and backend setup, see the [root README](../README.md).

## Technology

- React 19 and TypeScript
- Vite 8
- React Router for client-side routing
- Axios for REST API communication
- Tailwind CSS 4 and component-level CSS
- Lucide React for icons
- jsPDF for invoice and receipt documents

## Requirements

- Node.js and npm
- A running LocalWorker backend (default: `http://localhost:8080`)

## Setup

From this directory:

```bash
npm install
npm run dev
```

The Vite development server is configured for `http://localhost:5174` and uses strict port selection.

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Run TypeScript project builds and create the production bundle |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

Before creating a deployment build:

```bash
npm run lint
npm run build
```

The generated production assets are written to `dist/`.

## API configuration

The Axios client is defined in `src/api/axios.ts`. By default, it sends requests to:

```text
http://localhost:8080/api
```

To point the frontend at another backend, create a local `.env` file in this directory:

```env
VITE_API_BASE_URL=https://your-backend.example.com/api
```

Use the actual backend URL for your environment. Vite exposes `VITE_*` values to browser code, so **never store passwords, API secrets, JWT signing keys, or private provider credentials in frontend environment variables**.

The Axios client includes credential support, attaches the current access token, and coordinates refresh requests when an authenticated API call receives an eligible unauthorized response. The backend must be configured with the matching frontend origin and cookie/CORS settings.

## Source layout

```text
src/
├── api/             # Axios client and API service modules
├── assets/          # Images, logos, and static assets
├── components/      # Shared UI, payment, order, and dashboard components
│   ├── dashboard/
│   ├── theme/
│   └── ui/
├── hooks/           # Reusable customer, worker, and pagination hooks
├── pages/           # Public pages and role-specific screens
│   ├── customer/
│   └── worker/
├── routes/          # Protected route handling
├── types/           # Shared TypeScript domain types
└── utils/           # API errors, booking display, documents, and helpers
```

## Application routes

The main route groups are:

| Route | Purpose |
|---|---|
| `/` | Public landing page |
| `/login` | Sign in |
| `/register` | Registration |
| `/forgot-password` | Password recovery |
| `/oauth2/callback` | OAuth callback handling |
| `/select-role` | Role selection |
| `/customer/dashboard/*` | Customer workspace (CUSTOMER role) |
| `/worker/dashboard/*` | Worker workspace (WORKER role) |
| `/admin/dashboard` | Administrator workspace (ADMIN role) |

Frontend route protection improves navigation and user experience. It is not a security boundary by itself; the backend must independently enforce authorization for every protected operation.

## Themes and shared components

- Theme state and theme controls are managed under `src/components/theme/`.
- Shared UI primitives are under `src/components/ui/`.
- Dashboard layout and reusable workspace components live under `src/components/`.

When adding a page, prefer existing shared components and hooks where appropriate. Keep page-specific styles scoped to their page to avoid unintended changes elsewhere.

## Deployment

The repository includes `vercel.json` for SPA route rewrites. Configure the Vercel project with:

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL` pointing to the deployed backend API

Also configure the backend's allowed frontend origin to match the deployed site.

## Related documentation

- [Project overview and full-stack setup](../README.md)
- [Architecture](../docs/architecture.md)
- [API reference](../docs/api-reference.md)
- [Deployment](../docs/deployment.md)
