# KayaMarblesERP

**Offline-first ERP for marble manufacturing and trading** — inventory,
production tracking, supplier & customer management, GST invoicing and
business reporting, running entirely on your own machine.

[![CI](https://github.com/Devmon432hz/KayaMarblesERP/actions/workflows/ci.yml/badge.svg)](https://github.com/Devmon432hz/KayaMarblesERP/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Overview

KayaMarblesERP is a desktop application built for marble businesses that need
reliable day-to-day operations without depending on cloud services or internet
connectivity. It runs as a native Windows application (Electron) backed by a
local SQLite database, so all business data stays on your machine.

It addresses practical problems faced by small marble manufacturing and
trading operations:

- Tracking raw materials and finished goods with reorder alerts
- Managing customer orders through a production pipeline
- Recording production batches and calculating per-unit costs and margins
- Generating GST-compliant invoice PDFs and Excel sales reports
- Tracking expenses and computing profit automatically
- Role-based views for admin, production, inventory and accounts staff

The project is used daily by a real marble business and is under active
development. See [docs/REAL_WORLD_USAGE.md](docs/REAL_WORLD_USAGE.md) for
details on real-world usage (business identity intentionally undisclosed).

## Features

### Implemented

- **Dashboard** — order, revenue, expense, inventory-value and low-stock
  statistics with daily-order, revenue-trend and expense-breakdown charts
- **Orders** — create, search, filter by status, priority levels, due dates,
  status pipeline (Pending → In Production → Completed/Delivered)
- **Customers & Suppliers** — CRM-style records with contact details and
  outstanding balances
- **Inventory** — stock levels, unit costs, item valuation, automatic
  reorder flags
- **Production** — batch tracking (resin, marble, labour hours, electricity,
  maintenance) linked to orders, plus a cost & margin calculator
- **GST Invoicing** — invoice generation with configurable GST %, PDF export
- **Expenses** — categorised expense tracking feeding the profit engine
- **Analytics** — best customer, top product, highest expense category
- **Reports** — Excel sales report export, GST invoice PDF generation
- **KPI targets & factory logs** — targets management and an audit log of
  user actions
- **Role-based access** — Admin, Production Manager, Inventory Manager and
  Accounts Manager roles with module-level permissions enforced server-side

### Partially implemented

- **Authentication** — roles are selectable in the UI and enforced per-module
  on the API, but there is no login/password. Suitable for a trusted
  single-machine deployment; see [SECURITY.md](SECURITY.md).
- **Edit/delete operations** — most modules support create & list; updates
  are currently limited to order status and KPI targets.

### Planned

See the [Roadmap](#roadmap).

## Screenshots

Dashboard view of the running application (sample data):

![KayaMarblesERP dashboard](docs/screenshots/dashboard.png)

> Captured from the real application on Windows. Business data shown is
> synthetic test data only — no real customer or invoice records.

## Technology stack

| Layer      | Technology                                             |
| ---------- | ------------------------------------------------------ |
| Desktop    | Electron 41                                             |
| Frontend   | React 19, Vite 8, recharts, react-window               |
| Backend    | Node.js, Express 5                                      |
| Database   | SQLite via better-sqlite3 (WAL mode)                    |
| Documents  | pdfkit (invoice PDFs), exceljs (Excel reports)          |
| Packaging  | electron-builder (Windows NSIS installer)               |

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│ Electron main process                                    │
│  spawns backend as a Node child process, hosts the window│
└───────────────┬────────────────────────────┬─────────────┘
                │                            │
                ▼                            ▼
┌───────────────────────────┐   ┌────────────────────────────┐
│ React UI (Vite build)     │   │ Express API on 127.0.0.1   │
│ served from dist/ or      │──▶│ /api/* endpoints           │
│ Vite dev server :5173     │   │ role checks, business logic│
└───────────────────────────┘   └─────────────┬──────────────┘
                                              ▼
                                database/kaya_marbles_erp.sqlite
                                (all data stays local)
```

Full details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Installation

### Prerequisites

- **Node.js 20+** (developed on Node 22/26; `better-sqlite3` supports Node 20–25)
- **npm** (ships with Node.js)
- Windows for the packaged installer build; the app also runs from source on
  macOS/Linux for development

### From source

```bash
git clone https://github.com/Devmon432hz/KayaMarblesERP.git
cd KayaMarblesERP

npm install                  # backend + Electron deps
npm --prefix frontend install

npm run dev                  # backend :3001 + Vite :5173 + Electron window
```

The SQLite database and schema are created automatically on first backend
start — no manual initialisation needed. Optionally copy `.env.example` to
`.env` to override the API port (`PORT`, default `3001`).

### One-command launch (after first install)

```bash
npm run one-go               # builds frontend, then launches the desktop app
```

On Windows you can also double-click `Launch-Kaya-ERP.bat`.

### Build the Windows installer

```bash
npm run package:win          # output in dist/
```

Requires a `build/icon.ico` (already included).

## Development

- `npm run dev` — concurrently runs backend, Vite dev server (hot reload) and Electron.
- `npm start` — backend API only, on `http://127.0.0.1:3001`.
- `npm test` — backend test suite (`node:test`, uses a temporary database).
- `npm run build:frontend` — production frontend build into `frontend/dist`.
- Backend port can be changed with `PORT` in `.env`; the frontend API base can
  be overridden at build time with `VITE_API_URL`.
- If you launch the app from a terminal inside an Electron-based IDE
  (VS Code, Windsurf, etc.), unset `ELECTRON_RUN_AS_NODE` first
  (`unset ELECTRON_RUN_AS_NODE` / `$env:ELECTRON_RUN_AS_NODE=$null`) or the
  Electron binary will start in plain Node mode and fail.

Project layout and conventions are documented in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Please read
[CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes.

## Roadmap

Realistic next steps, based on actual gaps found in the codebase audit:

- Edit/delete operations across modules (currently create/list only)
- Real authentication (local user accounts with password hashing)
- Configurable business profile on invoice PDFs (GSTIN, address, logo)
- Data backup/restore and export of the SQLite database
- Stock movement tracking (inward/outward) tied to orders and production
- Broader GST compliance (HSN codes, CGST/SGST/IGST split)
- Automated release builds for Windows/macOS/Linux

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Please also
read the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Please report vulnerabilities privately as described in
[SECURITY.md](SECURITY.md). Note that this application stores sensitive
business data locally; never commit database files or real business records.

## Licence

[MIT](LICENSE) © KayaMarblesERP contributors

## Acknowledgements

Built with [Electron](https://www.electronjs.org/), [React](https://react.dev/),
[Express](https://expressjs.com/), [SQLite](https://sqlite.org/) /
[better-sqlite3](https://github.com/WiseLibs/better-sqlite3),
[Vite](https://vite.dev/), [recharts](https://recharts.org/) and
[react-window](https://github.com/bvaughn/react-window). Invoice PDFs via
[pdfkit](https://pdfkit.org/); Excel reports via
[exceljs](https://github.com/exceljs/exceljs).
