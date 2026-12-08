import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Expense from "../models/Expense.js";
import Income from "../models/Income.js";
import Budget from "../models/Budget.js";
import UserCategory from "../models/UserCategory.js";
import SavingsGoal from "../models/SavingsGoal.js";
import SavingsContribution from "../models/SavingsContribution.js";
import Notification from "../models/Notification.js";
import RecurringExpense from "../models/RecurringExpense.js";
import Subscription from "../models/Subscription.js";
import CalendarReminder from "../models/CalendarReminder.js";
import FinancialChallenge from "../models/FinancialChallenge.js";
import LearningProgress from "../models/LearningProgress.js";
import Group from "../models/Group.js";
import User from "../models/User.js";

const router = express.Router();

const currentMonthISO = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
};

router.get("/", requireAuth, async (req, res) => {
  try {
    const userId = req.user._id;
    const month = currentMonthISO();

    const [
      expenses,
      incomes,
      budgets,
      goals,
      contributions,
      notifications,
      recurring,
      subscriptions,
      reminders,
      challenges,
      learning,
      groups,
      userCategories,
    ] = await Promise.all([
      Expense.find({ user_id: userId }).sort({ transaction_date: -1, created_at: -1 }),
      Income.find({ user_id: userId }).sort({ income_date: -1, created_at: -1 }),
      Budget.find({ user_id: userId, month }),
      SavingsGoal.find({ user_id: userId }).sort({ created_at: -1 }),
      SavingsContribution.find({ user_id: userId }).sort({ contribution_date: -1 }),
      Notification.find({ user_id: userId }).sort({ created_at: -1 }).limit(30),
      RecurringExpense.find({ user_id: userId }).sort({ next_due_date: 1 }),
      Subscription.find({ user_id: userId }).sort({ next_payment_date: 1 }),
      CalendarReminder.find({ user_id: userId }).sort({ reminder_date: 1 }),
      FinancialChallenge.find({ user_id: userId }).sort({ end_date: 1 }),
      LearningProgress.find({ user_id: userId }),
      Group.find({
        $or: [{ created_by: userId }, { "group_members.user_id": userId }],
      }).sort({ created_at: -1 }),
      UserCategory.find({ user_id: userId }).sort({ name: 1 }),
    ]);

    let adminProfiles = 0;
    if (req.user.role === "admin") {
      adminProfiles = await User.countDocuments();
    }

    res.json({
      profile: req.user.toSafeJSON(),
      expenses,
      incomes,
      budgets,
      goals,
      contributions,
      notifications,
      recurring,
      subscriptions,
      reminders,
      challenges,
      learning,
      groups,
      userCategories,
      adminProfiles,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to load dashboard data" });
  }
});

export default router;
