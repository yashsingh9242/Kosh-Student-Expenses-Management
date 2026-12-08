import React, { useState, useEffect } from "react";
import {
  availableCategories,
  CATEGORY_ICON_KEYS,
  currencySymbol,
  isValidISODate,
  money,
  PAYMENT_METHODS,
  todayISO,
} from "../utils/format";

export function ModalShell({ open, eyebrow, title, onClose, wide = false, children }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function TransactionModal({
  open,
  transaction,
  initialType = "expense",
  userCategories,
  profile,
  onClose,
  onSave,
  onToast,
}) {
  const isEditing = Boolean(transaction?.id);
  const [type, setType] = useState(transaction?.type || initialType);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const nextType = transaction?.type || initialType;
    setType(nextType);
    const cats = availableCategories(nextType, userCategories);
    setTitle(nextType === "income" ? transaction?.source || transaction?.merchant || "" : transaction?.merchant || "");
    setAmount(transaction?.amount ? String(transaction.amount) : "");
    setDate(transaction?.date || transaction?.income_date || todayISO());
    setCategory(transaction?.category && cats.includes(transaction.category) ? transaction.category : cats[0]);
    setPaymentMethod(transaction?.payment_method || "UPI");
    setDescription(transaction?.description || "");
  }, [transaction, initialType, open, userCategories]);

  const cats = availableCategories(type, userCategories);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const nextCats = availableCategories(nextType, userCategories);
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const numericAmount = Number(amount);
    if (!(numericAmount > 0) || !Number.isFinite(numericAmount)) {
      return onToast("Enter a valid amount", true);
    }
    if (!isValidISODate(date)) {
      return onToast("Choose a valid transaction date", true);
    }
    if (!title.trim()) {
      return onToast(type === "income" ? "Enter an income title" : "Enter an expense title", true);
    }

    setSaving(true);
    try {
      await onSave({
        id: transaction?.id || null,
        type,
        title: title.trim(),
        amount: numericAmount,
        date,
        category,
        payment_method: paymentMethod,
        description: description.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      eyebrow="Transaction"
      title={isEditing ? "Edit transaction" : type === "income" ? "Add income" : "Add expense"}
      onClose={onClose}
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        {!isEditing && (
          <div className="field full">
            <label>Type</label>
            <select value={type} onChange={(e) => handleTypeChange(e.target.value)}>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
        )}
        <div className="field full">
          <label>{type === "income" ? "Income title" : "Transaction title / merchant"}</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder={type === "income" ? "Allowance, scholarship, stipend" : "e.g. Lunch at campus"}
            required
          />
        </div>
        <div className="field">
          <label>Amount ({currencySymbol(profile)})</label>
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
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div className="field">
          <label>{type === "income" ? "Income category" : "Expense category"}</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} required>
            {cats.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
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
          <label>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} />
        </div>
        <div className="full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : isEditing ? "Save changes" : type === "income" ? "Save income" : "Save expense"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function TransactionDetailsModal({ transaction, lang, profile, onClose }) {
  if (!transaction) return null;
  const isIncome = transaction.type === "income";
  const title = isIncome ? transaction.source : transaction.merchant;
  const date = isIncome ? transaction.income_date : transaction.date;

  return (
    <ModalShell open={Boolean(transaction)} eyebrow="Transaction details" title={title || "Transaction"} onClose={onClose}>
      <dl className="transaction-details">
        <div>
          <dt>Type</dt>
          <dd>{isIncome ? "Income" : "Expense"}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>
            {isIncome ? "+" : "−"}
            {money(transaction.amount, lang, profile)}
          </dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{date || "—"}</dd>
        </div>
        <div>
          <dt>{isIncome ? "Category / Source" : "Category"}</dt>
          <dd>{isIncome ? `${transaction.category || "Allowance"} (${transaction.source})` : transaction.category || "Other"}</dd>
        </div>
        <div>
          <dt>Payment method</dt>
          <dd>{transaction.payment_method || "—"}</dd>
        </div>
        <div className="full">
          <dt>Description</dt>
          <dd>{transaction.description || "No description provided."}</dd>
        </div>
      </dl>
    </ModalShell>
  );
}

export function CategoryModal({ open, category, onClose, onSave }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [icon, setIcon] = useState("box");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(category?.name || "");
    setType(category?.type || "expense");
    setIcon(category?.icon || "box");
  }, [category, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ id: category?.id || null, name: name.trim(), type, icon });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Categories" title={category ? "Edit category" : "Add category"} onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label htmlFor="categoryName">Category name</label>
          <input id="categoryName" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="categoryType">Type</label>
          <select id="categoryType" value={type} onChange={(e) => setType(e.target.value)} disabled={Boolean(category)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="categoryIcon">Icon style</label>
          <select id="categoryIcon" value={icon} onChange={(e) => setIcon(e.target.value)}>
            {CATEGORY_ICON_KEYS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : category ? "Save changes" : "Add category"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function BudgetModal({ open, budget, userCategories, profile, onClose, onSave }) {
  const categories = availableCategories("expense", userCategories);
  const [category, setCategory] = useState(categories[0]);
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCategory(budget?.category || categories[0]);
    setAmount(budget?.amount ? String(budget.amount) : "1000");
  }, [budget, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ id: budget?.id || null, category, amount: Number(amount) });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Budgets" title={budget ? "Edit budget" : "Set monthly budget"} onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} disabled={Boolean(budget)}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field full">
          <label>Monthly limit ({currencySymbol(profile)})</label>
          <input
            type="number"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save budget"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function GoalModal({ open, profile, onClose, onSave }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName("");
    setTarget("");
    setTargetDate(todayISO());
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), target_amount: Number(target), target_date: targetDate || null });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Savings goals" title="Create savings goal" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Goal name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Laptop" required />
        </div>
        <div className="field">
          <label>Target amount ({currencySymbol(profile)})</label>
          <input type="number" min="1" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} required />
        </div>
        <div className="field">
          <label>Target date</label>
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create goal"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ContributionModal({ open, goal, profile, onClose, onSave }) {
  const [amount, setAmount] = useState("500");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAmount("500");
    setNote("");
  }, [open, goal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!goal || saving) return;
    setSaving(true);
    try {
      await onSave(goal.id, Number(amount), note.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Savings goal" title={`Contribute to ${goal?.name || ""}`} onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Contribution amount ({currencySymbol(profile)})</label>
          <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="field full">
          <label>Note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Monthly savings transfer" />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Add contribution"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function RecurringModal({ open, userCategories, profile, onClose, onSave }) {
  const categories = availableCategories("expense", userCategories);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [recurrence, setRecurrence] = useState("monthly");
  const [nextDueDate, setNextDueDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName("");
    setAmount("");
    setCategory(categories.includes("Accommodation") ? "Accommodation" : categories[0]);
    setRecurrence("monthly");
    setNextDueDate(todayISO());
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), amount: Number(amount), category, recurrence, next_due_date: nextDueDate });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Recurring" title="Add recurring expense" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Room rent" required />
        </div>
        <div className="field">
          <label>Amount ({currencySymbol(profile)})</label>
          <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Frequency</label>
          <select value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div className="field">
          <label>Next due date</label>
          <input type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} required />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Add recurring expense"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SubscriptionModal({ open, profile, onClose, onSave }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [billingFrequency, setBillingFrequency] = useState("monthly");
  const [nextPaymentDate, setNextPaymentDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName("");
    setAmount("");
    setBillingFrequency("monthly");
    setNextPaymentDate(todayISO());
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        amount: Number(amount),
        billing_frequency: billingFrequency,
        next_payment_date: nextPaymentDate,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Subscriptions" title="Add subscription" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Subscription name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Spotify, Notion, GitHub" required />
        </div>
        <div className="field">
          <label>Amount ({currencySymbol(profile)})</label>
          <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </div>
        <div className="field">
          <label>Billing frequency</label>
          <select value={billingFrequency} onChange={(e) => setBillingFrequency(e.target.value)}>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <div className="field full">
          <label>Next payment date</label>
          <input type="date" value={nextPaymentDate} onChange={(e) => setNextPaymentDate(e.target.value)} required />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Add subscription"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ReminderModal({ open, defaultDate, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [reminderDate, setReminderDate] = useState(defaultDate || todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle("");
    setReminderDate(defaultDate || todayISO());
  }, [open, defaultDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ title: title.trim(), reminder_date: reminderDate });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Calendar" title="Add reminder" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Reminder title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Pay mobile recharge" required />
        </div>
        <div className="field full">
          <label>Reminder date</label>
          <input type="date" value={reminderDate} onChange={(e) => setReminderDate(e.target.value)} required />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Add reminder"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ChallengeModal({ open, profile, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("2000");
  const [endDate, setEndDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle("");
    setTargetAmount("2000");
    setEndDate(todayISO());
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave({ title: title.trim(), target_amount: Number(targetAmount), end_date: endDate });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Challenges" title="Create savings challenge" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Challenge title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="30-day no unnecessary shopping"
            required
          />
        </div>
        <div className="field">
          <label>Target ({currencySymbol(profile)})</label>
          <input
            type="number"
            min="1"
            step="0.01"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>End date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create challenge"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function GroupCreateModal({ open, onClose, onSave }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName("");
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onSave(name.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} eyebrow="Group expenses" title="Create expense group" onClose={onClose}>
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field full">
          <label>Group name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Roommates" required />
        </div>
        <div className="form-actions full">
          <button className="button" type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create group"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function computeGroupBalances(group) {
  const members = group.group_members || [];
  const net = new Map(members.map((m) => [m.id, 0]));

  for (const exp of group.group_expenses || []) {
    if (net.has(exp.paid_by)) {
      net.set(exp.paid_by, net.get(exp.paid_by) + Number(exp.amount || 0));
    }
    for (const sp of exp.group_splits || []) {
      if (net.has(sp.member_id)) {
        net.set(sp.member_id, net.get(sp.member_id) - Number(sp.amount || 0));
      }
    }
  }

  for (const st of group.settlements || []) {
    if (net.has(st.from_member_id)) {
      net.set(st.from_member_id, net.get(st.from_member_id) + Number(st.amount || 0));
    }
    if (net.has(st.to_member_id)) {
      net.set(st.to_member_id, net.get(st.to_member_id) - Number(st.amount || 0));
    }
  }

  return members.map((m) => ({
    ...m,
    balance: Math.round((net.get(m.id) || 0) * 100) / 100,
  }));
}

export function GroupDetailModal({
  group,
  lang,
  profile,
  onClose,
  onAddMember,
  onAddExpense,
  onDeleteExpense,
  onAddSettlement,
  onDeleteGroup,
}) {
  const [memberName, setMemberName] = useState("");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [splitIds, setSplitIds] = useState([]);
  const [fromMember, setFromMember] = useState("");
  const [toMember, setToMember] = useState("");
  const [settleAmount, setSettleAmount] = useState("");

  useEffect(() => {
    if (!group) return;
    const members = group.group_members || [];
    setPaidBy(members[0]?.id || "");
    setSplitIds(members.map((m) => m.id));
    setFromMember(members[1]?.id || members[0]?.id || "");
    setToMember(members[0]?.id || "");
  }, [group]);

  if (!group) return null;

  const members = group.group_members || [];
  const memberNameById = new Map(members.map((m) => [m.id, m.display_name]));
  const balances = computeGroupBalances(group);

  const toggleSplit = (id) => {
    setSplitIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <ModalShell open={Boolean(group)} eyebrow="Group ledger" title={group.name} wide onClose={onClose}>
      <div className="group-section" style={{ marginTop: 12, paddingTop: 12 }}>
        <h3>Members &amp; net balances</h3>
        {balances.map((m) => (
          <div className="balance-pill" key={m.id}>
            <strong>{m.display_name}</strong>
            <span className={m.balance > 0 ? "amount-income" : m.balance < 0 ? "amount-expense" : "muted"}>
              {m.balance > 0
                ? `Gets back ${money(m.balance, lang, profile)}`
                : m.balance < 0
                ? `Owes ${money(Math.abs(m.balance), lang, profile)}`
                : "Settled"}
            </span>
          </div>
        ))}
        <form
          className="search-row"
          style={{ marginTop: 10 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!memberName.trim()) return;
            await onAddMember(group.id, memberName.trim());
            setMemberName("");
          }}
        >
          <input
            placeholder="Add member name"
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            required
          />
          <button className="button small secondary" type="submit">
            Add member
          </button>
        </form>
      </div>

      <div className="group-section">
        <h3>Add shared expense</h3>
        <form
          className="form-grid"
          style={{ marginTop: 8 }}
          onSubmit={async (e) => {
            e.preventDefault();
            await onAddExpense(group.id, paidBy, desc.trim(), Number(amount), splitIds);
            setDesc("");
            setAmount("");
          }}
        >
          <div className="field">
            <label>Description</label>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Dinner, groceries" required />
          </div>
          <div className="field">
            <label>Amount ({currencySymbol(profile)})</label>
            <input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </div>
          <div className="field full">
            <label>Paid by</label>
            <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.display_name}
                </option>
              ))}
            </select>
          </div>
          <div className="field full">
            <label>Split equally among</label>
            <div className="split-checks">
              {members.map((m) => (
                <label key={m.id} className="split-chip">
                  <input type="checkbox" checked={splitIds.includes(m.id)} onChange={() => toggleSplit(m.id)} />
                  <span>{m.display_name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="form-actions full">
            <button className="button small" type="submit">
              Add shared expense
            </button>
          </div>
        </form>
      </div>

      <div className="group-section">
        <h3>Shared expenses</h3>
        {(group.group_expenses || []).length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Paid by</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {group.group_expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td>{exp.description}</td>
                    <td>{memberNameById.get(exp.paid_by) || "Member"}</td>
                    <td>{money(exp.amount, lang, profile)}</td>
                    <td>
                      <button
                        className="button small danger"
                        type="button"
                        onClick={() => onDeleteExpense(group.id, exp.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small muted">No shared expenses yet.</p>
        )}
      </div>

      {members.length >= 2 && (
        <div className="group-section">
          <h3>Record settlement</h3>
          <form
            className="form-grid"
            style={{ marginTop: 8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await onAddSettlement(group.id, fromMember, toMember, Number(settleAmount));
              setSettleAmount("");
            }}
          >
            <div className="field">
              <label>Paid by</label>
              <select value={fromMember} onChange={(e) => setFromMember(e.target.value)}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Paid to</label>
              <select value={toMember} onChange={(e) => setToMember(e.target.value)}>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field full">
              <label>Amount ({currencySymbol(profile)})</label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={settleAmount}
                onChange={(e) => setSettleAmount(e.target.value)}
                required
              />
            </div>
            <div className="form-actions full">
              <button className="button small secondary" type="submit">
                Record settlement
              </button>
              <button
                className="button small danger"
                type="button"
                onClick={async () => {
                  if (window.confirm("Delete this group?")) {
                    await onDeleteGroup(group.id);
                    onClose();
                  }
                }}
              >
                Delete group
              </button>
            </div>
          </form>
        </div>
      )}
    </ModalShell>
  );
}
