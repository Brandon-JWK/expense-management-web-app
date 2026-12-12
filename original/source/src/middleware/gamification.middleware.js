const GamificationModel = require('../models/gamification');

/**
 * Gamification Middleware
 * Automatically updates streaks, badges, and achievements after certain actions
 */

const GamificationMiddleware = {

  // Update gamification after expense is logged
  async afterExpenseLogged(req, res, next) {
    if (!req.user || !req.user.id) {
      return next();
    }

    try {
      // Update streak (background task)
      GamificationModel.updateStreak(req.user.id)
        .then(() => GamificationModel.checkAllBadges(req.user.id))
        .then(() => GamificationModel.updateAchievements(req.user.id))
        .then(() => {
          // Award points for logging expense
          return GamificationModel.awardPoints(
            req.user.id,
            2,
            'expense_logged',
            'Logged an expense'
          );
        })
        .catch(err => {
          console.error('Gamification update error:', err);
          // Don't block the main response
        });

      next();
    } catch (error) {
      console.error('Gamification middleware error:', error);
      next();
    }
  },

  // Update gamification after budget is created
  async afterBudgetCreated(req, res, next) {
    if (!req.user || !req.user.id) {
      return next();
    }

    try {
      // Background update
      GamificationModel.checkAllBadges(req.user.id)
        .then(() => GamificationModel.updateAchievements(req.user.id))
        .then(() => {
          return GamificationModel.awardPoints(
            req.user.id,
            5,
            'budget_created',
            'Created a budget'
          );
        })
        .catch(err => console.error('Gamification update error:', err));

      next();
    } catch (error) {
      console.error('Gamification middleware error:', error);
      next();
    }
  },

  // Update gamification after category is created
  async afterCategoryCreated(req, res, next) {
    if (!req.user || !req.user.id) {
      return next();
    }

    try {
      // Background update
      GamificationModel.checkAllBadges(req.user.id)
        .then(() => GamificationModel.updateAchievements(req.user.id))
        .then(() => {
          return GamificationModel.awardPoints(
            req.user.id,
            3,
            'category_created',
            'Created a category'
          );
        })
        .catch(err => console.error('Gamification update error:', err));

      next();
    } catch (error) {
      console.error('Gamification middleware error:', error);
      next();
    }
  },

  // Check gamification on login (check for new badges)
  async onLogin(req, res, next) {
    if (!req.user || !req.user.id) {
      return next();
    }

    try {
      // Background check
      GamificationModel.checkAllBadges(req.user.id)
        .then(() => GamificationModel.updateAchievements(req.user.id))
        .catch(err => console.error('Gamification update error:', err));

      next();
    } catch (error) {
      console.error('Gamification middleware error:', error);
      next();
    }
  }
};

module.exports = GamificationMiddleware;