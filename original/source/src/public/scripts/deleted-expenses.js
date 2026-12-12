const token = localStorage.getItem("token");

if (!token) {
  alert("Login required");
  window.location.href = "login.html";
}

let deletedExpenses = []; // store fetched expenses for sorting
let currentPage = 1;
const limit = 10;
let totalPages = 1;

const deletedSort = document.getElementById("deletedSort");
function showToast(message, type = "success", duration = 3000) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");

  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.style.opacity = "0"; // start hidden
  toast.style.transition = "opacity 0.3s, transform 0.3s";
  toast.style.transform = "translateY(20px)";

  container.appendChild(toast);

  // Trigger fade-in
  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  // Auto remove after duration
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(20px)";
    toast.addEventListener("transitionend", () => toast.remove());
  }, duration);
}

// Fetch deleted expenses for a specific page
async function loadDeletedExpenses(page = 1) {
  try {
    const res = await fetch(`/expense/deleted?page=${page}&limit=${limit}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await res.json();
    deletedExpenses = data.expenses;
    currentPage = data.pagination.page;
    totalPages = data.pagination.totalPages;

    renderDeletedExpenses(deletedExpenses);
    // updatePaginationControls();
    renderPageNumbers();
  } catch (err) {
    console.error("Failed to load deleted expenses:", err);
  }
}

// Render table
function renderDeletedExpenses(expenses) {
  const tbody = document.querySelector("#deletedTable tbody");
  tbody.innerHTML = "";

  if (expenses.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#718096;">No deleted expenses</td></tr>`;
    return;
  }

  expenses.forEach((exp) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><input type="checkbox" class="rowCheckbox" data-id="${exp.id}" /></td>
      <td>${exp.category.name}</td>
      <td>$${Number(exp.amount).toFixed(2)}</td>
      <td>${new Date(exp.date).toLocaleString()}</td>
      <td>${exp.description || "-"}</td>
      <td class="actions">
        <button class="btn recover-btn" onclick="recoverExpense(${exp.id})">✅ Recover</button>
        <button class="btn delete-btn" onclick="deleteExpense(${exp.id})">Delete</button>
      </td>
    `;
    tbody.appendChild(row);

    if (allSelectedAcrossPages) {
      row.querySelector(".rowCheckbox").checked = true;
    }

    // ✅ Add row click listener
    row.addEventListener("click", (e) => {
      // Ignore clicks on buttons or actual checkboxes
      if (
        e.target.tagName === "BUTTON" ||
        e.target.type === "checkbox"
      ) return;

      const checkbox = row.querySelector(".rowCheckbox");
      checkbox.checked = !checkbox.checked;

      // Trigger the change event manually to update selected IDs
      checkbox.dispatchEvent(new Event("change"));
    });
  });
  renderPageNumbers(totalPages, expenses);
}


// Recover single expense
async function recoverExpense(id) {
  if (!confirm("Recover this expense?")) return;

  const res = await fetch(`/expense/recover/${id}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.ok) {
    showToast("Recovered successfully", "success");
    loadDeletedExpenses(currentPage);
  } else {
    const error = await res.json();
    showToast(error.error, "error");
  }
}

// Delete all deleted expenses
document.getElementById("deleteAllBtn").addEventListener("click", async () => {
  const ids = await getSelectedExpenseIds();
  if (!ids.length) return showToast("No expenses selected", "error");

  if (!confirm("Permanently delete selected deleted expenses?")) return;

  try {
    const res = await fetch("/expense/deleted/delete-selected", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ids }),
    });

    if (res.ok) {
      showToast("Selected expenses permanently deleted!", "success");
      loadDeletedExpenses(currentPage);
      selectAllCheckbox.checked = false;
      allSelectedAcrossPages = false;
    }
  } catch (err) {
    console.error(err);
    showToast("Error deleting expenses", "error");
  }
});

// Recover all deleted expenses
document.getElementById("recoverAllBtn").addEventListener("click", async () => {
  const ids = await getSelectedExpenseIds();
  if (!ids.length) return showToast("No expenses selected", "error");

  if (!confirm("Recover selected deleted expenses?")) return;

  try {
    const res = await fetch("/expense/deleted/recover-selected", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ids }),
    });

    if (res.ok) {
      showToast("Selected expenses recovered!", "success");
      loadDeletedExpenses(currentPage);
      selectAllCheckbox.checked = false;
      allSelectedAcrossPages = false;
    }
  } catch (err) {
    console.error(err);
    showToast("Error recovering expenses", "error");
  }
});

// Sorting functionality
deletedSort.addEventListener("change", () => {
  const sortValue = deletedSort.value;
  let sorted = [...deletedExpenses];

  switch (sortValue) {
    case "deletedDesc":
      sorted.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));
      break;
    case "deletedAsc":
      sorted.sort((a, b) => new Date(a.deletedAt) - new Date(b.deletedAt));
      break;
    case "amountDesc":
      sorted.sort((a, b) => b.amount - a.amount);
      break;
    case "amountAsc":
      sorted.sort((a, b) => a.amount - b.amount);
      break;
    case "dateDesc":
      sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case "dateAsc":
      sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case "categoryAsc":
      sorted.sort((a, b) => a.category.name.localeCompare(b.category.name));
      break;
    case "categoryDesc":
      sorted.sort((a, b) => b.category.name.localeCompare(a.category.name));
      break;
  }

  renderDeletedExpenses(sorted);
});

// Pagination controls
// function updatePaginationControls() {
//   const pageInfo = document.getElementById("pageInfo");
//   pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;

//   document.getElementById("prevPage").disabled = currentPage === 1;
//   document.getElementById("nextPage").disabled = currentPage === totalPages;
// }

document.getElementById("prevPage").addEventListener("click", () => {
  if (currentPage > 1) loadDeletedExpenses(currentPage - 1);
});

document.getElementById("nextPage").addEventListener("click", () => {
  if (currentPage < totalPages) loadDeletedExpenses(currentPage + 1);
});

// Initial load
loadDeletedExpenses();

const selectAllCheckbox = document.getElementById("selectAllDeleted");
let allSelectedAcrossPages = false;

selectAllCheckbox.addEventListener("change", async () => {
  allSelectedAcrossPages = selectAllCheckbox.checked;

  if (allSelectedAcrossPages) {
    // fetch all IDs from backend
    try {
      const res = await fetch("/expense/deleted?allIds=true", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      deletedExpenses.forEach(exp => exp.selected = false); // reset local selection

      // mark all IDs as selected in a Set
      window.selectedDeletedIds = new Set(data.expenses.map(e => e.id));

      // check all checkboxes in current page visually
      document.querySelectorAll(".rowCheckbox").forEach(cb => {
        cb.checked = true;
      });
    } catch (err) {
      console.error("Failed to fetch all IDs:", err);
      allSelectedAcrossPages = false;
      selectAllCheckbox.checked = false;
      showToast("Error selecting all expenses", "error");
    }
  } else {
    // uncheck all rows and clear global selection
    window.selectedDeletedIds = new Set();
    document.querySelectorAll(".rowCheckbox").forEach(cb => {
      cb.checked = false;
    });
  }
});

function getSelectedExpenseIds() {
  if (allSelectedAcrossPages && window.selectedDeletedIds) {
    return Array.from(window.selectedDeletedIds);
  }

  // Otherwise, get checked checkboxes from current page
  const checkedBoxes = document.querySelectorAll(".rowCheckbox:checked");
  return Array.from(checkedBoxes).map(cb => Number(cb.dataset.id));
}


// Permanently delete a single deleted expense
async function deleteExpense(id) {
  if (!confirm("Permanently delete this expense? This cannot be undone."))
    return;

  try {
    const res = await fetch(`/expense/deleted/delete-selected`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ids: [id] }), // wrap single ID in array
    });

    if (res.ok) {
      showToast("Expense permanently deleted!", "success");
      loadDeletedExpenses(currentPage);
      selectAllCheckbox.checked = false;
      allSelectedAcrossPages = false;
    } else {
      const error = await res.json();
      showToast(error.error || "Failed to delete expense", "error");
    }
  } catch (err) {
    console.error(err);
    showToast("Error deleting expense", "error");
  }
}

document.addEventListener("change", (e) => {
  if (e.target.classList.contains("rowCheckbox")) {
    const id = Number(e.target.dataset.id);
    if (!window.selectedDeletedIds) window.selectedDeletedIds = new Set();

    if (e.target.checked) {
      window.selectedDeletedIds.add(id);
    } else {
      window.selectedDeletedIds.delete(id);
      // uncheck "Select All" if any row is deselected
      selectAllCheckbox.checked = false;
      allSelectedAcrossPages = false;
    }
  }
});
// ==================== PAGINATION BUTTONS ====================
function renderPageNumbers() {
  const container = document.getElementById("pageNumbers");
  container.innerHTML = "";

  const maxButtons = 5;
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, currentPage + 2);

  if (currentPage <= 3) endPage = Math.min(totalPages, maxButtons);
  if (currentPage > totalPages - 2)
    startPage = Math.max(1, totalPages - maxButtons + 1);

  if (startPage > 1) {
    createPageButton(1, container);
    if (startPage > 2) container.appendChild(document.createTextNode("..."));
  }

  for (let i = startPage; i <= endPage; i++) {
    createPageButton(i, container);
  }

  if (endPage < totalPages) {
    if (endPage < totalPages - 1) container.appendChild(document.createTextNode("..."));
    createPageButton(totalPages, container);
  }
}



function createPageButton(i, container) {
  const btn = document.createElement("button");
  btn.textContent = i;
  btn.classList.add("page-btn");
  if (i === currentPage) {
    btn.style.background = "#667eea";
    btn.style.color = "white";
  }
  btn.addEventListener("click", () => loadDeletedExpenses(i)); // fetch correct page
  container.appendChild(btn);
}

document.getElementById("prevPage").addEventListener("click", () => {
  if (currentPage > 1) loadDeletedExpenses(currentPage - 1);
});

document.getElementById("nextPage").addEventListener("click", () => {
  if (currentPage < totalPages) loadDeletedExpenses(currentPage + 1);
});
