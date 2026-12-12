const API_BASE = window.location.hostname === "localhost"
    ? "http://localhost:3000"
    : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";
    
// Get token and user
const token = localStorage.getItem("token");
const user = JSON.parse(localStorage.getItem("user") || "{}");

// Redirect if not logged in
if (!token || !user) {
    window.location.href = "login.html";
}

// Simple fetch wrapper
function api(endpoint, options = {}) {
    return fetch(`${API_BASE}${endpoint}`, {
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        ...options,
    }).then(res => res.json());
}

// Apply theme
function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
}

// Toggle theme
async function toggleTheme() {
    const currentTheme = document.documentElement.dataset.theme || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    try {
        const data = await api('/profile/preferences', {
            method: 'PUT',
            body: JSON.stringify({ theme: newTheme })
        });
        applyTheme(data.theme || newTheme);
    } catch (err) {
        console.error('Theme toggle error:', err);
        applyTheme(newTheme);
    }
}

// Load categories for dropdown
function loadCategories() {
    const dropdown = document.getElementById("expenseCategory");
    dropdown.innerHTML = `<option value="">Select category</option>`; // reset

    api("/category/")
        .then(categories => {
            categories.forEach(c => {
                const opt = document.createElement("option");
                opt.value = c.id;
                opt.textContent = c.name;
                dropdown.appendChild(opt);
            });
        })
        .catch(err => console.error("Error loading categories:", err));
}

// Create new expense
function createExpense() {
    const categoryId = parseInt(document.getElementById("expenseCategory").value);
    const amount = parseFloat(document.getElementById("expenseAmount").value);
    const description = document.getElementById("expenseDescription").value.trim();
    const date = document.getElementById("expenseDate").value;

    if (!categoryId || !amount || !date) {
        alert("Please fill all required fields.");
        return;
    }

    api("/expense/", {
        method: "POST",
        body: JSON.stringify({ categoryId, amount, description, date })
    }).then(() => {
        alert("Expense added successfully!");
        window.location.href = "history.html";
    });
}

// Logout
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "login.html";
    }
}

// Auth + avatar
function checkAuth() {
    if (!token || !user) window.location.href = "login.html";

    const userData = user;
    document.getElementById('userName').textContent = userData.name;

    const initials = userData.name.split(" ").map(n => n[0]).join("").toUpperCase();
    const avatarEl = document.getElementById('userAvatar');
    avatarEl.textContent = initials;
}

// Initialize after DOM is ready
document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
    loadCategories();

    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
});
