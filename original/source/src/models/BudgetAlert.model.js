const prisma = require('./prismaClient');

class BudgetAlert {
  static async findByUserId(userId) {
    try {
      return await prisma.budgetAlert.findUnique({
        where: { userId }
      });
    } catch (error) {
      console.error('Error finding budget alert:', error);
      return null;
    }
  }

  static async createOrUpdate(userId, data) {
    try {
      const existing = await this.findByUserId(userId);
      
      const formattedData = {
        enabled: data.enabled !== undefined ? data.enabled : true,
        threshold: data.threshold !== undefined ? parseFloat(data.threshold) : 80,
        updatedAt: new Date()
      };
      
      if (existing) {
        return await prisma.budgetAlert.update({
          where: { id: existing.id },
          data: formattedData
        });
      }
      
      return await prisma.budgetAlert.create({
        data: {
          userId,
          ...formattedData
        }
      });
    } catch (error) {
      console.error('Error in BudgetAlert.createOrUpdate:', error);
      throw new Error(`Failed to save budget alert: ${error.message}`);
    }
  }

  static async checkBudgetExceeded(userId, currentSpending, budgetLimit) {
    try {
      const alertSettings = await this.findByUserId(userId);
      if (!alertSettings || !alertSettings.enabled) return null;
      
      const percentage = (currentSpending / budgetLimit) * 100;
      
      if (percentage >= 100) {
        return {
          type: 'EXCEEDED',
          message: `Budget limit exceeded! You've spent $${currentSpending.toFixed(2)} of $${budgetLimit.toFixed(2)}`,
          percentage: percentage
        };
      } else if (percentage >= parseFloat(alertSettings.threshold)) {
        return {
          type: 'WARNING',
          message: `Budget warning: You've used ${percentage.toFixed(1)}% of your budget`,
          percentage: percentage
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error checking budget exceeded:', error);
      return null;
    }
  }
}

module.exports = BudgetAlert;