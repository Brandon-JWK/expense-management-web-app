const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Badge definitions with unlock criteria
const BADGE_DEFINITIONS = [
  // STREAK BADGES
  {
    name: "First Steps",
    description: "Track expenses for 3 days in a row",
    icon: "🌱",
    category: "streak",
    tier: "bronze",
    pointValue: 10,
    rarity: "common",
    criteria: { type: "streak", value: 3 }
  },
  {
    name: "Getting Consistent",
    description: "Track expenses for 7 days in a row",
    icon: "📊",
    category: "streak",
    tier: "silver",
    pointValue: 25,
    rarity: "common",
    criteria: { type: "streak", value: 7 }
  },
  {
    name: "Habit Former",
    description: "Track expenses for 30 days in a row",
    icon: "🔥",
    category: "streak",
    tier: "gold",
    pointValue: 100,
    rarity: "rare",
    criteria: { type: "streak", value: 30 }
  },
  {
    name: "Dedication Master",
    description: "Track expenses for 100 days in a row",
    icon: "💎",
    category: "streak",
    tier: "diamond",
    pointValue: 500,
    rarity: "legendary",
    criteria: { type: "streak", value: 100 }
  },

  // SAVINGS BADGES
  {
    name: "Penny Pincher",
    description: "Save 10% of your income",
    icon: "🪙",
    category: "savings",
    tier: "bronze",
    pointValue: 15,
    rarity: "common",
    criteria: { type: "savings_rate", value: 10 }
  },
  {
    name: "Smart Saver",
    description: "Save 20% of your income",
    icon: "💰",
    category: "savings",
    tier: "silver",
    pointValue: 35,
    rarity: "common",
    criteria: { type: "savings_rate", value: 20 }
  },
  {
    name: "Savings Guru",
    description: "Save 30% of your income",
    icon: "💵",
    category: "savings",
    tier: "gold",
    pointValue: 75,
    rarity: "rare",
    criteria: { type: "savings_rate", value: 30 }
  },
  {
    name: "Financial Wizard",
    description: "Save 50% of your income",
    icon: "🧙",
    category: "savings",
    tier: "platinum",
    pointValue: 200,
    rarity: "epic",
    criteria: { type: "savings_rate", value: 50 }
  },

  // BUDGET ADHERENCE BADGES
  {
    name: "Budget Beginner",
    description: "Stay within budget for 1 week",
    icon: "📋",
    category: "budget",
    tier: "bronze",
    pointValue: 20,
    rarity: "common",
    criteria: { type: "budget_adherence_days", value: 7 }
  },
  {
    name: "Budget Pro",
    description: "Stay within budget for 1 month",
    icon: "📈",
    category: "budget",
    tier: "silver",
    pointValue: 50,
    rarity: "common",
    criteria: { type: "budget_adherence_days", value: 30 }
  },
  {
    name: "Budget Master",
    description: "Stay within budget for 3 months",
    icon: "🎯",
    category: "budget",
    tier: "gold",
    pointValue: 150,
    rarity: "rare",
    criteria: { type: "budget_adherence_days", value: 90 }
  },

  // MILESTONE BADGES
  {
    name: "Getting Started",
    description: "Log your first 10 expenses",
    icon: "🎬",
    category: "milestone",
    tier: "bronze",
    pointValue: 10,
    rarity: "common",
    criteria: { type: "expense_count", value: 10 }
  },
  {
    name: "Tracking Pro",
    description: "Log 100 expenses",
    icon: "📝",
    category: "milestone",
    tier: "silver",
    pointValue: 50,
    rarity: "common",
    criteria: { type: "expense_count", value: 100 }
  },
  {
    name: "Data Enthusiast",
    description: "Log 500 expenses",
    icon: "📚",
    category: "milestone",
    tier: "gold",
    pointValue: 200,
    rarity: "rare",
    criteria: { type: "expense_count", value: 500 }
  },
  {
    name: "Category Organizer",
    description: "Create 5 custom categories",
    icon: "🗂️",
    category: "milestone",
    tier: "bronze",
    pointValue: 15,
    rarity: "common",
    criteria: { type: "category_count", value: 5 }
  },
  {
    name: "Budget Planner",
    description: "Set budgets for 5 categories",
    icon: "💼",
    category: "milestone",
    tier: "silver",
    pointValue: 30,
    rarity: "common",
    criteria: { type: "budget_count", value: 5 }
  },

  // SPECIAL BADGES
  {
    name: "Early Adopter",
    description: "Join during the first month",
    icon: "🚀",
    category: "special",
    tier: "gold",
    pointValue: 100,
    rarity: "epic",
    criteria: { type: "early_adopter", value: true }
  },
  {
    name: "Perfect Month",
    description: "Achieve 100 health score for a month",
    icon: "⭐",
    category: "special",
    tier: "platinum",
    pointValue: 250,
    rarity: "legendary",
    criteria: { type: "perfect_health_score", value: 100 }
  },
  {
    name: "Zero Debt Champion",
    description: "Maintain positive balance for 6 months",
    icon: "🏆",
    category: "special",
    tier: "diamond",
    pointValue: 500,
    rarity: "legendary",
    criteria: { type: "positive_balance_months", value: 6 }
  }
];

// Achievement definitions
const ACHIEVEMENT_DEFINITIONS = [
  {
    name: "Expense Tracker Novice",
    description: "Log your first 25 expenses",
    icon: "📱",
    category: "expense_tracking",
    targetValue: 25,
    criteriaType: "expense_count",
    pointReward: 20
  },
  {
    name: "Expense Tracker Expert",
    description: "Log 250 expenses",
    icon: "📊",
    category: "expense_tracking",
    targetValue: 250,
    criteriaType: "expense_count",
    pointReward: 100
  },
  {
    name: "Expense Tracker Legend",
    description: "Log 1000 expenses",
    icon: "🏅",
    category: "expense_tracking",
    targetValue: 1000,
    criteriaType: "expense_count",
    pointReward: 500
  },
  {
    name: "Budget Builder",
    description: "Create your first budget",
    icon: "🏗️",
    category: "budgeting",
    targetValue: 1,
    criteriaType: "budget_count",
    pointReward: 15
  },
  {
    name: "Budget Architect",
    description: "Create budgets for 10 categories",
    icon: "🏛️",
    category: "budgeting",
    targetValue: 10,
    criteriaType: "budget_count",
    pointReward: 75
  },
  {
    name: "Consistency Champion",
    description: "Track expenses for 60 consecutive days",
    icon: "🎖️",
    category: "consistency",
    targetValue: 60,
    criteriaType: "current_streak",
    pointReward: 200
  },
  {
    name: "Savings Milestone I",
    description: "Maintain 15% savings rate for 2 months",
    icon: "💎",
    category: "savings",
    targetValue: 2,
    criteriaType: "savings_months",
    pointReward: 100
  }
];

const GamificationModel = {

  // =========================================================
  // INITIALIZATION - Seed badges and achievements
  // =========================================================

  async seedBadgesAndAchievements() {
    try {
      console.log('Seeding badges and achievements...');

      // Seed badges
      for (const badge of BADGE_DEFINITIONS) {
        await prisma.badge.upsert({
          where: { name: badge.name },
          update: badge,
          create: badge
        });
      }

      // Seed achievements
      for (const achievement of ACHIEVEMENT_DEFINITIONS) {
        await prisma.achievement.upsert({
          where: { name: achievement.name },
          update: achievement,
          create: achievement
        });
      }

      console.log('✅ Badges and achievements seeded successfully');
      return { success: true };
    } catch (error) {
      console.error('Error seeding badges and achievements:', error);
      throw error;
    }
  },

  // =========================================================
  // STREAK MANAGEMENT
  // =========================================================

  async updateStreak(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) }
      });

      if (!user) throw new Error('User not found');

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const lastActivity = user.lastActivityDate 
        ? new Date(user.lastActivityDate) 
        : null;

      if (lastActivity) {
        lastActivity.setHours(0, 0, 0, 0);
      }

      let newStreak = user.currentStreak || 0;
      let longestStreak = user.longestStreak || 0;

      if (!lastActivity) {
        // First activity ever
        newStreak = 1;
      } else {
        const dayDiff = Math.floor((today - lastActivity) / (1000 * 60 * 60 * 24));

        if (dayDiff === 0) {
          // Same day - no change
          return { currentStreak: newStreak, longestStreak };
        } else if (dayDiff === 1) {
          // Consecutive day
          newStreak += 1;
        } else {
          // Streak broken
          newStreak = 1;
        }
      }

      // Update longest streak
      if (newStreak > longestStreak) {
        longestStreak = newStreak;
      }

      // Update user
      await prisma.user.update({
        where: { id: Number(userId) },
        data: {
          currentStreak: newStreak,
          longestStreak,
          lastActivityDate: new Date()
        }
      });

      // Check for streak badges
      await this.checkStreakBadges(userId, newStreak);

      // Award points for milestones
      if (newStreak % 10 === 0) {
        await this.awardPoints(userId, newStreak, 'streak_milestone', `${newStreak} day streak!`);
      }

      return { currentStreak: newStreak, longestStreak };
    } catch (error) {
      console.error('Error updating streak:', error);
      throw error;
    }
  },

  // =========================================================
  // BADGE CHECKING & AWARDING
  // =========================================================

  async checkStreakBadges(userId, streak) {
    const badges = await prisma.badge.findMany({
      where: { category: 'streak' }
    });

    for (const badge of badges) {
      const criteria = badge.criteria;
      if (criteria.type === 'streak' && streak >= criteria.value) {
        await this.awardBadge(userId, badge.id, badge.pointValue, badge.name);
      }
    }
  },

  async checkAllBadges(userId) {
    try {
      // Get user stats
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        include: {
          expenses: true,
          budgets: true,
          categories: true
        }
      });

      if (!user) return;

      const badges = await prisma.badge.findMany();

      for (const badge of badges) {
        const criteria = badge.criteria;
        let shouldAward = false;

        switch (criteria.type) {
          case 'streak':
            shouldAward = user.currentStreak >= criteria.value;
            break;

          case 'expense_count':
            shouldAward = user.expenses.length >= criteria.value;
            break;

          case 'category_count':
            shouldAward = user.categories.length >= criteria.value;
            break;

          case 'budget_count':
            shouldAward = user.budgets.length >= criteria.value;
            break;

          case 'savings_rate':
            // Calculate current savings rate
            const savingsRate = await this.calculateCurrentSavingsRate(userId);
            shouldAward = savingsRate >= criteria.value;
            break;

          case 'budget_adherence_days':
            const adherenceDays = await this.calculateBudgetAdherenceDays(userId);
            shouldAward = adherenceDays >= criteria.value;
            break;

          case 'early_adopter':
            const daysSinceJoin = Math.floor((new Date() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24));
            shouldAward = daysSinceJoin <= 30; // First month
            break;
        }

        if (shouldAward) {
          await this.awardBadge(userId, badge.id, badge.pointValue, badge.name);
        }
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    }
  },

  async awardBadge(userId, badgeId, points, badgeName) {
    try {
      // Check if already awarded
      const existing = await prisma.userBadge.findUnique({
        where: {
          userId_badgeId: {
            userId: Number(userId),
            badgeId: badgeId
          }
        }
      });

      if (existing) return; // Already has this badge

      // Award the badge
      await prisma.userBadge.create({
        data: {
          userId: Number(userId),
          badgeId: badgeId,
          progress: 100
        }
      });

      // Award points
      if (points > 0) {
        await this.awardPoints(userId, points, 'badge_earned', `Earned badge: ${badgeName}`);
      }

      // Create notification
      await prisma.notification.create({
        data: {
          userId: Number(userId),
          message: `🎉 New badge earned: ${badgeName}!`,
          isRead: false
        }
      });

      return { success: true, badgeName };
    } catch (error) {
      console.error('Error awarding badge:', error);
    }
  },

  // =========================================================
  // ACHIEVEMENT TRACKING
  // =========================================================

  async updateAchievements(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        include: {
          expenses: true,
          budgets: true
        }
      });

      if (!user) return;

      const achievements = await prisma.achievement.findMany();

      for (const achievement of achievements) {
        let currentProgress = 0;

        switch (achievement.criteriaType) {
          case 'expense_count':
            currentProgress = user.expenses.length;
            break;

          case 'budget_count':
            currentProgress = user.budgets.length;
            break;

          case 'current_streak':
            currentProgress = user.currentStreak || 0;
            break;

          case 'savings_months':
            currentProgress = await this.calculateSavingsMonths(userId);
            break;
        }

        // Update or create achievement progress
        const userAchievement = await prisma.userAchievement.upsert({
          where: {
            userId_achievementId: {
              userId: Number(userId),
              achievementId: achievement.id
            }
          },
          update: {
            currentProgress
          },
          create: {
            userId: Number(userId),
            achievementId: achievement.id,
            currentProgress
          }
        });

        // Check if completed
        if (currentProgress >= achievement.targetValue && !userAchievement.isCompleted) {
          await this.completeAchievement(userId, achievement.id, achievement.pointReward, achievement.name);
        }
      }
    } catch (error) {
      console.error('Error updating achievements:', error);
    }
  },

  async completeAchievement(userId, achievementId, pointReward, achievementName) {
    try {
      await prisma.userAchievement.update({
        where: {
          userId_achievementId: {
            userId: Number(userId),
            achievementId
          }
        },
        data: {
          isCompleted: true,
          completedAt: new Date()
        }
      });

      // Award points
      if (pointReward > 0) {
        await this.awardPoints(userId, pointReward, 'achievement_completed', `Completed: ${achievementName}`);
      }

      // Create notification
      await prisma.notification.create({
        data: {
          userId: Number(userId),
          message: `🏆 Achievement unlocked: ${achievementName}!`,
          isRead: false
        }
      });

      return { success: true };
    } catch (error) {
      console.error('Error completing achievement:', error);
    }
  },

  // =========================================================
  // POINT SYSTEM
  // =========================================================

  async awardPoints(userId, points, reason, description = null) {
    try {
      // Add points to user
      await prisma.user.update({
        where: { id: Number(userId) },
        data: {
          totalPoints: {
            increment: points
          }
        }
      });

      // Record in history
      await prisma.pointHistory.create({
        data: {
          userId: Number(userId),
          points,
          reason,
          description
        }
      });

      // Update level
      await this.updateLevel(userId);

      return { success: true, points };
    } catch (error) {
      console.error('Error awarding points:', error);
    }
  },

  async updateLevel(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) }
      });

      if (!user) return;

      // Level calculation: every 100 points = 1 level
      const newLevel = Math.floor(user.totalPoints / 100) + 1;

      if (newLevel > user.level) {
        await prisma.user.update({
          where: { id: Number(userId) },
          data: { level: newLevel }
        });

        // Notify user of level up
        await prisma.notification.create({
          data: {
            userId: Number(userId),
            message: `🎉 Level Up! You're now level ${newLevel}!`,
            isRead: false
          }
        });
      }
    } catch (error) {
      console.error('Error updating level:', error);
    }
  },

  // =========================================================
  // HELPER CALCULATIONS
  // =========================================================

  async calculateCurrentSavingsRate(userId) {
    // Simplified - get last month's data
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const expenses = await prisma.expense.aggregate({
      where: {
        userId: Number(userId),
        date: { gte: firstDay, lte: lastDay }
      },
      _sum: { amount: true }
    });

    const totalExpenses = parseFloat(expenses._sum.amount || 0);
    const estimatedIncome = totalExpenses * 1.5; // Simplified
    const savings = estimatedIncome - totalExpenses;

    return estimatedIncome > 0 ? (savings / estimatedIncome) * 100 : 0;
  },

  async calculateBudgetAdherenceDays(userId) {
    // Count consecutive days within budget
    // Simplified implementation
    return 0; // TODO: Implement proper budget adherence tracking
  },

  async calculateSavingsMonths(userId) {
    // Count months with >15% savings rate
    // Simplified implementation
    return 0; // TODO: Implement proper savings month tracking
  },

  // =========================================================
  // GET USER GAMIFICATION DATA
  // =========================================================

  async getUserGamificationData(userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: {
          totalPoints: true,
          level: true,
          currentStreak: true,
          longestStreak: true,
          userBadges: {
            include: { badge: true },
            orderBy: { earnedAt: 'desc' }
          },
          userAchievements: {
            include: { achievement: true },
            orderBy: { completedAt: 'desc' }
          }
        }
      });

      if (!user) throw new Error('User not found');

      // Calculate level progress
      const currentLevelPoints = (user.level - 1) * 100;
      const nextLevelPoints = user.level * 100;
      const progressToNextLevel = ((user.totalPoints - currentLevelPoints) / 100) * 100;

      // Get recent point history
      const recentPoints = await prisma.pointHistory.findMany({
        where: { userId: Number(userId) },
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      // Calculate badge stats
      const totalBadges = await prisma.badge.count();
      const earnedBadges = user.userBadges.length;
      const badgeCompletion = totalBadges > 0 ? (earnedBadges / totalBadges) * 100 : 0;

      // Calculate achievement stats
      const totalAchievements = await prisma.achievement.count();
      const completedAchievements = user.userAchievements.filter(a => a.isCompleted).length;
      const achievementCompletion = totalAchievements > 0 ? (completedAchievements / totalAchievements) * 100 : 0;

      return {
        level: user.level,
        totalPoints: user.totalPoints,
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        levelProgress: {
          current: currentLevelPoints,
          next: nextLevelPoints,
          progress: Math.min(100, progressToNextLevel),
          pointsToNext: Math.max(0, nextLevelPoints - user.totalPoints)
        },
        badges: {
          earned: user.userBadges.map(ub => ({
            ...ub.badge,
            earnedAt: ub.earnedAt
          })),
          total: totalBadges,
          completion: Math.round(badgeCompletion)
        },
        achievements: {
          all: user.userAchievements.map(ua => ({
            ...ua.achievement,
            currentProgress: ua.currentProgress,
            isCompleted: ua.isCompleted,
            completedAt: ua.completedAt,
            progressPercentage: (ua.currentProgress / ua.achievement.targetValue) * 100
          })),
          total: totalAchievements,
          completed: completedAchievements,
          completion: Math.round(achievementCompletion)
        },
        recentActivity: recentPoints
      };
    } catch (error) {
      console.error('Error getting gamification data:', error);
      throw error;
    }
  },

  // =========================================================
  // LEADERBOARD
  // =========================================================

  async getLeaderboard(limit = 10) {
    try {
      const topUsers = await prisma.user.findMany({
        select: {
          id: true,
          username: true,
          name: true,
          totalPoints: true,
          level: true,
          profile_picture_url: true,
          _count: {
            select: {
              userBadges: true
            }
          }
        },
        orderBy: {
          totalPoints: 'desc'
        },
        take: limit
      });

      return topUsers.map((user, index) => ({
        rank: index + 1,
        userId: user.id,
        username: user.username || user.name,
        totalPoints: user.totalPoints,
        level: user.level,
        badgeCount: user._count.userBadges,
        avatar: user.profile_picture_url
      }));
    } catch (error) {
      console.error('Error getting leaderboard:', error);
      throw error;
    }
  }
};

module.exports = GamificationModel;