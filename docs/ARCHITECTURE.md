# Architecture

KayaMarblesERP is a single-repo, offline-first desktop application. There is no
cloud component: all data lives in a local SQLite file on the user's machine.

## Components

### Electron shell — `backend/electron-main.js`

- Creates the application window (1440×900, min 1200×700).
- Spawns `backend/server.js` as a child process. In dev it uses the system
  `node` via `ELECTRON_RUN_AS_NODE`; inside a packaged build the same trick
  runs the bundled Electron binary as Node, so no separate runtime is needed.
- Dev mode loads the Vite dev server (`http://localhost:5173`); packaged or
  `ELECTRON_USE_DIST=1` mode loads `frontend/dist/index.html`.
- `backend/preload.js` exposes a minimal `window.kayaERP` bridge via
  `contextIsolation` (no Node APIs are exposed to the renderer).

### Backend API — `backend/server.js`

- Express 5 server bound to `127.0.0.1` (default port `3001`, override with
  `PORT`).
- All endpoints live under `/api/*` and return JSON.
- `authorize(resource, write)` middleware enforces module-level permissions
  based on the `x-role` header; `getAuth()` reads `x-user`/`x-role`.
  **These headers are self-asserted — they are UI role switching, not
  authentication.**
- `logAction()` writes an audit trail to the `logs` table for mutating
  operations.
- Report endpoints write files into `reports/` (Excel via exceljs) and
  `invoices/` (PDF via pdfkit) and return the file path.

### Database — `backend/db.js`

- `better-sqlite3` (synchronous) with WAL journal mode.
- DB path: `database/kaya_marbles_erp.sqlite` in dev, overridable with
  `KAYA_DB_PATH` (used by the test suite). In packaged builds the Electron
  main process sets `KAYA_DATA_DIR` to the per-user data directory
  (`%APPDATA%/kaya-marbles-erp` on Windows) because `app.asar` is read-only;
  the database and `reports/`/`invoices/`/`analytics/` outputs live there.
- `initDatabase()` creates 10 tables if missing and seeds default users and
  KPI targets:

  `users`, `customers`, `suppliers`, `inventory_items`, `orders`,
  `production_batches`, `expenses`, `invoices`, `logs`, `targets`

- All queries use parameterised statements; the only dynamic SQL is a
  placeholder-count `IN (...)` clause built from bound parameters.

### Frontend — `frontend/src/App.jsx`

- Single-page React 19 app; the entire UI is one component file plus a
  recharts wrapper (`components/DashboardCharts.jsx`).
- API base: `http://localhost:3001/api`, overridable at build time with
  `VITE_API_URL`.
- Role selector in the sidebar maps to `roleMap` (visible modules) while the
  backend independently enforces `roleAccess`.
- Tables are virtualised with `react-window` (`VirtualList`) for large lists.
- Charts are lazy-loaded via `React.lazy`/`Suspense`.

## Request flow

```
User action (React)
  → fetch() to http://127.0.0.1:3001/api/*  (x-user, x-role headers)
  → Express route → authorize() role check → better-sqlite3 query
  → JSON response → React state update → re-render
```

Reports flow: API route → generate file with exceljs/pdfkit → return path →
user opens the file from disk (there is no download endpoint yet).

## Data & privacy

- `database/*.sqlite*`, `reports/`, `invoices/`, `analytics/` are git-ignored.
  Never commit real business records.
- The invoice PDF currently embeds a placeholder GSTIN — configure your own
  business details before issuing real invoices (see SECURITY.md).

## Testing

`npm test` runs `node --test backend/`. Tests spin up the real Express app on
an ephemeral port against a temporary SQLite file (`KAYA_DB_PATH`), covering
schema init, CRUD, GST calculation, role authorisation and report generation.
