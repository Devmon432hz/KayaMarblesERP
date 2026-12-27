const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");
const { db, initDatabase } = require("./db");

const PORT = Number(process.env.PORT) || 3001;
const HOST = "127.0.0.1";
const app = express();

initDatabase();

const dataRoot = process.env.KAYA_DATA_DIR || path.join(__dirname, "..");
for (const dir of ["reports", "invoices", "analytics"]) {
  fs.mkdirSync(path.join(dataRoot, dir), { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const rupee = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const roleAccess = {
  Admin: ["*"],
  "Production Manager": ["dashboard", "orders", "production", "analytics", "logs", "cost"],
  "Inventory Manager": ["dashboard", "inventory", "suppliers", "production", "logs"],
  "Accounts Manager": ["dashboard", "customers", "invoices", "expenses", "reports", "analytics", "logs", "targets", "profit"]
};

function getAuth(req) {
  return {
    username: req.headers["x-user"] || "system",
    role: req.headers["x-role"] || "Admin"
  };
}

function logAction(username, actionType, details) {
  db.prepare("INSERT INTO logs (username, action_type, details) VALUES (?, ?, ?)")
    .run(username || "system", actionType, details);
}

function authorize(resource, write = false) {
  return (req, res, next) => {
    const { role } = getAuth(req);
    const perms = roleAccess[role] || [];
    if (perms.includes("*") || perms.includes(resource)) {
      return next();
    }
    return res.status(403).json({ error: `Role ${role} cannot access ${resource}${write ? " write" : ""}` });
  };
}

app.get("/api/health", (_, res) => res.json({ ok: true, app: "Kaya Marbles ERP" }));

app.get("/api/dashboard", authorize("dashboard"), (_, res) => {
  const ordersToday = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE date(created_at) = date('now', 'localtime')").get().c;
  const pending = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Pending'").get().c;
  const priority = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE priority_level IN ('High', 'Urgent')").get().c;
  const inProduction = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'In Production'").get().c;
  const completed = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status = 'Completed'").get().c;
  const monthlyRevenue = db.prepare("SELECT COALESCE(SUM(total_value), 0) AS total FROM orders WHERE strftime('%Y-%m', created_at)=strftime('%Y-%m','now','localtime') AND status != 'Cancelled'").get().total;
  const monthlyExpenses = db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE strftime('%Y-%m', expense_date)=strftime('%Y-%m','now','localtime')").get().total;
  const inventoryValue = db.prepare("SELECT COALESCE(SUM(stock * unit_cost), 0) AS total FROM inventory_items").get().total;
  const lowStock = db.prepare("SELECT COUNT(*) AS c FROM inventory_items WHERE stock <= reorder_level").get().c;

  const ordersGraph = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS count
    FROM orders
    GROUP BY date(created_at)
    ORDER BY day DESC
    LIMIT 14
  `).all().reverse();

  const revenueGraph = db.prepare(`
    SELECT strftime('%Y-%m', created_at) AS month, COALESCE(SUM(total_value), 0) AS total
    FROM orders
    WHERE status != 'Cancelled'
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all().reverse();

  const expenseBreakdown = db.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) AS total
    FROM expenses
    GROUP BY category
    ORDER BY total DESC
  `).all();

  const profitTrend = db.prepare(`
    SELECT strftime('%Y-%m', created_at) AS month, COALESCE(SUM(total_value), 0) AS revenue
    FROM orders
    WHERE status != 'Cancelled'
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all().reverse();

  res.json({
    stats: {
      ordersToday, pending, priority, inProduction, completed,
      monthlyRevenue, monthlyExpenses, monthlyProfit: monthlyRevenue - monthlyExpenses,
      inventoryValue, lowStock
    },
    charts: { ordersGraph, revenueGraph, expenseBreakdown, profitTrend }
  });
});

app.get("/api/customers", authorize("customers"), (_, res) => res.json(db.prepare("SELECT * FROM customers ORDER BY created_at DESC").all()));
app.post("/api/customers", authorize("customers", true), (req, res) => {
  const { username } = getAuth(req);
  const { customerName, companyName, phone, address, notes } = req.body;
  const info = db.prepare("INSERT INTO customers (customer_name, company_name, phone, address, notes) VALUES (?, ?, ?, ?, ?)")
    .run(customerName, companyName, phone, address || "", notes || "");
  logAction(username, "CUSTOMER_CREATE", `Created customer ${companyName}`);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/suppliers", authorize("suppliers"), (_, res) => res.json(db.prepare("SELECT * FROM suppliers ORDER BY created_at DESC").all()));
app.post("/api/suppliers", authorize("suppliers", true), (req, res) => {
  const { username } = getAuth(req);
  const { supplierName, phone, materialsSupplied, outstandingBalance = 0 } = req.body;
  const info = db.prepare("INSERT INTO suppliers (supplier_name, phone, materials_supplied, outstanding_balance) VALUES (?, ?, ?, ?)")
    .run(supplierName, phone || "", materialsSupplied || "", outstandingBalance);
  logAction(username, "SUPPLIER_CREATE", `Created supplier ${supplierName}`);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/inventory", authorize("inventory"), (_, res) => {
  const items = db.prepare("SELECT *, (stock * unit_cost) AS item_value, CASE WHEN stock <= reorder_level THEN 1 ELSE 0 END AS needs_reorder FROM inventory_items ORDER BY updated_at DESC").all();
  res.json(items);
});
app.post("/api/inventory", authorize("inventory", true), (req, res) => {
  const { username } = getAuth(req);
  const { itemName, category, unit, stock, unitCost, reorderLevel } = req.body;
  const info = db.prepare("INSERT INTO inventory_items (item_name, category, unit, stock, unit_cost, reorder_level) VALUES (?, ?, ?, ?, ?, ?)")
    .run(itemName, category, unit, Number(stock || 0), Number(unitCost || 0), Number(reorderLevel || 0));
  logAction(username, "INVENTORY_CREATE", `Added inventory item ${itemName}`);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/orders", authorize("orders"), (req, res) => {
  const status = req.query.status;
  const q = (req.query.q || "").trim();
  const where = [];
  const params = [];
  if (status) {
    where.push("o.status = ?");
    params.push(status);
  }
  if (q) {
    where.push("(o.order_number LIKE ? OR c.company_name LIKE ? OR c.customer_name LIKE ? OR o.product_type LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  const query = `
    SELECT o.*, c.customer_name, c.company_name
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY o.created_at DESC
  `;
  const orders = db.prepare(query).all(...params);
  res.json(orders);
});
app.post("/api/orders", authorize("orders", true), (req, res) => {
  const { username } = getAuth(req);
  const { customerId, productType, tableSize, quantity, pricePerUnit, priorityLevel, dueDate, notes } = req.body;
  const orderNumber = `KM-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const totalValue = Number(quantity) * Number(pricePerUnit);
  const info = db.prepare(`
    INSERT INTO orders (order_number, customer_id, product_type, table_size, quantity, price_per_unit, total_value, priority_level, due_date, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
  `).run(orderNumber, customerId, productType, tableSize, quantity, pricePerUnit, totalValue, priorityLevel, dueDate, notes || "");
  logAction(username, "ORDER_CREATE", `Created order ${orderNumber} value ${rupee.format(totalValue)}`);
  res.json({ id: info.lastInsertRowid, orderNumber });
});
app.patch("/api/orders/:id/status", authorize("orders", true), (req, res) => {
  const { username } = getAuth(req);
  const { status } = req.body;
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
  logAction(username, "ORDER_STATUS", `Order ${req.params.id} marked ${status}`);
  res.json({ ok: true });
});

app.get("/api/production", authorize("production"), (_, res) => res.json(db.prepare("SELECT * FROM production_batches ORDER BY created_at DESC").all()));
app.post("/api/production", authorize("production", true), (req, res) => {
  const { username } = getAuth(req);
  const { batchName, orderIds, resinUsed, marbleUsed, labourHours, electricityCost, maintenanceCost, progressPercent } = req.body;
  const info = db.prepare(`
    INSERT INTO production_batches (batch_name, order_ids, resin_used, marble_used, labour_hours, electricity_cost, maintenance_cost, progress_percent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(batchName, JSON.stringify(orderIds || []), Number(resinUsed || 0), Number(marbleUsed || 0), Number(labourHours || 0), Number(electricityCost || 0), Number(maintenanceCost || 0), Number(progressPercent || 0));
  logAction(username, "PRODUCTION_BATCH", `Created production batch ${batchName}`);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/cost-calculator/:batchId", authorize("cost"), (req, res) => {
  const batch = db.prepare("SELECT * FROM production_batches WHERE id = ?").get(req.params.batchId);
  if (!batch) return res.status(404).json({ error: "Batch not found" });
  const materialCost = (batch.resin_used * 450) + (batch.marble_used * 95);
  const labourCost = batch.labour_hours * 250;
  const totalCost = materialCost + labourCost + batch.electricity_cost + batch.maintenance_cost;
  const orderIds = JSON.parse(batch.order_ids || "[]");
  const qtyData = orderIds.length ? db.prepare(`SELECT COALESCE(SUM(quantity), 1) AS qty, COALESCE(SUM(total_value), 0) AS sales FROM orders WHERE id IN (${orderIds.map(() => "?").join(",")})`).get(...orderIds) : { qty: 1, sales: 0 };
  const costPerTableTop = totalCost / Math.max(qtyData.qty, 1);
  const margin = qtyData.sales > 0 ? ((qtyData.sales - totalCost) / qtyData.sales) * 100 : 0;
  res.json({ materialCost, labourCost, totalCost, costPerTableTop, sellingPrice: qtyData.sales, margin });
});

app.get("/api/expenses", authorize("expenses"), (_, res) => res.json(db.prepare("SELECT * FROM expenses ORDER BY expense_date DESC").all()));
app.post("/api/expenses", authorize("expenses", true), (req, res) => {
  const { username } = getAuth(req);
  const { category, amount, description, expenseDate } = req.body;
  const info = db.prepare("INSERT INTO expenses (category, amount, description, expense_date) VALUES (?, ?, ?, ?)")
    .run(category, Number(amount), description || "", expenseDate);
  logAction(username, "EXPENSE_CREATE", `${category} expense ${rupee.format(amount)}`);
  res.json({ id: info.lastInsertRowid });
});

app.get("/api/invoices", authorize("invoices"), (_, res) => res.json(db.prepare("SELECT i.*, o.order_number, c.company_name FROM invoices i JOIN orders o ON i.order_id=o.id JOIN customers c ON c.id=o.customer_id ORDER BY i.created_at DESC").all()));
app.post("/api/invoices", authorize("invoices", true), (req, res) => {
  const { username } = getAuth(req);
  const { orderId, gstPercent = 18, paymentStatus = "Pending" } = req.body;
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const invoiceNumber = `INV-KM-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const subtotal = order.total_value;
  const taxAmount = subtotal * (Number(gstPercent) / 100);
  const totalAmount = subtotal + taxAmount;
  const info = db.prepare("INSERT INTO invoices (invoice_number, order_id, gst_percent, subtotal, tax_amount, total_amount, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(invoiceNumber, orderId, gstPercent, subtotal, taxAmount, totalAmount, paymentStatus);
  logAction(username, "INVOICE_CREATE", `Generated invoice ${invoiceNumber}`);
  res.json({ id: info.lastInsertRowid, invoiceNumber });
});

app.get("/api/profit", authorize("profit"), (_, res) => {
  const revenue = db.prepare("SELECT COALESCE(SUM(total_value), 0) AS total FROM orders WHERE status != 'Cancelled'").get().total;
  const expenses = db.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM expenses").get().total;
  const productionCosts = db.prepare("SELECT COALESCE(SUM((resin_used * 450) + (marble_used * 95) + (labour_hours * 250) + electricity_cost + maintenance_cost), 0) AS total FROM production_batches").get().total;
  res.json({ revenue, expenses, productionCosts, netProfit: revenue - expenses - productionCosts });
});

app.get("/api/analytics", authorize("analytics"), (_, res) => {
  const bestCustomer = db.prepare(`
    SELECT c.company_name, COALESCE(SUM(o.total_value), 0) AS revenue
    FROM customers c LEFT JOIN orders o ON c.id = o.customer_id
    GROUP BY c.id ORDER BY revenue DESC LIMIT 1
  `).get();
  const topProduct = db.prepare(`
    SELECT product_type, COALESCE(SUM(total_value), 0) AS revenue
    FROM orders GROUP BY product_type ORDER BY revenue DESC LIMIT 1
  `).get();
  const highestExpense = db.prepare(`
    SELECT category, COALESCE(SUM(amount), 0) AS total
    FROM expenses GROUP BY category ORDER BY total DESC LIMIT 1
  `).get();
  res.json({ bestCustomer, topProduct, highestExpense });
});

app.get("/api/logs", authorize("logs"), (_, res) => res.json(db.prepare("SELECT * FROM logs ORDER BY created_at DESC LIMIT 500").all()));
app.get("/api/targets", authorize("targets"), (_, res) => res.json(db.prepare("SELECT * FROM targets ORDER BY id DESC LIMIT 1").get()));
app.post("/api/targets", authorize("targets", true), (req, res) => {
  const { username } = getAuth(req);
  const { monthlyRevenueTarget, monthlyOrderTarget, yearlyGrowthTarget } = req.body;
  db.prepare("INSERT INTO targets (monthly_revenue_target, monthly_order_target, yearly_growth_target) VALUES (?, ?, ?)")
    .run(Number(monthlyRevenueTarget), Number(monthlyOrderTarget), Number(yearlyGrowthTarget));
  logAction(username, "TARGET_UPDATE", "Updated KPI targets");
  res.json({ ok: true });
});

app.get("/api/reports/sales", authorize("reports"), (_, res) => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Sales");
  sheet.columns = [
    { header: "Order Number", key: "order_number", width: 20 },
    { header: "Company", key: "company_name", width: 30 },
    { header: "Status", key: "status", width: 20 },
    { header: "Total Value", key: "total_value", width: 20 }
  ];
  const rows = db.prepare("SELECT o.order_number, c.company_name, o.status, o.total_value FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC").all();
  rows.forEach((row) => sheet.addRow(row));

  const reportDir = path.join(dataRoot, "reports");
  fs.mkdirSync(reportDir, { recursive: true });
  const filePath = path.join(reportDir, `sales-report-${Date.now()}.xlsx`);
  workbook.xlsx.writeFile(filePath).then(() => res.json({ filePath }));
});

app.get("/api/reports/invoice/:invoiceId/pdf", authorize("reports"), (req, res) => {
  const invoice = db.prepare(`
    SELECT i.*, o.order_number, c.customer_name, c.company_name, c.address
    FROM invoices i
    JOIN orders o ON i.order_id = o.id
    JOIN customers c ON o.customer_id = c.id
    WHERE i.id = ?
  `).get(req.params.invoiceId);
  if (!invoice) return res.status(404).json({ error: "Invoice not found" });

  const invoiceDir = path.join(dataRoot, "invoices");
  fs.mkdirSync(invoiceDir, { recursive: true });
  const outPath = path.join(invoiceDir, `${invoice.invoice_number}.pdf`);
  const doc = new PDFDocument({ margin: 36 });
  doc.pipe(fs.createWriteStream(outPath));
  doc.rect(30, 30, 535, 80).stroke("#16407a");
  doc.fontSize(20).fillColor("#16407a").text("Kaya Marbles", 42, 50);
  doc.fontSize(10).fillColor("#111111").text("Epoxy Marble Tabletops Manufacturing", 42, 75);
  doc.text("GSTIN: 29ABCDE1234F1Z5", 42, 90);
  doc.fontSize(15).fillColor("#111111").text("TAX INVOICE", 420, 55, { align: "right", width: 130 });
  doc.fontSize(10).text(`Invoice #: ${invoice.invoice_number}`, 380, 78, { align: "right", width: 170 });
  doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString("en-IN")}`, 380, 95, { align: "right", width: 170 });

  doc.fontSize(11).text("Bill To:", 42, 130);
  doc.text(`${invoice.customer_name} (${invoice.company_name})`, 42, 145);
  doc.text(`${invoice.address || "-"}`, 42, 160);
  doc.text(`Order Ref: ${invoice.order_number}`, 42, 175);

  doc.rect(42, 210, 493, 24).fillAndStroke("#16407a", "#16407a");
  doc.fillColor("#ffffff").fontSize(10).text("Description", 50, 217);
  doc.text("Subtotal", 330, 217).text("GST", 400, 217).text("Total", 470, 217);

  doc.fillColor("#111111");
  doc.rect(42, 234, 493, 26).stroke("#d5dbe7");
  doc.text("Epoxy Marble Tabletops Supply", 50, 242);
  doc.text(rupee.format(invoice.subtotal), 320, 242, { width: 70, align: "right" });
  doc.text(rupee.format(invoice.tax_amount), 392, 242, { width: 60, align: "right" });
  doc.text(rupee.format(invoice.total_amount), 458, 242, { width: 70, align: "right" });

  doc.fontSize(12).text(`Payment Status: ${invoice.payment_status}`, 42, 292);
  doc.fontSize(10).text("Authorized Signatory", 420, 730, { align: "right", width: 120 });
  doc.moveTo(420, 725).lineTo(535, 725).stroke("#222");
  doc.end();
  logAction(getAuth(req).username, "INVOICE_EXPORT", `Exported PDF ${invoice.invoice_number}`);
  res.json({ filePath: outPath });
});

let serverInstance;
function startServer(port = PORT) {
  if (serverInstance) return serverInstance;
  serverInstance = app.listen(port, HOST, () => console.log(`Kaya Marbles ERP backend running at http://${HOST}:${port}`));
  return serverInstance;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
