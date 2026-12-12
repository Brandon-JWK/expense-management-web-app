const API_BASE = window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";


const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "{}");

if (!token || !user || !user.name) window.location.href = "login.html";

function api(endpoint, options = {}) {
  return fetch(`${API_BASE}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    ...options,
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  });
}

function loadDashboard() {
  Promise.all([api("/expense"), api("/category"), api("/budget")])
    .then(([expenses, categories, budgets]) => {
      updateTotalExpenses(expenses);
      updateCategoryStats(expenses, categories);
      updateBudgetStats(expenses, budgets);

      // initial chart
      renderChart(expenses, currentPeriod);

      // filter buttons
      document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
          this.classList.add("active");
          currentPeriod = this.dataset.period;
          renderChart(expenses, currentPeriod);
        });
      });
    })
    .catch(err => console.error("Dashboard load error:", err));
}

let spendingChart;
let currentPeriod = "daily";

function getExpenseDate(e) {
  // adapt if your expense date field is different
  const raw = e.date || e.expenseDate || e.createdAt;
  return raw ? new Date(raw) : null;
}

function groupExpenses(expenses, period) {
  const map = new Map();

  for (const e of expenses) {
    const d = getExpenseDate(e);
    if (!d || isNaN(d)) continue;

    let key = "";
    if (period === "daily") key = d.toISOString().slice(0, 10);                 // YYYY-MM-DD
    else if (period === "monthly") key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
    else if (period === "yearly") key = String(d.getFullYear());
    else if (period === "weekly") {
      const temp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = temp.getUTCDay() || 7;
      temp.setUTCDate(temp.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
      key = `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
    }

    const amt = parseFloat(e.amount) || 0;
    map.set(key, (map.get(key) || 0) + amt);
  }

  const labels = Array.from(map.keys()).sort();
  const data = labels.map(k => map.get(k));
  return { labels: labels.length ? labels : ["No Data"], data: data.length ? data : [0] };
}

function renderChart(expenses, period) {
  const canvas = document.getElementById("spendingChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (spendingChart) spendingChart.destroy();

  const grouped = groupExpenses(expenses, period);

  spendingChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: grouped.labels,
      datasets: [{
        label: `Spending (${period})`,
        data: grouped.data,
        tension: 0.35,
        fill: true,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true } }
    }
  });
}

function updateTotalExpenses(expenses) {
  const total = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  document.querySelector(".stat-card .amount").textContent = `$${total.toFixed(2)}`;
  document.querySelector(".stat-card .change").textContent =
    total === 0 ? "Start tracking your expenses" : "Looking good!";
}

function updateCategoryStats(expenses, categories) {
  const catMap = {};
  categories.forEach(c => catMap[c.id] = c.name.toLowerCase());

  let foodTotal = 0, transportTotal = 0;

  expenses.forEach(e => {
    const cat = catMap[e.categoryId];
    if (cat === "food" || cat === "food & dining") foodTotal += parseFloat(e.amount);
    if (cat === "transport") transportTotal += parseFloat(e.amount);
  });

  document.querySelector(".stat-card.food .amount").textContent = `$${foodTotal.toFixed(2)}`;
  document.querySelector(".stat-card.transport .amount").textContent = `$${transportTotal.toFixed(2)}`;
  document.querySelector(".stat-card.food .change").textContent = foodTotal === 0 ? "No expenses yet" : "Food expenses added";
  document.querySelector(".stat-card.transport .change").textContent = transportTotal === 0 ? "No expenses yet" : "Transport expenses added";
}

function updateBudgetStats(expenses, budgets) {
  const budgetCard = document.querySelector(".stat-card.budget");
  if (!budgets.length) {
    budgetCard.querySelector(".amount").textContent = "$0.00";
    budgetCard.querySelector(".change").textContent = "Set your budget to start";
    return;
  }

  const budget = budgets[0];
  const totalSpent = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const remaining = budget.limitAmount - totalSpent;

  budgetCard.querySelector(".amount").textContent = `$${remaining.toFixed(2)}`;
  budgetCard.querySelector(".change").textContent =
    remaining < 0 ? "❗ You exceeded your budget" : "Budget remaining";
}

// Theme toggle - FIXED VERSION
async function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const newTheme = current === "light" ? "dark" : "light";
  
  // Save to localStorage immediately (this persists the change)
  localStorage.setItem("theme", newTheme);
  document.documentElement.setAttribute("data-theme", newTheme);
  
  // Update the toggle button icon
  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) {
    themeBtn.textContent = newTheme === "dark" ? "☀️" : "🌙";
  }
  
  // Optionally sync to server (non-blocking, won't interfere with UI)
  try {
    await api("/profile/preferences", { 
      method: "PUT", 
      body: JSON.stringify({ theme: newTheme }) 
    });
  } catch (err) {
    console.error("Failed to sync theme to server:", err);
  }
}

// Quick action navigation
function addExpense() { window.location.href = "add-expense.html"; }
function viewCategories() { window.location.href = "categories.html"; }
function setBudget() { window.location.href = "budget.html"; }
function viewHistory() { window.location.href = "history.html"; }

// Auth & avatar - THEME CODE REMOVED
async function checkAuth() {
  if (!token || !user) {
    window.location.href = "login.html";
    return;
  }
  
  const userData = user;
  document.getElementById("userName").textContent = userData.name;
  document.getElementById("welcomeMessage").textContent = `Welcome back, ${userData.name}!`;
  
  const avatarEl = document.getElementById("userAvatar");
  
  if (avatarEl) {
    if (userData.profile_picture_url) {
      // If there is a picture, clear the text (alphabet)
      avatarEl.textContent = ""; 
      avatarEl.style.background = `url('${userData.profile_picture_url}') center/cover no-repeat`;
      avatarEl.style.backgroundColor = 'transparent';
    } else {
      // If NO picture, show the initials
      const initials = userData.name
        .split(" ")
        .map(n => n[0])
        .join("")
        .toUpperCase();
      avatarEl.textContent = initials;
      avatarEl.style.background = '#764ba2'; // Default purple
    }
  }
  
  // DO NOT touch theme here - Universal User Sync Script handles it on page load
}

// Logout
function logout() {
  if (confirm("Are you sure you want to logout?")) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
  }
}

// Event listeners after DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  loadDashboard();
  checkAuth();
  
  // Theme toggle button
  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // Filter buttons
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", function () {
      document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      this.classList.add("active");
    });
  });

  // Stat card hover effect
  document.querySelectorAll(".stat-card").forEach(card => {
    card.addEventListener("mouseenter", () => card.style.borderLeftWidth = "8px");
    card.addEventListener("mouseleave", () => card.style.borderLeftWidth = "5px");
  });
});