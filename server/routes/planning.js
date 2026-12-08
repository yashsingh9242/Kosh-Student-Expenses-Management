import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Budget from "../models/Budget.js";
import UserCategory from "../models/UserCategory.js";
import Expense from "../models/Expense.js";
import Income from "../models/Income.js";
import SavingsGoal from "../models/SavingsGoal.js";
import SavingsContribution from "../models/SavingsContribution.js";
import RecurringExpense from "../models/RecurringExpense.js";
import Subscription from "../models/Subscription.js";
import CalendarReminder from "../models/CalendarReminder.js";
import FinancialChallenge from "../models/FinancialChallenge.js";
import LearningProgress from "../models/LearningProgress.js";

const router = express.Router();
router.use(requireAuth);

const currentMonthISO = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
};
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// --- Budgets ---
router.post("/budgets", async (req, res) => {
  try {
    const category = String(req.body.category || "").trim();
    const amount = Number(req.body.amount);
    const month = String(req.body.month || currentMonthISO());
    if (!category) return res.status(400).json({ error: "Choose a valid budget category" });
    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a budget amount greater than zero" });

    const budget = await Budget.findOneAndUpdate(
      { user_id: req.user._id, month, category },
      { user_id: req.user._id, month, category, amount },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(201).json(budget);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save budget" });
  }
});

router.put("/budgets/:id", async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const category = String(req.body.category || "").trim();
    if (!(amount > 0) || !Number.isFinite(amount)) return res.status(400).json({ error: "Enter a budget amount greater than zero" });

    const update = { amount };
    if (category) update.category = category;
    const updated = await Budget.findOneAndUpdate({ _id: req.params.id, user_id: req.user._id }, update, { new: true });
    if (!updated) return res.status(404).json({ error: "Budget not found" });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update budget" });
  }
});

router.delete("/budgets/:id", async (req, res) => {
  const deleted = await Budget.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Budget not found" });
  res.json({ ok: true });
});

// --- Categories ---
router.post("/categories", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const type = String(req.body.type || "");
    const icon = String(req.body.icon || "box").trim();
    if (!name || name.length > 40) return res.status(400).json({ error: "Enter a valid category name" });
    if (!["expense", "income"].includes(type)) return res.status(400).json({ error: "Choose a valid category type" });

    const exists = await UserCategory.findOne({
      user_id: req.user._id,
      type,
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });
    if (exists) return res.status(409).json({ error: "A category with that name already exists" });

    const created = await UserCategory.create({ user_id: req.user._id, name, type, icon });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create category" });
  }
});

router.put("/categories/:id", async (req, res) => {
  try {
    const current = await UserCategory.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!current) return res.status(404).json({ error: "Category not found" });

    const name = String(req.body.name || "").trim();
    const icon = String(req.body.icon || "box").trim();
    if (!name || name.length > 40) return res.status(400).json({ error: "Enter a valid category name" });

    if (current.name !== name) {
      const inUse =
        current.type === "expense"
          ? (await Expense.exists({ user_id: req.user._id, category: current.name })) ||
            (await Budget.exists({ user_id: req.user._id, category: current.name }))
          : await Income.exists({ user_id: req.user._id, category: current.name });

      if (inUse) {
        return res.status(400).json({ error: "This category is used by saved records or budgets. Keep its name to preserve history." });
      }
    }

    current.name = name;
    current.icon = icon;
    await current.save();
    res.json(current);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update category" });
  }
});

router.delete("/categories/:id", async (req, res) => {
  const current = await UserCategory.findOne({ _id: req.params.id, user_id: req.user._id });
  if (!current) return res.status(404).json({ error: "Category not found" });

  const inUse =
    current.type === "expense"
      ? (await Expense.exists({ user_id: req.user._id, category: current.name })) ||
        (await Budget.exists({ user_id: req.user._id, category: current.name }))
      : await Income.exists({ user_id: req.user._id, category: current.name });

  if (inUse) {
    return res.status(400).json({ error: "This category is used by saved records or budgets and cannot be deleted." });
  }

  await current.deleteOne();
  res.json({ ok: true });
});

// --- Savings Goals & Contributions ---
router.post("/goals", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const target_amount = Number(req.body.target_amount ?? req.body.target);
    const target_date = req.body.target_date || null;
    if (!name || !(target_amount > 0) || !Number.isFinite(target_amount)) {
      return res.status(400).json({ error: "Enter a goal name and a valid target amount" });
    }
    const created = await SavingsGoal.create({
      user_id: req.user._id,
      name,
      target_amount,
      target_date,
      status: "active",
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create goal" });
  }
});

router.delete("/goals/:id", async (req, res) => {
  const deleted = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Savings goal not found" });
  await SavingsContribution.deleteMany({ goal_id: deleted._id, user_id: req.user._id });
  res.json({ ok: true });
});

router.post("/goals/:id/contributions", async (req, res) => {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!goal) return res.status(404).json({ error: "Savings goal not found" });

    const amount = Number(req.body.amount);
    if (!(amount > 0) || !Number.isFinite(amount)) {
      return res.status(400).json({ error: "Enter a contribution greater than zero" });
    }

    const contribution = await SavingsContribution.create({
      user_id: req.user._id,
      goal_id: goal._id,
      amount,
      contribution_date: String(req.body.contribution_date || todayISO()),
      note: String(req.body.note || "").trim(),
    });

    const allContribs = await SavingsContribution.find({ goal_id: goal._id, user_id: req.user._id });
    const total = allContribs.reduce((s, c) => s + Number(c.amount || 0), 0);
    if (total >= goal.target_amount && goal.status !== "completed") {
      goal.status = "completed";
      await goal.save();
    }

    res.status(201).json(contribution);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not save contribution" });
  }
});

// --- Recurring Expenses ---
router.post("/recurring", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const amount = Number(req.body.amount);
    const category = String(req.body.category || "").trim();
    const recurrence = String(req.body.recurrence || "monthly");
    const next_due_date = String(req.body.next_due_date || todayISO());
    const payment_method = String(req.body.payment_method || "UPI");

    if (!name || !(amount > 0) || !Number.isFinite(amount) || !category) {
      return res.status(400).json({ error: "Enter name, valid amount, and category" });
    }
    if (!["daily", "weekly", "monthly", "yearly"].includes(recurrence)) {
      return res.status(400).json({ error: "Invalid recurrence frequency" });
    }

    const created = await RecurringExpense.create({
      user_id: req.user._id,
      name,
      amount,
      category,
      payment_method,
      recurrence,
      next_due_date,
      active: true,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create recurring expense" });
  }
});

router.delete("/recurring/:id", async (req, res) => {
  const deleted = await RecurringExpense.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Recurring expense not found" });
  res.json({ ok: true });
});

// --- Subscriptions ---
router.post("/subscriptions", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const amount = Number(req.body.amount);
    const billing_frequency = String(req.body.billing_frequency || "monthly");
    const next_payment_date = String(req.body.next_payment_date || todayISO());
    const payment_method = String(req.body.payment_method || "UPI");

    if (!name || !(amount > 0) || !Number.isFinite(amount)) {
      return res.status(400).json({ error: "Enter subscription name and valid amount" });
    }
    if (!["monthly", "yearly"].includes(billing_frequency)) {
      return res.status(400).json({ error: "Billing frequency must be monthly or yearly" });
    }

    const created = await Subscription.create({
      user_id: req.user._id,
      name,
      amount,
      billing_frequency,
      next_payment_date,
      payment_method,
      active: true,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create subscription" });
  }
});

router.patch("/subscriptions/:id/toggle", async (req, res) => {
  const sub = await Subscription.findOne({ _id: req.params.id, user_id: req.user._id });
  if (!sub) return res.status(404).json({ error: "Subscription not found" });
  sub.active = !sub.active;
  await sub.save();
  res.json(sub);
});

router.delete("/subscriptions/:id", async (req, res) => {
  const deleted = await Subscription.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Subscription not found" });
  res.json({ ok: true });
});

// --- Reminders ---
router.post("/reminders", async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const reminder_date = String(req.body.reminder_date || todayISO());
    if (!title) return res.status(400).json({ error: "Enter a reminder title" });

    const created = await CalendarReminder.create({
      user_id: req.user._id,
      title,
      reminder_date,
      reminder_type: String(req.body.reminder_type || "payment"),
      completed: false,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create reminder" });
  }
});

router.patch("/reminders/:id/toggle", async (req, res) => {
  const reminder = await CalendarReminder.findOne({ _id: req.params.id, user_id: req.user._id });
  if (!reminder) return res.status(404).json({ error: "Reminder not found" });
  reminder.completed = !reminder.completed;
  await reminder.save();
  res.json(reminder);
});

router.delete("/reminders/:id", async (req, res) => {
  const deleted = await CalendarReminder.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Reminder not found" });
  res.json({ ok: true });
});

// --- Challenges ---
router.post("/challenges", async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const target_amount = Number(req.body.target_amount);
    const start_date = String(req.body.start_date || todayISO());
    const end_date = String(req.body.end_date || todayISO());
    if (!title || !(target_amount > 0) || !Number.isFinite(target_amount)) {
      return res.status(400).json({ error: "Enter a challenge title and valid target amount" });
    }
    const created = await FinancialChallenge.create({
      user_id: req.user._id,
      title,
      target_amount,
      start_date,
      end_date,
      progress: 0,
      completed: false,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not create challenge" });
  }
});

router.post("/challenges/:id/progress", async (req, res) => {
  try {
    const challenge = await FinancialChallenge.findOne({ _id: req.params.id, user_id: req.user._id });
    if (!challenge) return res.status(404).json({ error: "Challenge not found" });
    const amount = Number(req.body.amount);
    if (!(amount > 0) || !Number.isFinite(amount)) {
      return res.status(400).json({ error: "Enter a positive progress amount" });
    }
    challenge.progress = Number(challenge.progress || 0) + amount;
    if (challenge.progress >= challenge.target_amount) {
      challenge.completed = true;
    }
    await challenge.save();
    res.json(challenge);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update challenge" });
  }
});

router.delete("/challenges/:id", async (req, res) => {
  const deleted = await FinancialChallenge.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Challenge not found" });
  res.json({ ok: true });
});

// --- Learning ---
router.post("/learning/complete", async (req, res) => {
  try {
    const lesson_key = String(req.body.lesson_key || "").trim();
    if (!lesson_key) return res.status(400).json({ error: "Lesson key required" });
    const progress = await LearningProgress.findOneAndUpdate(
      { user_id: req.user._id, lesson_key },
      { user_id: req.user._id, lesson_key, completed: true, quiz_score: 100, completed_at: new Date() },
      { upsert: true, new: true }
    );
    res.json(progress);
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not update learning progress" });
  }
});

export default router;
