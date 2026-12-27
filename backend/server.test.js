const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const tmpDb = path.join(os.tmpdir(), `kaya-test-${process.pid}-${Date.now()}.sqlite`);
process.env.KAYA_DB_PATH = tmpDb;

const { app, startServer } = require("./server");
const { db } = require("./db");

let server;
let base;

const headers = (role = "Admin", user = "Test User") => ({
  "Content-Type": "application/json",
  "x-role": role,
  "x-user": user
});

const api = async (route, options = {}) => {
  const res = await fetch(`${base}${route}`, options);
  return { status: res.status, body: await res.json().catch(() => null) };
};

test.before(async () => {
  server = startServer(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(() => {
  server?.close();
  server?.closeIdleConnections?.();
  db.close();
  for (const suffix of ["", "-shm", "-wal"]) {
    try { fs.unlinkSync(tmpDb + suffix); } catch {}
  }
});

test("health endpoint responds", async () => {
  const { status, body } = await api("/health");
  assert.equal(status, 200);
  assert.equal(body.ok, true);
});

test("database schema initialises with seed data", () => {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
  for (const t of ["users", "customers", "suppliers", "inventory_items", "orders", "production_batches", "expenses", "invoices", "logs", "targets"]) {
    assert.ok(tables.includes(t), `missing table ${t}`);
  }
  assert.ok(db.prepare("SELECT COUNT(*) c FROM users").get().c > 0);
});

test("customer CRUD create + list", async () => {
  const create = await api("/customers", { method: "POST", headers: headers(), body: JSON.stringify({ customerName: "Ravi", companyName: "Test Marble Co", phone: "9000000001" }) });
  assert.equal(create.status, 200);
  const list = await api("/customers");
  assert.ok(list.body.some((c) => c.company_name === "Test Marble Co"));
});

test("order creation computes total value and generates order number", async () => {
  const customer = db.prepare("SELECT id FROM customers LIMIT 1").get();
  const res = await api("/orders", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ customerId: customer.id, productType: "Epoxy Marble Tabletop", tableSize: "6x3", quantity: 3, pricePerUnit: 5000, priorityLevel: "High", dueDate: "2026-02-01" })
  });
  assert.equal(res.status, 200);
  assert.match(res.body.orderNumber, /^KM-\d{4}-\d+$/);
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(res.body.id);
  assert.equal(order.total_value, 15000);
  assert.equal(order.status, "Pending");
});

test("invoice applies GST correctly", async () => {
  const order = db.prepare("SELECT id, total_value FROM orders ORDER BY id DESC LIMIT 1").get();
  const res = await api("/invoices", { method: "POST", headers: headers(), body: JSON.stringify({ orderId: order.id, gstPercent: 18, paymentStatus: "Pending" }) });
  assert.equal(res.status, 200);
  const invoice = db.prepare("SELECT * FROM invoices WHERE id = ?").get(res.body.id);
  assert.equal(invoice.subtotal, order.total_value);
  assert.equal(invoice.tax_amount, order.total_value * 0.18);
  assert.equal(invoice.total_amount, order.total_value * 1.18);
});

test("role-based authorization blocks disallowed modules", async () => {
  const res = await api("/invoices", { headers: headers("Production Manager", "Prod") });
  assert.equal(res.status, 403);
  const ok = await api("/production", { headers: headers("Production Manager", "Prod") });
  assert.equal(ok.status, 200);
});

test("order status can be patched", async () => {
  const order = db.prepare("SELECT id FROM orders ORDER BY id DESC LIMIT 1").get();
  const res = await api(`/orders/${order.id}/status`, { method: "PATCH", headers: headers(), body: JSON.stringify({ status: "In Production" }) });
  assert.equal(res.status, 200);
  assert.equal(db.prepare("SELECT status FROM orders WHERE id = ?").get(order.id).status, "In Production");
});

test("order search filters by query", async () => {
  const res = await api("/orders?q=Test%20Marble");
  assert.equal(res.status, 200);
  assert.ok(res.body.length >= 1);
});

test("expense creation is recorded", async () => {
  const res = await api("/expenses", { method: "POST", headers: headers(), body: JSON.stringify({ category: "Raw materials", amount: 2500, description: "Resin", expenseDate: "2026-12-27" }) });
  assert.equal(res.status, 200);
  const profit = await api("/profit");
  assert.equal(profit.body.expenses, 2500);
});

test("sales report endpoint returns a file path", async () => {
  const res = await api("/reports/sales");
  assert.equal(res.status, 200);
  assert.match(res.body.filePath, /sales-report-\d+\.xlsx$/);
});
