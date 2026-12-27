# Contributing to KayaMarblesERP

Thanks for your interest in contributing. KayaMarblesERP is a small,
offline-first desktop ERP used in real marble manufacturing operations, so the
golden rule is: **don't break working business workflows.**

## Ground rules

- Keep changes focused and reviewable. Small PRs are merged faster.
- Preserve existing functionality. If a change alters behaviour, say so
  explicitly in the PR description.
- Match the existing code style (plain CommonJS backend, JSX frontend, no
  framework magic).
- No new runtime dependencies without a clear justification in the PR.
- Never commit business data: no `database/*.sqlite*`, `reports/`, `invoices/`,
  or `analytics/` output, and no real customer/supplier/invoice records.
- Never commit secrets, credentials, or real GSTINs.

## Development setup

See the [README](README.md#installation) for prerequisites and install steps.
Quick version:

```bash
npm install
npm --prefix frontend install
npm run dev        # backend :3001 + Vite :5173 + Electron
```

Verify before submitting:

```bash
npm test                 # backend API tests
npm run build:frontend   # production frontend build
```

## Reporting bugs

Use the [bug report issue template](.github/ISSUE_TEMPLATE/bug_report.yml).
Include your OS, Node version, and steps to reproduce.

## Suggesting features

Use the [feature request template](.github/ISSUE_TEMPLATE/feature_request.yml).
Because this app serves a real business, feature requests that describe the
underlying operational problem get priority over implementation-specific asks.

## Pull requests

1. Fork the repo and create a topic branch.
2. Make your change, run `npm test` and `npm run build:frontend`.
3. Open a PR against `main` using the PR template.
4. Be responsive to review feedback.

## Code of Conduct

All contributors are expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
