<<<<<<< HEAD
# ResolveX — AI Complaint Resolution & Prevention SaaS

> *"Don't just resolve complaints. Prevent them from happening again."*

ResolveX is a multi-tenant SaaS platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL + Prisma**, **Auth.js v5**, **Recharts**, and **Google Gemini AI**.

---

## Core Modules

1. **Super Admin (`/super-admin`)**: Platform governance, business provisioning/suspension, aggregate analytics, complaint spike alerts, Gemini API usage/cost tracking, subscription controls, system health, audit logs, and CSV/JSON reports.
2. **Business Admin (`/business`)**: Unified operations workspace (no fragmented manager/employee dashboards) with RBAC permissions, branch & department management, complaint triage/assignment/SLA tracking, customer communication, CSAT/NPS analytics, **Prevention Intelligence Center**, Level-3 AI approval queue, and commercial billing/quota management.
3. **Customer Portal (`/customer` & `/submit/[businessSlug]`)**: Mobile-friendly customer intake, live status tracking, verified business updates (internal notes strictly excluded), follow-up replies, satisfaction ratings, notifications, and the **Customer AI Assistant** with mandatory confirmation before complaint submission.

---

## Centralized Gemini AI & 3-Level Autonomy

All Gemini calls run server-side through `AiAgentOrchestrator` (`@google/genai`), protected by `AiPermissionService`, `AiContextService`, `AiToolRegistry`, `AiExecutionService`, `AiUsageTrackingService`, and `AiAuditService`:

- **Level 1 (Auto-Analyze):** Classification, summarization, sentiment, urgency scoring, duplicate detection, and root-cause hypotheses.
- **Level 2 (Configurable Automation):** Optional assignment, SLA escalation, and preventive task workflows protected by idempotency keys.
- **Level 3 (Human Approval Required):** Refunds, compensation, account suspension, deletions, and permission changes always queue in `AiActionApproval` until explicitly approved by an authorized Business Admin.

---

## Local Setup & Database Migration

1. Copy `.env.example` to `.env` (and `.env.local` if desired) and configure:
   - `DATABASE_URL` (PostgreSQL / Neon pooled runtime connection string)
   - `DIRECT_URL` (PostgreSQL / Neon direct unpooled connection string for Prisma migrations)
   - `AUTH_SECRET` (`openssl rand -base64 32`)
   - `GEMINI_API_KEY` (Google Gemini API key, server-side only)
2. Generate Prisma Client & apply migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   npm run db:verify
   ```
3. Run development server:
   ```bash
   npm run dev
   ```

### Seeded Pilot Credentials (`npm run db:seed`)

- **Super Admin:** `superadmin@resolvex.io` / `ResolveX#Admin2026!`
- **Business Admin (SwiftCart Logistics):** `admin@swiftcart.io` / `Business#2026!`
- **Business Ops Lead:** `ops@swiftcart.io` / `Business#2026!`
- **Customer:** `alice@customer.io` / `Customer#2026!`

---

## Verification & Deployment (Vercel)

```bash
npm test          # Vitest security, isolation, AI, and domain tests
npm run lint      # ESLint checks
npx tsc --noEmit  # Strict TypeScript check
npm run build     # Production Next.js build
```

For **Vercel** deployment:
1. Connect repository to Vercel (`vercel.json` runs `npx prisma generate && npm run build`).
2. Add `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and `GEMINI_API_KEY` in Vercel Environment Variables.
3. Run `npx prisma migrate deploy` and `npm run db:seed` against your production PostgreSQL database before pilot launch.
=======
# ResolveX Frontend

ResolveX is a responsive React and Vite frontend for a universal complaint and feedback platform. It includes five role-based demo portals, a shared top navigation shell, complaint workflows, analytics, and a localStorage-backed mock data layer.

## Run locally

Requirements: Node.js 20.19+ or 22.12+ and npm.

```bash
npm install
npm run dev
```

Vite prints the local development URL after startup. Create a production build with `npm run build`; preview it with `npm run preview`.

## Demo accounts

All demo passwords are `demo123`.

| Portal | Email |
| --- | --- |
| Super Admin | `admin@resolvex.demo` |
| Business Admin | `business@resolvex.demo` |
| Manager | `manager@resolvex.demo` |
| Employee | `employee@resolvex.demo` |
| Customer | `customer@resolvex.demo` |

Authentication is for frontend demonstration only. It does not provide production security. A real backend must enforce authentication, authorization, and tenant isolation.

## Features

- Five role-specific navigation menus and dashboard views.
- Complaint submission, detail view, status history, comments, assignment, status and priority updates, resolution confirmation, and reopening.
- Complaint search, status and priority filters, sorting, CSV export, and browser-local persistence.
- Sample analytics charts, business cards, employee and team lists, notifications, profile preferences, and feedback ratings.
- Responsive layouts, mobile navigation, toasts, confirmation-style modal dialogs, and form validation.
- Axios client configured for a future API at `VITE_API_BASE_URL`.

## Structure

```text
src/
  components/       Shared badges, dialogs, stats, charts, and complaint form
  context/          Authentication context
  data/             Demo businesses, complaints, portal navigation, credentials
  layouts/          Responsive application shell and top navigation
  pages/            Login and registration pages
  services/         Axios client and mock service layer
  styles/           Global responsive design system
  App.jsx           Routes, dashboards, portal pages, and complaint workflows
  main.jsx          React entry point
```

## API integration

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` to the Java/Spring Boot API base. Axios is initialized in `src/services/api.js`. Replace service methods in `src/services/index.js` with API calls when the backend is available. Current mock records live in `localStorage` under `rx_complaints`, `rx_user`, and `rx_notifications`; clear those keys in browser dev tools to reset the demo state.

Sample businesses include ABC Hospitals, XYZ Restaurants, and PQR Shopping Mall. Tenant scoping in this frontend is illustrative only and is not a security boundary.
>>>>>>> e1dc1e3c22e68f6acba7adc339510f5ad71889cc
