import React, { useState, useEffect, useRef } from "react";
import Tesseract from "tesseract.js";
import { CategoryIcon, NavIcon } from "./Icons";
import { MonthlyChart } from "./CoreViews";
import {
  availableCategories,
  computeTotals,
  currencySymbol,
  isCurrentMonth,
  isValidISODate,
  money,
  normalizeOCRDate,
  PAYMENT_METHODS,
  resolveCategoryIconKey,
  SUPPORTED_CURRENCIES,
  todayISO,
} from "../utils/format";

export function ReceiptView({ data, onSaveReceipt, onToast }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [status, setStatus] = useState("");
  const [ocrDone, setOcrDone] = useState(false);
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("Other");
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState("Other");
  const [rawText, setRawText] = useState("");
  const [saving, setSaving] = useState(false);

  const runOCR = async (targetFile) => {
    if (!targetFile) return;
    setFile(targetFile);
    setStatus("Reading receipt...");
    try {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const nextPreview = URL.createObjectURL(targetFile);
      setPreviewUrl(nextPreview);

      const { data: result } = await Tesseract.recognize(targetFile, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setStatus(`Reading receipt... ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      const text = result.text || "";
      const amountMatch = text.match(/(?:total|amount|grand total|₹|rs\.?|inr)[^0-9]*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/i);
      const dateMatch = text.match(/\b(?:\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/);
      const lines = text.split("\n").map((x) => x.trim()).filter(Boolean);
      const guessedMerchant = lines.find((x) => /^[A-Za-z0-9][A-Za-z0-9 &.-]{2,40}$/.test(x) && !/\d/.test(x)) || "";
      const guessedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, "")) : 0;
      const normalizedDate = normalizeOCRDate(dateMatch?.[0] || todayISO());

      setMerchant(guessedMerchant);
      setAmount(guessedAmount || "");
      setDate(normalizedDate);
      setRawText(text);
      setOcrDone(true);
      setStatus("OCR complete. Review the details.");
    } catch (err) {
      setStatus("OCR failed.");
      onToast(err.message || "Could not read receipt", true);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSave = async () => {
    if (saving) return;
    const numericAmount = Number(amount);
    if (!(numericAmount > 0) || !Number.isFinite(numericAmount)) {
      return onToast("Enter a valid receipt amount", true);
    }
    if (!isValidISODate(date) || !merchant.trim()) {
      return onToast("Enter a merchant and a valid receipt date", true);
    }

    setSaving(true);
    try {
      const formData = new FormData();
      if (file) formData.append("receipt", file);
      formData.append("merchant", merchant.trim());
      formData.append("amount", String(numericAmount));
      formData.append("date", date);
      formData.append("category", category);
      formData.append("payment_method", paymentMethod);
      formData.append("raw_ocr", rawText);
      await onSaveReceipt(formData);
    } finally {
      setSaving(false);
    }
  };

  const expenseCategories = availableCategories("expense", data.userCategories);

  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Upload or capture receipt</h2>
            <p className="small muted">OCR runs locally in your browser</p>
          </div>
        </div>
        <label className="receipt-drop">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => runOCR(e.target.files?.[0])}
          />
          <span className="receipt-drop-icon" aria-hidden="true">
            <NavIcon name="camera" />
          </span>
          <strong>Choose or capture a receipt</strong>
          <br />
          <span className="small muted">PNG or JPG · processing stays in this browser</span>
        </label>
        <button
          className="button secondary"
          type="button"
          disabled={!file}
          onClick={() => runOCR(file)}
          style={{ marginTop: 12 }}
        >
          Extract text
        </button>
        {status && (
          <div className="muted small" style={{ marginTop: 12 }}>
            {status}
          </div>
        )}
      </section>

      <section className="card">
        {ocrDone ? (
          <>
            <div className="card-head">
              <div>
                <h3>Review extracted details</h3>
                <p className="small muted">Nothing is saved until you confirm</p>
              </div>
            </div>
            {previewUrl && <img className="receipt-preview" src={previewUrl} alt="Receipt preview" />}
            <div className="form-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label>Merchant</label>
                <input maxLength={120} value={merchant} onChange={(e) => setMerchant(e.target.value)} required />
              </div>
              <div className="field">
                <label>Amount ({currencySymbol(data.profile)})</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {expenseCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
              <div className="field full">
                <label>Payment method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label>Extracted text</label>
                <textarea value={rawText} onChange={(e) => setRawText(e.target.value)} />
              </div>
            </div>
            <button className="button" type="button" onClick={handleSave} disabled={saving} style={{ marginTop: 12 }}>
              {saving ? "Saving..." : "Add as expense"}
            </button>
          </>
        ) : (
          <div className="empty">Review extracted receipt details here before saving.</div>
        )}
      </section>
    </div>
  );
}

export function AssistantView({ chat, onAsk }) {
  const [input, setInput] = useState("");
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [chat]);

  const send = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");
    await onAsk(q);
  };

  return (
    <div className="card" style={{ maxWidth: 850, margin: "auto" }}>
      <div className="card-head">
        <div>
          <h2>Financial assistant</h2>
          <p className="small muted">Backend analysis of your recorded income, expenses, budgets, and goals</p>
        </div>
      </div>
      <div className="chat-log" ref={logRef}>
        {chat.map((m, i) => (
          <div key={i} className={`chat-message ${m.role === "user" ? "user" : ""}`}>
            {m.text}
          </div>
        ))}
      </div>
      <form className="chat-composer" onSubmit={send}>
        <input
          placeholder="Ask about your spending, budgets, or savings in English or Hindi"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="button" type="submit">
          Send
        </button>
      </form>
      <p className="small muted" style={{ marginTop: 10 }}>
        Calculates answers directly from your saved MongoDB records.
      </p>
    </div>
  );
}

export function AnalyticsView({ data, lang, reportFrom, reportTo, onChangeRange, onExportCSV, onExportPDF }) {
  const now = new Date();
  const today = todayISO();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const periods = [
    ["This week", weekStart],
    ["This month", monthStart],
    ["This year", yearStart],
  ];

  const rangeExpenses = data.expenses.filter((x) => x.date >= reportFrom && x.date <= reportTo);
  const rangeIncome = data.incomes
    .filter((x) => x.income_date >= reportFrom && x.income_date <= reportTo)
    .reduce((sum, x) => sum + x.amount, 0);
  const rangeExpense = rangeExpenses.reduce((sum, x) => sum + x.amount, 0);

  const categoryRows = availableCategories("expense", data.userCategories)
    .map((cat) => [cat, rangeExpenses.filter((x) => x.category === cat).reduce((s, x) => s + x.amount, 0)])
    .filter(([, val]) => val > 0);

  return (
    <>
      <div className="grid3">
        {periods.map(([label, start]) => {
          const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(
            start.getDate()
          ).padStart(2, "0")}`;
          const expense = data.expenses
            .filter((x) => x.date >= startKey && x.date <= today)
            .reduce((s, x) => s + x.amount, 0);
          const income = data.incomes
            .filter((x) => x.income_date >= startKey && x.income_date <= today)
            .reduce((s, x) => s + x.amount, 0);
          return (
            <div className="card" key={label}>
              <div className="kpi-label">{label}</div>
              <div className="kpi">{money(income - expense, lang, data.profile)}</div>
              <p className="small muted">
                Net: income {money(income, lang, data.profile)} − expenses {money(expense, lang, data.profile)}
              </p>
            </div>
          );
        })}
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Date range report</h2>
            <p className="small muted">Review a week, month, year, or choose exact dates.</p>
          </div>
        </div>
        <div className="search-row">
          <label className="field">
            From
            <input type="date" value={reportFrom} onChange={(e) => onChangeRange({ reportFrom: e.target.value })} />
          </label>
          <label className="field">
            To
            <input type="date" value={reportTo} onChange={(e) => onChangeRange({ reportTo: e.target.value })} />
          </label>
        </div>
        <div className="grid3">
          <div>
            <div className="kpi-label">Income</div>
            <strong>{money(rangeIncome, lang, data.profile)}</strong>
          </div>
          <div>
            <div className="kpi-label">Expenses</div>
            <strong>{money(rangeExpense, lang, data.profile)}</strong>
          </div>
          <div>
            <div className="kpi-label">Net</div>
            <strong>{money(rangeIncome - rangeExpense, lang, data.profile)}</strong>
          </div>
        </div>
      </section>

      <div className="grid2" style={{ marginTop: 16 }}>
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Category-wise expenses</h2>
              <p className="small muted">
                {reportFrom} – {reportTo}
              </p>
            </div>
          </div>
          {categoryRows.length ? (
            categoryRows.map(([cat, value]) => (
              <div className="category-row" key={cat}>
                <span className="category-row-label">
                  <span className="inline-icon">
                    <CategoryIcon iconKey={resolveCategoryIconKey(cat, data.userCategories)} />
                  </span>
                  {cat}
                </span>
                <div className="progress">
                  <span style={{ width: `${rangeExpense ? Math.round((value / rangeExpense) * 100) : 0}%` }} />
                </div>
                <span>{money(value, lang, data.profile)}</span>
              </div>
            ))
          ) : (
            <div className="empty">No spending data in this date range.</div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>Expense trends</h2>
              <p className="small muted">Income and spending by month</p>
            </div>
          </div>
          <MonthlyChart expenses={data.expenses} incomes={data.incomes} lang={lang} profile={data.profile} />
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Download this report</h2>
            <p className="small muted">The selected date range is applied to both exports.</p>
          </div>
          <div className="search-row" style={{ marginBottom: 0 }}>
            <button className="button small secondary" type="button" onClick={onExportCSV}>
              Download CSV
            </button>
            <button className="button small" type="button" onClick={onExportPDF}>
              Download PDF
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export function ExportsView({
  data,
  exportMonth,
  exportYear,
  onChangeMonth,
  onChangeYear,
  onExportAllCSV,
  onExportAllPDF,
  onExportMonthCSV,
  onExportMonthPDF,
  onExportYearCSV,
  onExportYearPDF,
}) {
  const months =
    data.expenses.filter((item) => item.date?.startsWith(exportMonth)).length +
    data.incomes.filter((item) => item.income_date?.startsWith(exportMonth)).length;
  const yearly =
    data.expenses.filter((item) => item.date?.startsWith(String(exportYear))).length +
    data.incomes.filter((item) => item.income_date?.startsWith(String(exportYear))).length;

  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Transactions</h2>
            <p className="small muted">Export the current account’s saved transactions.</p>
          </div>
          <span className="badge">{data.expenses.length + data.incomes.length} entries</span>
        </div>
        <div className="quick-actions">
          <button className="button" type="button" onClick={onExportAllCSV}>
            Export transactions as CSV
          </button>
          <button className="button secondary" type="button" onClick={onExportAllPDF}>
            Export transactions as PDF
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Monthly report</h2>
        <p className="small muted">Choose a month to export a saved-data report.</p>
        <label className="field" htmlFor="exportMonth">
          Month
          <input id="exportMonth" type="month" value={exportMonth} onChange={(e) => onChangeMonth(e.target.value)} />
        </label>
        <p className="small muted" style={{ marginTop: 8 }}>
          {months} saved transactions in this month.
        </p>
        <div className="quick-actions">
          <button className="button small secondary" type="button" onClick={onExportMonthCSV}>
            Download monthly CSV
          </button>
          <button className="button small" type="button" onClick={onExportMonthPDF}>
            Download monthly PDF
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Yearly report</h2>
        <p className="small muted">Choose a year to export a saved-data report.</p>
        <label className="field" htmlFor="exportYear">
          Year
          <input
            id="exportYear"
            type="number"
            min="2000"
            max="2100"
            value={exportYear}
            onChange={(e) => onChangeYear(e.target.value)}
          />
        </label>
        <p className="small muted" style={{ marginTop: 8 }}>
          {yearly} saved transactions in this year.
        </p>
        <div className="quick-actions">
          <button className="button small secondary" type="button" onClick={onExportYearCSV}>
            Download yearly CSV
          </button>
          <button className="button small" type="button" onClick={onExportYearPDF}>
            Download yearly PDF
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Privacy</h2>
        <p className="small muted">
          Exports are generated in your browser from records loaded for your signed-in account. No sample transactions
          are exported.
        </p>
      </section>
    </div>
  );
}

export function LearningView({ data, onCompleteLesson }) {
  const lessons = [
    ["budgeting", "Budgeting basics", "Separate needs, wants and goals before spending."],
    ["emergency", "Emergency funds", "Build a small reserve for unexpected costs."],
    ["upi", "Understanding UPI", "Verify the receiver and transaction details before confirming."],
    ["shopping", "Smart shopping", "Compare essentials and delay unnecessary purchases."],
  ];

  return (
    <div className="grid2">
      {lessons.map(([key, title, description]) => {
        const progress = data.learning.find((l) => l.lesson_key === key);
        return (
          <section className="card" key={key}>
            <div className="card-head">
              <div>
                <h3>{title}</h3>
                <p className="small muted">{description}</p>
              </div>
              <span className={`badge ${progress?.completed ? "" : "warning"}`}>
                {progress?.completed ? "Completed" : "Not started"}
              </span>
            </div>
            <button className="button small secondary" type="button" onClick={() => onCompleteLesson(key)}>
              {progress?.completed ? "Review lesson" : "Mark complete"}
            </button>
          </section>
        );
      })}
    </div>
  );
}

export function FinancialTipsView() {
  const tips = [
    ["Needs vs wants", "Write down purchases for seven days before deciding which expenses to reduce."],
    ["The 24-hour pause", "Wait a day before non-essential shopping."],
    ["Save before spending", "Move a fixed amount to savings when allowance or income arrives."],
    ["Review subscriptions", "Cancel services that you have not used this month."],
    ["Emergency buffer", "Build a small reserve for unexpected travel or medical costs."],
  ];

  return (
    <div className="grid2">
      {tips.map(([title, body]) => (
        <section className="card" key={title}>
          <span className="badge">Student tip</span>
          <h3 style={{ marginTop: 12 }}>{title}</h3>
          <p className="muted small">{body}</p>
        </section>
      ))}
    </div>
  );
}

export function AchievementsView({ data }) {
  const t = computeTotals(data);
  const achievements = [
    ["first-expense", "First Expense Added", data.expenses.length > 0],
    ["first-budget", "First Budget Created", data.budgets.length > 0],
    ["tracking-ten", "10 Transactions Tracked", data.expenses.length >= 10],
    ["first-savings", "First Savings Goal", data.goals.length > 0],
    ["under-budget", "Under Budget", t.budget > 0 && t.expense <= t.budget],
  ];

  return (
    <div className="grid3">
      {achievements.map(([key, title, earned]) => (
        <div className="card" key={key}>
          <div className="kpi-label">{earned ? "Unlocked" : "Locked"}</div>
          <h3 style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8 }}>
            <span className="inline-icon">
              <NavIcon name={earned ? "achievements" : "goals"} />
            </span>
            {title}
          </h3>
          <p className="small muted">
            {earned ? "Achievement verified from your account activity." : "Keep using Kosh to unlock this achievement."}
          </p>
        </div>
      ))}
    </div>
  );
}

export function NotificationsView({ data, onMarkAllRead, onDeleteNotification }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Notifications</h2>
          <p className="small muted">Budget, savings and account updates</p>
        </div>
        <div>
          <button className="button small secondary" type="button" onClick={onMarkAllRead}>
            Mark all read
          </button>
        </div>
      </div>
      {data.notifications.length ? (
        data.notifications.map((n) => (
          <div className="notification-item" key={n.id}>
            <div className="row">
              <strong>{n.title}</strong>
              <span className={`badge ${n.read_at ? "" : "warning"}`}>{n.read_at ? "Read" : "Unread"}</span>
            </div>
            <p className="small muted">{n.message}</p>
            <button className="button small danger" type="button" onClick={() => onDeleteNotification(n.id)}>
              Delete
            </button>
          </div>
        ))
      ) : (
        <div className="empty">No notifications.</div>
      )}
    </div>
  );
}

export function ProfileView({ data, lang, onUpdateProfile, onChangePassword, onLogout }) {
  const p = data.profile || {};
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(p.full_name || "");
  const [collegeName, setCollegeName] = useState(p.college_name || "");
  const [allowance, setAllowance] = useState(p.monthly_allowance ?? "");
  const [currency, setCurrency] = useState(p.currency || "INR");
  const [language, setLanguage] = useState(lang || "en");

  const [showPwdForm, setShowPwdForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    setFullName(p.full_name || "");
    setCollegeName(p.college_name || "");
    setAllowance(p.monthly_allowance ?? "");
    setCurrency(p.currency || "INR");
    setLanguage(lang || "en");
  }, [p, lang]);

  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Profile</h2>
            <p className="small muted">Personal Kosh settings</p>
          </div>
        </div>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            await onUpdateProfile({
              full_name: fullName.trim(),
              college_name: collegeName.trim(),
              monthly_allowance: allowance !== "" ? Number(allowance) : null,
              currency,
              language,
            });
            setEditing(false);
          }}
        >
          <div className="field">
            <label>Full name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={!editing} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input value={data.user?.email || ""} disabled />
          </div>
          <div className="field">
            <label>College</label>
            <input value={collegeName} onChange={(e) => setCollegeName(e.target.value)} disabled={!editing} />
          </div>
          <div className="field">
            <label>Monthly allowance</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={allowance}
              onChange={(e) => setAllowance(e.target.value)}
              disabled={!editing}
            />
          </div>
          <div className="field">
            <label>Preferred currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} disabled={!editing}>
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} disabled={!editing}>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
          <div className="form-actions full">
            {editing ? (
              <>
                <button className="button" type="submit">
                  Save changes
                </button>
                <button className="button secondary" type="button" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="button" type="button" onClick={() => setEditing(true)}>
                Edit profile
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Account security</h2>
        <p className="small muted" style={{ margin: "8px 0 14px" }}>
          Update password for {data.user?.email || "your account"}.
        </p>
        {!showPwdForm ? (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="button secondary" type="button" onClick={() => setShowPwdForm(true)}>
              Change password
            </button>
            <button className="button danger" type="button" onClick={onLogout}>
              Log out
            </button>
          </div>
        ) : (
          <form
            className="form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              await onChangePassword(currentPassword, newPassword);
              setCurrentPassword("");
              setNewPassword("");
              setShowPwdForm(false);
            }}
          >
            <div className="field full">
              <label>Current password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="field full">
              <label>New password</label>
              <input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-actions full">
              <button className="button" type="submit">
                Update password
              </button>
              <button className="button secondary" type="button" onClick={() => setShowPwdForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export function SettingsView({ data, theme, lang, notificationsEnabled, onSavePreferences, onNavigate, onLogout }) {
  const [nextTheme, setNextTheme] = useState(theme);
  const [nextLang, setNextLang] = useState(lang);
  const [currency, setCurrency] = useState(data.profile?.currency || "INR");
  const [notif, setNotif] = useState(notificationsEnabled);

  useEffect(() => {
    setNextTheme(theme);
    setNextLang(lang);
    setCurrency(data.profile?.currency || "INR");
    setNotif(notificationsEnabled);
  }, [theme, lang, data.profile, notificationsEnabled]);

  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Preferences</h2>
            <p className="small muted">Personalize your Kosh experience.</p>
          </div>
        </div>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            onSavePreferences({
              theme: nextTheme,
              language: nextLang,
              currency,
              notifications_enabled: notif,
            });
          }}
        >
          <div className="field">
            <label htmlFor="settingsTheme">Appearance</label>
            <select id="settingsTheme" value={nextTheme} onChange={(e) => setNextTheme(e.target.value)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="settingsLanguage">Language</label>
            <select id="settingsLanguage" value={nextLang} onChange={(e) => setNextLang(e.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="settingsCurrency">Currency</label>
            <select id="settingsCurrency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <label className="field checkbox-field">
            <input type="checkbox" checked={notif} onChange={(e) => setNotif(e.target.checked)} />
            Enable in-app notifications and budget alerts
          </label>
          <div className="form-actions full">
            <button className="button" type="submit">
              Save preferences
            </button>
            <button className="button secondary" type="button" onClick={() => onNavigate("profile")}>
              Security settings
            </button>
            <button className="button danger" type="button" onClick={onLogout}>
              Log out
            </button>
          </div>
        </form>
        <p className="small muted">Currency changes update display formatting only; Kosh does not convert saved amounts.</p>
      </section>

      <section className="card">
        <h2>Privacy &amp; account</h2>
        <p className="muted small">
          Your personal records use authenticated JWT sessions backed by MongoDB. Preferences are saved directly to your
          user profile.
        </p>
        <button className="button secondary" type="button" onClick={() => onNavigate("profile")} style={{ marginTop: 14 }}>
          Edit profile
        </button>
      </section>
    </div>
  );
}

export function SupportView({ onSubmitSupport }) {
  const [type, setType] = useState("help");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmitSupport({ type, message: message.trim() });
      setMessage("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid2">
      <section className="card">
        <h2>Help &amp; support</h2>
        <p className="muted small" style={{ margin: "8px 0 16px" }}>
          Submit a bug, feature idea or feedback. It is stored securely in MongoDB.
        </p>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="field full">
            <label>Request type</label>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="help">Help</option>
              <option value="bug">Report bug</option>
              <option value="feature">Suggest feature</option>
              <option value="feedback">Feedback</option>
            </select>
          </div>
          <div className="field full">
            <label>Message</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} />
          </div>
          <div className="field full">
            <button className="button" type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit request"}
            </button>
          </div>
        </form>
      </section>

      <div className="support-stack">
        <section className="card">
          <h2>Frequently asked questions</h2>
          <details>
            <summary>Is my financial data private?</summary>
            <p className="muted small">Personal records are isolated by authenticated user ID in MongoDB.</p>
          </details>
          <details>
            <summary>Are public demo numbers real?</summary>
            <p className="muted small">
              No. Public preview values are clearly demonstration data and are never loaded from another user.
            </p>
          </details>
          <details>
            <summary>Can I export reports?</summary>
            <p className="muted small">CSV and PDF exports are available from Reports &amp; Analytics or Export Data.</p>
          </details>
          <details>
            <summary>Does receipt scanning save automatically?</summary>
            <p className="muted small">
              No. Review the extracted amount and date, then choose Add as expense to save it.
            </p>
          </details>
        </section>

        <section className="card">
          <h2>About Kosh</h2>
          <p className="muted small">
            Kosh helps students track real income and expenses, set practical budgets, and understand spending in one
            private dashboard.
          </p>
          <p className="small">
            <strong>Contact support:</strong> Use the form on this page to submit a help request or feedback.
          </p>
        </section>
      </div>
    </div>
  );
}

export function AdminView({ data, lang }) {
  const monthExpenses = data.expenses.filter((x) => isCurrentMonth(x.date));
  const aggregate = monthExpenses.reduce((sum, x) => sum + x.amount, 0);

  return (
    <div className="card">
      <p className="small muted">Privacy-preserving administrator view</p>
      <div className="grid3" style={{ marginTop: 12 }}>
        <div className="card">
          <div className="kpi-label">Registered profiles</div>
          <div className="kpi">{data.adminProfiles}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Profiles with accessible data</div>
          <div className="kpi">{data.adminProfiles}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Current-user monthly expense sample</div>
          <div className="kpi">{money(aggregate, lang, data.profile)}</div>
        </div>
      </div>
      <p className="small muted" style={{ marginTop: 16 }}>
        Individual student transactions are never shown in aggregate administrator statistics.
      </p>
    </div>
  );
}
