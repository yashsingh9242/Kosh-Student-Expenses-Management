import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Expense from "../models/Expense.js";
import Income from "../models/Income.js";
import Budget from "../models/Budget.js";
import Notification from "../models/Notification.js";

const router = express.Router();
router.use(requireAuth);

const isValidISODate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

async function evaluateBudgetAlertsForUser(user, dateStr) {
  if (!user.notifications_enabled) return;
  const monthKey = String(dateStr || "").slice(0, 7);
  if (!monthKey) return;
  const monthISO = `${monthKey}-01`;

  const [budgets, monthExpenses, existingNotifications] = await Promise.all([
    Budget.find({ user_id: user._id, month: monthISO }),
    Expense.find({ user_id: user._id, transaction_date: { $regex: `^${monthKey}` } }),
    Notification.find({ user_id: user._id }),
  ]);

  for (const b of budgets) {
    const spent = monthExpenses
      .filter((x) => x.category === b.category)
      .reduce((sum, x) => sum + Number(x.amount || 0), 0);
    const pct = b.amount ? spent / b.amount : 0;
    if (pct < 0.75) continue;

    const level = pct >= 1 ? "100%" : pct >= 0.9 ? "90%" : "75%";
    const typeKey = `budget_${monthKey}_${level}_${b.category}`;
    const alreadyExists = existingNotifications.some((n) => n.type === typeKey);
    if (alreadyExists) continue;

    await Notification.create({
      user_id: user._id,
      type: typeKey,
      title: `${b.category} budget ${level}`,
      message: `You have used ${Math.round(pct * 100)}% of your ${b.amount} budget for ${b.category}.`,
    });
  }
}

router.get("/expenses", async (req, res) => {
  const items = await Expense.find({ user_id: req.user._id }).sort({ transaction_date: -1, created_at: -1 });
  res.json(items);
});

router.post("/expenses", async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const merchant = String(req.body.merchant || "").trim();
    const category = String(req.body.category || "").trim();
    const transaction_date = String(req.body.transaction_date || req.body.date || "");
    const payment_method = String(req.body.payment_method || "UPI").trim();
    const description = String(req.body.description || "").trim();

    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a valid amount" });
    if (!merchant) return res.status(400).json({ error: "Enter an expense title" });
    if (!category) return res.status(400).json({ error: "Choose a valid expense category" });
    if (!isValidISODate(transaction_date)) return res.status(400).json({ error: "Choose a valid transaction date" });

    const created = await Expense.create({
      user_id: req.user._id,
      amount,
      merchant,
      category,
      payment_method,
      description,
      transaction_date,
      day: Number(transaction_date.slice(8, 10)),
    });

    await evaluateBudgetAlertsForUser(req.user, transaction_date);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save expense" });
  }
});

router.put("/expenses/:id", async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const merchant = String(req.body.merchant || "").trim();
    const category = String(req.body.category || "").trim();
    const transaction_date = String(req.body.transaction_date || req.body.date || "");
    const payment_method = String(req.body.payment_method || "UPI").trim();
    const description = String(req.body.description || "").trim();

    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a valid amount" });
    if (!merchant) return res.status(400).json({ error: "Enter an expense title" });
    if (!category) return res.status(400).json({ error: "Choose a valid expense category" });
    if (!isValidISODate(transaction_date)) return res.status(400).json({ error: "Choose a valid transaction date" });

    const updated = await Expense.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      {
        amount,
        merchant,
        category,
        payment_method,
        description,
        transaction_date,
        day: Number(transaction_date.slice(8, 10)),
      },
      { new: true }
    );

    if (!updated) return res.status(404).json({ error: "Expense not found" });
    await evaluateBudgetAlertsForUser(req.user, transaction_date);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update expense" });
  }
});

router.delete("/expenses/:id", async (req, res) => {
  const deleted = await Expense.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Expense not found" });
  res.json({ ok: true });
});

router.get("/incomes", async (req, res) => {
  const items = await Income.find({ user_id: req.user._id }).sort({ income_date: -1, created_at: -1 });
  res.json(items);
});

router.post("/incomes", async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const source = String(req.body.source || "").trim();
    const category = String(req.body.category || "Allowance").trim();
    const income_date = String(req.body.income_date || req.body.date || "");
    const payment_method = String(req.body.payment_method || "UPI").trim();
    const description = String(req.body.description || "").trim();

    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a valid amount" });
    if (!source) return res.status(400).json({ error: "Enter an income title" });
    if (!isValidISODate(income_date)) return res.status(400).json({ error: "Choose a valid income date" });

    const created = await Income.create({
      user_id: req.user._id,
      amount,
      source,
      category,
      payment_method,
      description,
      income_date,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save income" });
  }
});

router.put("/incomes/:id", async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const source = String(req.body.source || "").trim();
    const category = String(req.body.category || "Allowance").trim();
    const income_date = String(req.body.income_date || req.body.date || "");
    const payment_method = String(req.body.payment_method || "UPI").trim();
    const description = String(req.body.description || "").trim();

    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a valid amount" });
    if (!source) return res.status(400).json({ error: "Enter an income title" });
    if (!isValidISODate(income_date)) return res.status(400).json({ error: "Choose a valid income date" });

    const updated = await Income.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { amount, source, category, payment_method, description, income_date },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Income not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update income" });
  }
});

router.delete("/incomes/:id", async (req, res) => {
  const deleted = await Income.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Income not found" });
  res.json({ ok: true });
});

export default router;
