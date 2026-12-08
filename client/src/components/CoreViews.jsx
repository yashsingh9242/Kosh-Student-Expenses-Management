import React, { useState, useEffect } from "react";
import { CategoryIcon } from "./Icons";
import {
  availableCategories,
  CATEGORIES,
  computeHealthScore,
  computeTotals,
  currencySymbol,
  isCurrentMonth,
  isValidISODate,
  money,
  PAYMENT_METHODS,
  resolveCategoryIconKey,
  todayISO,
} from "../utils/format";

export function MonthlyChart({ expenses, incomes, lang, profile }) {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const income = incomes
      .filter((x) => String(x.income_date || "").startsWith(key))
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    const expense = expenses
      .filter((x) => String(x.date || "").startsWith(key))
      .reduce((s, x) => s + Number(x.amount || 0), 0);
    months.push({ label: d.toLocaleDateString("en-IN", { month: "short" }), income, expense });
  }
  const max = Math.max(1, ...months.flatMap((x) => [x.income, x.expense]));

  return (
    <>
      <div className="chart-legend">
        <span>
          <i className="legend-income" />
          Income
        </span>
        <span>
          <i className="legend-expense" />
          Expenses
        </span>
      </div>
      <div className="chart">
        {months.map((m) => (
          <div
            key={m.label}
            className="chart-group"
            aria-label={`${m.label}: income ${money(m.income, lang, profile)}, expenses ${money(
              m.expense,
              lang,
              profile
            )}`}
          >
            <div
              className="chart-bar income"
              style={{ height: `${Math.round((m.income / max) * 180)}px` }}
              title={`${m.label} income ${money(m.income, lang, profile)}`}
            />
            <div
              className="chart-bar expense"
              style={{ height: `${Math.round((m.expense / max) * 180)}px` }}
              title={`${m.label} expenses ${money(m.expense, lang, profile)}`}
            />
            <span className="chart-label">{m.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function DashboardView({ data, lang, onNavigate, onOpenTransaction }) {
  const t = computeTotals(data);
  const health = computeHealthScore(t, data);
  const dateLabel = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const monthExpenses = data.expenses.filter((x) => isCurrentMonth(x.date));
  const categoryTotals = availableCategories("expense", data.userCategories)
    .map((cat) => [cat, monthExpenses.filter((x) => x.category === cat).reduce((s, x) => s + x.amount, 0)])
    .sort((a, b) => b[1] - a[1]);

  const kpis = [
    ["Total balance", t.totalBalance, "All-time income − expenses − goal savings"],
    ["Total income", t.totalIncome, "All recorded income"],
    ["Total expenses", t.totalExpenses, "All recorded expenses"],
    ["Monthly expenses", t.expense, "Current month"],
    ["Monthly budget", t.budget, "Combined category limits"],
  ];

  const recentItems = [
    ...monthExpenses.map((x) => ({ date: x.date, title: x.merchant, category: x.category, amount: -x.amount })),
    ...data.incomes
      .filter((x) => isCurrentMonth(x.income_date))
      .map((x) => ({ date: x.income_date, title: x.source, category: "Income", amount: x.amount })),
  ]
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 6);

  const topCategory = categoryTotals.find((x) => x[1] > 0);
  const insights = [];
  if (topCategory) {
    insights.push(`Your highest spending category is ${topCategory[0]} at ${money(topCategory[1], lang, data.profile)}.`);
  }
  if (t.budget && t.expense / t.budget >= 0.75) {
    insights.push(`You have used ${Math.round((t.expense / t.budget) * 100)}% of the monthly budget.`);
  }
  if (!insights.length) {
    insights.push("Add transactions to generate spending insights from your real data.");
  }

  const firstName = (data.profile?.full_name || data.user?.email || "Student").split(" ")[0];

  return (
    <>
      <div className="dashboard-welcome">
        <div>
          <p className="eyebrow">{dateLabel}</p>
          <h2>Welcome back, {firstName}</h2>
          <p className="muted small">Here’s your money overview for today.</p>
        </div>
        <div className="quick-actions">
          <button className="button" type="button" onClick={() => onNavigate("add-income")}>
            + Add income
          </button>
          <button className="button secondary" type="button" onClick={() => onNavigate("add-expense")}>
            − Add expense
          </button>
        </div>
      </div>

      <div className="quick-links">
        <button className="button small secondary" type="button" onClick={() => onNavigate("transactions")}>
          View all transactions
        </button>
        <button className="button small secondary" type="button" onClick={() => onNavigate("budgets")}>
          Set budget
        </button>
        <button className="button small secondary" type="button" onClick={() => onNavigate("exports")}>
          Download report
        </button>
        <button className="button small secondary" type="button" onClick={() => onNavigate("receipt")}>
          Scan receipt
        </button>
      </div>

      <div className="grid-dashboard">
        {kpis.map(([label, value, note]) => (
          <div className="card" key={label}>
            <div className="kpi-label">{label}</div>
            <div className="kpi">{money(value, lang, data.profile)}</div>
            <p className="small muted">{note}</p>
          </div>
        ))}
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Current month overview</h2>
            <p className="small muted">{new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
          </div>
        </div>
        <div className="grid4">
          <div>
            <div className="kpi-label">Income</div>
            <strong>{money(t.income, lang, data.profile)}</strong>
          </div>
          <div>
            <div className="kpi-label">Expenses</div>
            <strong>{money(t.expense, lang, data.profile)}</strong>
          </div>
          <div>
            <div className="kpi-label">Remaining after savings</div>
            <strong>{money(t.remaining, lang, data.profile)}</strong>
          </div>
          <div>
            <div className="kpi-label">Goal contributions</div>
            <strong>{money(t.monthlySavings, lang, data.profile)}</strong>
          </div>
        </div>
      </section>

      <div className="grid2" style={{ marginTop: 16 }}>
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Financial health</h2>
              <p className="small muted">Transparent personal score — not a credit score</p>
            </div>
            <span className={`badge ${health.score >= 70 ? "" : "warning"}`}>{health.score}/100</span>
          </div>
          <div className="progress">
            <span style={{ width: `${health.score}%` }} />
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>
            Based on budget discipline, savings consistency, tracked expenses and goal progress.
          </p>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Smart insights</h2>
              <p className="small muted">Generated from this account</p>
            </div>
          </div>
          {insights.map((x) => (
            <p className="small" key={x}>
              • {x}
            </p>
          ))}
          <div style={{ marginTop: 12 }} className="search-row">
            <button className="button small" type="button" onClick={() => onOpenTransaction(null, "expense")}>
              Add expense
            </button>
            <button className="button small secondary" type="button" onClick={() => onOpenTransaction(null, "income")}>
              Add income
            </button>
            <button className="button small secondary" type="button" onClick={() => onNavigate("analytics")}>
              View reports
            </button>
          </div>
        </section>
      </div>

      <div className="grid2" style={{ marginTop: 16 }}>
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Budget progress</h2>
              <p className="small muted">Monthly category limits</p>
            </div>
            <button className="button small secondary" type="button" onClick={() => onNavigate("budgets")}>
              Manage
            </button>
          </div>
          {data.budgets.length ? (
            data.budgets.map((b) => {
              const spent = monthExpenses.filter((x) => x.category === b.category).reduce((s, x) => s + x.amount, 0);
              const pct = b.amount ? Math.round((spent / b.amount) * 100) : 0;
              return (
                <div className="category-row" key={b.id}>
                  <span className="category-row-label">
                    <span className="inline-icon">
                      <CategoryIcon iconKey={resolveCategoryIconKey(b.category, data.userCategories)} />
                    </span>
                    {b.category}
                  </span>
                  <div className={`progress ${pct >= 100 ? "danger" : pct >= 75 ? "warning" : ""}`}>
                    <span style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <span>
                    {pct}% · {money(spent, lang, data.profile)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="empty">Create category budgets to track progress.</div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Category spending</h2>
              <p className="small muted">Current month</p>
            </div>
          </div>
          {categoryTotals.filter((x) => x[1] > 0).length ? (
            categoryTotals
              .filter((x) => x[1] > 0)
              .map(([cat, v]) => (
                <div className="category-row" key={cat}>
                  <span className="category-row-label">
                    <span className="inline-icon">
                      <CategoryIcon iconKey={resolveCategoryIconKey(cat, data.userCategories)} />
                    </span>
                    {cat}
                  </span>
                  <div className="progress">
                    <span style={{ width: `${t.expense ? Math.round((v / t.expense) * 100) : 0}%` }} />
                  </div>
                  <span>{money(v, lang, data.profile)}</span>
                </div>
              ))
          ) : (
            <div className="empty">No expenses recorded this month.</div>
          )}
        </section>
      </div>

      <div className="grid2" style={{ marginTop: 16 }}>
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Recent transactions</h2>
              <p className="small muted">Latest activity</p>
            </div>
            <button className="button small secondary" type="button" onClick={() => onNavigate("transactions")}>
              View all
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentItems.length ? (
                  recentItems.map((x, idx) => (
                    <tr key={`${x.title}-${x.date}-${idx}`}>
                      <td>{x.title}</td>
                      <td>{x.category}</td>
                      <td>{x.date}</td>
                      <td>
                        <strong className={x.amount < 0 ? "amount-expense" : "amount-income"}>
                          {x.amount < 0 ? "−" : "+"}
                          {money(Math.abs(x.amount), lang, data.profile)}
                        </strong>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="muted">
                      No transactions this month.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Income vs expenses</h2>
              <p className="small muted">Last six months</p>
            </div>
          </div>
          <MonthlyChart expenses={data.expenses} incomes={data.incomes} lang={lang} profile={data.profile} />
        </section>
      </div>
    </>
  );
}

export function EntryFormView({ type, userCategories, profile, onSave, onCancel, onToast }) {
  const isIncome = type === "income";
  const categories = availableCategories(type, userCategories);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle("");
    setAmount("");
    setCategory(availableCategories(type, userCategories)[0]);
    setDate(todayISO());
    setPaymentMethod("UPI");
    setDescription("");
  }, [type, userCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const num = Number(amount);
    if (!(num > 0) || !Number.isFinite(num)) return onToast("Enter a valid amount", true);
    if (!isValidISODate(date)) return onToast("Choose a valid transaction date", true);
    if (!title.trim()) return onToast(isIncome ? "Enter an income source" : "Enter a title", true);

    setSaving(true);
    try {
      await onSave({
        type,
        title: title.trim(),
        amount: num,
        category,
        date,
        payment_method: paymentMethod,
        description: description.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card entry-card">
      <div className="card-head">
        <div>
          <p className="eyebrow">{isIncome ? "Income" : "Expense"} entry</p>
          <h2>{isIncome ? "Add income" : "Add expense"}</h2>
          <p className="small muted">Your entry is saved to your authenticated Kosh account.</p>
        </div>
      </div>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="entryTitle">{isIncome ? "Income title" : "Expense title"}</label>
          <input
            id="entryTitle"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isIncome ? "Allowance, scholarship, stipend" : "e.g. Lunch at campus"}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="entryAmount">Amount ({currencySymbol(profile)})</label>
          <input
            id="entryAmount"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="entryCategory">Category</label>
          <select id="entryCategory" value={category} onChange={(e) => setCategory(e.target.value)} required>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="entryDate">Date</label>
          <input id="entryDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="entryPayment">Payment method</label>
          <select id="entryPayment" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label htmlFor="entryDescription">Description</label>
          <textarea
            id="entryDescription"
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes"
          />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : isIncome ? "Save income" : "Save expense"}
          </button>
          <button className="button secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export function TransactionsView({
  data,
  lang,
  filters,
  onChangeFilter,
  onOpenTransaction,
  onViewDetails,
  onDeleteTransaction,
  onExportCSV,
}) {
  const term = filters.search.toLowerCase();
  const all = [
    ...data.expenses.map((x) => ({ ...x, type: "expense", title: x.merchant, date: x.date })),
    ...data.incomes.map((x) => ({
      ...x,
      type: "income",
      title: x.source,
      date: x.income_date,
      category: x.category || "Other",
      payment_method: x.payment_method || "UPI",
    })),
  ];

  let filtered = all.filter((x) => {
    const matchesTerm =
      !term || [x.title, x.category, x.description, x.payment_method].join(" ").toLowerCase().includes(term);
    const matchesType = !filters.type || x.type === filters.type;
    const matchesCategory = !filters.category || x.category === filters.category;
    const matchesMethod = !filters.method || x.payment_method === filters.method;
    const matchesFrom = !filters.from || x.date >= filters.from;
    const matchesTo = !filters.to || x.date <= filters.to;
    return matchesTerm && matchesType && matchesCategory && matchesMethod && matchesFrom && matchesTo;
  });

  filtered = [...filtered].sort((a, b) =>
    filters.sort === "amount-desc"
      ? b.amount - a.amount
      : filters.sort === "amount-asc"
      ? a.amount - b.amount
      : filters.sort === "date-asc"
      ? String(a.date).localeCompare(String(b.date))
      : String(b.date).localeCompare(String(a.date))
  );

  const allCats = [...new Set([...availableCategories("expense", data.userCategories), ...availableCategories("income", data.userCategories)])];

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>All transactions</h2>
          <p className="small muted">Income and expenses saved to your account</p>
        </div>
        <div className="search-row" style={{ marginBottom: 0 }}>
          <button className="button small secondary" type="button" onClick={() => onOpenTransaction(null, "income")}>
            Add income
          </button>
          <button className="button small" type="button" onClick={() => onOpenTransaction(null, "expense")}>
            Add expense
          </button>
        </div>
      </div>

      <div className="search-row">
        <input
          placeholder="Search title, category or method"
          value={filters.search}
          onChange={(e) => onChangeFilter({ search: e.target.value })}
        />
        <select value={filters.type} onChange={(e) => onChangeFilter({ type: e.target.value })}>
          <option value="">Income &amp; expenses</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select value={filters.category} onChange={(e) => onChangeFilter({ category: e.target.value })}>
          <option value="">All categories</option>
          {allCats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={filters.method} onChange={(e) => onChangeFilter({ method: e.target.value })}>
          <option value="">All payments</option>
          {PAYMENT_METHODS.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.from}
          onChange={(e) => onChangeFilter({ from: e.target.value })}
          aria-label="From date"
        />
        <input
          type="date"
          value={filters.to}
          onChange={(e) => onChangeFilter({ to: e.target.value })}
          aria-label="To date"
        />
        <select value={filters.sort} onChange={(e) => onChangeFilter({ sort: e.target.value })}>
          <option value="date-desc">Newest</option>
          <option value="date-asc">Oldest</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
        <button className="button small secondary" type="button" onClick={() => onExportCSV(filtered)}>
          Export CSV
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Title</th>
              <th>Type</th>
              <th>Category</th>
              <th>Payment</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length ? (
              filtered.map((x) => (
                <tr key={`${x.type}-${x.id}`}>
                  <td>{x.date}</td>
                  <td>{x.title}</td>
                  <td>
                    <span className={`badge ${x.type === "income" ? "" : "warning"}`}>
                      {x.type === "income" ? "Income" : "Expense"}
                    </span>
                  </td>
                  <td>{x.category}</td>
                  <td>{x.payment_method}</td>
                  <td>
                    <strong className={x.type === "income" ? "amount-income" : "amount-expense"}>
                      {x.type === "income" ? "+" : "−"}
                      {money(x.amount, lang, data.profile)}
                    </strong>
                  </td>
                  <td>
                    <button className="button small secondary" type="button" onClick={() => onViewDetails(x)}>
                      Details
                    </button>
                    <button className="button small secondary" type="button" onClick={() => onOpenTransaction(x, x.type)}>
                      Edit
                    </button>
                    <button
                      className="button small danger"
                      type="button"
                      onClick={() => onDeleteTransaction(x.id, x.type)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="muted">
                  No transactions match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function IncomeView({ data, lang, onNavigate, onOpenTransaction, onDeleteIncome }) {
  const monthIncome = data.incomes.filter((x) => isCurrentMonth(x.income_date));
  const total = monthIncome.reduce((sum, x) => sum + x.amount, 0);

  return (
    <>
      <div className="grid3">
        <div className="card">
          <div className="kpi-label">Income this month</div>
          <div className="kpi">{money(total, lang, data.profile)}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Income sources</div>
          <div className="kpi">{new Set(monthIncome.map((x) => x.source)).size}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Entries this month</div>
          <div className="kpi">{monthIncome.length}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Income history</h2>
            <p className="small muted">Allowance, scholarship, stipend and other sources</p>
          </div>
          <button className="button" type="button" onClick={() => onNavigate("add-income")}>
            Add income
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.incomes.length ? (
                data.incomes.map((x) => (
                  <tr key={x.id}>
                    <td>{x.income_date}</td>
                    <td>{x.source}</td>
                    <td>{x.category || "Other"}</td>
                    <td>
                      <strong>{money(x.amount, lang, data.profile)}</strong>
                    </td>
                    <td>
                      <button
                        className="button small secondary"
                        type="button"
                        onClick={() => onOpenTransaction({ ...x, type: "income", date: x.income_date }, "income")}
                      >
                        Edit
                      </button>
                      <button className="button small danger" type="button" onClick={() => onDeleteIncome(x.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="muted">
                    No income recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export function BudgetsView({ data, lang, onOpenBudgetModal, onDeleteBudget }) {
  const monthExpenses = data.expenses.filter((x) => isCurrentMonth(x.date));
  const totalBudget = data.budgets.reduce((sum, b) => sum + b.amount, 0);
  const totalSpent = monthExpenses.reduce((sum, x) => sum + x.amount, 0);
  const remaining = Math.max(0, totalBudget - totalSpent);

  return (
    <>
      <div className="grid3 budget-summary">
        <section className="card">
          <div className="kpi-label">Total budget</div>
          <div className="kpi">{money(totalBudget, lang, data.profile)}</div>
        </section>
        <section className="card">
          <div className="kpi-label">Amount spent</div>
          <div className="kpi">{money(totalSpent, lang, data.profile)}</div>
        </section>
        <section className="card">
          <div className="kpi-label">Remaining budget</div>
          <div className="kpi">{money(remaining, lang, data.profile)}</div>
        </section>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Monthly budget</h2>
            <p className="small muted">
              Calculated from real expenses for {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </p>
          </div>
          <button className="button" type="button" onClick={() => onOpenBudgetModal(null)}>
            Set monthly budget
          </button>
        </div>
        <div className="grid3">
          {data.budgets.length ? (
            data.budgets.map((b) => {
              const spent = monthExpenses.filter((x) => x.category === b.category).reduce((s, x) => s + x.amount, 0);
              const pct = b.amount ? Math.round((spent / b.amount) * 100) : 0;
              const level = pct >= 100 ? "danger" : pct >= 75 ? "warning" : "";
              return (
                <div className="card" key={b.id}>
                  <div className="card-head">
                    <div>
                      <h3>{b.category}</h3>
                      <p className="small muted">{pct}% used</p>
                    </div>
                    <span className={`badge ${pct >= 100 ? "danger" : pct >= 90 ? "warning" : ""}`}>
                      {pct >= 100 ? "Limit reached" : pct >= 90 ? "Near limit" : pct >= 75 ? "Watch spending" : "On track"}
                    </span>
                  </div>
                  <div className={`progress ${level}`} style={{ margin: "14px 0 10px" }}>
                    <span style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <div className="row">
                    <strong>{money(spent, lang, data.profile)}</strong>
                    <span className="muted small">of {money(b.amount, lang, data.profile)}</span>
                  </div>
                  <div style={{ marginTop: 14, display: "flex", gap: 6 }}>
                    <button className="button small secondary" type="button" onClick={() => onOpenBudgetModal(b)}>
                      Edit
                    </button>
                    <button className="button small danger" type="button" onClick={() => onDeleteBudget(b.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty full">No budgets yet. Add category limits to receive in-app alerts.</div>
          )}
        </div>
      </div>
    </>
  );
}

export function CategoriesView({ data, lang, onOpenCategoryModal, onDeleteCategory, onFilterCategory }) {
  const expenseCategories = availableCategories("expense", data.userCategories);
  const incomeCategories = availableCategories("income", data.userCategories);

  const renderSection = (type, list) =>
    list.map((category) => {
      const items =
        type === "income"
          ? data.incomes.filter((x) => (x.category || "Other") === category)
          : data.expenses.filter((x) => x.category === category);
      const total = items.reduce((sum, item) => sum + item.amount, 0);
      const custom = data.userCategories.find((item) => item.type === type && item.name === category);
      const iconKey = resolveCategoryIconKey(category, data.userCategories);

      return (
        <section className="card category-card" key={`${type}-${category}`}>
          <div className="card-head">
            <div>
              <span className="category-emoji" aria-hidden="true">
                <CategoryIcon iconKey={iconKey} />
              </span>
              <h3>{category}</h3>
              <span className="badge">
                {type === "income" ? "Income" : "Expense"}
                {custom ? " · Custom" : " · Default"}
              </span>
            </div>
            <span className="badge">
              {items.length} {items.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          <div className="kpi">{money(total, lang, data.profile)}</div>
          <p className="small muted">Recorded {type === "income" ? "income" : "spending"}</p>
          <div className="search-row">
            {type === "expense" && (
              <button className="button small secondary" type="button" onClick={() => onFilterCategory(category)}>
                View transactions
              </button>
            )}
            {custom && (
              <>
                <button className="button small secondary" type="button" onClick={() => onOpenCategoryModal(custom)}>
                  Edit
                </button>
                <button className="button small danger" type="button" onClick={() => onDeleteCategory(custom)}>
                  Delete
                </button>
              </>
            )}
          </div>
        </section>
      );
    });

  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Manage categories</h2>
            <p className="small muted">Default and custom expense and income categories.</p>
          </div>
          <button className="button" type="button" onClick={() => onOpenCategoryModal(null)}>
            Add category
          </button>
        </div>
      </section>
      <h2 className="section-title">Expense categories</h2>
      <div className="grid3">{renderSection("expense", expenseCategories)}</div>
      <h2 className="section-title">Income categories</h2>
      <div className="grid3">{renderSection("income", incomeCategories)}</div>
    </>
  );
}
