# Security Policy

## Supported Versions

KayaMarblesERP is pre-1.0 software under active development. Security fixes are
applied to the latest commit on `main`; there are no long-term-support branches
yet.

| Version | Supported |
| ------- | --------- |
| main    | ✅        |
| < 1.0   | ❌        |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report privately via GitHub's [private vulnerability reporting](https://github.com/Devmon432hz/KayaMarblesERP/security/advisories/new)
("Report a vulnerability" under the Security tab). If that is unavailable,
contact the repository owner directly.

Please include:

- A description of the vulnerability and its potential impact.
- Steps to reproduce or a proof of concept.
- The affected component (backend API, Electron shell, frontend, build).

You can expect an acknowledgement within a few days. We will coordinate a fix
and disclosure timeline with you.

## Security notes for users of this application

- The backend binds to `127.0.0.1` only. Do not change this to expose the API
  on a network without adding real authentication first.
- The `x-user` / `x-role` headers are a UI convenience, **not** authentication.
  Anyone who can reach the API port can assert any role.
- The local SQLite database contains your business data. Keep it out of version
  control, backups you share, and public issue reports.
- Generated invoices contain a configurable business identity (GSTIN, address).
  Review `backend/server.js` before issuing invoices to customers.
