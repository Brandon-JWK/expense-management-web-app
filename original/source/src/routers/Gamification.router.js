const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const GamificationModel = require('../models/Gamification.model');

// =========================================================
// SEED BADGES & ACHIEVEMENTS (Run once during setup)
// =========================================================

router.post('/seed', authenticateToken, async (req, res) => {
  try {
    // Optional: Add admin check here
    const result = await GamificationModel.seedBadgesAndAchievements();
    res.json(result);
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// GET USER GAMIFICATION DATA
// =========================================================

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const data = await GamificationModel.getUserGamificationData(req.user.id);
    res.json(data);
  } catch (error) {
    console.error('Get gamification data error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// GET ALL BADGES (Available + Earned)
// =========================================================

router.get('/badges', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const allBadges = await prisma.badge.findMany({
      orderBy: [
        { category: 'asc' },
        { pointValue: 'asc' }
      ]
    });

    const userBadges = await prisma.userBadge.findMany({
      where: { userId: Number(req.user.id) },
      select: { badgeId: true, earnedAt: true }
    });

    const earnedBadgeIds = new Set(userBadges.map(ub => ub.badgeId));
    const earnedMap = new Map(userBadges.map(ub => [ub.badgeId, ub.earnedAt]));

    const badges = allBadges.map(badge => ({
      ...badge,
      isEarned: earnedBadgeIds.has(badge.id),
      earnedAt: earnedMap.get(badge.id) || null
    }));

    res.json(badges);
  } catch (error) {
    console.error('Get badges error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// GET ALL ACHIEVEMENTS (Available + Progress)
// =========================================================

router.get('/achievements', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const allAchievements = await prisma.achievement.findMany({
      orderBy: [
        { category: 'asc' },
        { targetValue: 'asc' }
      ]
    });

    const userAchievements = await prisma.userAchievement.findMany({
      where: { userId: Number(req.user.id) }
    });

    const progressMap = new Map(
      userAchievements.map(ua => [
        ua.achievementId,
        {
          currentProgress: ua.currentProgress,
          isCompleted: ua.isCompleted,
          completedAt: ua.completedAt
        }
      ])
    );

    const achievements = allAchievements.map(achievement => {
      const progress = progressMap.get(achievement.id) || {
        currentProgress: 0,
        isCompleted: false,
        completedAt: null
      };

      return {
        ...achievement,
        currentProgress: progress.currentProgress,
        isCompleted: progress.isCompleted,
        completedAt: progress.completedAt,
        progressPercentage: Math.min(100, (progress.currentProgress / achievement.targetValue) * 100)
      };
    });

    res.json(achievements);
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// GET LEADERBOARD
// =========================================================

router.get('/leaderboard', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const leaderboard = await GamificationModel.getLeaderboard(limit);
    
    // Get current user's rank
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    const allUsers = await prisma.user.findMany({
      select: { id: true, totalPoints: true },
      orderBy: { totalPoints: 'desc' }
    });
    
    const userRank = allUsers.findIndex(u => u.id === req.user.id) + 1;
    
    res.json({
      leaderboard,
      currentUserRank: userRank,
      totalUsers: allUsers.length
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// MANUAL TRIGGER: Check all badges/achievements
// =========================================================

router.post('/check', authenticateToken, async (req, res) => {
  try {
    await GamificationModel.checkAllBadges(req.user.id);
    await GamificationModel.updateAchievements(req.user.id);
    
    const data = await GamificationModel.getUserGamificationData(req.user.id);
    res.json({ success: true, data });
  } catch (error) {
    console.error('Check gamification error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =========================================================
// GET POINT HISTORY
// =========================================================

router.get('/points/history', authenticateToken, async (req, res) => {
  try {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    const limit = parseInt(req.query.limit) || 20;
    
    const history = await prisma.pointHistory.findMany({
      where: { userId: Number(req.user.id) },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
    
    res.json(history);
  } catch (error) {
    console.error('Get point history error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;