// ==================== AUTH CHECK ====================
const user = JSON.parse(localStorage.getItem("user"));
let selectedExpenseIds = new Set();
let allSelectedAcrossPages = false;
if (!user) {
  alert("Login required");
  window.location.href = "login.html";
}

// ==================== loadUserProfile ====================
async function loadUserProfile(options = {}) {
  // options:
  // { nameElId, welcomeElId, avatarElId, profileEndpoint }
  const token = localStorage.getItem("token");
  const userStr = localStorage.getItem("user");

  if (!token || !userStr) {
    window.location.href = "login.html";
    return null;
  }

  const user = JSON.parse(userStr);

  // Update name
  if (options.nameElId) {
    const nameEl = document.getElementById(options.nameElId);
    if (nameEl) nameEl.textContent = user.name;
  }

  // Update welcome message
  if (options.welcomeElId) {
    const welcomeEl = document.getElementById(options.welcomeElId);
    if (welcomeEl) welcomeEl.textContent = `Welcome back, ${user.name}!`;
  }

  // Update avatar
  if (options.avatarElId) {
    const avatarEl = document.getElementById(options.avatarElId);

    try {
      const endpoint = options.profileEndpoint || "/profile";
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      let profile = {};
      if (res.ok) profile = await res.json();

      if (avatarEl) {
        if (profile.profile_picture_url) {
          avatarEl.style.backgroundImage = `url('${profile.profile_picture_url}')`;
          avatarEl.style.backgroundSize = "cover";
          avatarEl.style.backgroundPosition = "center";
          avatarEl.textContent = "";
        } else {
          // Fallback to initials
          const initials = user.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase();
          avatarEl.textContent = initials;
          avatarEl.style.backgroundImage = "";
        }
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
      if (avatarEl) {
        const initials = user.name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase();
        avatarEl.textContent = initials;
        avatarEl.style.backgroundImage = "";
      }
    }
  }

  return user;
}
document.addEventListener("DOMContentLoaded", () => {
  loadUserProfile({
    nameElId: "userName", // element to show the name
    welcomeElId: "welcomeMessage", // element to show welcome message
    avatarElId: "userAvatar", // element for avatar
    profileEndpoint: "/profile", // optional, default: '/profile'
  });
});

function logout() {
  if (confirm("Are you sure you want to logout?")) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
  }
}

// ==================== VARIABLES ====================
const userId = user.id;
const apiUrl = `/expense/history/${userId}`;

const categoryFilter = document.getElementById("categoryFilter");
const startDateFilter = document.getElementById("startDate");
const endDateFilter = document.getElementById("endDate");
const filterBtn = document.getElementById("filterBtn");
const searchInput = document.getElementById("searchInput");
const rowsPerPageSelect = document.getElementById("rowsPerPageSelect");
const sortAmountBtn = document.getElementById("sortAmountBtn");

let expenses = []; // All fetched expenses
let filteredExpenses = []; // Current filtered + searched expenses
let currentPage = 1;
let rowsPerPage = Number(rowsPerPageSelect.value);
let amountSortOrder = "desc"; // Most spend initially
// ==================== LOAD EXPENSES ====================
async function loadExpenses() {
  try {
    const res = await fetch(apiUrl, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    expenses = await res.json();

    // Default sort: category A-Z, amount high→low within category
    expenses.sort((a, b) => {
      const catA = a.category.name.toLowerCase();
      const catB = b.category.name.toLowerCase();
      if (catA !== catB) return catA.localeCompare(catB);
      return b.amount - a.amount;
    });

    updateFilteredExpenses();
    renderExpenses(filteredExpenses);
  } catch (err) {
    console.error("Error loading expenses:", err);
  }
}

// ==================== FILTER + SEARCH ====================
function updateFilteredExpenses() {
  // Get filter values
  const category = categoryFilter.value;
  const searchTerm = searchInput.value.trim().toLowerCase();
  const minAmount = document.getElementById("minAmount").value;
  const maxAmount = document.getElementById("maxAmount").value;

  // Dates
  let startDate = startDateFilter.value
    ? new Date(startDateFilter.value)
    : null;
  let endDate = endDateFilter.value ? new Date(endDateFilter.value) : null;

  if (startDate && endDate && startDate > endDate) {
    alert("Start date cannot be later than end date");
    return;
  }

  filteredExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);

    const matchesCategory = !category || exp.category.name === category;
    const matchesSearch =
      !searchTerm ||
      exp.category.name.toLowerCase().includes(searchTerm) ||
      (exp.description && exp.description.toLowerCase().includes(searchTerm));
    const matchesMin = !minAmount || exp.amount >= Number(minAmount);
    const matchesMax = !maxAmount || exp.amount <= Number(maxAmount);
    const matchesDate =
      (!startDate || expDate >= startDate) && (!endDate || expDate <= endDate);

    return (
      matchesCategory &&
      matchesSearch &&
      matchesMin &&
      matchesMax &&
      matchesDate
    );
  });
}

// ==================== RENDER TABLE + PAGINATION ====================
function renderExpenses(data) {
  const tbody = document.querySelector("#expenseTable tbody");
  tbody.innerHTML = "";

  const totalPages = Math.ceil(data.length / rowsPerPage);
  if (currentPage > totalPages) currentPage = totalPages || 1;

  const start = (currentPage - 1) * rowsPerPage;
  const end = start + rowsPerPage;
  const paginatedData = data.slice(start, end);

  if (paginatedData.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="6" style="text-align:center;">No data available</td>`;
    tbody.appendChild(row);
  } else {
    paginatedData.forEach((exp) => {
      const row = document.createElement("tr");
const isChecked =
  allSelectedAcrossPages || selectedExpenseIds.has(exp.id)
    ? "checked"
    : "";
      if (allSelectedAcrossPages || selectedExpenseIds.has(exp.id)) {
  row.classList.add("selected-row");
}

      row.innerHTML = `
        <td>
          <input type="checkbox" class="rowCheckbox" data-id="${exp.id}" ${isChecked}/>
        </td>
        <td>${exp.category.name}</td>
        <td>$${Number(exp.amount).toFixed(2)}</td>
        <td>${new Date(exp.date).toLocaleString()}</td>
        <td>${exp.description || "-"}</td>
        <td>
          <a href="edit-expense.html?id=${exp.id}" class="edit-btn">Edit</a>
          <button class="delete-btn" onclick="deleteExpense(${exp.id})">Delete</button>
        </td>
      `;

      // Add row click to toggle checkbox
      row.addEventListener("click", (e) => {
  // ignore clicks on controls
  if (
    e.target.closest("button") ||
    e.target.closest("a") ||
    e.target.closest("input")
  ) return;

  const checkbox = row.querySelector(".rowCheckbox");
  checkbox.checked = !checkbox.checked;
  checkbox.dispatchEvent(new Event("change"));
});


      tbody.appendChild(row);
    });
  }

  attachCheckboxEvents(); // for direct checkbox clicks
  renderPageNumbers(totalPages, data);
  updateHeaderCheckboxState();
  updateBulkDeleteButton(); 
}

// ==================== PAGINATION BUTTONS ====================
function renderPageNumbers(totalPages, data) {
  const container = document.getElementById("pageNumbers");
  container.innerHTML = "";

  const maxButtons = 5;
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, currentPage + 2);

  if (currentPage <= 3) endPage = Math.min(totalPages, maxButtons);
  if (currentPage > totalPages - 2)
    startPage = Math.max(1, totalPages - maxButtons + 1);

  if (startPage > 1) {
    createPageButton(1, data, container);
    if (startPage > 2) container.appendChild(document.createTextNode("..."));
  }

  for (let i = startPage; i <= endPage; i++) {
    createPageButton(i, data, container);
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1)
      container.appendChild(document.createTextNode("..."));
    createPageButton(totalPages, data, container);
  }
}

function createPageButton(i, data, container) {
  const btn = document.createElement("button");
  btn.textContent = i;
  btn.classList.add("page-btn");
  if (i === currentPage) {
    btn.style.background = "#667eea";
    btn.style.color = "white";
  }
  btn.addEventListener("click", () => {
    currentPage = i;
    renderExpenses(data);
  });
  container.appendChild(btn);
}

document.getElementById("prevPage").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderExpenses(filteredExpenses);
  }
});

document.getElementById("nextPage").addEventListener("click", () => {
  const totalPages = Math.ceil(filteredExpenses.length / rowsPerPage);
  if (currentPage < totalPages) {
    currentPage++;
    renderExpenses(filteredExpenses);
  }
});

// ==================== ROWS PER PAGE ====================
rowsPerPageSelect.addEventListener("change", (e) => {
  rowsPerPage = Number(e.target.value);
  currentPage = 1;
  renderExpenses(filteredExpenses);
  updateBulkDeleteButton(); 
});

// ==================== SEARCH + FILTER EVENTS ====================
searchInput.addEventListener("input", () => {
  currentPage = 1;
  updateFilteredExpenses();
  renderExpenses(filteredExpenses);
});

filterBtn.addEventListener("click", () => {
  currentPage = 1;
  updateFilteredExpenses();
  renderExpenses(filteredExpenses);
});

// ==================== SORT BUTTONS ====================
const sortSelect = document.getElementById("sortSelect");

sortSelect.addEventListener("change", () => {
  updateFilteredExpenses();

  if (sortSelect.value === "recent") {
    // Sort by date descending
    filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
  } else if (sortSelect.value === "amountDesc") {
    // Most Spend globally
    filteredExpenses.sort((a, b) => b.amount - a.amount);
  } else if (sortSelect.value === "amountAsc") {
    // Least Spend globally
    filteredExpenses.sort((a, b) => a.amount - b.amount);
  }

  currentPage = 1;
  renderExpenses(filteredExpenses);
});

// ==================== TABLE HEADER SORTING ====================
let currentSort = { column: null, order: "asc" };

document.querySelectorAll("th[data-sort]").forEach((header) => {
  header.addEventListener("click", () => {
    const column = header.getAttribute("data-sort");

    if (currentSort.column === column) {
      currentSort.order = currentSort.order === "asc" ? "desc" : "asc";
    } else {
      currentSort = { column: column, order: "asc" };
    }

    updateFilteredExpenses();
    filteredExpenses = sortExpenses(column, filteredExpenses);
    currentPage = 1;
    renderExpenses(filteredExpenses);
  });
});

function sortExpenses(column, data) {
  return [...data].sort((a, b) => {
    if (column === "category") {
      const catA = a.category.name.toLowerCase();
      const catB = b.category.name.toLowerCase();
      if (catA !== catB)
        return currentSort.order === "asc"
          ? catA.localeCompare(catB)
          : catB.localeCompare(catA);
      return currentSort.order === "asc"
        ? b.amount - a.amount
        : a.amount - b.amount;
    }
    if (column === "amount") {
      return currentSort.order === "asc"
        ? a.amount - b.amount
        : b.amount - a.amount;
    }
    if (column === "date") {
      return currentSort.order === "asc"
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date);
    }
  });
}

// ==================== SOFT DELETE ====================
async function deleteExpense(id) {
  if (!confirm("Are you sure you want to delete this expense?")) return;

  try {
    const res = await fetch(`/expense/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    if (!res.ok) {
      const error = await res.json();
      showToast("Failed to delete expense: " + error.error, "error");
      return;
    }

    // Remove the deleted expense from expenses array
    expenses = expenses.filter((exp) => exp.id !== id);

    // Update filtered list & re-render table immediately
    updateFilteredExpenses();
    renderExpenses(filteredExpenses);

    showToast("Expense deleted successfully");
  } catch (err) {
    console.error(err);
    showToast("Error deleting expense", "error");
  }
}
document.getElementById("bulkDeleteBtn").addEventListener("click", async () => {
  if (selectedExpenseIds.size === 0) return;

  const confirmDelete = confirm(
    `Delete ${selectedExpenseIds.size} selected expenses?`
  );
  if (!confirmDelete) return;

  try {
    const res = // Frontend
await fetch("/expense/bulk-delete", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
  body: JSON.stringify({ ids: Array.from(selectedExpenseIds) }),
});



    if (!res.ok) {
      const error = await res.json();
      showToast("Bulk delete failed: " + error.error, "error");
      return;
    }

    // Remove from frontend state
    expenses = expenses.filter(exp => !selectedExpenseIds.has(exp.id));

    // Reset selection
    selectedExpenseIds.clear();
    allSelectedAcrossPages = false;

    updateFilteredExpenses();
    renderExpenses(filteredExpenses);

    showToast("Selected expenses deleted");

  } catch (err) {
    console.error(err);
    showToast("Bulk delete error", "error");
  }
});

// ==================== TOAST ====================
function showToast(message, type = "success", duration = 2000) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");

  toast.textContent = message;
  toast.classList.add("toast", type);

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = "1";
  });

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.addEventListener("transitionend", () => toast.remove());
  }, duration);
}

// ==================== INITIAL LOAD ====================
loadExpenses();

// // Toggle export filters
const exportBtn = document.getElementById("exportBtn");

document.getElementById("exportBtn").addEventListener("click", async () => {
  const token = localStorage.getItem("token");
  const format = document.getElementById("exportFormat").value;

  const selectedIds = Array.from(selectedExpenseIds);

  let url = `/expense/export?format=${format}`;

  // If user selected rows → export selected
  if (selectedIds.length > 0) {
    url += `&ids=${selectedIds.join(",")}`;
  } else {
    // Otherwise export filtered
    const category = document.getElementById("categoryFilter").value;
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const minAmount = document.getElementById("minAmount").value;
    const maxAmount = document.getElementById("maxAmount").value;

    url += `&category=${category}&startDate=${startDate}&endDate=${endDate}&minAmount=${minAmount}&maxAmount=${maxAmount}`;
  }

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) throw new Error(await res.text());

    const blob = await res.blob();
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `history_export.${format === "excel" ? "xlsx" : format}`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
  } catch (err) {
    console.error(err);
    alert("Export failed");
  }
});

document.getElementById("recoverBtn").addEventListener("click", () => {
  window.location.href = "deleted-expenses.html";
});

function attachCheckboxEvents() {
  document.querySelectorAll(".rowCheckbox").forEach(cb => {

    // prevent row click conflict
    cb.addEventListener("click", (e) => e.stopPropagation());

    cb.addEventListener("change", () => {
      const id = Number(cb.dataset.id);
      const row = cb.closest("tr");

      if (!cb.checked) {
        allSelectedAcrossPages = false;
      }

      if (cb.checked) {
        selectedExpenseIds.add(id);
        row.classList.add("selected-row");
      } else {
        selectedExpenseIds.delete(id);
        row.classList.remove("selected-row");
      }

      updateHeaderCheckboxState();
      updateBulkDeleteButton();
    });
  });
}



const selectAllHeader = document.getElementById("selectAllHeader");

selectAllHeader.addEventListener("change", () => {
  allSelectedAcrossPages = selectAllHeader.checked;

  if (allSelectedAcrossPages) {
    selectedExpenseIds = new Set(filteredExpenses.map(exp => exp.id));
  } else {
    selectedExpenseIds.clear();
  }

  renderExpenses(filteredExpenses);
  updateBulkDeleteButton();
});


function updateHeaderCheckboxState() {
  const header = document.getElementById("selectAllHeader");
  const pageCheckboxes = document.querySelectorAll(".rowCheckbox");

  if (allSelectedAcrossPages) {
    header.checked = true;
    header.indeterminate = false;
    return;
  }

  const checkedOnPage = document.querySelectorAll(".rowCheckbox:checked").length;

  if (checkedOnPage === 0) {
    header.checked = false;
    header.indeterminate = false;
  } else if (checkedOnPage === pageCheckboxes.length) {
    header.checked = true;
    header.indeterminate = false;
  } else {
    header.checked = false;
    header.indeterminate = true;
  }
}

function updateBulkDeleteButton() {
  const btn = document.getElementById("bulkDeleteBtn");
  btn.disabled = selectedExpenseIds.size === 0;
}
async function importCSV() {
  const token = localStorage.getItem("token"); // ← ADD THIS

  const fileInput = document.getElementById("csvFile");
  const file = fileInput.files[0];

  if (!file) return alert("Select a CSV file");

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/expense/import/csv", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: formData
  });

  const data = await res.json();

  if (res.ok) {
    showToast(data.message, "success");
    loadExpenses(); // optional but nice refresh
  } else {
    showToast(data.error, "error");
  }
}
