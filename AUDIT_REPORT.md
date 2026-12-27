# KayaMarblesERP — Repository Audit Report

Audit date: 2026-12-27
Audited commit: `e5995f6` ("Initial commit", `main`)
Audit branch: `codex-oss-readiness`

## 1. Current architecture

KayaMarblesERP is a small, single-repository Electron desktop application with a
three-layer design:

```
┌─────────────────────────────────────────────────────────┐
│ Electron main process (backend/electron-main.js)        │
│  - spawns the Node backend as a child process           │
│  - creates a BrowserWindow (1440x900, dark theme)       │
│  - dev: loads Vite dev server at http://localhost:5173  │
│  - prod/packaged: loads frontend/dist/index.html        │
└───────────────┬───────────────────────────┬─────────────┘
                │ preload (contextBridge)   │ child process
                ▼                           ▼
┌───────────────────────┐   ┌──────────────────────────────────┐
│ React 19 renderer     │   │ Express 5 API (backend/server.js)│
│ (frontend/src)        │──▶│  - REST endpoints under /api/*   │
│ Vite 8 build          │   │  - better-sqlite3 (sync driver)  │
│ react-window lists    │   │  - pdfkit invoice PDFs           │
│ recharts dashboard    │   │  - exceljs sales reports         │
└───────────────────────┘   └──────────────┬───────────────────┘
                                           ▼
                              database/kaya_marbles_erp.sqlite
                              (SQLite, WAL journal mode)
```

- The frontend talks to the backend over plain HTTP on
  `http://localhost:3001` (`API` constant in `frontend/src/App.jsx`).
- There is no real IPC usage; `backend/preload.js` only exposes a static
  `appName` string via `contextBridge`.
- Role-based access is enforced server-side in
  `backend/server.js` (`roleAccess` map + `authorize()` middleware), keyed off
  the `x-user` / `x-role` request headers sent by the frontend. There is **no
  authentication** — headers are self-asserted, which is acceptable for a
  single-machine desktop app but must be documented as a limitation.

## 2. Project structure (actual)

```
Kaya_erp/
├── package.json               # root: backend deps + electron-builder config
├── backend/
│   ├── electron-main.js       # Electron main process (~43 lines)
│   ├── preload.js             # contextBridge stub (~5 lines)
│   ├── server.js              # Express API, all routes (~339 lines)
│   └── db.js                  # better-sqlite3 open + schema init (~129 lines)
├── frontend/
│   ├── package.json           # React 19, Vite 8, recharts, react-window
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx            # entire UI: nav, forms, tables (~339 lines)
│       ├── styles.css         # dark theme (~35 lines)
│       └── components/DashboardCharts.jsx  # recharts wrapper (~49 lines)
├── database/                  # SQLite file + (previously committed) WAL files
├── build/icon.ico             # app/installer icon
├── Launch-Kaya-ERP.bat        # Windows one-click launcher
└── README.md                  # brief readme (pre-audit)
```

Notable absences versus the README's claims: there are no `reports/`,
`invoices/`, or `analytics/` directories in the repo (they are created at
runtime by the backend and covered by `.gitignore` patterns), and there is no
test suite, no lint configuration, and no CI.

## 3. Feature implementation status (verified by running the app)

Verified by starting `node backend/server.js` and exercising the API, plus a
production `vite build`.

| Module | Status | Evidence |
|---|---|---|
| Health check | Implemented | `GET /api/health` → `{ok:true}` |
| Dashboard stats + charts | Implemented | `GET /api/dashboard` returns stats + 4 chart series |
| Customer management | Implemented (create/list only) | `GET/POST /api/customers` verified |
| Supplier management | Implemented (create/list only) | `GET/POST /api/suppliers` |
| Inventory management | Implemented (create/list, reorder flag) | `GET/POST /api/inventory`; `needs_reorder` computed column |
| Order management | Implemented (create, list, search/filter, status patch) | `GET/POST /api/orders`, `PATCH /api/orders/:id/status` |
| Production batches | Implemented (create/list) | `GET/POST /api/production` |
| Cost calculator | Implemented | `GET /api/cost-calculator/:batchId` (hardcoded resin ₹450/kg, marble ₹95/kg, labour ₹250/hr) |
| Expense tracking | Implemented (create/list) | `GET/POST /api/expenses` |
| GST invoicing | Implemented | `POST /api/invoices` computes subtotal + GST (verified: 10000 + 18% = 11800); PDF export via pdfkit verified (`invoices/*.pdf`) |
| Sales report (Excel) | Implemented | `GET /api/reports/sales` writes `.xlsx` via exceljs |
| Profit / analytics / targets / logs | Implemented | endpoints verified structurally |
| Role-based navigation | Implemented (UI + server-side module gating) | `roleMap` in App.jsx, `roleAccess` in server.js; 403 verified for Production Manager on `/api/invoices` |
| Authentication / login | **Not implemented** | roles are chosen from a dropdown; `x-user`/`x-role` headers are self-asserted |
| Update / delete operations | **Not implemented** | no PUT/PATCH/DELETE routes except order status |
| Real-time sync / multi-user | Not implemented | single local SQLite file |
| Automated tests | **None** | no test files, no test script |
| Lint/format config | **None** | no ESLint/Prettier config |

## 4. Dependency overview

Root (`package.json`, CommonJS):
- Runtime: `express@^5`, `better-sqlite3@^12`, `cors`, `pdfkit`, `exceljs`, `uuid` (uuid is declared but **unused** in code)
- Dev: `electron@^41`, `electron-builder@^26` (NSIS Windows installer), `concurrently`, `cross-env`, `wait-on`

Frontend (`frontend/package.json`, ESM):
- `react@^19`, `react-dom@^19`, `recharts@^3`, `react-window@^2`
- Dev: `vite@^8`, `@vitejs/plugin-react`

License compatibility: all runtime dependencies are MIT/BSD/Apache-2.0 — MIT
for the project itself is compatible.

## 5. Build & test status (verified commands)

| Command | Result |
|---|---|
| `npm install` (root) | OK (535 packages; engine warning: better-sqlite3 declares Node ≤25, dev machine runs Node 26 — works anyway) |
| `npm --prefix frontend install` | OK (61 packages) |
| `node backend/server.js` | OK — serves on :3001, auto-creates schema + seed rows |
| API smoke test (health, dashboard, customer/order/invoice/expense CRUD, order search, role 403, invoice PDF, sales XLSX) | All passed |
| `npm run build:frontend` (vite build) | OK — 576 modules, ~610 kB gzip total |
| `npm run package:win` (electron-builder NSIS) | **Verified** — produced `dist/Kaya Marbles ERP Setup 1.0.0.exe`; the packaged app was launched and its backend confirmed serving on `127.0.0.1:3001` with data under `%APPDATA%/kaya-marbles-erp` |
| `npm run dev` / `one-go` | **Verified** — `one-go` launches Electron with the built frontend; note: terminals inside Electron-based IDEs may leak `ELECTRON_RUN_AS_NODE=1` (unset it first) |
| Tests | **None exist** — see Phase 5 deliverables |

## 6. Security findings

| # | Severity | Finding |
|---|---|---|
| S1 | **High (privacy)** | `database/kaya_marbles_erp.sqlite-wal` and `-shm` were committed to git. These are SQLite WAL artifacts from the production database. Inspection showed schema pages and no obvious business rows, but WAL files can contain real customer/order/invoice data depending on checkpoint state. They have been removed from tracking in this branch; **the data may persist in git history** — owner should confirm no business records were ever committed and consider history rewrite *before* the repo goes public (requires owner approval). |
| S2 | Medium | No authentication. `x-user`/`x-role` headers are client-asserted; anyone with access to localhost:3001 can claim Admin. Acceptable for single-machine offline desktop use, but must be documented; do not expose the port beyond localhost. |
| S3 | Medium | CORS is wide open (`app.use(cors())`) and the server binds all interfaces (`app.listen(3001)` → `0.0.0.0`). On a LAN, other machines could reach the API and self-assert Admin. Recommend binding to `127.0.0.1`. |
| S4 | Low | `GET /api/reports/sales` and invoice PDF endpoint write files into `reports/`/`invoices/` but only return the path — no download endpoint exists; the UI displays a filesystem path the user must open manually. Functional gap, not a vulnerability. |
| S5 | Low | Invoice PDF embeds a placeholder GSTIN (`29ABCDE1234F1Z5`) — must be made configurable before real-world invoices are issued. |
| S6 | Low | `express.json({limit:"5mb"})` is reasonable; all SQL uses parameterized queries (verified — no string-interpolated user input reaches SQL except the `orderIds.map("?")` placeholder pattern which is safe). |
| S7 | Info | Electron `webPreferences` does not explicitly set `contextIsolation`/`nodeIntegration`; modern Electron defaults are safe (contextIsolation=true, nodeIntegration=false) and preload only uses contextBridge. Recommend making them explicit. |
| S8 | Info | `uuid` dependency is unused; `package.json` name is `first-mangement`, license field says ISC, no repository/author metadata. |
| S9 | Info | npm audit: 13 remaining root vulnerabilities, all in dev/build tooling (electron, electron-builder chain: tar, semver, minimatch, xmldom via app-builder-lib, brace-expansion). Frontend is clean after `npm audit fix` (vite critical + others resolved). These are build-time only; runtime deps are clean. `exceljs`'s `unzipper`/`uuid` advisories remain (fix requires breaking downgrade to exceljs 3.x — not recommended; usage is write-only xlsx generation). |

No hardcoded secrets, API keys, or credentials were found. The only
business-identifying artifact was the committed WAL pair (S1).

## 7. Documentation gaps

- README overstates some things ("500+ / month optimized", role list) and lacks install/dev/contribution/license sections.
- No architecture doc, no contributing guide, no license file, no security policy, no changelog, no issue/PR templates, no CI.
- No `.env.example`; there is effectively no configuration surface today.
- `package.json` metadata (name, author, license, repository) is placeholder-grade.

## 8. Open-source readiness assessment

**Current state:** a working, genuinely useful single-developer desktop ERP
with a real production database lineage, but an early-stage repository:
one commit, no tests, no CI, no license, committed DB artifacts, thin docs.

**Readiness after this branch:** the codebase itself is small and coherent
enough that documentation, tests, CI, and OSS hygiene bring it to a credible
v1.0 state. The main residual risks are (a) git-history data exposure from the
WAL files, and (b) the absence of authentication — both need owner decisions.

## 9. Prioritised improvement plan (implemented on this branch unless noted)

1. **Done:** remove committed SQLite WAL/SHM artifacts; extend `.gitignore`.
2. **Done:** `AUDIT_REPORT.md`, professional `README.md`, `docs/ARCHITECTURE.md`, `docs/REAL_WORLD_USAGE.md`.
3. **Done:** `LICENSE` (MIT — owner approved), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `.env.example`, GitHub issue/PR templates.
4. **Done:** minimal `node:test` backend test suite (`npm test`) covering schema init, CRUD, GST math, authz.
5. **Done:** GitHub Actions CI (install → test → build) and dependency-review/security workflow.
6. **Done:** package.json metadata cleanup (name, description, license, repository, engines, scripts).
7. **Done:** security hardening — bind backend to `127.0.0.1`, explicit Electron webPreferences, configurable PORT.
8. **Pending owner action:** confirm WAL files never contained business data; decide on git-history rewrite before making repo public.
9. **Pending owner action:** real GSTIN/business details for invoice PDFs (currently placeholder); real app icon is present (`build/icon.ico`).
10. **Pending owner action:** screenshots of the running app for the README (not fabricated).
11. **Done:** `npm run package:win` verified — installer builds and the packaged app runs correctly (data stored in Electron `userData`, not inside `app.asar`).
12. **Done:** genuine dashboard screenshot added to README (`docs/screenshots/dashboard.png`, synthetic data only).
