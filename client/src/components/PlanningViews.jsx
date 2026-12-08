import React, { useState } from "react";
import { availableCategories, computeHealthScore, computeTotals, isCurrentMonth, money, todayISO } from "../utils/format";

export function FinancialHealthView({ data }) {
  const t = computeTotals(data);
  const health = computeHealthScore(t, data);
  const items = [
    ["Budget discipline", health.budgetScore, "How closely spending follows monthly budgets"],
    ["Savings consistency", health.savingsScore, "Contributions compared with monthly income"],
    ["Expense tracking", health.trackingScore, "How consistently the account records transactions"],
    ["Goal progress", health.goalProgress, "Average progress across active savings goals"],
  ];

  return (
    <div className="grid2">
      <section className="card">
        <div className="kpi-label">Financial health score</div>
        <div className="kpi">{health.score}/100</div>
        <div className="progress" style={{ margin: "12px 0" }}>
          <span style={{ width: `${health.score}%` }} />
        </div>
        <p className="small muted">
          A transparent planning indicator based on real Kosh activity. This is not a credit score.
        </p>
      </section>

      <section className="card">
        <h2>Score breakdown</h2>
        {items.map(([name, value, note]) => (
          <div style={{ marginTop: 14 }} key={name}>
            <div className="row">
              <strong>{name}</strong>
              <span className="small muted">{Math.round(value)}%</span>
            </div>
            <div className="progress" style={{ marginTop: 6 }}>
              <span style={{ width: `${Math.min(100, value)}%` }} />
            </div>
            <p className="small muted">{note}</p>
          </div>
        ))}
      </section>
    </div>
  );
}

export function SmartInsightsView({ data, lang, onNavigate }) {
  const t = computeTotals(data);
  const month = data.expenses.filter((x) => isCurrentMonth(x.date));
  const categories = availableCategories("expense", data.userCategories);
  const totalsByCategory = categories
    .map((c) => [c, month.filter((x) => x.category === c).reduce((sum, x) => sum + x.amount, 0)])
    .sort((a, b) => b[1] - a[1]);
  const top = totalsByCategory.find((x) => x[1] > 0);
  const highest = month.reduce((a, x) => (!a || x.amount > a.amount ? x : a), null);

  const insights = [];
  if (top) {
    insights.push({
      title: `${top[0]} is your highest-spending category`,
      body: `You recorded ${money(top[1], lang, data.profile)} in ${top[0]} this month.`,
      action: "Review budget",
      view: "budgets",
    });
  }
  if (t.budget && t.expense / t.budget >= 0.75) {
    insights.push({
      title: "Monthly budget needs attention",
      body: `You have used ${Math.round((t.expense / t.budget) * 100)}% of your combined category budgets.`,
      action: "Open budgets",
      view: "budgets",
    });
  }
  if (highest) {
    insights.push({
      title: "Largest transaction",
      body: `${highest.merchant} was ${money(highest.amount, lang, data.profile)} on ${highest.date}.`,
      action: "View transactions",
      view: "transactions",
    });
  }
  if (!insights.length) {
    insights.push({
      title: "Start tracking",
      body: "Add your income and expenses to generate personalized insights.",
      action: "Add expense",
      view: "add-expense",
    });
  }

  return (
    <div className="grid2">
      {insights.map((i) => (
        <section className="card" key={i.title}>
          <h3>{i.title}</h3>
          <p className="muted small" style={{ margin: "8px 0 14px" }}>
            {i.body}
          </p>
          <button className="button small secondary" type="button" onClick={() => onNavigate(i.view)}>
            {i.action}
          </button>
        </section>
      ))}
    </div>
  );
}

export function GoalsView({ data, lang, onOpenGoalModal, onOpenContributionModal, onDeleteGoal }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Savings goals</h2>
          <p className="small muted">Track progress and contributions</p>
        </div>
        <button className="button" type="button" onClick={onOpenGoalModal}>
          Create goal
        </button>
      </div>
      <div className="grid3">
        {data.goals.length ? (
          data.goals.map((g) => {
            const contributed = data.contributions
              .filter((c) => c.goal_id === g.id)
              .reduce((s, c) => s + c.amount, 0);
            const pct = g.target_amount ? Math.round((contributed / g.target_amount) * 100) : 0;
            const remaining = Math.max(0, g.target_amount - contributed);
            return (
              <div className="card" key={g.id}>
                <div className="card-head">
                  <div>
                    <h3>{g.name}</h3>
                    <p className="small muted">Target {g.target_date || "No date"}</p>
                  </div>
                  <span className={`badge ${pct >= 100 || g.status === "completed" ? "" : "warning"}`}>
                    {pct >= 100 ? "Completed" : g.status}
                  </span>
                </div>
                <div className="kpi">
                  {money(contributed, lang, data.profile)}{" "}
                  <span className="small muted">of {money(g.target_amount, lang, data.profile)}</span>
                </div>
                <div className="progress" style={{ margin: "12px 0" }}>
                  <span style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <p className="small muted">
                  {remaining ? `${money(remaining, lang, data.profile)} remaining` : "Target reached"}
                </p>
                <div style={{ marginTop: 14, display: "flex", gap: 6 }}>
                  <button className="button small" type="button" onClick={() => onOpenContributionModal(g)}>
                    Add contribution
                  </button>
                  <button className="button small danger" type="button" onClick={() => onDeleteGoal(g.id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty full">No savings goals yet.</div>
        )}
      </div>
    </div>
  );
}

export function ChallengesView({ data, lang, onOpenChallengeModal, onAddProgress, onDeleteChallenge }) {
  const [progressInputs, setProgressInputs] = useState({});

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Savings challenges</h2>
          <p className="small muted">Progress is saved only from recorded contributions</p>
        </div>
        <button className="button" type="button" onClick={onOpenChallengeModal}>
          Create challenge
        </button>
      </div>
      <div className="grid3">
        {data.challenges.length ? (
          data.challenges.map((c) => {
            const pct = c.target_amount ? Math.min(100, Math.round((Number(c.progress) / Number(c.target_amount)) * 100)) : 0;
            return (
              <div className="card" key={c.id}>
                <div className="card-head">
                  <div>
                    <h3>{c.title}</h3>
                    <p className="small muted">
                      {c.start_date} – {c.end_date}
                    </p>
                  </div>
                  <span className={`badge ${c.completed ? "" : "warning"}`}>{c.completed ? "Completed" : "Active"}</span>
                </div>
                <div className="progress" style={{ margin: "12px 0" }}>
                  <span style={{ width: `${pct}%` }} />
                </div>
                <p className="small muted">
                  {money(c.progress, lang, data.profile)} of {money(c.target_amount || 0, lang, data.profile)}
                </p>
                <form
                  className="search-row"
                  style={{ marginTop: 10, marginBottom: 8 }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const val = Number(progressInputs[c.id] || 0);
                    if (!(val > 0)) return;
                    await onAddProgress(c.id, val);
                    setProgressInputs((prev) => ({ ...prev, [c.id]: "" }));
                  }}
                >
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Add saved amount"
                    style={{ minWidth: 110, flex: 1 }}
                    value={progressInputs[c.id] || ""}
                    onChange={(e) => setProgressInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                  />
                  <button className="button small secondary" type="submit">
                    Log
                  </button>
                </form>
                <button className="button small danger" type="button" onClick={() => onDeleteChallenge(c.id)}>
                  Delete
                </button>
              </div>
            );
          })
        ) : (
          <div className="empty full">No challenges yet.</div>
        )}
      </div>
    </div>
  );
}

export function RecurringView({ data, lang, onOpenRecurringModal, onDeleteRecurring }) {
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Recurring expenses</h2>
          <p className="small muted">Rent, passes, utilities and other repeated payments</p>
        </div>
        <button className="button" type="button" onClick={onOpenRecurringModal}>
          Add recurring expense
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Category</th>
              <th>Frequency</th>
              <th>Next due</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.recurring.length ? (
              data.recurring.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td>{r.category}</td>
                  <td>{r.recurrence}</td>
                  <td>{r.next_due_date}</td>
                  <td>
                    <strong>{money(r.amount, lang, data.profile)}</strong>
                  </td>
                  <td>
                    <button className="button small danger" type="button" onClick={() => onDeleteRecurring(r.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="muted">
                  No recurring expenses.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SubscriptionsView({ data, lang, onOpenSubscriptionModal, onToggleSubscription, onDeleteSubscription }) {
  const monthly = data.subscriptions
    .filter((s) => s.active && s.billing_frequency === "monthly")
    .reduce((sum, s) => sum + Number(s.amount), 0);
  const yearly = data.subscriptions
    .filter((s) => s.active && s.billing_frequency === "yearly")
    .reduce((sum, s) => sum + Number(s.amount), 0);

  return (
    <>
      <div className="grid2">
        <div className="card">
          <div className="kpi-label">Monthly cost</div>
          <div className="kpi">{money(monthly, lang, data.profile)}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Yearly cost of yearly plans</div>
          <div className="kpi">{money(yearly, lang, data.profile)}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h2>Subscriptions</h2>
            <p className="small muted">Streaming, software and learning services</p>
          </div>
          <button className="button" type="button" onClick={onOpenSubscriptionModal}>
            Add subscription
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Billing</th>
                <th>Next payment</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.subscriptions.length ? (
                data.subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.billing_frequency}</td>
                    <td>{s.next_payment_date}</td>
                    <td>
                      <strong>{money(s.amount, lang, data.profile)}</strong>
                    </td>
                    <td>
                      <span className={`badge ${s.active ? "" : "danger"}`}>{s.active ? "Active" : "Paused"}</span>
                    </td>
                    <td>
                      <button
                        className="button small secondary"
                        type="button"
                        onClick={() => onToggleSubscription(s.id)}
                      >
                        {s.active ? "Pause" : "Resume"}
                      </button>
                      <button className="button small danger" type="button" onClick={() => onDeleteSubscription(s.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="muted">
                    No subscriptions.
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

export function CalendarView({
  data,
  lang,
  calendarMonth,
  calendarDate,
  onChangeMonth,
  onSelectDate,
  onOpenReminderModal,
  onToggleReminder,
  onDeleteReminder,
}) {
  const monthDate = new Date(`${calendarMonth}T12:00:00`);
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

  const items = [
    ...data.expenses.map((x) => ({ date: x.date, title: x.merchant, type: `Expense · ${x.category}`, amount: -x.amount })),
    ...data.incomes.map((x) => ({ date: x.income_date, title: x.source, type: "Income", amount: x.amount })),
    ...data.recurring.map((x) => ({ date: x.next_due_date, title: x.name, type: "Recurring", amount: -Number(x.amount) })),
    ...data.subscriptions.map((x) => ({
      date: x.next_payment_date,
      title: x.name,
      type: "Subscription",
      amount: -Number(x.amount),
    })),
    ...data.reminders.map((x) => ({
      id: x.id,
      date: x.reminder_date,
      title: x.title,
      type: x.completed ? "Reminder (Done)" : "Reminder",
      amount: null,
      completed: x.completed,
      isReminder: true,
    })),
  ].filter((x) => String(x.date || "").startsWith(monthKey));

  const byDate = new Map();
  items.forEach((item) => byDate.set(item.date, [...(byDate.get(item.date) || []), item]));

  const firstDay = new Date(year, month, 1).getDay();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const spacers = Array.from({ length: firstDay }, (_, i) => i);
  const days = Array.from({ length: dayCount }, (_, i) => i + 1);
  const selected = (byDate.get(calendarDate) || []).sort((a, b) => a.type.localeCompare(b.type));

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Financial calendar</h2>
          <p className="small muted">Your income, expenses and scheduled payments by date</p>
        </div>
        <button className="button" type="button" onClick={onOpenReminderModal}>
          Add reminder
        </button>
      </div>

      <div className="calendar-heading">
        <button className="icon-button" type="button" onClick={() => onChangeMonth(-1)} aria-label="Previous month">
          ‹
        </button>
        <h3>{monthDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3>
        <button className="icon-button" type="button" onClick={() => onChangeMonth(1)} aria-label="Next month">
          ›
        </button>
      </div>

      <div className="calendar-weekdays">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="calendar-grid">
        {spacers.map((s) => (
          <div key={`sp-${s}`} className="calendar-day-spacer" aria-hidden="true" />
        ))}
        {days.map((day) => {
          const date = `${monthKey}-${String(day).padStart(2, "0")}`;
          const dayItems = byDate.get(date) || [];
          return (
            <button
              key={date}
              type="button"
              className={`calendar-day ${date === calendarDate ? "selected" : ""} ${date === todayISO() ? "today" : ""}`}
              onClick={() => onSelectDate(date)}
              aria-label={`${date}, ${dayItems.length} entries`}
            >
              <span className="calendar-date">{day}</span>
              {dayItems.length > 0 && (
                <span className="calendar-count">
                  {dayItems.length} {dayItems.length === 1 ? "entry" : "entries"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <section className="calendar-details">
        <h3>Entries for {calendarDate}</h3>
        {selected.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Entry</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {selected.map((x, idx) => (
                  <tr key={`${x.title}-${idx}`}>
                    <td style={{ textDecoration: x.completed ? "line-through" : "none" }}>{x.title}</td>
                    <td>{x.type}</td>
                    <td>
                      {x.amount === null ? (
                        "—"
                      ) : (
                        <strong className={x.amount < 0 ? "amount-expense" : "amount-income"}>
                          {x.amount < 0 ? "−" : "+"}
                          {money(Math.abs(x.amount), lang, data.profile)}
                        </strong>
                      )}
                    </td>
                    <td>
                      {x.isReminder ? (
                        <>
                          <button
                            className="button small secondary"
                            type="button"
                            onClick={() => onToggleReminder(x.id)}
                          >
                            {x.completed ? "Undo" : "Done"}
                          </button>
                          <button className="button small danger" type="button" onClick={() => onDeleteReminder(x.id)}>
                            Delete
                          </button>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">No transactions or scheduled items on this date.</div>
        )}
      </section>
    </div>
  );
}

export function GroupsView({ data, lang, onOpenCreateGroup, onOpenGroupDetail }) {
  return (
    <div className="grid2">
      <section className="card">
        <div className="card-head">
          <div>
            <h2>Expense groups</h2>
            <p className="small muted">Persisted room and friend groups</p>
          </div>
          <button className="button" type="button" onClick={onOpenCreateGroup}>
            Create group
          </button>
        </div>
        {data.groups.length ? (
          data.groups.map((g) => {
            const members = g.group_members || [];
            const expenses = g.group_expenses || [];
            const total = expenses.reduce((s, x) => s + Number(x.amount || 0), 0);
            return (
              <div className="card" style={{ marginBottom: 12 }} key={g.id}>
                <div className="card-head" style={{ marginBottom: 0 }}>
                  <div>
                    <h3>{g.name}</h3>
                    <p className="small muted">
                      {members.length} members · {money(total, lang, data.profile)} shared
                    </p>
                  </div>
                  <button className="button small secondary" type="button" onClick={() => onOpenGroupDetail(g.id)}>
                    Open
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty">Create a group and add members.</div>
        )}
      </section>

      <section className="card">
        <h2>How it works</h2>
        <p className="muted small" style={{ marginTop: 8 }}>
          Create a group, add members, enter shared expenses with automatic equal splits, see net balances for each
          person, and record settlements.
        </p>
      </section>
    </div>
  );
}

export function FriendsView({ data, onNavigate }) {
  const members = new Map();
  data.groups.forEach((g) => (g.group_members || []).forEach((m) => members.set(m.id, m)));
  const list = [...members.values()];

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Friends</h2>
          <p className="small muted">People currently added to your expense groups</p>
        </div>
        <button className="button" type="button" onClick={() => onNavigate("groups")}>
          Manage groups
        </button>
      </div>
      <div className="grid3">
        {list.length ? (
          list.map((m) => (
            <div className="card" key={m.id}>
              <div className="kpi-label">Group member</div>
              <h3 style={{ marginTop: 8 }}>{m.display_name}</h3>
            </div>
          ))
        ) : (
          <div className="empty full">No friends have been added yet.</div>
        )}
      </div>
    </div>
  );
}
