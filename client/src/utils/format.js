export const CATEGORIES = [
  "Food",
  "Travel",
  "Shopping",
  "Education",
  "Entertainment",
  "Health",
  "Rent",
  "Transport",
  "Transportation",
  "Bills",
  "Other",
  "Others",
  "Accommodation",
  "Hostel",
  "Recharge",
];

export const INCOME_CATEGORIES = [
  "Allowance",
  "Scholarship",
  "Stipend",
  "Part-time job",
  "Gift",
  "Refund",
  "Other",
];

export const PAYMENT_METHODS = [
  "UPI",
  "Card",
  "Debit Card",
  "Credit Card",
  "Cash",
  "Net banking",
  "Wallet",
  "Other",
];

export const SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP", "AUD", "CAD"];

export const CATEGORY_ICON_KEYS = [
  { key: "utensils", label: "Dining" },
  { key: "plane", label: "Travel" },
  { key: "bag", label: "Shopping" },
  { key: "book", label: "Education" },
  { key: "bolt", label: "Bills" },
  { key: "heart", label: "Health" },
  { key: "gamepad", label: "Entertainment" },
  { key: "home", label: "Housing" },
  { key: "car", label: "Transport" },
  { key: "phone", label: "Recharge" },
  { key: "wallet", label: "Allowance" },
  { key: "cap", label: "Scholarship" },
  { key: "briefcase", label: "Work" },
  { key: "gift", label: "Gift" },
  { key: "rotate", label: "Refund" },
  { key: "box", label: "General" },
];

export const copy = {
  en: {
    dashboard: "Dashboard",
    health: "Financial Health",
    transactions: "Transactions",
    addExpense: "Add Expense",
    addIncome: "Add Income",
    income: "Income",
    budgets: "Budget Management",
    categories: "Categories",
    recurring: "Recurring",
    subscriptions: "Subscriptions",
    calendar: "Calendar",
    insights: "Smart Insights",
    goals: "Savings goals",
    challenges: "Challenges",
    receipt: "Scan Receipt",
    assistant: "AI assistant",
    groups: "Group Expenses",
    friends: "Friends",
    analytics: "Spending Analytics",
    reports: "Reports & Analytics",
    exports: "Export Data",
    learning: "Learn Finance",
    tips: "Financial Tips",
    achievements: "Achievements",
    support: "Help & Support",
    profile: "My Profile",
    settings: "Settings",
    admin: "Admin",
    notifications: "Notifications",
    greeting: "Good to see you",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    health: "वित्तीय स्वास्थ्य",
    transactions: "लेन-देन",
    addExpense: "खर्च जोड़ें",
    addIncome: "आय जोड़ें",
    income: "आय",
    budgets: "बजट प्रबंधन",
    categories: "श्रेणियाँ",
    recurring: "आवर्ती खर्च",
    subscriptions: "सदस्यताएँ",
    calendar: "कैलेंडर",
    insights: "समझदारी सुझाव",
    goals: "बचत लक्ष्य",
    challenges: "चुनौतियाँ",
    receipt: "रसीद स्कैनर",
    assistant: "AI सहायक",
    groups: "ग्रुप खर्च",
    friends: "दोस्त",
    analytics: "खर्च विश्लेषण",
    reports: "रिपोर्ट और विश्लेषण",
    exports: "डेटा निर्यात",
    learning: "वित्त सीखें",
    tips: "वित्तीय सुझाव",
    achievements: "उपलब्धियाँ",
    support: "सहायता",
    profile: "प्रोफाइल",
    settings: "सेटिंग्स",
    admin: "एडमिन",
    notifications: "सूचनाएं",
    greeting: "आपका स्वागत है",
  },
};

export function tr(lang, key) {
  return copy[lang]?.[key] || copy.en[key] || key;
}

export function getCurrencyCode(profile) {
  return SUPPORTED_CURRENCIES.includes(profile?.currency) ? profile.currency : "INR";
}

export function currencySymbol(profile) {
  return (
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: getCurrencyCode(profile),
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value || "₹"
  );
}

export function money(value, lang = "en", profile = null) {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency",
    currency: getCurrencyCode(profile),
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export function todayISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function monthISO() {
  return `${todayISO().slice(0, 7)}-01`;
}

export function isValidISODate(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]);
}

export function isCurrentMonth(itemDate) {
  return String(itemDate || "").slice(0, 7) === todayISO().slice(0, 7);
}

export function normalizeOCRDate(value) {
  const iso = String(value || "").match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const date = `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
    return isValidISODate(date) ? date : todayISO();
  }
  const parts = String(value || "").match(/(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})/);
  if (!parts) return todayISO();
  const year = parts[3].length === 2 ? "20" + parts[3] : parts[3];
  const date = `${year}-${parts[2].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
  return isValidISODate(date) ? date : todayISO();
}

export function availableCategories(type, userCategories = []) {
  const base = type === "income" ? INCOME_CATEGORIES : CATEGORIES;
  const custom = userCategories.filter((c) => c.type === type).map((c) => c.name);
  return [...new Set([...base, ...custom])];
}

export function resolveCategoryIconKey(categoryName, userCategories = []) {
  const custom = userCategories.find((c) => c.name === categoryName);
  if (custom?.icon) return custom.icon;
  const map = {
    Food: "utensils",
    Travel: "plane",
    Shopping: "bag",
    Education: "book",
    Bills: "bolt",
    Health: "heart",
    Entertainment: "gamepad",
    Rent: "home",
    Transport: "car",
    Transportation: "car",
    Others: "box",
    Other: "box",
    Accommodation: "home",
    Hostel: "home",
    Recharge: "phone",
    Allowance: "wallet",
    Scholarship: "cap",
    Stipend: "briefcase",
    "Part-time job": "briefcase",
    Gift: "gift",
    Refund: "rotate",
  };
  return map[categoryName] || "box";
}

export function computeTotals({ expenses = [], incomes = [], budgets = [], contributions = [] }) {
  const monthExpenses = expenses.filter((x) => isCurrentMonth(x.date));
  const monthIncome = incomes.filter((x) => isCurrentMonth(x.income_date));
  const expense = monthExpenses.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const income = monthIncome.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const goalSaved = contributions
    .filter((x) => isCurrentMonth(x.contribution_date))
    .reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const now = new Date();
  const daysPassed = Math.max(1, now.getDate());
  const remaining = income - expense - goalSaved;
  const totalIncome = incomes.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const totalExpenses = expenses.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const totalSavings = contributions.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const budget = budgets.reduce((sum, x) => sum + Number(x.amount || 0), 0);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const safeLimit = Math.max(0, remaining) / Math.max(1, daysInMonth - now.getDate() + 1);

  return {
    income,
    expense,
    remaining,
    savings: totalSavings,
    monthlySavings: goalSaved,
    totalIncome,
    totalExpenses,
    totalBalance: totalIncome - totalExpenses - totalSavings,
    budget,
    average: expense / daysPassed,
    safeLimit,
  };
}

export function computeHealthScore(t, { expenses = [], goals = [], contributions = [] }) {
  const budgetScore = t.budget ? Math.max(0, 100 - Math.abs((t.expense / t.budget) * 100 - 75) * 0.8) : 40;
  const savingsScore = t.income ? Math.min(100, Math.round((t.savings / t.income) * 100 * 4)) : 0;
  const trackingScore = Math.min(100, expenses.length * 10);
  const goalProgress = goals.length
    ? goals.reduce((sum, g) => {
        const saved = contributions
          .filter((c) => c.goal_id === g.id)
          .reduce((s, c) => s + Number(c.amount || 0), 0);
        return sum + (g.target_amount ? Math.min(saved / g.target_amount, 1) * 100 : 0);
      }, 0) / goals.length
    : 30;
  const score = Math.round(budgetScore * 0.35 + savingsScore * 0.25 + trackingScore * 0.2 + goalProgress * 0.2);
  return { score: Math.min(100, score), budgetScore, savingsScore, trackingScore, goalProgress };
}
