const STORAGE_KEY = "moneywise_final_v1";

const INCOME_CATEGORIES = ["Pocket Money", "Gifts", "Rewards", "Side Task", "Other Income"];
const EXPENSE_CATEGORIES = ["Food & Snacks", "Books & Education", "Transport", "Entertainment", "Shopping", "Sports", "Others"];

const ACADEMY_LESSONS = [
  { id: "l1", title: "Needs vs. Wants", summary: "Needs keep you safe and able to study (bus pass, notebooks). Wants are extras (snacks, games).", q: "Which is a Need for a school student?", opts: ["Notebook for exams", "Extra gaming skin"], ans: 0 },
  { id: "l2", title: "Budgeting Basics", summary: "Assigning every rupee a job before spending prevents end-of-month surprises.", q: "What is a monthly budget?", opts: ["A spending limit you plan ahead", "A loan from friends"], ans: 0 },
  { id: "l3", title: "Saving Habits", summary: "Paying yourself first—even ₹50 a week—builds momentum toward goals.", q: "Best time to save pocket money?", opts: ["As soon as you receive it", "Only if money is left"], ans: 0 },
  { id: "l4", title: "Smart Spending", summary: "Pause 24 hours on impulse buys to check if they match your priorities.", q: "What helps reduce impulse buys?", opts: ["Waiting before buying", "Ignoring prices"], ans: 0 },
  { id: "l5", title: "Emergency Savings", summary: "A small reserve covers unexpected costs like a lost transit card or repair.", q: "Why keep an emergency buffer?", opts: ["Handle surprises without panic", "Buy luxury items"], ans: 0 },
  { id: "l6", title: "Opportunity Cost", summary: "Every rupee spent on one thing is a rupee not available for another goal.", q: "If you spend ₹300 today, what is the trade-off?", opts: ["₹300 less toward your savings goal", "Free money later"], ans: 0 }
];

const TAB_META = {
  dashboard: ["Dashboard", "Real-time pocket money, spending intelligence, and savings goals."],
  transactions: ["Transactions", "Search, filter, edit, or delete saved income and expense records."],
  goals: ["Goals & Budget", "Manage multiple savings goals, monthly budgets, and milestones."],
  simulator: ["Smart Spend Simulator", "Compare buying now vs. saving using your actual balance and goal."],
  academy: ["MoneyWise Academy", "Short lessons and checks on practical rupee decisions."],
  profile: ["Profile & Data", "Manage local profile preferences, backups, and demo data."]
};

function formatINR(n) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0));
}

function getTodayISO() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split("T")[0];
}

function daysAgoISO(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split("T")[0];
}

function daysUntil(dateStr) {
  const today = new Date(getTodayISO() + "T00:00:00");
  const target = new Date(dateStr + "T00:00:00");
  return Math.ceil((target - today) / 86400000);
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, s => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
}

function showToast(msg) {
  const c = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function cleanState() {
  return {
    profile: { name: "", currency: "INR", theme: "dark", onboarded: false, isDemo: false },
    transactions: [],
    goals: [],
    monthlyBudget: 0,
    completedLessons: []
  };
}

function demoState() {
  return {
    profile: { name: "Kabir", currency: "INR", theme: "dark", onboarded: true, isDemo: true },
    transactions: [
      { id: "tx_1", date: daysAgoISO(12), type: "income", category: "Pocket Money", amount: 1200, note: "Monthly allowance" },
      { id: "tx_2", date: daysAgoISO(9), type: "expense", category: "Food & Snacks", amount: 180, note: "Canteen snacks" },
      { id: "tx_3", date: daysAgoISO(6), type: "expense", category: "Transport", amount: 90, note: "Bus pass" },
      { id: "tx_4", date: daysAgoISO(4), type: "income", category: "Gifts", amount: 500, note: "Birthday gift" },
      { id: "tx_5", date: daysAgoISO(2), type: "expense", category: "Books & Education", amount: 160, note: "Reference guide" },
      { id: "tx_6", date: daysAgoISO(1), type: "expense", category: "Entertainment", amount: 140, note: "Movie share" }
    ],
    goals: [
      { id: "g_1", title: "Headphones", targetAmount: 2000, targetDate: "2027-01-31" },
      { id: "g_2", title: "Bicycle Fund", targetAmount: 3000, targetDate: "2027-04-15" }
    ],
    monthlyBudget: 1000,
    completedLessons: ["l1"]
  };
}

let state = loadState();
let activeTxType = "expense";
let categoryChart = null;
let monthlyChart = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cleanState();
    const parsed = JSON.parse(raw);
    return { ...cleanState(), ...parsed, profile: { ...cleanState().profile, ...(parsed.profile || {}) } };
  } catch {
    return cleanState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyTheme() {
  const theme = state.profile.theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("themeToggleBtn").textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
  document.getElementById("profileThemeInput").value = theme;
}

function computeStats() {
  const income = state.transactions.filter(t => t.type === "income").reduce((s, t) => s + Number(t.amount), 0);
  const expense = state.transactions.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expense;
  const savings = Math.max(0, balance);
  const rate = income > 0 ? Math.round((savings / income) * 100) : 0;

  const categoryTotals = {};
  state.transactions.filter(t => t.type === "expense").forEach(t => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Number(t.amount);
  });

  const curMonth = getTodayISO().slice(0, 7);
  const monthExpense = state.transactions.filter(t => t.type === "expense" && t.date.startsWith(curMonth)).reduce((s, t) => s + Number(t.amount), 0);

  return { income, expense, balance, savings, rate, categoryTotals, monthExpense };
}

function renderAll() {
  applyTheme();
  const stats = computeStats();
  const name = state.profile.name || "Student";
  document.getElementById("sidebarName").textContent = name;
  document.getElementById("sidebarAvatar").textContent = name.slice(0, 2).toUpperCase();
  document.getElementById("profileNameInput").value = state.profile.name || "";
  document.getElementById("demoBadge").classList.toggle("hidden", !state.profile.isDemo);

  renderKPIs(stats);
  renderAlerts(stats);
  renderPrimaryGoal(stats);
  renderGoalsList(stats);
  renderBudgetAndMilestones(stats);
  renderCharts(stats);
  renderRecent();
  renderHistoryTable();
  renderInsights(stats);
  renderSimulator(stats);
  renderAcademy();
}

function renderKPIs(stats) {
  document.getElementById("kpiBalance").textContent = formatINR(stats.balance);
  document.getElementById("kpiIncome").textContent = formatINR(stats.income);
  document.getElementById("kpiExpense").textContent = formatINR(stats.expense);
  document.getElementById("kpiSavings").textContent = formatINR(stats.savings);
  document.getElementById("kpiSavingsRate").textContent = `${stats.rate}% of income retained`;
  document.getElementById("kpiBudgetHint").textContent = state.monthlyBudget > 0
    ? `${Math.round((stats.monthExpense / state.monthlyBudget) * 100)}% of ${formatINR(state.monthlyBudget)} monthly budget`
    : "No monthly budget set";
}

function renderAlerts(stats) {
  const c = document.getElementById("smartAlertsContainer");
  const alerts = [];
  const primary = state.goals[0];
  if (primary) {
    const rem = Math.max(0, primary.targetAmount - stats.savings);
    const days = daysUntil(primary.targetDate);
    if (rem === 0) {
      alerts.push({ type: "info", text: `Goal target reached for ${primary.title} (${formatINR(primary.targetAmount)}).` });
    } else if (days > 0) {
      alerts.push({ type: "info", text: `Save ${formatINR(Math.ceil(rem / days))} a day to reach ${primary.title} in ${days} days.` });
    } else {
      alerts.push({ type: "warning", text: `Target date for ${primary.title} has passed; ${formatINR(rem)} still needed.` });
    }
  }
  const top = Object.entries(stats.categoryTotals).sort((a, b) => b[1] - a[1])[0];
  if (top && stats.expense > 0) {
    const pct = Math.round((top[1] / stats.expense) * 100);
    alerts.push({ type: pct >= 40 ? "warning" : "info", text: `${top[0]} accounts for ${pct}% of your recorded spending.` });
  }
  if (state.monthlyBudget > 0 && stats.monthExpense >= state.monthlyBudget * 0.85) {
    alerts.push({ type: "warning", text: `You have used ${formatINR(stats.monthExpense)} of your ${formatINR(state.monthlyBudget)} monthly budget.` });
  }
  c.innerHTML = alerts.map(a => `<div class="alert-item ${a.type}">${a.text}</div>`).join("");
}

function renderPrimaryGoal(stats) {
  const g = state.goals[0];
  if (!g) {
    document.getElementById("dashGoalTitle").textContent = "No savings goal set yet";
    document.getElementById("dashGoalSubtitle").textContent = "Create a goal to track daily and weekly savings.";
    document.getElementById("dashGoalPercent").textContent = "0%";
    document.getElementById("dashGoalFigures").textContent = "₹0 / ₹0";
    document.getElementById("dashGoalBar").style.width = "0%";
    document.getElementById("dashGoalDaily").textContent = "Go to Goals & Budget to add your first goal.";
    return;
  }
  const pct = g.targetAmount > 0 ? Math.min(100, Math.round((stats.savings / g.targetAmount) * 100)) : 0;
  const rem = Math.max(0, g.targetAmount - stats.savings);
  const days = daysUntil(g.targetDate);
  document.getElementById("dashGoalTitle").textContent = g.title;
  document.getElementById("dashGoalSubtitle").textContent = `Target date: ${g.targetDate} (${days > 0 ? days + " days left" : "Due/Passed"})`;
  document.getElementById("dashGoalPercent").textContent = `${pct}%`;
  document.getElementById("dashGoalFigures").textContent = `${formatINR(Math.min(stats.savings, g.targetAmount))} / ${formatINR(g.targetAmount)}`;
  document.getElementById("dashGoalBar").style.width = `${pct}%`;
  document.getElementById("dashGoalDaily").textContent = rem === 0
    ? "Target achieved based on recorded balance."
    : days > 0
      ? `Suggested: ${formatINR(Math.ceil(rem / days))}/day or ${formatINR(Math.ceil(rem / Math.max(1, days / 7)))}/week (${formatINR(rem)} remaining).`
      : `${formatINR(rem)} remaining — update target date to recalculate.`;
}

function renderGoalsList(stats) {
  const list = document.getElementById("goalsList");
  document.getElementById("goalsCountLabel").textContent = `${state.goals.length} ${state.goals.length === 1 ? "goal" : "goals"}`;
  if (state.goals.length === 0) {
    list.innerHTML = `<div class="empty-state">No savings goals yet. Use the form above to create one.</div>`;
    return;
  }
  list.innerHTML = state.goals.map(g => {
    const pct = g.targetAmount > 0 ? Math.min(100, Math.round((stats.savings / g.targetAmount) * 100)) : 0;
    const rem = Math.max(0, g.targetAmount - stats.savings);
    return `
      <div class="goal-row">
        <div>
          <strong>${escapeHtml(g.title)}</strong>
          <div class="muted text-sm">Target: ${formatINR(g.targetAmount)} by ${g.targetDate} · Remaining: ${formatINR(rem)} (${pct}%)</div>
        </div>
        <div class="header-actions">
          <button class="btn btn-ghost btn-sm" onclick="editGoal('${g.id}')">Edit</button>
          <button class="btn btn-ghost btn-sm text-rose" onclick="deleteGoal('${g.id}')">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function renderBudgetAndMilestones(stats) {
  document.getElementById("budgetInput").value = state.monthlyBudget || "";
  const pct = state.monthlyBudget > 0 ? Math.min(100, Math.round((stats.monthExpense / state.monthlyBudget) * 100)) : 0;
  document.getElementById("budgetStatusBox").innerHTML = state.monthlyBudget > 0
    ? `Spent <strong>${formatINR(stats.monthExpense)}</strong> of <strong>${formatINR(state.monthlyBudget)}</strong> (${pct}%)`
    : "Set a monthly budget to track spending limits.";

  const primary = state.goals[0];
  const goalPct = primary && primary.targetAmount > 0 ? (stats.savings / primary.targetAmount) * 100 : 0;
  const steps = [25, 50, 75, 100];
  document.getElementById("milestonesContainer").innerHTML = steps.map(s => `
    <div class="milestone ${goalPct >= s ? "earned" : ""}">${goalPct >= s ? "✓ " : ""}${s}% Milestone</div>
  `).join("");
}

function renderCharts(stats) {
  if (typeof Chart === "undefined") return;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#CBD5E1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.14)" : "#E2E8F0";

  const catLabels = Object.keys(stats.categoryTotals);
  const catEmpty = document.getElementById("categoryChartEmpty");
  const catCanvas = document.getElementById("categoryChart");
  if (categoryChart) categoryChart.destroy();
  if (catLabels.length === 0) {
    catEmpty.classList.remove("hidden");
    catCanvas.parentElement.classList.add("hidden");
  } else {
    catEmpty.classList.add("hidden");
    catCanvas.parentElement.classList.remove("hidden");
    categoryChart = new Chart(catCanvas, {
      type: "doughnut",
      data: {
        labels: catLabels,
        datasets: [{ data: Object.values(stats.categoryTotals), backgroundColor: ["#2DD4BF", "#D4AF37", "#60A5FA", "#F87171", "#A78BFA", "#34D399", "#94A3B8"], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, cutout: "66%", plugins: { legend: { position: "bottom", labels: { color: textColor } } } }
    });
  }

  const monthMap = {};
  state.transactions.forEach(t => {
    const m = t.date.slice(0, 7);
    if (!monthMap[m]) monthMap[m] = { income: 0, expense: 0 };
    monthMap[m][t.type] += Number(t.amount);
  });
  const months = Object.keys(monthMap).sort();
  const monEmpty = document.getElementById("monthlyChartEmpty");
  const monCanvas = document.getElementById("monthlyChart");
  if (monthlyChart) monthlyChart.destroy();
  if (months.length === 0) {
    monEmpty.classList.remove("hidden");
    monCanvas.parentElement.classList.add("hidden");
  } else {
    monEmpty.classList.add("hidden");
    monCanvas.parentElement.classList.remove("hidden");
    monthlyChart = new Chart(monCanvas, {
      type: "bar",
      data: {
        labels: months,
        datasets: [
          { label: "Income", data: months.map(m => monthMap[m].income), backgroundColor: "#2DD4BF", borderRadius: 6 },
          { label: "Expenses", data: months.map(m => monthMap[m].expense), backgroundColor: "#F87171", borderRadius: 6 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { color: textColor } } },
        scales: { y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }, x: { ticks: { color: textColor }, grid: { display: false } } }
      }
    });
  }
}

function sortedTx() {
  return [...state.transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

function renderRecent() {
  const list = document.getElementById("recentList");
  const rows = sortedTx().slice(0, 5);
  if (rows.length === 0) {
    list.innerHTML = `<div class="empty-state">No transactions recorded yet.</div>`;
    return;
  }
  list.innerHTML = rows.map(tx => `
    <div class="tx-row">
      <div>
        <strong>${escapeHtml(tx.category)}</strong>
        <div class="muted text-xs">${tx.date}${tx.note ? " · " + escapeHtml(tx.note) : ""}</div>
      </div>
      <strong class="${tx.type === "income" ? "text-teal" : "text-rose"}">${tx.type === "income" ? "+" : "-"}${formatINR(tx.amount)}</strong>
    </div>
  `).join("");
}

function renderHistoryTable() {
  const q = document.getElementById("searchInput").value.trim().toLowerCase();
  const type = document.getElementById("filterType").value;
  const cat = document.getElementById("filterCategory").value;
  const from = document.getElementById("filterFrom").value;
  const to = document.getElementById("filterTo").value;

  const rows = sortedTx().filter(tx => {
    if (type !== "all" && tx.type !== type) return false;
    if (cat !== "all" && tx.category !== cat) return false;
    if (from && tx.date < from) return false;
    if (to && tx.date > to) return false;
    if (q && !(tx.note || "").toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = document.getElementById("historyTableBody");
  const empty = document.getElementById("historyEmpty");
  if (rows.length === 0) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  tbody.innerHTML = rows.map(tx => `
    <tr>
      <td>${tx.date}</td>
      <td><span class="${tx.type === "income" ? "badge-in" : "badge-out"}">${tx.type === "income" ? "Income" : "Expense"}</span></td>
      <td>${escapeHtml(tx.category)}</td>
      <td class="muted">${escapeHtml(tx.note || "—")}</td>
      <td class="text-right"><strong class="${tx.type === "income" ? "text-teal" : "text-rose"}">${tx.type === "income" ? "+" : "-"}${formatINR(tx.amount)}</strong></td>
      <td class="text-right">
        <button class="btn btn-ghost btn-sm" onclick="openEditModal('${tx.id}')">Edit</button>
        <button class="btn btn-ghost btn-sm text-rose" onclick="deleteTx('${tx.id}')">Delete</button>
      </td>
    </tr>
  `).join("");
}

function renderInsights(stats) {
  const list = document.getElementById("insightsList");
  const items = [];
  const top = Object.entries(stats.categoryTotals).sort((a, b) => b[1] - a[1])[0];
  if (top) items.push(`Your largest spending category is <strong>${top[0]}</strong> (${formatINR(top[1])}).`);
  if (stats.income > 0) items.push(`Your current savings rate is <strong>${stats.rate}%</strong> (${formatINR(stats.savings)} retained).`);
  if (state.monthlyBudget > 0) {
    const rem = state.monthlyBudget - stats.monthExpense;
    items.push(rem >= 0 ? `You have <strong>${formatINR(rem)}</strong> remaining in this month's budget.` : `You are <strong>${formatINR(Math.abs(rem))}</strong> over this month's budget.`);
  }
  if (items.length === 0) items.push("Add income and expense entries to generate data-driven insights.");
  list.innerHTML = items.map(i => `<li>${i}</li>`).join("");
}

function renderSimulator(stats) {
  const item = document.getElementById("simItemInput").value.trim() || "Planned purchase";
  const amt = Math.max(0, Number(document.getElementById("simAmountInput").value) || 0);
  const afterBal = stats.balance - amt;
  const goal = state.goals[0];

  let goalImpact = "No active savings goal to compare.";
  if (goal) {
    const curRem = Math.max(0, goal.targetAmount - Math.max(0, stats.balance));
    const afterRem = Math.max(0, goal.targetAmount - Math.max(0, afterBal));
    const days = Math.max(1, daysUntil(goal.targetDate));
    const curDaily = Math.ceil(curRem / days);
    const afterDaily = Math.ceil(afterRem / days);
    goalImpact = afterDaily > curDaily
      ? `Suggested daily saving for ${goal.title} rises from ${formatINR(curDaily)}/day to ${formatINR(afterDaily)}/day.`
      : `Your daily savings pace for ${goal.title} stays around ${formatINR(afterDaily)}/day.`;
  }

  document.getElementById("simResults").innerHTML = `
    <div class="sim-card option-a">
      <h4>Option A: Buy ${escapeHtml(item)} Now</h4>
      <p class="muted text-sm">Planned spend: ${formatINR(amt)}</p>
      <p class="mt-16">Balance after purchase: <strong>${formatINR(afterBal)}</strong></p>
      <p class="text-sm muted mt-16">${goalImpact}</p>
    </div>
    <div class="sim-card option-b">
      <h4>Option B: Save the Money</h4>
      <p class="muted text-sm">Keep ${formatINR(amt)} in your balance</p>
      <p class="mt-16">Balance stays: <strong class="text-teal">${formatINR(stats.balance)}</strong></p>
      <p class="text-sm muted mt-16">Preserves your current buffer and avoids increasing your daily savings requirement.</p>
    </div>
  `;
}

function renderAcademy() {
  const done = new Set(state.completedLessons || []);
  document.getElementById("academyProgressBadge").textContent = `${done.size} / ${ACADEMY_LESSONS.length} Completed`;
  document.getElementById("academyLessons").innerHTML = ACADEMY_LESSONS.map(l => {
    const isDone = done.has(l.id);
    return `
      <div class="lesson-card">
        <div class="card-header" style="margin-bottom:0;">
          <h4>${escapeHtml(l.title)}</h4>
          <span class="${isDone ? "pill-teal" : "badge"}">${isDone ? "Completed" : "Lesson"}</span>
        </div>
        <p class="text-sm muted">${escapeHtml(l.summary)}</p>
        <p class="text-sm"><strong>Quick Check:</strong> ${escapeHtml(l.q)}</p>
        <div class="quiz-options">
          ${l.opts.map((o, idx) => `<button type="button" class="quiz-btn ${isDone && idx === l.ans ? "correct" : ""}" onclick="answerQuiz('${l.id}', ${idx}, ${l.ans}, this)">${escapeHtml(o)}</button>`).join("")}
        </div>
      </div>
    `;
  }).join("");
}

window.answerQuiz = function (lessonId, chosen, ans, btn) {
  const parent = btn.parentElement;
  parent.querySelectorAll(".quiz-btn").forEach(b => b.classList.remove("correct", "wrong"));
  if (chosen === ans) {
    btn.classList.add("correct");
    if (!state.completedLessons.includes(lessonId)) {
      state.completedLessons.push(lessonId);
      saveState();
      renderAcademy();
      showToast("Lesson completed!");
    }
  } else {
    btn.classList.add("wrong");
    showToast("Not quite — re-read the lesson tip above.");
  }
};

function populateCategories() {
  const all = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])];
  document.getElementById("filterCategory").innerHTML = `<option value="all">All Categories</option>` + all.map(c => `<option value="${c}">${c}</option>`).join("");
  updateModalCategories();
}

function updateModalCategories(selected = "") {
  const list = activeTxType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  document.getElementById("txCategoryInput").innerHTML = list.map(c => `<option value="${c}" ${c === selected ? "selected" : ""}>${c}</option>`).join("");
}

function setTxType(type) {
  activeTxType = type;
  document.getElementById("typeExpenseBtn").classList.toggle("active", type === "expense");
  document.getElementById("typeIncomeBtn").classList.toggle("active", type === "income");
  updateModalCategories();
}

function openAddModal() {
  document.getElementById("txModalTitle").textContent = "Add Transaction";
  document.getElementById("txIdInput").value = "";
  document.getElementById("txAmountInput").value = "";
  document.getElementById("txDateInput").value = getTodayISO();
  document.getElementById("txNoteInput").value = "";
  document.getElementById("txFormError").classList.add("hidden");
  setTxType("expense");
  document.getElementById("txModal").classList.remove("hidden");
}

window.openEditModal = function (id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  document.getElementById("txModalTitle").textContent = "Edit Transaction";
  document.getElementById("txIdInput").value = tx.id;
  setTxType(tx.type);
  updateModalCategories(tx.category);
  document.getElementById("txAmountInput").value = tx.amount;
  document.getElementById("txDateInput").value = tx.date;
  document.getElementById("txNoteInput").value = tx.note || "";
  document.getElementById("txFormError").classList.add("hidden");
  document.getElementById("txModal").classList.remove("hidden");
};

window.deleteTx = function (id) {
  if (!confirm("Delete this transaction? Balances and charts will update immediately.")) return;
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState();
  renderAll();
  showToast("Transaction deleted.");
};

window.editGoal = function (id) {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  document.getElementById("goalIdInput").value = g.id;
  document.getElementById("goalTitleInput").value = g.title;
  document.getElementById("goalAmountInput").value = g.targetAmount;
  document.getElementById("goalDateInput").value = g.targetDate;
  document.getElementById("cancelGoalEditBtn").classList.remove("hidden");
};

window.deleteGoal = function (id) {
  if (!confirm("Delete this savings goal?")) return;
  state.goals = state.goals.filter(x => x.id !== id);
  saveState();
  renderAll();
  showToast("Goal removed.");
};

function switchTab(tab) {
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${tab}`));
  const [title, sub] = TAB_META[tab] || TAB_META.dashboard;
  document.getElementById("pageTitle").textContent = title;
  document.getElementById("pageSubtitle").textContent = sub;
  document.getElementById("sidebar").classList.remove("open");
}

document.addEventListener("DOMContentLoaded", () => {
  populateCategories();
  renderAll();

  if (!state.profile.onboarded) {
    document.getElementById("onboardingModal").classList.remove("hidden");
  }

  document.getElementById("onboardingForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("onboardName").value.trim() || "Student";
    const theme = document.getElementById("onboardTheme").value;
    const budget = Number(document.getElementById("onboardBudget").value) || 0;
    state.profile = { name, currency: "INR", theme, onboarded: true, isDemo: false };
    if (budget > 0) state.monthlyBudget = budget;
    saveState();
    document.getElementById("onboardingModal").classList.add("hidden");
    renderAll();
    showToast(`Welcome, ${name}!`);
  });

  document.getElementById("onboardLoadDemoBtn").addEventListener("click", () => {
    state = demoState();
    saveState();
    document.getElementById("onboardingModal").classList.add("hidden");
    renderAll();
    showToast("Demo data loaded.");
  });

  document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.goto)));
  document.getElementById("mobileMenuBtn").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));

  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    state.profile.theme = state.profile.theme === "dark" ? "light" : "dark";
    saveState();
    renderAll();
  });

  document.getElementById("openAddModalBtn").addEventListener("click", openAddModal);
  document.getElementById("mobileAddBtn").addEventListener("click", openAddModal);
  document.getElementById("emptyAddBtn").addEventListener("click", openAddModal);
  document.getElementById("closeModalBtn").addEventListener("click", () => document.getElementById("txModal").classList.add("hidden"));
  document.getElementById("cancelModalBtn").addEventListener("click", () => document.getElementById("txModal").classList.add("hidden"));
  document.getElementById("typeExpenseBtn").addEventListener("click", () => setTxType("expense"));
  document.getElementById("typeIncomeBtn").addEventListener("click", () => setTxType("income"));

  document.getElementById("txForm").addEventListener("submit", e => {
    e.preventDefault();
    const id = document.getElementById("txIdInput").value;
    const amount = Number(document.getElementById("txAmountInput").value);
    const date = document.getElementById("txDateInput").value;
    const category = document.getElementById("txCategoryInput").value;
    const note = document.getElementById("txNoteInput").value.trim();
    const err = document.getElementById("txFormError");

    if (!Number.isFinite(amount) || amount <= 0) {
      err.textContent = "Enter a valid positive amount in ₹.";
      err.classList.remove("hidden");
      return;
    }
    if (!date || isNaN(Date.parse(date))) {
      err.textContent = "Choose a valid date.";
      err.classList.remove("hidden");
      return;
    }
    if (id) {
      const idx = state.transactions.findIndex(t => t.id === id);
      if (idx !== -1) state.transactions[idx] = { id, type: activeTxType, amount, date, category, note };
    } else {
      state.transactions.push({ id: "tx_" + Date.now(), type: activeTxType, amount, date, category, note });
    }
    state.profile.isDemo = false;
    saveState();
    document.getElementById("txModal").classList.add("hidden");
    renderAll();
    showToast("Transaction saved.");
  });

  ["searchInput", "filterType", "filterCategory", "filterFrom", "filterTo"].forEach(id => {
    document.getElementById(id).addEventListener("input", renderHistoryTable);
  });

  document.getElementById("thisWeekBtn").addEventListener("click", () => {
    document.getElementById("filterFrom").value = daysAgoISO(6);
    document.getElementById("filterTo").value = getTodayISO();
    renderHistoryTable();
  });

  document.getElementById("clearFiltersBtn").addEventListener("click", () => {
    ["searchInput", "filterFrom", "filterTo"].forEach(id => (document.getElementById(id).value = ""));
    document.getElementById("filterType").value = "all";
    document.getElementById("filterCategory").value = "all";
    renderHistoryTable();
  });

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    const lines = ["Date,Type,Category,Amount_INR,Description"];
    sortedTx().forEach(t => lines.push(`${t.date},${t.type},"${t.category}",${t.amount},"${(t.note || "").replace(/"/g, '""')}"`));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `moneywise-transactions-${getTodayISO()}.csv`;
    a.click();
    showToast("CSV exported.");
  });

  document.getElementById("goalForm").addEventListener("submit", e => {
    e.preventDefault();
    const id = document.getElementById("goalIdInput").value;
    const title = document.getElementById("goalTitleInput").value.trim();
    const targetAmount = Number(document.getElementById("goalAmountInput").value);
    const targetDate = document.getElementById("goalDateInput").value;
    if (!title || targetAmount <= 0 || !targetDate) return;
    if (id) {
      const idx = state.goals.findIndex(g => g.id === id);
      if (idx !== -1) state.goals[idx] = { id, title, targetAmount, targetDate };
    } else {
      state.goals.push({ id: "g_" + Date.now(), title, targetAmount, targetDate });
    }
    document.getElementById("goalIdInput").value = "";
    document.getElementById("goalForm").reset();
    document.getElementById("cancelGoalEditBtn").classList.add("hidden");
    saveState();
    renderAll();
    showToast("Savings goal saved.");
  });

  document.getElementById("cancelGoalEditBtn").addEventListener("click", () => {
    document.getElementById("goalIdInput").value = "";
    document.getElementById("goalForm").reset();
    document.getElementById("cancelGoalEditBtn").classList.add("hidden");
  });

  document.getElementById("budgetForm").addEventListener("submit", e => {
    e.preventDefault();
    const v = Number(document.getElementById("budgetInput").value);
    if (v > 0) {
      state.monthlyBudget = v;
      saveState();
      renderAll();
      showToast("Monthly budget updated.");
    }
  });

  ["simItemInput", "simAmountInput"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => renderSimulator(computeStats()));
  });

  document.getElementById("profileForm").addEventListener("submit", e => {
    e.preventDefault();
    state.profile.name = document.getElementById("profileNameInput").value.trim() || "Student";
    state.profile.theme = document.getElementById("profileThemeInput").value;
    saveState();
    renderAll();
    showToast("Profile preferences saved.");
  });

  document.getElementById("backupJsonBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `moneywise-backup-${getTodayISO()}.json`;
    a.click();
    showToast("Backup downloaded.");
  });

  document.getElementById("restoreJsonInput").addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.transactions)) throw new Error("Invalid format");
        state = { ...cleanState(), ...parsed, profile: { ...cleanState().profile, ...(parsed.profile || {}), onboarded: true } };
        saveState();
        renderAll();
        showToast("Backup restored.");
      } catch {
        showToast("Invalid backup file.");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("loadDemoBtn").addEventListener("click", () => {
    if (!confirm("Load sample demo data? Current entries will be replaced.")) return;
    state = demoState();
    saveState();
    renderAll();
    showToast("Demo data loaded.");
  });

  document.getElementById("clearAllBtn").addEventListener("click", () => {
    if (!confirm("Clear all personal transactions, goals, and lessons?")) return;
    const keepProfile = { ...state.profile, isDemo: false };
    state = { ...cleanState(), profile: keepProfile };
    saveState();
    renderAll();
    showToast("All personal data cleared.");
  });
});
