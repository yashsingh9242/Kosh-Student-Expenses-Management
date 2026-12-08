import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Notification from "../models/Notification.js";
import Budget from "../models/Budget.js";
import Expense from "../models/Expense.js";

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const items = await Notification.find({ user_id: req.user._id }).sort({ created_at: -1 }).limit(30);
  res.json(items);
});

router.post("/mark-read", async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : null;
    const filter = { user_id: req.user._id, read_at: null };
    if (ids && ids.length) filter._id = { $in: ids };

    await Notification.updateMany(filter, { $set: { read_at: new Date() } });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message || "Could not mark notifications read" });
  }
});

router.post("/check-budgets", async (req, res) => {
  try {
    if (!req.user.notifications_enabled) return res.json([]);
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthISO = `${monthKey}-01`;

    const [budgets, monthExpenses, existing] = await Promise.all([
      Budget.find({ user_id: req.user._id, month: monthISO }),
      Expense.find({ user_id: req.user._id, transaction_date: { $regex: `^${monthKey}` } }),
      Notification.find({ user_id: req.user._id }),
    ]);

    const created = [];
    for (const b of budgets) {
      const spent = monthExpenses.filter((x) => x.category === b.category).reduce((s, x) => s + Number(x.amount || 0), 0);
      const pct = b.amount ? spent / b.amount : 0;
      if (pct < 0.75) continue;

      const level = pct >= 1 ? "100%" : pct >= 0.9 ? "90%" : "75%";
      const type = `budget_${monthKey}_${level}_${b.category}`;
      if (existing.some((n) => n.type === type)) continue;

      const item = await Notification.create({
        user_id: req.user._id,
        type,
        title: `${b.category} budget ${level}`,
        message: `You have used ${Math.round(pct * 100)}% of your ${b.amount} budget.`,
      });
      created.push(item);
    }
    res.json(created);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to check budgets" });
  }
});

router.delete("/:id", async (req, res) => {
  const deleted = await Notification.findOneAndDelete({ _id: req.params.id, user_id: req.user._id });
  if (!deleted) return res.status(404).json({ error: "Notification not found" });
  res.json({ ok: true });
});

export default router;
