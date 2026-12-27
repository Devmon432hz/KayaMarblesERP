# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Repository audit report (`AUDIT_REPORT.md`).
- Architecture documentation (`docs/ARCHITECTURE.md`).
- Real-world usage documentation (`docs/REAL_WORLD_USAGE.md`).
- Backend test suite using `node:test` (`npm test`).
- GitHub Actions CI (install, test, frontend build) and dependency audit workflow.
- Open-source infrastructure: MIT license, contributing guide, code of conduct,
  security policy, issue and pull request templates.
- Configurable backend port via `PORT` environment variable (`.env.example`).

### Changed

- Backend now binds to `127.0.0.1` by default (was all interfaces).
- Electron `webPreferences` now explicitly enables `contextIsolation` and
  disables `nodeIntegration`.
- `package.json` metadata corrected (name, description, license, repository).
- `.gitignore` extended to exclude all SQLite runtime artifacts, generated
  reports/invoices, and environment files.
- Removed accidentally committed SQLite WAL/SHM files from tracking.
- Dependency updates via `npm audit fix` (frontend toolchain vulnerabilities
  resolved).

### Security

- Removed committed `database/*.sqlite-shm` / `*.sqlite-wal` artifacts that
  could contain production business data.

## [1.0.0] - 2026-12-27

### Added

- Initial public release of KayaMarblesERP: offline-first Electron desktop ERP
  for marble manufacturing and trading.
- Modules: dashboard, orders, customers, suppliers, inventory, production
  batches, cost calculator, expenses, GST invoicing with PDF export, sales
  reports (Excel), analytics, targets/KPIs, factory logs, role-based navigation.
