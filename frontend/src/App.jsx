import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { List as VirtualList } from "react-window";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
const navItems = ["Dashboard", "Orders", "Customers", "Suppliers", "Inventory", "Production", "Invoices", "Expenses", "Analytics", "Reports", "Logs", "Settings"];
const roleMap = {
  Admin: navItems,
  "Production Manager": ["Dashboard", "Orders", "Production", "Analytics", "Logs"],
  "Inventory Manager": ["Dashboard", "Inventory", "Suppliers", "Production", "Logs"],
  "Accounts Manager": ["Dashboard", "Customers", "Invoices", "Expenses", "Analytics", "Reports", "Logs", "Settings"]
};

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const DashboardCharts = lazy(() => import("./components/DashboardCharts"));

const defaultForms = {
  customer: { customerName: "", companyName: "", phone: "", address: "", notes: "" },
  supplier: { supplierName: "", phone: "", materialsSupplied: "", outstandingBalance: 0 },
  inventory: { itemName: "", category: "Raw Material", unit: "kg", stock: 0, unitCost: 0, reorderLevel: 0 },
  order: { customerId: "", productType: "Epoxy Marble Tabletop", tableSize: "6x3", quantity: 1, pricePerUnit: 0, priorityLevel: "Medium", dueDate: "", notes: "" },
  production: { batchName: "", orderIds: "", resinUsed: 0, marbleUsed: 0, labourHours: 0, electricityCost: 0, maintenanceCost: 0, progressPercent: 0 },
  invoice: { orderId: "", gstPercent: 18, paymentStatus: "Pending" },
  expense: { category: "Raw materials", amount: 0, description: "", expenseDate: new Date().toISOString().slice(0, 10) }
};

export default function App() {
  const [active, setActive] = useState("Dashboard");
  const [role, setRole] = useState("Admin");
  const [username, setUsername] = useState("Admin User");
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [production, setProduction] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [logs, setLogs] = useState([]);
  const [targets, setTargets] = useState(null);
  const [msg, setMsg] = useState("");
  const [orderFilter, setOrderFilter] = useState({ q: "", status: "" });
  const [form, setForm] = useState(defaultForms);
  const [loadedModules, setLoadedModules] = useState({});

  const api = async (path, options = {}) => {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "x-role": role,
        "x-user": username,
        ...(options.headers || {})
      }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  const load = async (path, setter) => setter(await api(path, { method: "GET" }));
  const moduleLoaders = useMemo(() => ({
    Dashboard: () => Promise.all([load("/dashboard", setDashboard), load("/targets", setTargets)]),
    Orders: () => Promise.all([load("/orders", setOrders), load("/customers", setCustomers)]),
    Customers: () => load("/customers", setCustomers),
    Suppliers: () => load("/suppliers", setSuppliers),
    Inventory: () => load("/inventory", setInventory),
    Production: () => load("/production", setProduction),
    Invoices: () => load("/invoices", setInvoices),
    Expenses: () => load("/expenses", setExpenses),
    Analytics: () => load("/analytics", setAnalytics),
    Reports: () => load("/invoices", setInvoices),
    Logs: () => load("/logs", setLogs),
    Settings: () => load("/targets", setTargets)
  }), [role, username]);

  const loadActiveModule = async (moduleName, force = false) => {
    const loader = moduleLoaders[moduleName];
    if (!loader) return;
    if (!force && loadedModules[moduleName]) return;
    try {
      await loader();
      setLoadedModules((prev) => ({ ...prev, [moduleName]: true }));
      setMsg("");
    } catch (error) {
      setMsg(error.message);
    }
  };

  const refresh = async () => {
    await loadActiveModule(active, true);
  };

  useEffect(() => {
    setLoadedModules({});
  }, [role]);

  useEffect(() => {
    loadActiveModule(active, false);
  }, [active, role]);
  const perms = useMemo(() => roleMap[role] || navItems, [role]);
  const updateForm = (key, field, value) => setForm((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  const save = async (path, payload, resetKey) => {
    try {
      await api(path, { method: "POST", body: JSON.stringify(payload) });
      setMsg("Saved successfully.");
      setForm((prev) => ({ ...prev, [resetKey]: defaultForms[resetKey] }));
      await loadActiveModule(active, true);
      if (active !== "Dashboard") {
        setLoadedModules((prev) => ({ ...prev, Dashboard: false }));
      }
    } catch (error) {
      setMsg(error.message);
    }
  };

  const runOrderSearch = async () => {
    const params = new URLSearchParams();
    if (orderFilter.q) params.set("q", orderFilter.q);
    if (orderFilter.status) params.set("status", orderFilter.status);
    try {
      setOrders(await api(`/orders?${params.toString()}`));
      setLoadedModules((prev) => ({ ...prev, Orders: true }));
    } catch (error) {
      setMsg(error.message);
    }
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>Kaya Marbles ERP</h2>
        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Current user" />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {Object.keys(roleMap).map((r) => <option key={r}>{r}</option>)}
        </select>
        {navItems.map((item) => (
          <button key={item} disabled={!perms.includes(item)} className={active === item ? "active" : ""} onClick={() => setActive(item)}>{item}</button>
        ))}
      </aside>
      <main className="main">
        <header><h1>{active}</h1><button onClick={refresh}>Refresh</button></header>
        {msg ? <p className="status">{msg}</p> : null}

        {active === "Dashboard" && dashboard && (
          <section className="grid">
            {Object.entries(dashboard.stats).map(([k, v]) => <article key={k} className="card"><h4>{k}</h4><p>{k.includes("Revenue") || k.includes("Expense") || k.includes("Profit") || k.includes("Value") ? money(v) : v}</p></article>)}
            <article className="card wide">
              <h3>Daily Orders</h3>
              <Suspense fallback={<p>Loading chart...</p>}>
                <DashboardCharts type="line" data={dashboard.charts.ordersGraph} x="day" y="count" />
              </Suspense>
            </article>
            <article className="card wide">
              <h3>Revenue Trend</h3>
              <Suspense fallback={<p>Loading chart...</p>}>
                <DashboardCharts type="bar" data={dashboard.charts.revenueGraph} x="month" y="total" />
              </Suspense>
            </article>
            <article className="card wide">
              <h3>Expense Breakdown</h3>
              <Suspense fallback={<p>Loading chart...</p>}>
                <DashboardCharts type="pie" data={dashboard.charts.expenseBreakdown} nameKey="category" valueKey="total" />
              </Suspense>
            </article>
            <article className="card wide">
              <h3>KPI Targets</h3>
              <p>Monthly Revenue Target: {money(targets?.monthly_revenue_target)}</p>
              <p>Monthly Order Target: {targets?.monthly_order_target || 0}</p>
              <p>Yearly Growth Target: {targets?.yearly_growth_target || 0}%</p>
            </article>
          </section>
        )}

        {active === "Orders" && (
          <section>
            <article className="card form-grid">
              <h3>Create Order</h3>
              <select value={form.order.customerId} onChange={(e) => updateForm("order", "customerId", e.target.value)}>
                <option value="">Select customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
              </select>
              <input value={form.order.productType} onChange={(e) => updateForm("order", "productType", e.target.value)} placeholder="Product type" />
              <input value={form.order.tableSize} onChange={(e) => updateForm("order", "tableSize", e.target.value)} placeholder="Table size" />
              <input type="number" value={form.order.quantity} onChange={(e) => updateForm("order", "quantity", e.target.value)} placeholder="Quantity" />
              <input type="number" value={form.order.pricePerUnit} onChange={(e) => updateForm("order", "pricePerUnit", e.target.value)} placeholder="Price/unit" />
              <select value={form.order.priorityLevel} onChange={(e) => updateForm("order", "priorityLevel", e.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select>
              <input type="date" value={form.order.dueDate} onChange={(e) => updateForm("order", "dueDate", e.target.value)} />
              <input value={form.order.notes} onChange={(e) => updateForm("order", "notes", e.target.value)} placeholder="Notes" />
              <button onClick={() => save("/orders", form.order, "order")}>Add Order</button>
            </article>
            <article className="card form-grid">
              <h3>Search & Filter Orders</h3>
              <input placeholder="Search order/customer/product" value={orderFilter.q} onChange={(e) => setOrderFilter((prev) => ({ ...prev, q: e.target.value }))} />
              <select value={orderFilter.status} onChange={(e) => setOrderFilter((prev) => ({ ...prev, status: e.target.value }))}>
                <option value="">All statuses</option><option>Pending</option><option>In Production</option><option>Completed</option><option>Delivered</option><option>Cancelled</option>
              </select>
              <button onClick={runOrderSearch}>Apply</button>
            </article>
            <List title="Order Management (500+ / month optimized)" rows={orders} cols={["order_number", "company_name", "product_type", "table_size", "quantity", "total_value", "priority_level", "status", "due_date"]} />
          </section>
        )}

        {active === "Customers" && <EntityPanel title="Customer CRM" formKey="customer" form={form.customer} updateForm={updateForm} save={() => save("/customers", form.customer, "customer")} cols={["customer_name", "company_name", "phone", "address", "notes"]} rows={customers} />}
        {active === "Suppliers" && <EntityPanel title="Supplier Management" formKey="supplier" form={form.supplier} updateForm={updateForm} save={() => save("/suppliers", form.supplier, "supplier")} cols={["supplier_name", "phone", "materials_supplied", "outstanding_balance"]} rows={suppliers} />}
        {active === "Inventory" && <EntityPanel title="Inventory & Material Control" formKey="inventory" form={form.inventory} updateForm={updateForm} save={() => save("/inventory", form.inventory, "inventory")} cols={["item_name", "category", "stock", "unit", "unit_cost", "item_value", "needs_reorder"]} rows={inventory} />}
        {active === "Production" && <EntityPanel title="Production Batches & Factory Logs" formKey="production" form={form.production} updateForm={updateForm} save={() => save("/production", { ...form.production, orderIds: form.production.orderIds.split(",").map((x) => Number(x.trim())).filter(Boolean) }, "production")} cols={["batch_name", "order_ids", "resin_used", "marble_used", "labour_hours", "electricity_cost", "maintenance_cost", "progress_percent"]} rows={production} />}
        {active === "Invoices" && <EntityPanel title="GST Invoice & Billing" formKey="invoice" form={form.invoice} updateForm={updateForm} save={() => save("/invoices", form.invoice, "invoice")} cols={["invoice_number", "order_number", "company_name", "subtotal", "tax_amount", "total_amount", "payment_status"]} rows={invoices} />}
        {active === "Expenses" && <EntityPanel title="Expense Management" formKey="expense" form={form.expense} updateForm={updateForm} save={() => save("/expenses", form.expense, "expense")} cols={["category", "amount", "description", "expense_date"]} rows={expenses} />}
        {active === "Analytics" && (
          <section className="grid">
            <article className="card"><h4>Most Profitable Product</h4><p>{analytics?.topProduct?.product_type || "N/A"} ({money(analytics?.topProduct?.revenue)})</p></article>
            <article className="card"><h4>Best Customer</h4><p>{analytics?.bestCustomer?.company_name || "N/A"} ({money(analytics?.bestCustomer?.revenue)})</p></article>
            <article className="card"><h4>Highest Expense Category</h4><p>{analytics?.highestExpense?.category || "N/A"} ({money(analytics?.highestExpense?.total)})</p></article>
          </section>
        )}
        {active === "Reports" && <ReportsPanel api={api} invoices={invoices} />}
        {active === "Logs" && <List title="Factory Log System" rows={logs} cols={["created_at", "username", "action_type", "details"]} />}
        {active === "Settings" && <SettingsPanel targets={targets} onSaved={refresh} api={api} />}
      </main>
    </div>
  );
}

function EntityPanel({ title, formKey, form, updateForm, save, cols, rows }) {
  return (
    <section>
      <article className="card form-grid">
        <h3>Add {title}</h3>
        {Object.keys(form).map((key) => (
          key.endsWith("Status") ? (
            <select key={key} value={form[key]} onChange={(e) => updateForm(formKey, key, e.target.value)}><option>Pending</option><option>Partially paid</option><option>Paid</option></select>
          ) : (
            <input key={key} value={form[key]} type={typeof form[key] === "number" ? "number" : "text"} onChange={(e) => updateForm(formKey, key, e.target.value)} placeholder={key} />
          )
        ))}
        <button onClick={save}>Save</button>
      </article>
      <List title={title} rows={rows} cols={cols} />
    </section>
  );
}

function List({ title, rows, cols }) {
  const rowCount = rows?.length || 0;
  const tableHeight = Math.min(Math.max(rowCount, 1) * 38, 460);

  return (
    <section className="table-wrap">
      <h3>{title}</h3>
      <div className="vtable">
        <div className="vhead">{cols.map((c) => <div className="vcell vheadcell" key={c}>{c}</div>)}</div>
        {rowCount === 0 ? (
          <div className="vempty">No records found.</div>
        ) : (
          <VirtualList
            rowCount={rowCount}
            rowHeight={38}
            rowComponent={VirtualRow}
            rowProps={{ rows, cols }}
            style={{ height: tableHeight }}
          />
        )}
      </div>
    </section>
  );
}

function VirtualRow({ index, style, rows, cols }) {
  const row = rows[index];
  return (
    <div style={style} className={`vrow ${index % 2 ? "odd" : ""}`}>
      {cols.map((c) => <div className="vcell" key={`${index}-${c}`}>{String(row[c] ?? "-")}</div>)}
    </div>
  );
}

function ReportsPanel({ api, invoices }) {
  const [salesMsg, setSalesMsg] = useState("");
  const [invoiceMsg, setInvoiceMsg] = useState("");
  const [invoiceId, setInvoiceId] = useState("");

  const runSalesReport = async () => {
    const data = await api("/reports/sales");
    setSalesMsg(`Sales report exported: ${data.filePath}`);
  };
  const runInvoicePdf = async () => {
    if (!invoiceId) return;
    const data = await api(`/reports/invoice/${invoiceId}/pdf`);
    setInvoiceMsg(`Invoice PDF exported: ${data.filePath}`);
  };

  return (
    <section className="grid">
      <article className="card wide">
        <h3>Report Generator</h3>
        <button onClick={runSalesReport}>Generate Sales Report (.xlsx)</button>
        <p>{salesMsg}</p>
        <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
          <option value="">Select invoice for PDF</option>
          {invoices.map((i) => <option key={i.id} value={i.id}>{i.invoice_number}</option>)}
        </select>
        <button onClick={runInvoicePdf}>Generate GST Invoice PDF</button>
        <p>{invoiceMsg}</p>
      </article>
    </section>
  );
}

function SettingsPanel({ targets, onSaved, api }) {
  const [form, setForm] = useState({
    monthlyRevenueTarget: targets?.monthly_revenue_target || 2000000,
    monthlyOrderTarget: targets?.monthly_order_target || 500,
    yearlyGrowthTarget: targets?.yearly_growth_target || 25
  });
  useEffect(() => {
    setForm({
      monthlyRevenueTarget: targets?.monthly_revenue_target || 2000000,
      monthlyOrderTarget: targets?.monthly_order_target || 500,
      yearlyGrowthTarget: targets?.yearly_growth_target || 25
    });
  }, [targets]);
  const save = async () => {
    await api("/targets", { method: "POST", body: JSON.stringify(form) });
    await onSaved();
  };
  return (
    <section className="grid">
      <article className="card wide">
        <h3>Target & KPI Management</h3>
        <label>Monthly Revenue Target <input value={form.monthlyRevenueTarget} onChange={(e) => setForm({ ...form, monthlyRevenueTarget: e.target.value })} /></label>
        <label>Monthly Order Target <input value={form.monthlyOrderTarget} onChange={(e) => setForm({ ...form, monthlyOrderTarget: e.target.value })} /></label>
        <label>Yearly Growth Target (%) <input value={form.yearlyGrowthTarget} onChange={(e) => setForm({ ...form, yearlyGrowthTarget: e.target.value })} /></label>
        <button onClick={save}>Save Targets</button>
      </article>
    </section>
  );
}

