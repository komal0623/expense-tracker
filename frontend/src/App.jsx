import { useEffect, useMemo, useState } from "react";
import { API, CATEGORIES, CAT_MAP, MODES } from "./data/categories";
import "./styles/pulsespend.css";

// Default empty state for the expense form
const EMPTY_FORM = {
  title: "",
  category: "Food",
  amountInr: "",
  paymentMode: "UPI",
  expenseDate: new Date().toISOString().slice(0, 10),
  notes: "",
};

// Format numeric values into Indian Rupee currency format
const formatInr = (num) => `₹${Number(num || 0).toLocaleString("en-IN")}`;

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ totalInr: 0, count: 0, byCategory: {} });
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Load saved monthly budget from localStorage or default to 30,000
  const [budget, setBudget] = useState(
    () => Number(localStorage.getItem("ps_budget")) || 30000
  );
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(budget);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch filtered expenses and overall summary concurrently
  async function loadData(cat = filter) {
    setLoading(true);
    setError("");
    try {
      const url = cat === "ALL" ? API : `${API}?category=${encodeURIComponent(cat)}`;
      const [listRes, sumRes] = await Promise.all([
        fetch(url),
        fetch(`${API}/summary`),
      ]);
      if (!listRes.ok || !sumRes.ok) {
        throw new Error("Failed to connect to the backend server on port 8080.");
      }
      setExpenses(await listRes.json());
      setSummary(await sumRes.json());
    } catch (err) {
      setError(err.message || "Unable to load expense data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(filter);
  }, [filter]);

  // Persist updated monthly budget in localStorage
  function saveBudget() {
    const val = Number(budgetDraft);
    if (val > 0) {
      setBudget(val);
      localStorage.setItem("ps_budget", String(val));
    }
    setEditingBudget(false);
  }

  // Populate form fields with selected row data for editing
  function startEdit(item) {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      category: item.category || "Food",
      amountInr: item.amountInr ?? "",
      paymentMode: item.paymentMode || "UPI",
      expenseDate: item.expenseDate || new Date().toISOString().slice(0, 10),
      notes: item.notes || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Reset form back to default creation mode
  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  // Handle both creating a new expense (POST) and updating an existing one (PUT)
  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.amountInr) return;
    setError("");

    const res = await fetch(editingId ? `${API}/${editingId}` : API, {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        title: form.title.trim(),
        amountInr: Number(form.amountInr),
      }),
    });

    if (!res.ok) {
      setError(
        editingId
          ? "Failed to update expense. Verify the PUT endpoint in ExpenseController."
          : "Failed to save expense."
      );
      return;
    }

    cancelEdit();
    loadData(filter);
  }

  // Delete an expense by ID and refresh state
  async function handleDelete(id) {
    setError("");
    const res = await fetch(`${API}/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Failed to delete expense.");
      return;
    }
    if (editingId === id) cancelEdit();
    loadData(filter);
  }

  // Filter expenses client-side by search keyword
  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter((item) =>
      [item.title, item.category, item.notes, item.paymentMode].some((v) =>
        (v || "").toLowerCase().includes(q)
      )
    );
  }, [expenses, search]);

  // Derived budget calculations and progress bar indicator color
  const totalSpent = Number(summary.totalInr ?? 0);
  const remaining = budget - totalSpent;
  const isOver = remaining < 0;
  const rawPct = budget > 0 ? Math.round((totalSpent / budget) * 100) : 0;
  const pct = Math.min(rawPct, 100);
  const barColor =
    rawPct >= 90
      ? "linear-gradient(90deg, #ff4d8d, #ff7eb3)"
      : rawPct >= 70
      ? "linear-gradient(90deg, #ffb84d, #ffd166)"
      : "linear-gradient(90deg, #7c5cff, #22f5c8)";

  // Sort category totals in descending order of spending
  const categoryBreakdown = useMemo(
    () =>
      Object.entries(summary.byCategory || {}).sort(
        (a, b) => Number(b[1]) - Number(a[1])
      ),
    [summary.byCategory]
  );

  return (
    <div className="ps-shell">
      <div className="ps-wrap">
        {/* Header Section */}
        <div className="ps-header">
          <div>
            <div className="ps-edition">
              <span className="ps-dot" />
              INR Live Tracker · Obsidian Edition
            </div>
            <h1 className="ps-brand">PulseSpend</h1>
            <p className="ps-sub">
              Personal Expense &amp; Budget Tracker — track daily UPI, cash &amp; card spends effortlessly.
            </p>
          </div>
          <button
            className="ps-btn-ghost"
            type="button"
            onClick={() => loadData(filter)}
          >
            Refresh Data
          </button>
        </div>

        {error && <div className="ps-err">{error}</div>}

        {/* KPI Cards */}
        <div className="ps-kpis">
          <div className="ps-card">
            <div className="ps-kpi-top">
              <span className="ps-label">Total Spent</span>
              <span className="ps-tag-mini">₹</span>
            </div>
            <div className="ps-kpi-val" style={{ color: "#22f5c8" }}>
              {formatInr(totalSpent)}
            </div>
            <div className="ps-kpi-sub">
              {summary.count ?? 0} transactions recorded
            </div>
          </div>

          <div className="ps-card">
            <div className="ps-kpi-top">
              <span className="ps-label">Monthly Budget</span>
              <span className="ps-tag-mini">Editable</span>
            </div>
            {editingBudget ? (
              <div className="ps-budget-row">
                <input
                  className="ps-budget-input"
                  type="number"
                  min="500"
                  step="500"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                />
                <button
                  className="ps-edit-btn"
                  type="button"
                  onClick={saveBudget}
                >
                  Save
                </button>
              </div>
            ) : (
              <div
                className="ps-kpi-val"
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setBudgetDraft(budget);
                  setEditingBudget(true);
                }}
              >
                {formatInr(budget)}
              </div>
            )}
            <div className="ps-kpi-sub">Click &amp; edit limit anytime</div>
          </div>

          <div className="ps-card">
            <div className="ps-kpi-top">
              <span className="ps-label">Remaining Balance</span>
              <span
                className="ps-dot"
                style={{ background: isOver ? "#ff4d8d" : "#22f5c8" }}
              />
            </div>
            <div
              className="ps-kpi-val"
              style={{ color: isOver ? "#ff5c96" : "#eef2ff" }}
            >
              {isOver
                ? `-${formatInr(Math.abs(remaining))}`
                : formatInr(remaining)}
            </div>
            <div className="ps-kpi-sub">
              {isOver ? "Over monthly budget limit!" : "Within monthly target"}
            </div>
          </div>

          <div className="ps-card">
            <div className="ps-kpi-top">
              <span className="ps-label">Budget Used</span>
              <strong style={{ color: rawPct >= 90 ? "#ff5c96" : "#22f5c8" }}>
                {rawPct}%
              </strong>
            </div>
            <div className="ps-track">
              <div
                className="ps-fill"
                style={{ width: `${pct}%`, background: barColor }}
              />
            </div>
            <div className="ps-kpi-sub">
              {rawPct >= 90
                ? "Critical zone (≥ 90%)"
                : rawPct >= 70
                ? "Watch zone (≥ 70%)"
                : "Healthy pace"}
            </div>
          </div>
        </div>

        {/* Form and Category Breakdown Layout */}
        <div className="ps-layout">
          <form className="ps-card" onSubmit={handleSubmit}>
            <div className="ps-kpi-top" style={{ marginBottom: 14 }}>
              <span className="ps-label" style={{ color: "#22f5c8" }}>
                ● {editingId ? "Edit Expense" : "Add New Expense"}
              </span>
            </div>
            <div className="ps-form-grid">
              <div>
                <label className="ps-field-label">Title</label>
                <input
                  className="ps-input"
                  placeholder="e.g. Veg Thali, Metro Card, Wi-Fi Bill"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="ps-field-label">Amount (₹)</label>
                <input
                  className="ps-input"
                  type="number"
                  min="1"
                  placeholder="e.g. 250"
                  value={form.amountInr}
                  onChange={(e) =>
                    setForm({ ...form, amountInr: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="ps-field-label">Category</label>
                <select
                  className="ps-select"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ps-field-label">Payment Mode</label>
                <select
                  className="ps-select"
                  value={form.paymentMode}
                  onChange={(e) =>
                    setForm({ ...form, paymentMode: e.target.value })
                  }
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ps-field-label">Date</label>
                <input
                  className="ps-input"
                  type="date"
                  value={form.expenseDate}
                  onChange={(e) =>
                    setForm({ ...form, expenseDate: e.target.value })
                  }
                  required
                />
              </div>
              <div>
                <label className="ps-field-label">Note (optional)</label>
                <input
                  className="ps-input"
                  placeholder="e.g. Lunch, auto fare"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
              <div className="ps-btn-row">
                <button className="ps-btn-primary" type="submit">
                  {editingId ? "Update Expense" : "Add Expense"}
                </button>
                {editingId && (
                  <button
                    className="ps-btn-ghost"
                    type="button"
                    onClick={cancelEdit}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="ps-card">
            <div className="ps-kpi-top" style={{ marginBottom: 14 }}>
              <strong style={{ fontSize: 13 }}>Category Breakdown</strong>
              <span className="ps-kpi-sub" style={{ margin: 0 }}>
                Spend distribution
              </span>
            </div>
            {categoryBreakdown.length === 0 ? (
              <div style={{ color: "#8d99be", fontSize: 13 }}>
                Add expenses to see live category bars.
              </div>
            ) : (
              categoryBreakdown.map(([cat, amt]) => {
                const meta = CAT_MAP[cat] || { icon: "✨", color: "#22f5c8" };
                const share =
                  totalSpent > 0
                    ? Math.round((Number(amt) / totalSpent) * 100)
                    : 0;
                return (
                  <div key={cat} className="ps-cat-row">
                    <div className="ps-cat-head">
                      <span>
                        {meta.icon} <strong>{cat}</strong>
                      </span>
                      <span>
                        <strong>{formatInr(amt)}</strong>{" "}
                        <span style={{ color: "#8d99be" }}>({share}%)</span>
                      </span>
                    </div>
                    <div className="ps-track" style={{ marginTop: 0, height: 8 }}>
                      <div
                        className="ps-fill"
                        style={{ width: `${share}%`, background: meta.color }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Category Filter Chips & Search Bar */}
        <div className="ps-toolbar">
          <div className="ps-chips">
            <button
              type="button"
              className={`ps-chip ${filter === "ALL" ? "active" : ""}`}
              onClick={() => setFilter("ALL")}
            >
              ALL
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className={`ps-chip ${filter === cat.name ? "active" : ""}`}
                onClick={() => setFilter(cat.name)}
              >
                <span>{cat.icon}</span>
                {cat.name}
              </button>
            ))}
          </div>
          <input
            className="ps-input ps-search"
            placeholder="Search title, note or mode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Transactions Table */}
        <div className="ps-card ps-table-wrap">
          <div className="ps-kpi-top" style={{ marginBottom: 12 }}>
            <strong style={{ fontSize: 16 }}>Transactions</strong>
            <span className="ps-kpi-sub" style={{ margin: 0 }}>
              Showing {filteredExpenses.length}{" "}
              {filteredExpenses.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Title &amp; Notes</th>
                <th>Category</th>
                <th>Mode</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ color: "#8d99be" }}>
                    Loading expenses...
                  </td>
                </tr>
              ) : filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ color: "#8d99be" }}>
                    No matching expenses found.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((item) => {
                  const meta = CAT_MAP[item.category] || {
                    icon: "✨",
                    color: "#eef2ff",
                  };
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#8d99be",
                            marginTop: 2,
                          }}
                        >
                          {item.notes || "—"}
                        </div>
                      </td>
                      <td>
                        <span className="ps-badge" style={{ color: meta.color }}>
                          <span>{meta.icon}</span>
                          {item.category}
                        </span>
                      </td>
                      <td>{item.paymentMode}</td>
                      <td>{item.expenseDate}</td>
                      <td>
                        <strong>{formatInr(item.amountInr)}</strong>
                      </td>
                      <td>
                        <div className="ps-actions">
                          <button
                            className="ps-edit-btn"
                            onClick={() => startEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            className="ps-del-btn"
                            onClick={() => handleDelete(item.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}