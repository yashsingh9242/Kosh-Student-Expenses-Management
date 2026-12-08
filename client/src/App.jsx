import React, { useState, useEffect, useCallback } from "react";
import { jsPDF } from "jspdf";
import { apiRequest, getToken, setToken } from "./api";
import { BrandLogo, NavIcon } from "./components/Icons";
import LandingPage from "./components/LandingPage";
import AuthModal from "./components/AuthModal";
import {
  BudgetModal,
  CategoryModal,
  ChallengeModal,
  ContributionModal,
  GoalModal,
  GroupCreateModal,
  GroupDetailModal,
  RecurringModal,
  ReminderModal,
  SubscriptionModal,
  TransactionDetailsModal,
  TransactionModal,
} from "./components/Modals";
import {
  BudgetsView,
  CategoriesView,
  DashboardView,
  EntryFormView,
  IncomeView,
  TransactionsView,
} from "./components/CoreViews";
import {
  CalendarView,
  ChallengesView,
  FinancialHealthView,
  FriendsView,
  GoalsView,
  GroupsView,
  RecurringView,
  SmartInsightsView,
  SubscriptionsView,
} from "./components/PlanningViews";
import {
  AchievementsView,
  AdminView,
  AnalyticsView,
  AssistantView,
  ExportsView,
  FinancialTipsView,
  LearningView,
  NotificationsView,
  ProfileView,
  ReceiptView,
  SettingsView,
  SupportView,
} from "./components/ToolsViews";
import {
  availableCategories,
  CATEGORIES,
  INCOME_CATEGORIES,
  isValidISODate,
  money,
  monthISO,
  todayISO,
  tr,
} from "./utils/format";

const NAV_GROUPS = [
  ["OVERVIEW", [["dashboard", "dashboard"]]],
  [
    "TRANSACTIONS",
    [
      ["add-income", "addIncome"],
      ["add-expense", "addExpense"],
      ["transactions", "transactions"],
      ["budgets", "budgets"],
      ["categories", "categories"],
    ],
  ],
  [
    "REPORTING",
    [
      ["reports", "reports"],
      ["receipt", "receipt"],
      ["exports", "exports"],
    ],
  ],
  [
    "ACCOUNT",
    [
      ["profile", "profile"],
      ["settings", "settings"],
      ["support", "support"],
    ],
  ],
  [
    "MORE",
    [
      ["income", "income"],
      ["health", "health"],
      ["assistant", "assistant"],
      ["insights", "insights"],
      ["calendar", "calendar"],
      ["goals", "goals"],
      ["challenges", "challenges"],
      ["groups", "groups"],
      ["friends", "friends"],
      ["recurring", "recurring"],
      ["subscriptions", "subscriptions"],
      ["learning", "learning"],
      ["tips", "tips"],
      ["achievements", "achievements"],
      ["notifications", "notifications"],
    ],
  ],
];

const VIEW_TITLES = {
  dashboard: "Dashboard",
  health: "Financial Health",
  transactions: "Transactions",
  "add-expense": "Add Expense",
  "add-income": "Add Income",
  income: "Income",
  budgets: "Budget Management",
  categories: "Categories",
  recurring: "Recurring expenses",
  subscriptions: "Subscriptions",
  calendar: "Financial calendar",
  insights: "Smart Insights",
  goals: "Savings goals",
  challenges: "Savings challenges",
  receipt: "Scan Receipt",
  assistant: "Financial assistant",
  groups: "Group expenses",
  friends: "Friends",
  analytics: "Spending Analytics",
  reports: "Reports & Analytics",
  exports: "Export Data",
  learning: "Learn Finance",
  tips: "Financial Tips",
  achievements: "Achievements",
  notifications: "Notifications",
  settings: "Settings",
  support: "Help & Support",
  profile: "My Profile",
  admin: "Admin",
};

const EMPTY_DATA = {
  user: null,
  profile: null,
  expenses: [],
  incomes: [],
  budgets: [],
  goals: [],
  contributions: [],
  notifications: [],
  recurring: [],
  subscriptions: [],
  reminders: [],
  challenges: [],
  learning: [],
  groups: [],
  userCategories: [],
  adminProfiles: 0,
};

export default function App() {
  const [data, setData] = useState(EMPTY_DATA);
  const [view, setView] = useState("dashboard");
  const [lang, setLang] = useState("en");
  const [theme, setTheme] = useState("light");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [loadError, setLoadError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const [globalSearch, setGlobalSearch] = useState("");
  const [txFilters, setTxFilters] = useState({
    search: "",
    type: "",
    category: "",
    method: "",
    from: "",
    to: "",
    sort: "date-desc",
  });
  const [reportFrom, setReportFrom] = useState(monthISO());
  const [reportTo, setReportTo] = useState(todayISO());
  const [exportMonth, setExportMonth] = useState(todayISO().slice(0, 7));
  const [exportYear, setExportYear] = useState(String(new Date().getFullYear()));
  const [calendarMonth, setCalendarMonth] = useState(monthISO());
  const [calendarDate, setCalendarDate] = useState(todayISO());
  const [chat, setChat] = useState([{ role: "assistant", text: "Ask about your actual spending, budgets, or savings." }]);

  // Modals
  const [authModal, setAuthModal] = useState({ open: false, tab: "login" });
  const [txModal, setTxModal] = useState({ open: false, tx: null, type: "expense" });
  const [txDetails, setTxDetails] = useState(null);
  const [catModal, setCatModal] = useState({ open: false, category: null });
  const [budgetModal, setBudgetModal] = useState({ open: false, budget: null });
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [contribGoal, setContribGoal] = useState(null);
  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [groupCreateOpen, setGroupCreateOpen] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState(null);

  const toast = useCallback((message, error = false) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, error }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const loadBootstrap = useCallback(async () => {
    if (!getToken()) {
      setData(EMPTY_DATA);
      setLoading(false);
      setLoadError("");
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const res = await apiRequest("/bootstrap");
      const normalizedExpenses = (res.expenses || []).map((x) => ({
        ...x,
        amount: Number(x.amount || 0),
        merchant: x.merchant || x.description || "Expense",
        category: x.category || "Other",
        date: x.transaction_date || x.date || x.created_at?.slice(0, 10) || todayISO(),
        payment_method: x.payment_method || "UPI",
        description: x.description || "",
      }));
      const normalizedIncomes = (res.incomes || []).map((x) => ({ ...x, amount: Number(x.amount || 0) }));
      const normalizedBudgets = (res.budgets || []).map((x) => ({ ...x, amount: Number(x.amount || 0) }));
      const normalizedGoals = (res.goals || []).map((x) => ({ ...x, target_amount: Number(x.target_amount || 0) }));
      const normalizedContribs = (res.contributions || []).map((x) => ({ ...x, amount: Number(x.amount || 0) }));

      setData({
        user: res.profile,
        profile: res.profile,
        expenses: normalizedExpenses,
        incomes: normalizedIncomes,
        budgets: normalizedBudgets,
        goals: normalizedGoals,
        contributions: normalizedContribs,
        notifications: res.notifications || [],
        recurring: res.recurring || [],
        subscriptions: res.subscriptions || [],
        reminders: res.reminders || [],
        challenges: res.challenges || [],
        learning: res.learning || [],
        groups: res.groups || [],
        userCategories: res.userCategories || [],
        adminProfiles: res.adminProfiles || 0,
      });
      setLang(res.profile?.language || "en");
      setTheme(res.profile?.theme || "light");
      setNotificationsEnabled(res.profile?.notifications_enabled !== false);
    } catch (err) {
      if (err.message.toLowerCase().includes("token") || err.message.toLowerCase().includes("auth")) {
        setToken("");
        setData(EMPTY_DATA);
      } else {
        setLoadError(err.message || "Failed to load account data");
        toast(err.message || "Failed to load account data", true);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setNotifPanelOpen(false);
        setAuthModal((prev) => ({ ...prev, open: false }));
        setTxModal((prev) => ({ ...prev, open: false }));
        setTxDetails(null);
        setCatModal({ open: false, category: null });
        setBudgetModal({ open: false, budget: null });
        setGoalModalOpen(false);
        setContribGoal(null);
        setRecurringModalOpen(false);
        setSubModalOpen(false);
        setReminderModalOpen(false);
        setChallengeModalOpen(false);
        setGroupCreateOpen(false);
        setActiveGroupId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const navigate = (nextView) => {
    setView(nextView);
    setSidebarOpen(false);
    setNotifPanelOpen(false);
    window.scrollTo(0, 0);
  };

  const handleLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setToken("");
    setData(EMPTY_DATA);
    setChat([{ role: "assistant", text: "Ask about your actual spending, budgets, or savings." }]);
    setView("dashboard");
    setNotifPanelOpen(false);
    toast("Signed out");
  };

  const toggleTheme = async () => {
    const prev = theme;
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (data.user) {
      try {
        await apiRequest("/auth/profile", { method: "PUT", body: { theme: next } });
      } catch (err) {
        setTheme(prev);
        toast(err.message, true);
      }
    }
  };

  const toggleLanguage = async () => {
    const prev = lang;
    const next = lang === "en" ? "hi" : "en";
    setLang(next);
    if (data.user) {
      try {
        await apiRequest("/auth/profile", { method: "PUT", body: { language: next } });
      } catch (err) {
        setLang(prev);
        toast(err.message, true);
      }
    }
  };

  const saveTransaction = async (payload) => {
    try {
      if (payload.type === "income") {
        const body = {
          amount: payload.amount,
          source: payload.title,
          category: payload.category,
          payment_method: payload.payment_method,
          description: payload.description,
          income_date: payload.date,
        };
        if (payload.id) await apiRequest(`/incomes/${payload.id}`, { method: "PUT", body });
        else await apiRequest("/incomes", { method: "POST", body });
      } else {
        const body = {
          amount: payload.amount,
          merchant: payload.title,
          category: payload.category,
          payment_method: payload.payment_method,
          description: payload.description,
          transaction_date: payload.date,
        };
        if (payload.id) await apiRequest(`/expenses/${payload.id}`, { method: "PUT", body });
        else await apiRequest("/expenses", { method: "POST", body });
      }
      await loadBootstrap();
      if (view === "add-expense" || view === "add-income") setView("transactions");
      toast("Transaction saved");
    } catch (err) {
      toast(err.message, true);
      throw err;
    }
  };

  const deleteTransaction = async (id, type) => {
    if (!window.confirm(type === "income" ? "Delete this income entry?" : "Delete this transaction?")) return;
    try {
      await apiRequest(`/${type === "income" ? "incomes" : "expenses"}/${id}`, { method: "DELETE" });
      await loadBootstrap();
      toast(type === "income" ? "Income deleted" : "Transaction deleted");
    } catch (err) {
      toast(err.message, true);
    }
  };

  const saveCategory = async ({ id, name, type, icon }) => {
    try {
      const occupied =
        (type === "income" ? INCOME_CATEGORIES : CATEGORIES).some((c) => c.toLowerCase() === name.toLowerCase()) ||
        data.userCategories.some((c) => c.id !== id && c.type === type && c.name.toLowerCase() === name.toLowerCase());
      if (occupied) {
        toast("A category with that name already exists", true);
        return;
      }
      if (id) await apiRequest(`/categories/${id}`, { method: "PUT", body: { name, icon } });
      else await apiRequest("/categories", { method: "POST", body: { name, type, icon } });
      await loadBootstrap();
      toast(id ? "Category updated" : "Category added");
    } catch (err) {
      toast(err.message, true);
    }
  };

  const deleteCategory = async (category) => {
    if (!window.confirm(`Delete the ${category.name} category?`)) return;
    try {
      await apiRequest(`/categories/${category.id}`, { method: "DELETE" });
      await loadBootstrap();
      toast("Category deleted");
    } catch (err) {
      toast(err.message, true);
    }
  };

  const saveBudget = async ({ id, category, amount }) => {
    try {
      if (id) await apiRequest(`/budgets/${id}`, { method: "PUT", body: { category, amount } });
      else await apiRequest("/budgets", { method: "POST", body: { category, amount, month: monthISO() } });
      await loadBootstrap();
      toast("Budget saved");
    } catch (err) {
      toast(err.message, true);
    }
  };

  const deleteBudget = async (id) => {
    if (!window.confirm("Delete this budget?")) return;
    try {
      await apiRequest(`/budgets/${id}`, { method: "DELETE" });
      await loadBootstrap();
      toast("Budget deleted");
    } catch (err) {
      toast(err.message, true);
    }
  };

  const buildExportRows = (from, to, customList = null) => {
    if (customList) return customList;
    let rows = [
      ...data.expenses.map((x) => ({
        date: x.date,
        title: x.merchant,
        category: x.category,
        type: "Expense",
        payment_method: x.payment_method,
        amount: x.amount,
        description: x.description,
      })),
      ...data.incomes.map((x) => ({
        date: x.income_date,
        title: x.source,
        category: x.category || "Other",
        type: "Income",
        payment_method: x.payment_method || "UPI",
        amount: x.amount,
        description: x.description || "",
      })),
    ];
    if (from && to) rows = rows.filter((x) => x.date >= from && x.date <= to);
    return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  };

  const exportCSV = (rows, label = "") => {
    const csvRows = [
      ["Date", "Title", "Type", "Category", "Payment method", `Amount (${data.profile?.currency || "INR"})`, "Description"],
      ...rows.map((x) => [x.date, x.title, x.type === "income" ? "Income" : x.type === "expense" ? "Expense" : x.type, x.category, x.payment_method, x.amount, x.description]),
    ];
    const csv = csvRows.map((row) => row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `kosh-${label || "transactions"}-${todayISO()}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportPDF = (rows, periodLabel) => {
    const income = rows.filter((x) => String(x.type).toLowerCase() === "income").reduce((s, x) => s + Number(x.amount), 0);
    const expense = rows.filter((x) => String(x.type).toLowerCase() === "expense").reduce((s, x) => s + Number(x.amount), 0);
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Kosh Financial Report", 14, 18);
    doc.setFontSize(11);
    doc.text(periodLabel, 14, 30);
    doc.text(
      `Income: ${money(income, lang, data.profile)}  Expenses: ${money(expense, lang, data.profile)}  Net: ${money(
        income - expense,
        lang,
        data.profile
      )}`,
      14,
      40
    );
    doc.setFontSize(9);
    let y = 52;
    rows.forEach((entry) => {
      const text = `${entry.date}  ${entry.type}  ${entry.category}  ${entry.title}  ${money(
        entry.amount,
        lang,
        data.profile
      )}`;
      const lines = doc.splitTextToSize(text, 180);
      if (y + lines.length * 5 > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, 14, y);
      y += lines.length * 5 + 2;
    });
    doc.save(`kosh-report-${todayISO()}.pdf`);
  };

  const markNotificationsRead = async () => {
    const unread = data.notifications.filter((n) => !n.read_at);
    if (!unread.length) return;
    try {
      await apiRequest("/notifications/mark-read", { method: "POST", body: { ids: unread.map((n) => n.id) } });
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })),
      }));
    } catch (err) {
      toast(err.message, true);
    }
  };

  const handleNotificationBell = () => {
    const next = !notifPanelOpen;
    setNotifPanelOpen(next);
    if (next && notificationsEnabled) markNotificationsRead();
  };

  const askAssistant = async (question) => {
    setChat((prev) => [...prev, { role: "user", text: question }, { role: "assistant", text: "Analyzing your records..." }]);
    try {
      const res = await apiRequest("/assistant", { method: "POST", body: { question } });
      setChat((prev) => [...prev.slice(0, -1), { role: "assistant", text: res.answer || "No answer generated." }]);
    } catch (err) {
      setChat((prev) => [
        ...prev.slice(0, -1),
        { role: "assistant", text: err.message || "The financial assistant is currently unavailable." },
      ]);
    }
  };

  const titleKey = view === "add-expense" ? "addExpense" : view === "add-income" ? "addIncome" : view;
  const pageTitle = tr(lang, titleKey) || VIEW_TITLES[view] || view;

  let eyebrow = "Kosh";
  if (view === "dashboard") {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const firstName = data.user ? (data.profile?.full_name || data.user.email || "Student").split(" ")[0] : tr(lang, "greeting");
    eyebrow = `${greeting}, ${firstName}`;
  }

  const unreadExists = notificationsEnabled && data.notifications.some((n) => !n.read_at);
  const activeGroup = data.groups.find((g) => g.id === activeGroupId) || null;
  const displayName = data.profile?.full_name || data.user?.email || "Student";

  const renderSignedInView = () => {
    if (loading) {
      return (
        <section className="card loading-card" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <h2>Loading your finances</h2>
          <p className="muted small">Fetching your private Kosh data...</p>
        </section>
      );
    }
    if (loadError) {
      return (
        <section className="card load-error" role="alert">
          <h2>We couldn’t load your account data</h2>
          <p className="muted">{loadError}</p>
          <button className="button" type="button" onClick={loadBootstrap}>
            Try again
          </button>
        </section>
      );
    }

    switch (view) {
      case "dashboard":
        return (
          <DashboardView
            data={data}
            lang={lang}
            onNavigate={navigate}
            onOpenTransaction={(tx, type) => setTxModal({ open: true, tx, type })}
          />
        );
      case "add-expense":
        return (
          <EntryFormView
            type="expense"
            userCategories={data.userCategories}
            profile={data.profile}
            onSave={saveTransaction}
            onCancel={() => navigate("dashboard")}
            onToast={toast}
          />
        );
      case "add-income":
        return (
          <EntryFormView
            type="income"
            userCategories={data.userCategories}
            profile={data.profile}
            onSave={saveTransaction}
            onCancel={() => navigate("dashboard")}
            onToast={toast}
          />
        );
      case "transactions":
        return (
          <TransactionsView
            data={data}
            lang={lang}
            filters={txFilters}
            onChangeFilter={(patch) => setTxFilters((prev) => ({ ...prev, ...patch }))}
            onOpenTransaction={(tx, type) => setTxModal({ open: true, tx, type })}
            onViewDetails={(tx) => setTxDetails(tx)}
            onDeleteTransaction={deleteTransaction}
            onExportCSV={(rows) => exportCSV(rows)}
          />
        );
      case "income":
        return (
          <IncomeView
            data={data}
            lang={lang}
            onNavigate={navigate}
            onOpenTransaction={(tx, type) => setTxModal({ open: true, tx, type })}
            onDeleteIncome={(id) => deleteTransaction(id, "income")}
          />
        );
      case "budgets":
        return (
          <BudgetsView
            data={data}
            lang={lang}
            onOpenBudgetModal={(budget) => setBudgetModal({ open: true, budget })}
            onDeleteBudget={deleteBudget}
          />
        );
      case "categories":
        return (
          <CategoriesView
            data={data}
            lang={lang}
            onOpenCategoryModal={(category) => setCatModal({ open: true, category })}
            onDeleteCategory={deleteCategory}
            onFilterCategory={(cat) => {
              setTxFilters((prev) => ({ ...prev, category: cat, type: "expense" }));
              navigate("transactions");
            }}
          />
        );
      case "health":
        return <FinancialHealthView data={data} />;
      case "insights":
        return <SmartInsightsView data={data} lang={lang} onNavigate={navigate} />;
      case "goals":
        return (
          <GoalsView
            data={data}
            lang={lang}
            onOpenGoalModal={() => setGoalModalOpen(true)}
            onOpenContributionModal={(goal) => setContribGoal(goal)}
            onDeleteGoal={async (id) => {
              if (!window.confirm("Delete this savings goal and its contributions?")) return;
              try {
                await apiRequest(`/goals/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Savings goal deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "challenges":
        return (
          <ChallengesView
            data={data}
            lang={lang}
            onOpenChallengeModal={() => setChallengeModalOpen(true)}
            onAddProgress={async (id, amount) => {
              try {
                await apiRequest(`/challenges/${id}/progress`, { method: "POST", body: { amount } });
                await loadBootstrap();
                toast("Challenge progress updated");
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onDeleteChallenge={async (id) => {
              if (!window.confirm("Delete this challenge?")) return;
              try {
                await apiRequest(`/challenges/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Challenge deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "recurring":
        return (
          <RecurringView
            data={data}
            lang={lang}
            onOpenRecurringModal={() => setRecurringModalOpen(true)}
            onDeleteRecurring={async (id) => {
              if (!window.confirm("Delete this recurring expense?")) return;
              try {
                await apiRequest(`/recurring/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Recurring expense deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "subscriptions":
        return (
          <SubscriptionsView
            data={data}
            lang={lang}
            onOpenSubscriptionModal={() => setSubModalOpen(true)}
            onToggleSubscription={async (id) => {
              try {
                await apiRequest(`/subscriptions/${id}/toggle`, { method: "PATCH" });
                await loadBootstrap();
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onDeleteSubscription={async (id) => {
              if (!window.confirm("Delete this subscription?")) return;
              try {
                await apiRequest(`/subscriptions/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Subscription deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "calendar":
        return (
          <CalendarView
            data={data}
            lang={lang}
            calendarMonth={calendarMonth}
            calendarDate={calendarDate}
            onChangeMonth={(offset) => {
              const cur = new Date(`${calendarMonth}T12:00:00`);
              const next = new Date(cur.getFullYear(), cur.getMonth() + offset, 1);
              const nextStr = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;
              setCalendarMonth(nextStr);
              setCalendarDate(nextStr);
            }}
            onSelectDate={(d) => setCalendarDate(d)}
            onOpenReminderModal={() => setReminderModalOpen(true)}
            onToggleReminder={async (id) => {
              try {
                await apiRequest(`/reminders/${id}/toggle`, { method: "PATCH" });
                await loadBootstrap();
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onDeleteReminder={async (id) => {
              try {
                await apiRequest(`/reminders/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Reminder deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "groups":
        return (
          <GroupsView
            data={data}
            lang={lang}
            onOpenCreateGroup={() => setGroupCreateOpen(true)}
            onOpenGroupDetail={(id) => setActiveGroupId(id)}
          />
        );
      case "friends":
        return <FriendsView data={data} onNavigate={navigate} />;
      case "receipt":
        return (
          <ReceiptView
            data={data}
            onToast={toast}
            onSaveReceipt={async (formData) => {
              try {
                await apiRequest("/receipts", { method: "POST", body: formData });
                await loadBootstrap();
                toast("Receipt expense saved");
                navigate("transactions");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "assistant":
        return <AssistantView chat={chat} onAsk={askAssistant} />;
      case "analytics":
      case "reports":
        return (
          <AnalyticsView
            data={data}
            lang={lang}
            reportFrom={reportFrom}
            reportTo={reportTo}
            onChangeRange={(patch) => {
              if (patch.reportFrom !== undefined) setReportFrom(patch.reportFrom);
              if (patch.reportTo !== undefined) setReportTo(patch.reportTo);
            }}
            onExportCSV={() => {
              if (!isValidISODate(reportFrom) || !isValidISODate(reportTo) || reportFrom > reportTo) {
                return toast("Choose a valid date range before exporting", true);
              }
              exportCSV(buildExportRows(reportFrom, reportTo));
            }}
            onExportPDF={() => {
              if (!isValidISODate(reportFrom) || !isValidISODate(reportTo) || reportFrom > reportTo) {
                return toast("Choose a valid date range before exporting", true);
              }
              exportPDF(buildExportRows(reportFrom, reportTo), `Period: ${reportFrom} to ${reportTo}`);
            }}
          />
        );
      case "exports":
        return (
          <ExportsView
            data={data}
            exportMonth={exportMonth}
            exportYear={exportYear}
            onChangeMonth={setExportMonth}
            onChangeYear={setExportYear}
            onExportAllCSV={() => exportCSV(buildExportRows(), "all-transactions")}
            onExportAllPDF={() => exportPDF(buildExportRows(), "Period: All recorded transactions")}
            onExportMonthCSV={() => {
              const m = String(exportMonth || "").match(/^(\d{4})-(\d{2})$/);
              if (!m) return toast("Choose a valid month", true);
              const last = new Date(Number(m[1]), Number(m[2]), 0).getDate();
              exportCSV(buildExportRows(`${exportMonth}-01`, `${exportMonth}-${String(last).padStart(2, "0")}`), exportMonth);
            }}
            onExportMonthPDF={() => {
              const m = String(exportMonth || "").match(/^(\d{4})-(\d{2})$/);
              if (!m) return toast("Choose a valid month", true);
              const last = new Date(Number(m[1]), Number(m[2]), 0).getDate();
              const from = `${exportMonth}-01`;
              const to = `${exportMonth}-${String(last).padStart(2, "0")}`;
              exportPDF(buildExportRows(from, to), `Period: ${from} to ${to}`);
            }}
            onExportYearCSV={() => {
              const y = Number(exportYear);
              if (!Number.isInteger(y) || y < 2000 || y > 2100) return toast("Choose a year between 2000 and 2100", true);
              exportCSV(buildExportRows(`${y}-01-01`, `${y}-12-31`), String(y));
            }}
            onExportYearPDF={() => {
              const y = Number(exportYear);
              if (!Number.isInteger(y) || y < 2000 || y > 2100) return toast("Choose a year between 2000 and 2100", true);
              const from = `${y}-01-01`;
              const to = `${y}-12-31`;
              exportPDF(buildExportRows(from, to), `Period: ${from} to ${to}`);
            }}
          />
        );
      case "learning":
        return (
          <LearningView
            data={data}
            onCompleteLesson={async (lessonKey) => {
              try {
                await apiRequest("/learning/complete", { method: "POST", body: { lesson_key: lessonKey } });
                await loadBootstrap();
                toast("Lesson marked complete");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "tips":
        return <FinancialTipsView />;
      case "achievements":
        return <AchievementsView data={data} />;
      case "notifications":
        return (
          <NotificationsView
            data={data}
            onMarkAllRead={async () => {
              await markNotificationsRead();
              toast("All notifications marked read");
            }}
            onDeleteNotification={async (id) => {
              if (!window.confirm("Delete this notification?")) return;
              try {
                await apiRequest(`/notifications/${id}`, { method: "DELETE" });
                await loadBootstrap();
                toast("Notification deleted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "profile":
        return (
          <ProfileView
            data={data}
            lang={lang}
            onUpdateProfile={async (payload) => {
              try {
                await apiRequest("/auth/profile", { method: "PUT", body: payload });
                await loadBootstrap();
                toast("Profile saved");
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onChangePassword={async (currentPassword, newPassword) => {
              try {
                const res = await apiRequest("/auth/change-password", {
                  method: "POST",
                  body: { currentPassword, newPassword },
                });
                toast(res.message || "Password updated");
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onLogout={handleLogout}
          />
        );
      case "settings":
        return (
          <SettingsView
            data={data}
            theme={theme}
            lang={lang}
            notificationsEnabled={notificationsEnabled}
            onSavePreferences={async (payload) => {
              try {
                await apiRequest("/auth/profile", { method: "PUT", body: payload });
                setTheme(payload.theme);
                setLang(payload.language);
                setNotificationsEnabled(payload.notifications_enabled);
                await loadBootstrap();
                toast("Preferences saved");
              } catch (err) {
                toast(err.message, true);
              }
            }}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        );
      case "support":
        return (
          <SupportView
            onSubmitSupport={async (payload) => {
              try {
                await apiRequest("/support", { method: "POST", body: payload });
                toast("Support request submitted");
              } catch (err) {
                toast(err.message, true);
              }
            }}
          />
        );
      case "admin":
        return <AdminView data={data} lang={lang} />;
      default:
        return (
          <DashboardView
            data={data}
            lang={lang}
            onNavigate={navigate}
            onOpenTransaction={(tx, type) => setTxModal({ open: true, tx, type })}
          />
        );
    }
  };

  return (
    <>
      <div className={`app-shell ${!data.user ? "public-shell" : ""}`}>
        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} id="sidebar">
          <button
            className="brand"
            type="button"
            onClick={() => navigate("dashboard")}
            aria-label="Kosh dashboard"
          >
            <BrandLogo />
            <span>kosh</span>
          </button>

          <nav id="navigation" aria-label="Main navigation">
            {NAV_GROUPS.map(([label, items]) => {
              const allItems =
                label === "ACCOUNT" && data.profile?.role === "admin"
                  ? [...items, ["admin", "admin"]]
                  : items;
              return (
                <div className="nav-group" key={label}>
                  <div className="nav-label">{label}</div>
                  {allItems.map(([viewKey, copyKey]) => (
                    <button
                      key={viewKey}
                      type="button"
                      className={`nav-button ${view === viewKey ? "active" : ""}`}
                      onClick={() => navigate(viewKey)}
                    >
                      <span className="nav-icon">
                        <NavIcon name={viewKey} />
                      </span>
                      <span>{tr(lang, copyKey)}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </nav>

          <div className="sidebar-user">
            {data.user ? displayName : "Sign in to secure your data"}
          </div>
        </aside>

        <main className="main">
          <header className="topbar">
            <button
              className="icon-button mobile-menu"
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Open navigation"
            >
              <NavIcon name="menu" />
            </button>
            <div>
              <p className="eyebrow" id="eyebrow">
                {eyebrow}
              </p>
              <h1 id="pageTitle">{pageTitle}</h1>
            </div>
            <div className="topbar-actions">
              <label className="topbar-search" aria-label="Search transactions">
                <span className="inline-icon" aria-hidden="true">
                  <NavIcon name="search" />
                </span>
                <input
                  type="search"
                  placeholder="Search transactions"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setTxFilters((prev) => ({ ...prev, search: globalSearch.trim() }));
                      navigate("transactions");
                    }
                  }}
                />
              </label>
              <button className="icon-button" type="button" onClick={toggleLanguage} aria-label="Change language">
                हि/A
              </button>
              <button className="icon-button" type="button" onClick={toggleTheme} aria-label="Toggle theme">
                <NavIcon name="theme" />
              </button>
              <button
                className="icon-button notification-button"
                type="button"
                onClick={handleNotificationBell}
                aria-label="Notifications"
              >
                <NavIcon name="notifications" />
                {unreadExists && <span className="notification-dot" />}
              </button>
              {data.user && (
                <button
                  className="profile-button"
                  type="button"
                  onClick={() => navigate("profile")}
                  aria-label="Open profile"
                  title={displayName}
                >
                  {displayName.trim().charAt(0).toUpperCase()}
                </button>
              )}
              <button
                className="button secondary auth-button"
                type="button"
                onClick={() => (data.user ? handleLogout() : setAuthModal({ open: true, tab: "login" }))}
              >
                {data.user ? "Log out" : "Log in"}
              </button>
            </div>
          </header>

          <section id="content" className="content" aria-live="polite">
            {data.user ? (
              renderSignedInView()
            ) : (
              <LandingPage onOpenAuth={(tab) => setAuthModal({ open: true, tab })} />
            )}
          </section>
        </main>
      </div>

      {notifPanelOpen && (
        <div className="notification-panel">
          {!notificationsEnabled ? (
            <div className="notification-item">
              <strong>Notifications are off</strong>
              <p className="small muted">Turn them on in Settings to receive budget alerts.</p>
            </div>
          ) : !data.notifications.length ? (
            <div className="notification-item">
              <strong>No notifications</strong>
              <p className="small muted">Budget and savings alerts will appear here.</p>
            </div>
          ) : (
            data.notifications.map((n) => (
              <div className="notification-item" key={n.id}>
                <strong>{n.title}</strong>
                <p className="small muted">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      <AuthModal
        open={authModal.open}
        initialTab={authModal.tab}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onSuccess={async (user) => {
          setData((prev) => ({ ...prev, user, profile: user }));
          await loadBootstrap();
        }}
        onToast={toast}
      />

      <TransactionModal
        open={txModal.open}
        transaction={txModal.tx}
        initialType={txModal.type}
        userCategories={data.userCategories}
        profile={data.profile}
        onClose={() => setTxModal({ open: false, tx: null, type: "expense" })}
        onSave={saveTransaction}
        onToast={toast}
      />

      <TransactionDetailsModal
        transaction={txDetails}
        lang={lang}
        profile={data.profile}
        onClose={() => setTxDetails(null)}
      />

      <CategoryModal
        open={catModal.open}
        category={catModal.category}
        onClose={() => setCatModal({ open: false, category: null })}
        onSave={saveCategory}
      />

      <BudgetModal
        open={budgetModal.open}
        budget={budgetModal.budget}
        userCategories={data.userCategories}
        profile={data.profile}
        onClose={() => setBudgetModal({ open: false, budget: null })}
        onSave={saveBudget}
      />

      <GoalModal
        open={goalModalOpen}
        profile={data.profile}
        onClose={() => setGoalModalOpen(false)}
        onSave={async (payload) => {
          try {
            await apiRequest("/goals", { method: "POST", body: payload });
            await loadBootstrap();
            toast("Savings goal created");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <ContributionModal
        open={Boolean(contribGoal)}
        goal={contribGoal}
        profile={data.profile}
        onClose={() => setContribGoal(null)}
        onSave={async (goalId, amount, note) => {
          try {
            await apiRequest(`/goals/${goalId}/contributions`, { method: "POST", body: { amount, note } });
            await loadBootstrap();
            toast("Contribution added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <RecurringModal
        open={recurringModalOpen}
        userCategories={data.userCategories}
        profile={data.profile}
        onClose={() => setRecurringModalOpen(false)}
        onSave={async (payload) => {
          try {
            await apiRequest("/recurring", { method: "POST", body: payload });
            await loadBootstrap();
            toast("Recurring expense added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <SubscriptionModal
        open={subModalOpen}
        profile={data.profile}
        onClose={() => setSubModalOpen(false)}
        onSave={async (payload) => {
          try {
            await apiRequest("/subscriptions", { method: "POST", body: payload });
            await loadBootstrap();
            toast("Subscription added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <ReminderModal
        open={reminderModalOpen}
        defaultDate={calendarDate}
        onClose={() => setReminderModalOpen(false)}
        onSave={async (payload) => {
          try {
            await apiRequest("/reminders", { method: "POST", body: payload });
            await loadBootstrap();
            toast("Reminder added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <ChallengeModal
        open={challengeModalOpen}
        profile={data.profile}
        onClose={() => setChallengeModalOpen(false)}
        onSave={async (payload) => {
          try {
            await apiRequest("/challenges", { method: "POST", body: payload });
            await loadBootstrap();
            toast("Challenge created");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <GroupCreateModal
        open={groupCreateOpen}
        onClose={() => setGroupCreateOpen(false)}
        onSave={async (name) => {
          try {
            await apiRequest("/groups", { method: "POST", body: { name } });
            await loadBootstrap();
            toast("Group created");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <GroupDetailModal
        group={activeGroup}
        lang={lang}
        profile={data.profile}
        onClose={() => setActiveGroupId(null)}
        onAddMember={async (groupId, display_name) => {
          try {
            await apiRequest(`/groups/${groupId}/members`, { method: "POST", body: { display_name } });
            await loadBootstrap();
            toast("Member added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
        onAddExpense={async (groupId, paid_by, description, amount, splitIds) => {
          try {
            await apiRequest(`/groups/${groupId}/expenses`, {
              method: "POST",
              body: { paid_by, description, amount, splitIds },
            });
            await loadBootstrap();
            toast("Shared expense added");
          } catch (err) {
            toast(err.message, true);
          }
        }}
        onDeleteExpense={async (groupId, expenseId) => {
          try {
            await apiRequest(`/groups/${groupId}/expenses/${expenseId}`, { method: "DELETE" });
            await loadBootstrap();
            toast("Group expense deleted");
          } catch (err) {
            toast(err.message, true);
          }
        }}
        onAddSettlement={async (groupId, from_member_id, to_member_id, amount) => {
          try {
            await apiRequest(`/groups/${groupId}/settlements`, {
              method: "POST",
              body: { from_member_id, to_member_id, amount },
            });
            await loadBootstrap();
            toast("Settlement recorded");
          } catch (err) {
            toast(err.message, true);
          }
        }}
        onDeleteGroup={async (groupId) => {
          try {
            await apiRequest(`/groups/${groupId}`, { method: "DELETE" });
            await loadBootstrap();
            toast("Group deleted");
          } catch (err) {
            toast(err.message, true);
          }
        }}
      />

      <div id="toastRegion" className="toast-region" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.error ? "error" : ""}`}>
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
