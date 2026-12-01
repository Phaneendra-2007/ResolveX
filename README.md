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
