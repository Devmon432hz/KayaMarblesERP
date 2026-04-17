# Kaya Marbles Offline ERP

High-end offline manufacturing ERP desktop application for epoxy marble tabletop production.

## Stack

- Electron + React desktop UI
- Node.js backend
- SQLite local database
- Excel/PDF export for reports and invoices

## Project Structure

- `backend` - API server, Electron main process, SQLite logic
- `frontend` - React UI
- `database` - local SQLite database file
- `reports` - generated Excel reports
- `invoices` - generated PDF invoices
- `analytics` - reserved for extended analytics outputs

## Run (One Go)

```bash
npm install
npm --prefix frontend install
npm run one-go
```

This builds the frontend and launches the desktop app in one command.

You can also double-click `Launch-Kaya-ERP.bat` to run in one go.

## Build Windows Desktop Installer (.exe)

1. Put your icon file at `build/icon.ico`
2. Run:

```bash
npm run package:win
```

Installer output will be generated in `dist/`.

The installer creates:
- Desktop app icon shortcut
- Start Menu shortcut

## Dev Mode (with hot reload)

```bash
npm run dev
```

## Core Modules Included

- Smart Dashboard (orders, finance, inventory snapshots)
- Inventory management with reorder flags
- Supplier and customer management
- Order management with status pipeline
- Production batches and cost calculator
- GST invoice generation and payment tracking
- Expense tracking and automated profit engine
- KPI targets and role-based navigation
- Factory logs and report generation
