document.addEventListener('DOMContentLoaded', async function() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const API_BASE = window.location.hostname === "localhost"
        ? "http://localhost:3000"
        : "https://ay2526s2-project-class-2b04-group-orange-8o7m.onrender.com";

    if (!token || !user.id) {
        window.location.href = '/login.html';
        return;
    }

    // Initialize user info in navbar
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    
    if (userNameEl) userNameEl.textContent = user.username || user.name || 'User';
    
    if (userAvatarEl) {
        if (user.profile_picture_url) {
            userAvatarEl.style.backgroundImage = `url('${user.profile_picture_url}')`;
            userAvatarEl.style.backgroundSize = 'cover';
            userAvatarEl.textContent = '';
        } else {
            const initials = (user.username || user.name || 'U').charAt(0).toUpperCase();
            userAvatarEl.textContent = initials;
        }
    }

    // API Helper
    async function api(endpoint, options = {}) {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || error.message || 'Request failed');
        }

        return response.json();
    }

    // Show toast notification
    function showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        if (!toast) return;
        
        toast.textContent = message;
        toast.className = `toast ${type}`;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // Tab switching
    const tabs = document.querySelectorAll('.tab');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            tabContents.forEach(content => {
                content.classList.remove('active');
            });
            
            const activeContent = document.getElementById(`${tabName}Tab`);
            if (activeContent) {
                activeContent.classList.add('active');
            }
        });
    });

    // Filter badges
    const filterBtns = document.querySelectorAll('.filter-btn');
    let currentFilter = 'all';

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            filterBadges(currentFilter);
        });
    });

    function filterBadges(filter) {
        const badgeCards = document.querySelectorAll('.badge-card');
        
        badgeCards.forEach(card => {
            const isEarned = card.classList.contains('earned');
            const isLocked = card.classList.contains('locked');
            
            let show = false;
            
            if (filter === 'all') {
                show = true;
            } else if (filter === 'earned' && isEarned) {
                show = true;
            } else if (filter === 'locked' && isLocked) {
                show = true;
            }
            
            card.style.display = show ? 'block' : 'none';
        });
    }

    // Load Gamification Profile
    async function loadGamificationProfile() {
        try {
            const data = await api('/gamification/profile');
            
            // Update header stats
            document.getElementById('userLevel').textContent = data.level;
            document.getElementById('totalPoints').textContent = data.totalPoints;
            document.getElementById('currentStreak').textContent = data.currentStreak;
            
            // Update level progress
            const progressBar = document.getElementById('levelProgressBar');
            const progressText = document.getElementById('levelProgressText');
            
            if (progressBar && data.levelProgress) {
                progressBar.style.width = `${data.levelProgress.progress}%`;
            }
            
            if (progressText && data.levelProgress) {
                progressText.textContent = `${data.totalPoints - data.levelProgress.current} / 100 XP`;
            }
            
            // Update badge stats
            if (data.badges) {
                document.getElementById('earnedBadgesCount').textContent = data.badges.earned.length;
                document.getElementById('totalBadgesCount').textContent = data.badges.total;
                document.getElementById('badgeCompletion').textContent = `${data.badges.completion}% complete`;
            }
            
        } catch (error) {
            console.error('Error loading gamification profile:', error);
            showToast('Failed to load profile data', 'error');
        }
    }

    // Load All Badges
    async function loadBadges() {
        try {
            const badges = await api('/gamification/badges');
            
            // Group badges by category
            const badgesByCategory = {
                streak: [],
                savings: [],
                budget: [],
                milestone: [],
                special: []
            };
            
            badges.forEach(badge => {
                if (badgesByCategory[badge.category]) {
                    badgesByCategory[badge.category].push(badge);
                }
            });
            
            // Render badges in each category
            Object.keys(badgesByCategory).forEach(category => {
                const grid = document.querySelector(`.badges-grid[data-category="${category}"]`);
                if (!grid) return;
                
                grid.innerHTML = '';
                
                badgesByCategory[category].forEach(badge => {
                    const badgeCard = createBadgeCard(badge);
                    grid.appendChild(badgeCard);
                });
            });
            
        } catch (error) {
            console.error('Error loading badges:', error);
            showToast('Failed to load badges', 'error');
        }
    }

    function createBadgeCard(badge) {
        const card = document.createElement('div');
        card.className = `badge-card ${badge.isEarned ? 'earned' : 'locked'}`;
        
        const earnedDate = badge.earnedAt 
            ? new Date(badge.earnedAt).toLocaleDateString() 
            : '';
        
        card.innerHTML = `
            <div class="badge-points">+${badge.pointValue}</div>
            <div class="badge-icon">${badge.icon}</div>
            <div class="badge-name">${badge.name}</div>
            <div class="badge-description">${badge.description}</div>
            <div class="badge-tier-tag tier-${badge.tier}">${badge.tier}</div>
            ${badge.isEarned ? `<div class="badge-earned-date">Earned ${earnedDate}</div>` : ''}
        `;
        
        card.addEventListener('click', () => showBadgeDetail(badge));
        
        return card;
    }

    // Badge Detail Modal
    const badgeModal = document.getElementById('badgeModal');
    const closeBadgeModal = document.getElementById('closeBadgeModal');
    
    if (closeBadgeModal) {
        closeBadgeModal.addEventListener('click', () => {
            badgeModal.classList.remove('show');
        });
    }
    
    if (badgeModal) {
        badgeModal.addEventListener('click', (e) => {
            if (e.target === badgeModal) {
                badgeModal.classList.remove('show');
            }
        });
    }

    function showBadgeDetail(badge) {
        document.getElementById('modalBadgeIcon').textContent = badge.icon;
        document.getElementById('modalBadgeName').textContent = badge.name;
        document.getElementById('modalBadgeTier').textContent = badge.tier;
        document.getElementById('modalBadgeTier').className = `badge-tier tier-${badge.tier}`;
        document.getElementById('modalBadgeDescription').textContent = badge.description;
        document.getElementById('modalBadgePoints').textContent = badge.pointValue;
        document.getElementById('modalBadgeRarity').textContent = badge.rarity;
        
        const statusEl = document.getElementById('modalBadgeStatus');
        if (badge.isEarned) {
            const earnedDate = new Date(badge.earnedAt).toLocaleDateString();
            statusEl.className = 'badge-status earned';
            statusEl.textContent = `✅ Earned on ${earnedDate}`;
        } else {
            statusEl.className = 'badge-status locked';
            
            // Show unlock criteria
            if (badge.criteria) {
                const criteria = badge.criteria;
                let criteriaText = '🔒 ';
                
                switch(criteria.type) {
                    case 'streak':
                        criteriaText += `Track expenses for ${criteria.value} days in a row`;
                        break;
                    case 'expense_count':
                        criteriaText += `Log ${criteria.value} expenses`;
                        break;
                    case 'category_count':
                        criteriaText += `Create ${criteria.value} categories`;
                        break;
                    case 'budget_count':
                        criteriaText += `Set budgets for ${criteria.value} categories`;
                        break;
                    case 'savings_rate':
                        criteriaText += `Maintain ${criteria.value}% savings rate`;
                        break;
                    case 'budget_adherence_days':
                        criteriaText += `Stay within budget for ${criteria.value} days`;
                        break;
                    default:
                        criteriaText += 'Complete the challenge to unlock';
                }
                
                statusEl.textContent = criteriaText;
            } else {
                statusEl.textContent = '🔒 Complete the challenge to unlock';
            }
        }
        
        badgeModal.classList.add('show');
    }

    // Load Achievements
    async function loadAchievements() {
        try {
            const achievements = await api('/gamification/achievements');
            const list = document.getElementById('achievementsList');
            
            if (!list) return;
            
            list.innerHTML = '';
            
            if (achievements.length === 0) {
                list.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">No achievements available yet.</p>';
                return;
            }
            
            achievements.forEach(achievement => {
                const card = createAchievementCard(achievement);
                list.appendChild(card);
            });
            
        } catch (error) {
            console.error('Error loading achievements:', error);
            showToast('Failed to load achievements', 'error');
        }
    }

    function createAchievementCard(achievement) {
        const card = document.createElement('div');
        card.className = `achievement-card ${achievement.isCompleted ? 'completed' : ''}`;
        
        const progressPercent = Math.min(100, achievement.progressPercentage || 0);
        
        card.innerHTML = `
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-content">
                <div class="achievement-header">
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-points">+${achievement.pointReward} pts</div>
                </div>
                <div class="achievement-description">${achievement.description}</div>
                <div class="achievement-progress">
                    <div class="achievement-progress-bar">
                        <div class="achievement-progress-fill" style="width: ${progressPercent}%"></div>
                    </div>
                    <div class="achievement-progress-text">
                        ${achievement.currentProgress} / ${achievement.targetValue}
                        ${achievement.criteriaType.includes('count') ? '' : ''}
                    </div>
                </div>
                ${achievement.isCompleted 
                    ? `<div class="achievement-status completed">
                         ✅ Completed on ${new Date(achievement.completedAt).toLocaleDateString()}
                       </div>` 
                    : `<div class="achievement-status in-progress">
                         📊 ${Math.round(progressPercent)}% Complete
                       </div>`
                }
            </div>
        `;
        
        return card;
    }

    // Load Leaderboard
    async function loadLeaderboard() {
        try {
            const data = await api('/gamification/leaderboard?limit=20');
            
            // Update your rank card
            document.getElementById('yourRank').textContent = data.currentUserRank || '-';
            
            const currentUser = data.leaderboard.find(entry => entry.userId === user.id);
            if (currentUser) {
                document.getElementById('yourRankPoints').textContent = `${currentUser.totalPoints} points`;
                document.getElementById('yourRankBadges').textContent = `${currentUser.badgeCount} badges`;
            }
            
            // Render leaderboard
            const list = document.getElementById('leaderboardList');
            if (!list) return;
            
            list.innerHTML = '';
            
            data.leaderboard.forEach(entry => {
                const entryEl = createLeaderboardEntry(entry);
                list.appendChild(entryEl);
            });
            
        } catch (error) {
            console.error('Error loading leaderboard:', error);
            showToast('Failed to load leaderboard', 'error');
        }
    }

    function createLeaderboardEntry(entry) {
        const el = document.createElement('div');
        el.className = `leaderboard-entry ${entry.rank <= 3 ? 'top-3' : ''}`;
        
        const initials = (entry.username || 'U').charAt(0).toUpperCase();
        
        el.innerHTML = `
            <div class="entry-rank rank-${entry.rank}">#${entry.rank}</div>
            <div class="entry-avatar">${entry.avatar ? `<img src="${entry.avatar}" alt="${entry.username}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">` : initials}</div>
            <div class="entry-info">
                <div class="entry-username">${entry.username}</div>
                <div class="entry-stats">
                    Level ${entry.level} • ${entry.badgeCount} badges
                </div>
            </div>
            <div class="entry-points">${entry.totalPoints} pts</div>
        `;
        
        return el;
    }

    // Theme Toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        themeToggle.textContent = currentTheme === 'light' ? '🌙' : '☀️';
        
        themeToggle.addEventListener('click', async () => {
            const newTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            themeToggle.textContent = newTheme === 'light' ? '🌙' : '☀️';
            
            try {
                await api('/profile/preferences', {
                    method: 'PUT',
                    body: JSON.stringify({ theme: newTheme })
                });
            } catch (error) {
                console.error('Error saving theme:', error);
            }
        });
    }

    // Load theme preference
    async function loadTheme() {
        try {
            const prefs = await api('/profile/preferences');
            document.documentElement.setAttribute('data-theme', prefs.theme || 'light');
            if (themeToggle) {
                themeToggle.textContent = (prefs.theme || 'light') === 'light' ? '🌙' : '☀️';
            }
        } catch (error) {
            console.error('Error loading theme:', error);
        }
    }

    // Initialize
    await loadTheme();
    await loadGamificationProfile();
    await loadBadges();
    await loadAchievements();
    await loadLeaderboard();
});

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login.html';
}