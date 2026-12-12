
// ==================== loadUserProfile ====================
async function loadUserProfile(options = {}) {
    // options: 
    // { nameElId, welcomeElId, avatarElId, profileEndpoint }
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
        window.location.href = 'login.html';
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
            const endpoint = options.profileEndpoint || '/profile';
            const res = await fetch(endpoint, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            let profile = {};
            if (res.ok) profile = await res.json();

            if (avatarEl) {
                if (profile.profile_picture_url) {
                    avatarEl.style.backgroundImage = `url('${profile.profile_picture_url}')`;
                    avatarEl.style.backgroundSize = 'cover';
                    avatarEl.style.backgroundPosition = 'center';
                    avatarEl.textContent = '';
                } else {
                    // Fallback to initials
                    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                    avatarEl.textContent = initials;
                    avatarEl.style.backgroundImage = '';
                }
            }
        } catch (err) {
            console.error('Failed to load profile:', err);
            if (avatarEl) {
                const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                avatarEl.textContent = initials;
                avatarEl.style.backgroundImage = '';
            }
        }
    }

    return user;
}
document.addEventListener('DOMContentLoaded', () => {
    loadUserProfile({
        nameElId: 'userName',        // element to show the name
        welcomeElId: 'welcomeMessage', // element to show welcome message
        avatarElId: 'userAvatar',    // element for avatar
        profileEndpoint: '/profile'  // optional, default: '/profile'
    });
});




function logout() {
  if (confirm("Are you sure you want to logout?")) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "login.html";
  }
}


// Get expense ID from URL
const urlParams = new URLSearchParams(window.location.search);
const expenseId = urlParams.get('id');

const editCategory = document.getElementById('editCategory');
const editAmount = document.getElementById('editAmount');
const editDate = document.getElementById('editDate');
const editDescription = document.getElementById('editDescription');
const editForm = document.getElementById('editForm');

if (!expenseId) {
  alert('No expense ID provided');
}

// Load categories and populate dropdown
async function loadCategories(selectedCategoryId = null) {
  try {
    const res = await fetch('/category', { // correct API route
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) throw new Error('Failed to load categories');
    const categories = await res.json();

    // Clear existing options
    editCategory.innerHTML = '';

    categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat.id;
      option.textContent = cat.name;
      if (selectedCategoryId && selectedCategoryId === cat.id) {
        option.selected = true;
      }
      editCategory.appendChild(option);
    });
  } catch (err) {
    console.error(err);
    alert('Failed to load categories');
  }
}

// Load expense and populate form
async function loadExpense() {
  try {
    const res = await fetch(`/expense/${expenseId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) throw new Error('Failed to load expense');
    const expense = await res.json();

    // Load categories and select the expense's category
    await loadCategories(expense.categoryId);

    // Fill the rest of the form
    editAmount.value = expense.amount;
    editDate.value = new Date(expense.date).toISOString().slice(0,16);
    editDescription.value = expense.description || '';
  } catch (err) {
    console.error(err);
    alert('Could not load expense data');
  }
}

// Handle form submit
editForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const updatedData = {
    categoryId: Number(editCategory.value),
    amount: parseFloat(editAmount.value),
    date: editDate.value,
    description: editDescription.value,
  };

  try {
    const res = await fetch(`/expense/${expenseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(updatedData)
    });

    if (!res.ok) throw new Error('Failed to update expense');

    alert('Expense updated successfully');
    window.location.href = 'history.html';
  } catch (err) {
    console.error(err);
    alert('Failed to update expense');
  }
});

// Call on page load
loadExpense();