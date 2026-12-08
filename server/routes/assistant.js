import express from "express";
import { requireAuth } from "../middleware/auth.js";
import Expense from "../models/Expense.js";
import Income from "../models/Income.js";
import Budget from "../models/Budget.js";
import SavingsGoal from "../models/SavingsGoal.js";
import SavingsContribution from "../models/SavingsContribution.js";
import RecurringExpense from "../models/RecurringExpense.js";
import Subscription from "../models/Subscription.js";

const router = express.Router();
router.use(requireAuth);

function formatMoney(amount, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

function buildLocalAnswer(question, ctx) {
  const q = question.toLowerCase();
  const isHindi = /[\u0900-\u097F]/.test(question) || /\b(kitna|kharch|bachat|paisa|mahine|kya|batao|hisab|hisaab)\b/i.test(question);
  const c = ctx.currency;

  if (q.includes("budget") || q.includes("limit") || q.includes("बजट")) {
    if (!ctx.budgets.length) {
      return isHindi
        ? `इस महीने के लिए अभी कोई बजट सेट नहीं है। आपका कुल मासिक खर्च ${formatMoney(ctx.monthExpense, c)} है। Budget Management में जाकर श्रेणी बजट जोड़ें।`
        : `You haven't set any monthly category budgets yet. Your spending this month is ${formatMoney(ctx.monthExpense, c)}. Add limits in Budget Management to track progress.`;
    }
    const lines = ctx.budgetBreakdown.map(
      (b) => `${b.category}: ${formatMoney(b.spent, c)} / ${formatMoney(b.limit, c)} (${b.pct}%)`
    );
    return isHindi
      ? `इस महीने आपका कुल बजट ${formatMoney(ctx.totalBudget, c)} है और खर्च ${formatMoney(ctx.monthExpense, c)} (${ctx.totalBudget ? Math.round((ctx.monthExpense / ctx.totalBudget) * 100) : 0}%) हुआ है। विवरण: ${lines.join("; ")}`
      : `This month you've spent ${formatMoney(ctx.monthExpense, c)} of your ${formatMoney(ctx.totalBudget, c)} combined budget. Breakdown: ${lines.join("; ")}.`;
  }

  if (q.includes("save") || q.includes("goal") || q.includes("saving") || q.includes("bachat") || q.includes("बचत")) {
    if (!ctx.goals.length) {
      return isHindi
        ? `आपकी कुल बचत योगदान ${formatMoney(ctx.totalSavings, c)} है और इस महीने आय में से शेष राशि ${formatMoney(ctx.remaining, c)} है। Savings goals में एक लक्ष्य बनाएँ।`
        : `Your total recorded savings contributions are ${formatMoney(ctx.totalSavings, c)}, with ${formatMoney(ctx.remaining, c)} remaining this month. Create a goal under Savings goals to track targets.`;
    }
    const goalLines = ctx.goalProgress.map(
      (g) => `${g.name}: ${formatMoney(g.saved, c)} of ${formatMoney(g.target, c)} (${g.pct}%)`
    );
    return isHindi
      ? `आपके बचत लक्ष्य: ${goalLines.join("; ")}. इस महीने का बचत योगदान ${formatMoney(ctx.monthSavings, c)} है।`
      : `Savings goals status: ${goalLines.join("; ")}. You contributed ${formatMoney(ctx.monthSavings, c)} toward goals this month.`;
  }

  if (q.includes("income") || q.includes("earn") || q.includes("allowance") || q.includes("आय")) {
    return isHindi
      ? `इस महीने की कुल आय ${formatMoney(ctx.monthIncome, c)} है और कुल अब तक की आय ${formatMoney(ctx.totalIncome, c)} है।`
      : `Your income this month is ${formatMoney(ctx.monthIncome, c)} (all-time recorded income: ${formatMoney(ctx.totalIncome, c)}).`;
  }

  if (q.includes("recurring") || q.includes("subscription") || q.includes("bill") || q.includes("emi")) {
    return isHindi
      ? `आपके पास ${ctx.recurringCount} आवर्ती खर्च (${formatMoney(ctx.recurringTotal, c)}) और ${ctx.activeSubsCount} सक्रिय सदस्यताएँ (${formatMoney(ctx.monthlySubsTotal, c)}/माह) हैं।`
      : `You have ${ctx.recurringCount} recurring expenses (${formatMoney(ctx.recurringTotal, c)} scheduled) and ${ctx.activeSubsCount} active subscriptions (${formatMoney(ctx.monthlySubsTotal, c)}/month on monthly plans).`;
  }

  if (q.includes("top") || q.includes("most") || q.includes("highest") || q.includes("category") || q.includes("zyada") || q.includes("ज्यादा")) {
    if (!ctx.topCategory) {
      return isHindi
        ? "इस महीने अभी कोई खर्च दर्ज नहीं हुआ है।"
        : "No expenses have been recorded this month yet.";
    }
    const top3 = ctx.categoriesSorted.slice(0, 3).map(([cat, amt]) => `${cat} (${formatMoney(amt, c)})`).join(", ");
    return isHindi
      ? `इस महीने सबसे ज्यादा खर्च ${ctx.topCategory[0]} पर ${formatMoney(ctx.topCategory[1], c)} हुआ है। शीर्ष श्रेणियाँ: ${top3}.`
      : `Your highest spending category this month is ${ctx.topCategory[0]} at ${formatMoney(ctx.topCategory[1], c)}. Top categories: ${top3}.`;
  }

  if (q.includes("safe") || q.includes("daily") || q.includes("remain") || q.includes("balance") || q.includes("kitna bacha")) {
    return isHindi
      ? `इस महीने आपका शेष बैलेंस ${formatMoney(ctx.remaining, c)} है। महीने के बाकी दिनों के लिए सुरक्षित दैनिक सीमा लगभग ${formatMoney(ctx.safeDaily, c)}/दिन है।`
      : `Remaining balance this month (after expenses & goal savings): ${formatMoney(ctx.remaining, c)}. Your safe daily spend for the rest of the month is about ${formatMoney(ctx.safeDaily, c)}/day.`;
  }

  // Default comprehensive overview
  const topText = ctx.topCategory
    ? `${ctx.topCategory[0]} (${formatMoney(ctx.topCategory[1], c)})`
    : "None yet";

  return isHindi
    ? `इस महीने की रिपोर्ट: आय ${formatMoney(ctx.monthIncome, c)}, खर्च ${formatMoney(ctx.monthExpense, c)}, लक्ष्य बचत ${formatMoney(ctx.monthSavings, c)}, और शेष ${formatMoney(ctx.remaining, c)}। सबसे बड़ी श्रेणी: ${topText}।`
    : `Monthly summary: Income ${formatMoney(ctx.monthIncome, c)}, Expenses ${formatMoney(ctx.monthExpense, c)}, Goal savings ${formatMoney(ctx.monthSavings, c)}, Remaining ${formatMoney(ctx.remaining, c)}. Top category: ${topText}. Safe daily limit: ${formatMoney(ctx.safeDaily, c)}/day.`;
}

router.post("/", async (req, res) => {
  try {
    const question = String(req.body.question || "").trim();
    if (!question) return res.status(400).json({ error: "Enter a question first" });

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthISO = `${monthKey}-01`;

    const [expenses, incomes, budgets, goals, contributions, recurring, subscriptions] = await Promise.all([
      Expense.find({ user_id: req.user._id }),
      Income.find({ user_id: req.user._id }),
      Budget.find({ user_id: req.user._id, month: monthISO }),
      SavingsGoal.find({ user_id: req.user._id }),
      SavingsContribution.find({ user_id: req.user._id }),
      RecurringExpense.find({ user_id: req.user._id }),
      Subscription.find({ user_id: req.user._id }),
    ]);

    const monthExpenses = expenses.filter((x) => String(x.transaction_date || "").startsWith(monthKey));
    const monthIncomes = incomes.filter((x) => String(x.income_date || "").startsWith(monthKey));
    const monthContribs = contributions.filter((x) => String(x.contribution_date || "").startsWith(monthKey));

    const monthExpense = monthExpenses.reduce((s, x) => s + Number(x.amount || 0), 0);
    const monthIncome = monthIncomes.reduce((s, x) => s + Number(x.amount || 0), 0);
    const monthSavings = monthContribs.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalIncome = incomes.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalSavings = contributions.reduce((s, x) => s + Number(x.amount || 0), 0);
    const totalBudget = budgets.reduce((s, b) => s + Number(b.amount || 0), 0);
    const remaining = monthIncome - monthExpense - monthSavings;

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
    const safeDaily = Math.max(0, remaining) / daysLeft;

    const categoryMap = new Map();
    for (const e of monthExpenses) {
      categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + Number(e.amount || 0));
    }
    const categoriesSorted = [...categoryMap.entries()].sort((a, b) => b[1] - a[1]);
    const topCategory = categoriesSorted[0] || null;

    const budgetBreakdown = budgets.map((b) => {
      const spent = categoryMap.get(b.category) || 0;
      const pct = b.amount ? Math.round((spent / b.amount) * 100) : 0;
      return { category: b.category, spent, limit: b.amount, pct };
    });

    const goalProgress = goals.map((g) => {
      const saved = contributions
        .filter((c) => String(c.goal_id) === String(g._id))
        .reduce((s, c) => s + Number(c.amount || 0), 0);
      const pct = g.target_amount ? Math.min(100, Math.round((saved / g.target_amount) * 100)) : 0;
      return { name: g.name, saved, target: g.target_amount, pct };
    });

    const ctx = {
      currency: req.user.currency || "INR",
      monthExpense,
      monthIncome,
      monthSavings,
      totalIncome,
      totalSavings,
      totalBudget,
      remaining,
      safeDaily,
      budgets,
      budgetBreakdown,
      goals,
      goalProgress,
      categoriesSorted,
      topCategory,
      recurringCount: recurring.length,
      recurringTotal: recurring.reduce((s, r) => s + Number(r.amount || 0), 0),
      activeSubsCount: subscriptions.filter((s) => s.active).length,
      monthlySubsTotal: subscriptions
        .filter((s) => s.active && s.billing_frequency === "monthly")
        .reduce((s, x) => s + Number(x.amount || 0), 0),
    };

    const openaiKey = process.env.OPENAI_API_KEY?.trim();
    if (openaiKey) {
      try {
        const resp = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a concise, accurate student finance assistant inside Kosh. Use ONLY these verified numbers (currency ${ctx.currency}): Month income=${ctx.monthIncome}, Month expense=${ctx.monthExpense}, Month goal savings=${ctx.monthSavings}, Remaining=${ctx.remaining}, Safe daily=${ctx.safeDaily.toFixed(2)}, Top categories=${JSON.stringify(ctx.categoriesSorted.slice(0, 5))}, Budgets=${JSON.stringify(ctx.budgetBreakdown)}, Goals=${JSON.stringify(ctx.goalProgress)}. Never invent numbers.`,
              },
              { role: "user", content: question },
            ],
            max_tokens: 240,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          const answer = data.choices?.[0]?.message?.content?.trim();
          if (answer) return res.json({ answer, source: "openai" });
        }
      } catch {
        // Fallback smoothly to deterministic local financial analysis
      }
    }

    const answer = buildLocalAnswer(question, ctx);
    res.json({ answer, source: "local-engine" });
  } catch (err) {
    res.status(500).json({ error: err.message || "Financial assistant error" });
  }
});

export default router;
