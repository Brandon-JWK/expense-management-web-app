const API_BASE = window.location.hostname === "localhost"
  ? "http://localhost:3000"
  : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";


const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "{}");


if (!token || !user) {
  window.location.href = "login.html";
}


// ============================
// TOAST
// ============================
const toastEl = document.getElementById("toast");
function showToast(message, type = "success") {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.className = `toast ${type === "error" ? "error" : ""}`.trim();
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 3000);
}

// ============================
// API helper (handles expired token)
// ============================
async function api(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });


  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
    throw new Error("Session expired. Please log in again.");
  }


  const data = await res.json().catch(() => ({}));


  if (!res.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }
  return data;
}


// ============================
// STATE
// ============================
let budgetPage = 1;
const BUDGETS_PER_PAGE = 2;


function paginate(items, page, perPage) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;
  const end = start + perPage;
  return {
    items: items.slice(start, end),
    page: safePage,
    perPage,
    total,
    totalPages,
  };
}


// ============================
// MODAL (Edit/Delete)
// ============================
const budgetModal = document.getElementById("budgetModal");
const budgetModalTitle = document.getElementById("budgetModalTitle");
const budgetModalDesc = document.getElementById("budgetModalDesc");
const budgetModalForm = document.getElementById("budgetModalForm");
const budgetModalDelete = document.getElementById("budgetModalDelete");
const budgetModalCancel = document.getElementById("budgetModalCancel");
const budgetModalConfirm = document.getElementById("budgetModalConfirm");
const modalLimitAmount = document.getElementById("modalLimitAmount");
const modalPeriod = document.getElementById("modalPeriod");


let modalMode = null; // "edit" | "delete"
let modalBudgetId = null;
let modalBudgetCategoryId = null;


function openModal() {
  budgetModal.classList.add("show");
  if (modalMode === "edit") setTimeout(() => modalLimitAmount?.focus(), 50);
}
function closeModal() {
  budgetModal.classList.remove("show");
  modalMode = null;
  modalBudgetId = null;
  modalBudgetCategoryId = null;
}


budgetModalCancel?.addEventListener("click", closeModal);
budgetModal?.addEventListener("click", (e) => {
  if (e.target === budgetModal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && budgetModal?.classList.contains("show")) closeModal();
});


budgetModalConfirm?.addEventListener("click", async () => {
  if (!modalBudgetId) return;


  try {
    if (modalMode === "edit") {
      const newLimit = Number(modalLimitAmount.value);
      const newPeriod = modalPeriod.value;


      if (!newLimit || newLimit <= 0) {
        showToast("Enter a valid budget amount", "error");
        modalLimitAmount.focus();
        return;
      }


      await api(`/budget/${modalBudgetId}`, {
        method: "PUT",
        body: JSON.stringify({
          categoryId: modalBudgetCategoryId,
          limitAmount: newLimit,
          period: newPeriod,
        }),
      });


      closeModal();
      showToast("Budget updated ✅", "success");
      await loadPage(true);
    }


    if (modalMode === "delete") {
      await api(`/budget/${modalBudgetId}`, { method: "DELETE" });


      closeModal();
      showToast("Budget deleted ✅", "success");
      await loadPage(true);
    }
  } catch (err) {
    showToast(err.message || "Something went wrong", "error");
  }
});


// ============================
// LOAD + RENDER
// ============================
async function loadPage(keepPage = false) {
  const errorEl = document.getElementById("budgetError");
  if (errorEl) errorEl.textContent = "";

  try {
    const [categories, budgets, expenses] = await Promise.all([
      api("/category/"),
      api("/budget/"),
      api("/expense/"),
    ]);

    window._categories = categories;
    window._budgets = budgets;
    window._expenses = expenses;

    // ✅ notifications init + evaluate
    await window.initNotificationsUI?.();
    await window.runBudgetNotifications?.();

    populateCategoryDropdown(categories, budgets);

    if (!keepPage) budgetPage = 1;
    renderBudgetPage();
    updateBudgetInsights();
    renderBudgetOverviewGraph();
  } catch (err) {
    console.error("Error loading budget page:", err);
    if (errorEl) errorEl.textContent = err.message;
  }
}

function populateCategoryDropdown(categories, budgets = []) {
  const dropdown = document.getElementById("budgetCategory");
  if (!dropdown) return;

  // preserve current selection if still valid
  const prevValue = dropdown.value;

  // categoryIds that already have a budget
  const usedCategoryIds = new Set((budgets || []).map((b) => Number(b.categoryId)));

  // only show categories that don't already have a budget
  const availableCategories = (categories || []).filter(
    (c) => !usedCategoryIds.has(Number(c.id))
  );

  dropdown.innerHTML = `<option value="">Select category</option>`;

  if (availableCategories.length === 0) {
    dropdown.innerHTML = `<option value="" disabled>All categories already have budgets</option>`;
    dropdown.value = "";
    return;
  }

  availableCategories.forEach((c) => {
    const option = document.createElement("option");
    option.value = c.id;
    option.textContent = c.name;
    dropdown.appendChild(option);
  });

  // restore selection if still available
  if (prevValue && availableCategories.some((c) => String(c.id) === String(prevValue))) {
    dropdown.value = prevValue;
  } else {
    dropdown.value = "";
  }
}


function getBudgetColor(percent) {
  if (percent <= 60) return "#10B981";
  if (percent <= 90) return "#F59E0B";
  return "#EF4444";
}

function renderBudgetPage() {
  const list = document.getElementById("budgetList");
  if (!list) return;
  list.innerHTML = "";

  const budgets = window._budgets || [];
  const categories = window._categories || [];
  const expenses = window._expenses || [];

  const pg = paginate(budgets, budgetPage, BUDGETS_PER_PAGE);
  budgetPage = pg.page;

  pg.items.forEach((budget) => {
    const catId = Number(budget.categoryId);

    const category = categories.find((c) => Number(c.id) === catId);

    const spent = expenses
      .filter((e) => Number(e.categoryId) === catId)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const limit = Number(budget.limitAmount || 0);
    const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;

    // ✅ define BEFORE use
    const color = getBudgetColor(percent);

    const card = document.createElement("div");
    card.className = "budget-card";
    card.style.borderLeft = `8px solid ${color}`;

    const safePeriod = String(budget.period || "monthly").replace(/'/g, "\\'");

    card.innerHTML = `
      <div class="budget-left">
        <h3>${category?.name ?? "Unknown"}</h3>
        <div class="meta">${safePeriod.toUpperCase()} • Limit: $${limit.toFixed(2)} • Spent: $${spent.toFixed(2)}</div>

        <div class="progress-track">
          <div class="progress-fill" style="width:${percent}%; background:${color};"></div>
        </div>

        <div class="progress-text" style="color:${color}; font-weight:800;">
          ${percent.toFixed(0)}% used
        </div>
      </div>

      <div class="budget-actions">
        <button class="edit-btn" onclick="openEditBudget(${budget.id}, ${catId}, ${limit}, '${safePeriod}')">Edit</button>
        <button class="delete-btn" onclick="openDeleteBudget(${budget.id})">Delete</button>
      </div>
    `;

    list.appendChild(card);
  });

  renderBudgetPagination(pg);
}

function renderBudgetPagination(pg) {
  const bar = document.getElementById("budgetPagination");
  bar.innerHTML = "";


  if (pg.totalPages <= 1) return;


  const prev = document.createElement("button");
  prev.className = "page-btn";
  prev.textContent = "Prev";
  prev.disabled = pg.page === 1;
  prev.onclick = () => {
    budgetPage = Math.max(1, budgetPage - 1);
    renderBudgetPage(budgetPage);
  };


  const next = document.createElement("button");
  next.className = "page-btn primary";
  next.textContent = "Next";
  next.disabled = pg.page === pg.totalPages;
  next.onclick = () => {
    budgetPage = Math.min(pg.totalPages, budgetPage + 1);
    renderBudgetPage(budgetPage);
  };


  const label = document.createElement("span");
  label.className = "page-info";
  label.textContent = `Page ${pg.page} of ${pg.totalPages}`;


  bar.appendChild(prev);
  bar.appendChild(label);
  bar.appendChild(next);
}


// ============================
// INSIGHTS
// ============================
function updateBudgetInsights() {
  const budgets = window._budgets || [];
  const expenses = window._expenses || [];


  const totalLimitEl = document.getElementById("insightTotalLimit");
  const totalSpentEl = document.getElementById("insightTotalSpent");
  const remainingEl = document.getElementById("insightRemaining");
  const utilisationEl = document.getElementById("insightUtilisation");
  const noteEl = document.getElementById("insightNote");
  if (!totalLimitEl || !totalSpentEl || !remainingEl || !utilisationEl || !noteEl) return;


  const totalLimit = budgets.reduce((sum, b) => sum + Number(b.limitAmount || 0), 0);
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);


  const remaining = totalLimit - totalSpent;
  const utilisation = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;


  totalLimitEl.textContent = `$${totalLimit.toFixed(2)}`;
  totalSpentEl.textContent = `$${totalSpent.toFixed(2)}`;
  remainingEl.textContent = `$${remaining.toFixed(2)}`;
  utilisationEl.textContent = `${utilisation.toFixed(0)}%`;


  if (totalLimit === 0) noteEl.textContent = "Set budgets to start tracking your limits.";
  else if (utilisation > 100) noteEl.textContent = "You exceeded your total budget!";
  else if (utilisation > 75) noteEl.textContent = "You're close to your budget limit.";
  else noteEl.textContent = "Everything looks good!";


  const ring = document.getElementById("utilisationRing");
  if (ring) {
    const pct = Math.min(utilisation, 100);
    let color = "#10B981";
    if (pct > 90) color = "#EF4444";
    else if (pct > 60) color = "#F59E0B";


    ring.style.setProperty("--pct", pct);
    ring.style.setProperty("--ring-color", color);
    ring.textContent = `${pct.toFixed(0)}%`;
  }
}


function renderBudgetOverviewGraph() {
  const container = document.getElementById("budgetOverviewGraph");
  if (!container) return;


  const budgets = window._budgets || [];
  const expenses = window._expenses || [];
  const categories = window._categories || [];


  container.innerHTML = "";


  if (budgets.length === 0) {
    container.innerHTML = `<p class="empty-graph">No budgets to visualize</p>`;
    return;
  }


  budgets.forEach((b) => {
    const limit = Number(b.limitAmount || 0);


    const cat = categories.find((c) => c.id === b.categoryId);
    const catName = cat?.name || "Unknown";


    const spent = expenses
      .filter((e) => e.categoryId === b.categoryId)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);


    const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
    const color = percent > 90 ? "#EF4444" : percent > 60 ? "#F59E0B" : "#10B981";


    const labelText = `${b.period.toUpperCase()} • $${limit.toFixed(2)}`;


    const bar = document.createElement("div");
    bar.className = "overview-bar";


    bar.innerHTML = `
      <div class="overview-label">${labelText}</div>


      <div class="overview-bar-track">
        <div class="overview-bar-fill" style="width:${percent}%; background:${color}">
          <span class="overview-bar-text">${catName}</span>
        </div>
      </div>
    `;


    container.appendChild(bar);
  });
}

// ============================
// ACTIONS (Add/Edit/Delete)
// ============================
async function addBudget() {
  const errorEl = document.getElementById("budgetError");
  if (errorEl) errorEl.textContent = "";


  const categoryId = Number(document.getElementById("budgetCategory").value);
  const amount = Number(document.getElementById("budgetAmount").value);
  const period = document.getElementById("budgetPeriod").value;


  if (!categoryId || !amount || amount <= 0) {
    if (errorEl) errorEl.textContent = "Please select a category and enter a valid amount.";
    return;
  }


  try {
    await api("/budget/", {
      method: "POST",
      body: JSON.stringify({ categoryId, limitAmount: amount, period }),
    });

    document.getElementById("budgetAmount").value = "";
    showToast("Budget created ✅", "success");
    await loadPage(true);
  } catch (err) {
    if (errorEl) errorEl.textContent = err.message;
    showToast(err.message || "Failed to create budget", "error");
  }
}


window.openEditBudget = function (id, categoryId, limitAmount, period) {
  modalMode = "edit";
  modalBudgetId = id;
  modalBudgetCategoryId = categoryId;


  budgetModalTitle.textContent = "Edit Budget";
  budgetModalDesc.textContent = "Update the budget details below.";
  budgetModalForm.style.display = "block";
  budgetModalDelete.style.display = "none";


  modalLimitAmount.value = Number(limitAmount || 0);
  modalPeriod.value = String(period || "monthly").toLowerCase();


  budgetModalConfirm.textContent = "Save";
  budgetModalConfirm.className = "btn primary";


  openModal();
};


window.openDeleteBudget = function (id) {
  modalMode = "delete";
  modalBudgetId = id;


  budgetModalTitle.textContent = "Delete Budget";
  budgetModalDesc.textContent = "Are you sure you want to delete this budget?";
  budgetModalForm.style.display = "none";
  budgetModalDelete.style.display = "block";


  budgetModalConfirm.textContent = "Delete";
  budgetModalConfirm.className = "btn danger";


  openModal();
};

document.addEventListener("DOMContentLoaded", () => {
  const path = window.location.pathname.replace(/\/+$/, "");

  const links = document.querySelectorAll(".nav-dropdown a, .navbar-menu a");
  links.forEach(a => {
    try {
      const linkPath = new URL(a.href, window.location.origin).pathname.replace(/\/+$/, "");
      a.classList.toggle("active", linkPath === path);
    } catch (err) {
      console.warn("Failed to process navigation link:", err);
    }
  });
});
// ============================
// INIT
// ============================
document.addEventListener("DOMContentLoaded", () => loadPage(false));

window.api = api;
