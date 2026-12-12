const API_BASE = window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";

const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "{}");

if (!token || !user) {
    window.location.href = "login.html";
}

function showToast(message, type = "success") {
  console.trace("TOAST CALLED:", message, type);
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.className = `toast ${type}`;
  toast.classList.add("show");

  setTimeout(() => toast.classList.remove("show"), 2800);
}

async function api(endpoint, options = {}) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        ...options,
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.error || "Request failed");
    }
    return await data;
}

// ============================
// MODAL (Edit/Delete)
// ============================
const modal = document.getElementById("categoryModal");
const modalTitle = document.getElementById("modalTitle");
const modalDesc = document.getElementById("modalDesc");
const modalForm = document.getElementById("modalForm");
const modalDelete = document.getElementById("modalDelete");

const modalName = document.getElementById("modalCategoryName");
const modalColor = document.getElementById("modalCategoryColor");

const modalCancelBtn = document.getElementById("modalCancelBtn");
const modalConfirmBtn = document.getElementById("modalConfirmBtn");

let modalMode = null; // "edit" | "delete"
let modalCategoryId = null;
let modalOldColor = "#667eea";

function openModal() {
  modal.classList.add("show");
  // focus first field for edit
  if (modalMode === "edit") setTimeout(() => modalName?.focus(), 50);
}

function closeModal() {
  modal.classList.remove("show");
  modalMode = null;
  modalCategoryId = null;
}

modalCancelBtn?.addEventListener("click", closeModal);

// click outside to close
modal?.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

// ESC to close
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal?.classList.contains("show")) closeModal();
});

let allCategories = [];
let categoryPage = 1;
const CATEGORIES_PER_PAGE = 3;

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

function loadCategories() {
    const errEl = document.getElementById("categoryError");
    if (errEl) errEl.textContent = "";

    api("/category/")
        .then((categories) => {
            allCategories = categories;
            categoryPage = Math.min(categoryPage, Math.ceil(categories.length / CATEGORIES_PER_PAGE) || 1);
            renderCategoryPage();
        })
        .catch((err) => {
            console.error("Error loading categories:", err);
            if (errEl) errEl.textContent = err.message;
        });
}

function renderCategoryPage() {
    const list = document.getElementById("categoryList");
    list.innerHTML = "";

    const pg = paginate(allCategories, categoryPage, CATEGORIES_PER_PAGE);
    categoryPage = pg.page;

    pg.items.forEach((c) => {
        const card = document.createElement("div");
        card.className = "category-card";
        card.style.borderLeftColor = c.colorHex || "#e2e8f0";

        card.innerHTML = `
            <div class="category-info">
                <div class="color-preview" style="background:${c.colorHex}"></div>
                <h3>${c.name}</h3>
            </div>

            <div class="category-actions">
                <button class="edit-btn" onclick="editCategory(${c.id}, '${c.name.replace(/'/g, "\\'")}', '${c.colorHex || "#667eea"}')">Edit</button>
                <button class="delete-btn" onclick="deleteCategory(${c.id})">Delete</button>
            </div>
        `;
        list.appendChild(card);
    });

    renderCategoryPagination(pg);
}

function renderCategoryPagination(pg) {
  const bar = document.getElementById("categoryPagination");
  bar.innerHTML = "";

  if (pg.totalPages <= 1) return;

  const prev = document.createElement("button");
  prev.textContent = "Prev";
  prev.className = "page-btn";
  prev.disabled = pg.page === 1;
  prev.onclick = () => {
    categoryPage = Math.max(1, categoryPage - 1);
    renderCategoryPage();
  };

  const label = document.createElement("span");
  label.className = "page-info";
  label.textContent = `Page ${pg.page} of ${pg.totalPages}`;

  const next = document.createElement("button");
  next.textContent = "Next";
  next.className = "page-btn primary";
  next.disabled = pg.page === pg.totalPages;
  next.onclick = () => {
    categoryPage = Math.min(pg.totalPages, categoryPage + 1);
    renderCategoryPage();
  };

  bar.appendChild(prev);
  bar.appendChild(label);
  bar.appendChild(next);
}

// Add category
function addCategory() {
  const name = document.getElementById("categoryName").value.trim();
  const color = document.getElementById("categoryColor").value;
  const errEl = document.getElementById("categoryError");

  if (errEl) errEl.textContent = "";

  if (!name) {
    if (errEl) errEl.textContent = "Category name required.";
    showToast("Category name required", "error");
    return;
  }

  api("/category/", {
    method: "POST",
    body: JSON.stringify({ name, colorHex: color }),
  })
    .then(() => {
      document.getElementById("categoryName").value = "";
      showToast("Category added ✅", "success");
      loadCategories();
    })
    .catch((err) => {
      if (errEl) errEl.textContent = err.message;
      showToast(err.message || "Failed to add category", "error");
    });
}

// Edit category
function editCategory(id, oldName, oldColor) {
  modalMode = "edit";
  modalCategoryId = id;
  modalOldColor = oldColor || "#667eea";

  modalTitle.textContent = "Edit Category";
  modalDesc.textContent = "Update the category details below.";
  modalForm.style.display = "block";
  modalDelete.style.display = "none";

  modalName.value = oldName || "";
  modalColor.value = oldColor || "#667eea";

  modalConfirmBtn.textContent = "Save";
  modalConfirmBtn.className = "btn primary";

  openModal();
}

// Delete category
function deleteCategory(id) {
  modalMode = "delete";
  modalCategoryId = id;

  modalTitle.textContent = "Delete Category";
  modalDesc.textContent = "Are you sure you want to delete this category?";
  modalForm.style.display = "none";
  modalDelete.style.display = "block";

  modalConfirmBtn.textContent = "Delete";
  modalConfirmBtn.className = "btn danger";

  openModal();
}

modalConfirmBtn?.addEventListener("click", async () => {
  if (!modalCategoryId) return;

  if (modalMode === "edit") {
    const newName = modalName.value.trim();
    const newColor = modalColor.value;

    if (!newName) {
      showToast("Category name cannot be empty", "error");
      modalName.focus();
      return;
    }

    try {
      await api(`/category/${modalCategoryId}`, {
        method: "PUT",
        body: JSON.stringify({ name: newName, colorHex: newColor || modalOldColor }),
      });

      closeModal();
      showToast("Category updated ✅", "success");
      loadCategories();
    } catch (err) {
      showToast(err.message || "Failed to update category", "error");
    }
  }

  if (modalMode === "delete") {
    try {
      await api(`/category/${modalCategoryId}`, { method: "DELETE" });

      closeModal();
      showToast("Category deleted ✅", "success");
      loadCategories();
    } catch (err) {
      showToast(err.message || "Failed to delete category", "error");
    }
  }
});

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

// Init
document.addEventListener("DOMContentLoaded", loadCategories);
