document.addEventListener('DOMContentLoaded', function () {
    // Profile Elements
    const profilePicture = document.getElementById('profilePicture');
    const changePictureBtn = document.getElementById('changePictureBtn');
    const profilePictureInput = document.getElementById('profilePictureInput');
    const avatarSelector = document.getElementById('avatarSelector');
    const avatarOptions = document.querySelectorAll('.avatar-option');
    const uploadCustomBtn = document.getElementById('uploadCustomBtn');
    const deletePictureBtn = document.getElementById('deletePictureBtn');

    const profileForm = document.getElementById('profileForm');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const createdAtText = document.getElementById('createdAt');

    const passwordForm = document.getElementById('passwordForm');
    const currentPasswordInput = document.getElementById('currentPassword');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');

    const deleteAccountBtn = document.getElementById('deleteAccountBtn');
    const confirmModal = document.getElementById('confirmModal');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');

    const themeToggle = document.getElementById('themeToggle');
    const toast = document.getElementById('toast');

    // Health Score Elements
    const refreshScoreBtn = document.getElementById('refreshScoreBtn');
    const healthScoreLoading = document.getElementById('healthScoreLoading');
    const healthScoreDisplay = document.getElementById('healthScoreDisplay');
    const healthScoreError = document.getElementById('healthScoreError');

    // Chatbot Elements
    const chatbotToggle = document.getElementById('chatbotToggle');
    const chatbotContainer = document.getElementById('chatbotContainer');
    const chatbotClose = document.getElementById('chatbotClose');
    const chatbotMessages = document.getElementById('chatbotMessages');
    const chatbotInput = document.getElementById('chatbotInput');
    const chatbotSend = document.getElementById('chatbotSend');
    const quickActionBtns = document.querySelectorAll('.quick-action-btn');

    const API_BASE = window.location.hostname === "localhost"
        ? "http://localhost:3000"
        : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";

    
    // Get token + user
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    console.log('Token exists:', !!token);
    console.log('User exists:', !!user.id);
    console.log('Test mode:', window.testMode);

    // CRITICAL FIX: Enhanced auth check with better test mode support
    if (!window.testMode) {
        // Redirect if not logged in (only in production)
        if (!token || !user || !user.id) {
            alert('Please log in to access this page');
            // Use setTimeout to allow test setup to complete
            setTimeout(() => {
                window.location.href = "/login.html";
            }, 100);
            return;
        }
    } else {
        // In test mode, verify we have test data
        console.log('Running in test mode with user:', user);
    }

    // Store financial context for chatbot
    let financialContext = null;

    // Fetch helper with improved error handling
    async function api(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                    ...(options.headers || {})
                }
            });

            if (response.status === 401 || response.status === 403) {
                // Skip redirect in test mode
                if (!window.testMode) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    alert('Session expired. Please log in again.');
                    setTimeout(() => {
                        window.location.href = '/login.html';
                    }, 100);
                }
                throw new Error('Unauthorized');
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || data.message || `HTTP ${response.status}`);
            }

            return data;
        } catch (error) {
            console.error(`API Error [${endpoint}]:`, error);
            throw error;
        }
    }

    // ============================================
    // HEALTH SCORE FUNCTIONS
    // ============================================

    async function loadHealthScore() {
        try {
            if (healthScoreLoading) healthScoreLoading.style.display = 'block';
            if (healthScoreDisplay) healthScoreDisplay.style.display = 'none';
            if (healthScoreError) healthScoreError.style.display = 'none';

            // Call backend endpoint
            const response = await api('/api/health-score');
            console.log('Health score response:', response);

            // Store context for chatbot
            financialContext = response.context || null;

            if (healthScoreLoading) healthScoreLoading.style.display = 'none';
            if (healthScoreDisplay) healthScoreDisplay.style.display = 'block';

            updateHealthScoreUI(response);

            return response;

        } catch (err) {
            console.error('Error loading health score:', err);
            
            if (healthScoreLoading) healthScoreLoading.style.display = 'none';
            
            if (healthScoreError) {
                healthScoreError.style.display = 'block';
                const errorMessage = healthScoreError.querySelector('p') || healthScoreError;
                errorMessage.textContent = `Failed to load health score: ${err.message}`;
            }
            
            showFallbackHealthScore();
        }
    }

    function updateHealthScoreUI(scoreData) {
        updateOverallScore(scoreData.overallScore);
        updateMetric('budgetAdherence', scoreData.breakdown.budgetAdherence, 40);
        updateMetric('savingsRate', scoreData.breakdown.savingsRate, 30);
        updateMetric('consistency', scoreData.breakdown.consistencyScore || scoreData.breakdown.consistency, 20);
        updateMetric('categoryBalance', scoreData.breakdown.categoryBalance, 10);
        updateInsights(scoreData.insights);
    }

    function showFallbackHealthScore() {
        if (healthScoreDisplay) {
            healthScoreDisplay.style.display = 'block';
        }

        updateOverallScore(0);
        updateMetric('budgetAdherence', 0, 40);
        updateMetric('savingsRate', 0, 30);
        updateMetric('consistency', 0, 20);
        updateMetric('categoryBalance', 0, 10);

        const insightsList = document.getElementById('insightsList');
        if (insightsList) {
            insightsList.innerHTML = '<p style="color: var(--text-secondary);">Start tracking your expenses to see your financial health score!</p>';
        }
    }

    function updateOverallScore(score) {
        const scoreElement = document.getElementById('overallScore');
        const progressCircle = document.getElementById('scoreProgress');

        if (!scoreElement || !progressCircle) return;

        const validScore = Math.max(0, Math.min(100, Number(score) || 0));

        animateValue(scoreElement, 0, validScore, 1000);

        const offset = 283 - (validScore / 100) * 283;
        progressCircle.style.strokeDashoffset = offset;

        progressCircle.classList.remove('score-excellent', 'score-good', 'score-fair', 'score-poor');
        if (validScore >= 80) {
            progressCircle.classList.add('score-excellent');
        } else if (validScore >= 60) {
            progressCircle.classList.add('score-good');
        } else if (validScore >= 40) {
            progressCircle.classList.add('score-fair');
        } else {
            progressCircle.classList.add('score-poor');
        }
    }

    function updateMetric(metricName, value, maxValue) {
        const bar = document.getElementById(`${metricName}Bar`);
        const scoreText = document.getElementById(`${metricName}Score`);

        if (!bar || !scoreText) {
            console.warn(`Metric elements not found for: ${metricName}`);
            return;
        }

        const validValue = Math.max(0, Math.min(maxValue, Number(value) || 0));
        const percentage = (validValue / maxValue) * 100;

        setTimeout(() => {
            bar.style.width = `${percentage}%`;
        }, 100);

        scoreText.textContent = `${Math.round(validValue)}/${maxValue}`;

        if (percentage >= 80) {
            bar.style.background = '#22c55e';
        } else if (percentage >= 60) {
            bar.style.background = '#3b82f6';
        } else if (percentage >= 40) {
            bar.style.background = '#f59e0b';
        } else {
            bar.style.background = '#ef4444';
        }
    }

    function updateInsights(insights) {
        const insightsList = document.getElementById('insightsList');
        if (!insightsList) return;

        insightsList.innerHTML = '';

        if (!insights || !Array.isArray(insights) || insights.length === 0) {
            insightsList.innerHTML = '<p style="color: var(--text-secondary);">No insights available yet. Keep tracking your expenses!</p>';
            return;
        }

        insights.forEach(insight => {
            if (!insight || !insight.message) return;
            
            const insightDiv = document.createElement('div');
            insightDiv.className = `insight-item ${insight.type || 'info'}`;
            
            const icon = insight.type === 'success' ? '✅' : 
                        insight.type === 'warning' ? '⚠️' : 'ℹ️';
            
            insightDiv.innerHTML = `<p><strong>${icon}</strong> ${insight.message}</p>`;
            insightsList.appendChild(insightDiv);
        });
    }

    function animateValue(element, start, end, duration) {
        if (!element) return;
        
        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            element.textContent = Math.round(current);
        }, 16);
    }

    async function refreshHealthScore() {
        if (!refreshScoreBtn) return;
        
        refreshScoreBtn.disabled = true;
        const originalText = refreshScoreBtn.textContent;
        refreshScoreBtn.textContent = '⏳';
        
        try {
            await loadHealthScore();
            showToast('Health score refreshed!', 'success');
        } catch (err) {
            showToast('Failed to refresh health score', 'error');
        } finally {
            setTimeout(() => {
                refreshScoreBtn.disabled = false;
                refreshScoreBtn.textContent = originalText || '🔄';
            }, 500);
        }
    }

    // ============================================
    // CHATBOT FUNCTIONS - RULE-BASED
    // ============================================

    function toggleChatbot() {
        const isVisible = chatbotContainer.classList.contains('visible');
        if (isVisible) {
            chatbotContainer.classList.remove('visible');
        } else {
            chatbotContainer.classList.add('visible');
            // Add welcome message if chat is empty
            if (chatbotMessages.children.length === 0) {
                addChatMessage('bot', '👋 Hi! I\'m your financial advisor. I can help with budgeting, saving, debt management, and investing. Click a topic below or ask me anything!');
            }
        }
    }

    function addChatMessage(sender, message, isLoading = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${sender}-message${isLoading ? ' loading' : ''}`;
        
        if (isLoading) {
            messageDiv.innerHTML = `
                <div class="typing-indicator">
                    <span></span><span></span><span></span>
                </div>
            `;
        } else {
            messageDiv.textContent = message;
        }
        
        chatbotMessages.appendChild(messageDiv);
        chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
        
        return messageDiv;
    }

    async function sendChatMessage(messageText = null) {
        const message = messageText || chatbotInput.value.trim();
        if (!message) return;

        // Add user message
        addChatMessage('user', message);
        if (!messageText) {
            chatbotInput.value = '';
        }

        // Show loading indicator
        const loadingMsg = addChatMessage('bot', '', true);

        try {
            // Call chatbot API endpoint (rule-based backend)
            const response = await api('/api/chatbot', {
                method: 'POST',
                body: JSON.stringify({ 
                    message,
                    context: financialContext 
                })
            });

            // Remove loading indicator
            loadingMsg.remove();

            // Add bot response
            addChatMessage('bot', response.reply);

        } catch (err) {
            loadingMsg.remove();
            addChatMessage('bot', '❌ Sorry, I encountered an error. Please try again.');
            console.error('Chatbot error:', err);
        }
    }

    // ============================================
    // PROFILE FUNCTIONS
    // ============================================

async function loadProfile() {
        try {
            const profile = await api('/profile');
            console.log('Profile loaded:', profile);
            
            usernameInput.value = profile.username || profile.name || '';
            emailInput.value = profile.email || '';
            createdAtText.textContent = profile.created_at || profile.createdAt
                ? new Date(profile.created_at || profile.createdAt).toLocaleDateString() 
                : 'N/A';

            if (profile.profile_picture_url) {
                profilePicture.src = profile.profile_picture_url;
                
                // SYNC CHECK: Update storage if the server has a newer URL than our local memory
                const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
                if (currentUser.profile_picture_url !== profile.profile_picture_url) {
                    currentUser.profile_picture_url = profile.profile_picture_url;
                    localStorage.setItem("user", JSON.stringify(currentUser));
                }
            }
        } catch (err) {
            console.error('Error loading profile:', err);
            showToast('Failed to load profile', 'error');
        }
    }

    async function loadTheme() {
        try {
            const prefs = await api('/profile/preferences');
            console.log('Preferences loaded:', prefs);
            applyTheme(prefs.theme || 'light');
        } catch (err) {
            console.error('Error loading theme:', err);
            applyTheme('light');
        }
    }

    async function updateProfile() {
        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        
        if (username.length < 2) {
            showToast('Username too short', 'error');
            return;
        }
        if (!email.includes('@')) {
            showToast('Invalid email', 'error');
            return;
        }

        try { 
            const data = await api('/profile', {
                method: 'PUT',
                body: JSON.stringify({ username, email })
            });
            showToast(data.message || 'Profile updated', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update profile', 'error');
        }
    }

    async function updatePassword() {
        const currentPassword = currentPasswordInput.value;
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (newPassword.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }
        if (newPassword !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }

        try {
            const data = await api('/profile/password', {
                method: 'PUT',
                body: JSON.stringify({ currentPassword, newPassword })
            });
            showToast(data.message || 'Password updated', 'success');
            passwordForm.reset();
        } catch (err) {
            showToast(err.message || 'Failed to update password', 'error');
        }
    }

    async function uploadProfilePicture(file) {
        const formData = new FormData();
        formData.append('profilePicture', file);

        try {
            const res = await fetch(`${API_BASE}/profile/picture`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}` 
                },
                body: formData
            });

            // Auth handling...
            if (res.status === 401 || res.status === 403) {
                if (!window.testMode) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = '/login.html';
                }
                return;
            }

            const data = await res.json();
            
            if (res.ok && data.profile_picture_url) {
                // 1. Update the UI
                profilePicture.src = data.profile_picture_url;
                
                // 2. PERSISTENCE FIX: Update LocalStorage so other pages see the change
                const updatedUser = JSON.parse(localStorage.getItem("user") || "{}");
                updatedUser.profile_picture_url = data.profile_picture_url;
                localStorage.setItem("user", JSON.stringify(updatedUser));

                avatarSelector.style.display = 'none';
                showToast(data.message || 'Picture uploaded', 'success');
            } else {
                showToast(data.error || 'Upload failed', 'error');
            }
        } catch (err) {
            console.error('Upload error:', err);
            showToast('Failed to upload picture', 'error');
        }
    }
    async function selectAvatar(avatarUrl) {
        try {
            const data = await api('/profile/picture', {
                method: 'PUT',
                body: JSON.stringify({ avatarUrl })
            });
            
            if (data.profile_picture_url) {
                // 1. Update the UI
                profilePicture.src = data.profile_picture_url;

                // 2. PERSISTENCE FIX: Update LocalStorage
                const updatedUser = JSON.parse(localStorage.getItem("user") || "{}");
                updatedUser.profile_picture_url = data.profile_picture_url;
                localStorage.setItem("user", JSON.stringify(updatedUser));
            }
            avatarSelector.style.display = 'none';
            showToast(data.message || 'Avatar updated', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update avatar', 'error');
        }
    }
async function deleteProfilePicture() {
        try {
            const data = await api('/profile/picture', { method: 'DELETE' });
            const defaultPath = '/images/default-avatar.png';
            
            // 1. Update UI
            profilePicture.src = defaultPath;

            // 2. PERSISTENCE FIX: Update LocalStorage to default
            const updatedUser = JSON.parse(localStorage.getItem("user") || "{}");
            updatedUser.profile_picture_url = defaultPath;
            localStorage.setItem("user", JSON.stringify(updatedUser));

            avatarSelector.style.display = 'none';
            showToast(data.message || 'Picture removed', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to delete picture', 'error');
        }
    }

    async function deleteAccount() {
        try {
            const data = await api('/profile', { method: 'DELETE' });
            showToast(data.message || 'Account deleted', 'success');
            
            if (!window.testMode) {
                setTimeout(() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = '/login.html';
                }, 2000);
            }
        } catch (err) {
            showToast(err.message || 'Failed to delete account', 'error');
        }
    }

    async function toggleTheme() {
        const currentTheme = document.documentElement.dataset.theme || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        try {
            const data = await api('/profile/preferences', {
                method: 'PUT',
                body: JSON.stringify({ theme: newTheme })
            });
            
            if (data.theme) {
                applyTheme(data.theme);
                showToast('Theme updated', 'success');
            }
        } catch (err) {
            console.error('Theme toggle error:', err);
            applyTheme(newTheme);
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const themeIcon = themeToggle?.querySelector('.theme-icon');
        if (themeIcon) {
            themeIcon.textContent = theme === 'light' ? '🌙' : '☀️';
        } else if (themeToggle) {
            themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
        }
    }

    function showToast(message, type = 'success') {
        if (!toast) return;
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ============================================
    // EVENT LISTENERS
    // ============================================

    changePictureBtn?.addEventListener('click', () => {
        const isVisible = avatarSelector.style.display !== 'none';
        avatarSelector.style.display = isVisible ? 'none' : 'block';
    });

    uploadCustomBtn?.addEventListener('click', () => {
        profilePictureInput.click();
    });

    profilePictureInput?.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            showToast('File size must be less than 2MB', 'error');
            return;
        }
        
        if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
            showToast('Only JPEG and PNG files are allowed', 'error');
            return;
        }

        uploadProfilePicture(file);
    });

    avatarOptions.forEach(avatar => {
        avatar.addEventListener('click', () => {
            selectAvatar(avatar.dataset.avatar);
        });
    });

    deletePictureBtn?.addEventListener('click', () => {
        if (confirm('Are you sure you want to remove your profile picture?')) {
            deleteProfilePicture();
        }
    });

    profileForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        updateProfile();
    });

    passwordForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        updatePassword();
    });

    deleteAccountBtn?.addEventListener('click', () => {
        confirmModal.classList.add('show');
    });

    confirmDeleteBtn?.addEventListener('click', () => {
        deleteAccount();
        confirmModal.classList.remove('show');
    });

    cancelDeleteBtn?.addEventListener('click', () => {
        confirmModal.classList.remove('show');
    });

    themeToggle?.addEventListener('click', toggleTheme);
    refreshScoreBtn?.addEventListener('click', refreshHealthScore);

    // Chatbot event listeners
    chatbotToggle?.addEventListener('click', toggleChatbot);
    chatbotClose?.addEventListener('click', toggleChatbot);
    chatbotSend?.addEventListener('click', () => sendChatMessage());
    
    chatbotInput?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendChatMessage();
        }
    });

    // Quick action button listeners
    quickActionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const message = btn.getAttribute('data-message');
            if (message) {
                sendChatMessage(message);
            }
        });
    });

    // ============================================
    // INITIAL LOAD
    // ============================================
    
    loadProfile();
    loadTheme();
    loadHealthScore();
});

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login.html";
}
