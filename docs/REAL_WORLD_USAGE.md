# Real-World Usage

KayaMarblesERP was built for, and is used daily by, a real marble manufacturing
and trading business. This document describes how the system is actually used.
The business's identity and all customer/supplier records are intentionally
kept private.

## The operational problem

Marble tabletop manufacturing involves tracking several moving parts at once:
raw materials (resin, marble chips, pigments), customer orders with deadlines,
production batches consuming materials and labour, and GST invoicing for
dispatched work. Paper registers and spreadsheets make it easy to lose track
of stock levels, order status, and true per-order profitability — especially
when multiple people (production, inventory, accounts) touch the same data.

## Why offline-first

The business operates from a workshop environment where internet connectivity
cannot be guaranteed. An offline desktop app with a local SQLite database
means:

- No dependency on cloud uptime or connectivity during working hours
- All business data stays on the owner's machine (data privacy)
- No subscription cost — the software runs on a single Windows PC

## How the modules are used

### Inventory management

Raw materials and supplies are recorded with stock quantity, unit cost and a
reorder level. The inventory view flags any item whose stock has fallen to or
below its reorder level (`needs_reorder`), so purchasing decisions are driven
by actual consumption rather than guesswork. Inventory valuation
(stock × unit cost) feeds the dashboard.

### GST invoicing

When an order is ready, an invoice is generated against it. The system
computes subtotal, applies the configured GST percentage (default 18%), and
produces a formatted PDF invoice ready to print or share. Invoice payment
status (Pending / Partially paid / Paid) is tracked per invoice.

### Production management

Customer orders move through a status pipeline (Pending → In Production →
Completed/Delivered). Production batches record the materials consumed
(resin, marble quantities), labour hours, and overheads (electricity,
maintenance), and can be linked to the orders they fulfil. A cost calculator
turns batch inputs into total cost, cost per tabletop and margin percentage —
turning production tracking into a profitability tool.

### Supporting modules

- **Orders** — customer, product type, size, quantity, price, priority, due
  date; searchable and filterable.
- **Customers/Suppliers** — contact and commercial records.
- **Expenses** — categorized spending (raw materials, overheads, etc.).
- **Dashboard/Analytics** — revenue, profit (revenue − expenses − production
  costs), order pipeline and stock health at a glance.
- **Logs** — an audit trail records who created/changed what.
- **Roles** — navigation and API access differ for Admin, Production
  Manager, Inventory Manager and Accounts Manager.

## What we have learned through actual use

- **Single-machine deployment is enough** for a 1–5 user business; the
  role-switching UI covers day-to-day multi-person use without a server.
- **GST invoice generation needed to be fast** — one click from order to PDF.
- **Stock visibility matters more than complex features** — reorder flags and
  inventory valuation are used daily; elaborate MRP features are not.
- **Profit visibility was a genuine gap** before this system — knowing true
  per-batch margin changed pricing decisions.

## What is planned next

- Stock inward/outward movement tracking tied to orders and batches
- Configurable business profile (GSTIN, address, logo) on invoice PDFs
- Data backup/restore tooling
- Edit/delete operations across all modules
- Broader GST features (HSN codes, CGST/SGST/IGST split)

## Evidence & future collection

This document intentionally contains no business metrics. To strengthen public
evidence over time, the maintainer plans to add — with business consent and
full anonymisation:

- Redacted screenshots of each module in daily use
- Anonymised quotes from actual users describing their workflow
- Aggregate (non-identifying) usage statistics if the app gains telemetry
  (opt-in only, off by default)
