const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcrypt');

// Rule-based chatbot responses
const budgetTips = {
  // Greetings
  "hello": "Hi! 👋 I'm your financial advisor. I can help with budgeting, saving, debt management, and investments. What would you like to know?",
  "hi": "Hello! 👋 How can I assist with your finances today?",
  "hey": "Hey there! 👋 Ready to talk about your financial goals?",
  
  // Saving tips
  "save": "Great question about saving! 💰 Try the 50/30/20 rule: 50% for needs, 30% for wants, and 20% for savings. Start with an emergency fund of 3-6 months of expenses.",
  "savings": "I recommend saving at least 20% of your income monthly. Start with an emergency fund, then work towards long-term goals like retirement or a down payment.",
  "emergency fund": "An emergency fund should cover 3-6 months of living expenses. Keep it in a high-yield savings account for easy access. Start small if needed – even $500 can help!",
  
  // Debt management
  "debt": "For debt reduction, try the Avalanche method: pay minimums on all debts, then put extra money toward the highest interest rate debt first. This saves you the most money! 📉",
  "loan": "Prioritize high-interest loans first. Consider consolidation if you have multiple loans. Always pay more than the minimum when possible.",
  "credit card": "Credit card debt is expensive! Pay off balances in full each month if possible. If carrying a balance, focus on the highest APR card first using the Avalanche method.",
  
  // Budgeting
  "budget": "The 50/30/20 budget rule works great: 50% for essentials (rent, food), 30% for discretionary spending, and 20% for savings/debt. Track every expense! 📊",
  "spending": "Looking at your data, focus on your top spending categories. Small cuts in multiple areas add up! Try the 30-day rule for big purchases.",
  "expense": "Track your expenses daily for the best insights. Categorize everything to see where your money really goes. I can help analyze your spending patterns!",
  
  // Investing
  "invest": "Start investing early! Even small amounts grow over time thanks to compound interest. Consider low-cost index funds for long-term growth. 📈",
  "retirement": "For retirement, aim to save 15% of your income. Take advantage of employer 401(k) matching – it's free money! Start as early as possible.",
  "stocks": "Diversification is key! Don't put all eggs in one basket. Index funds offer broad market exposure with lower risk than individual stocks.",
  
  // Income tips
  "income": "To increase income, consider: asking for a raise, side hustles, freelancing, or developing new skills. Every extra dollar saved or earned helps! 💪",
  "raise": "When asking for a raise, document your achievements, research market rates, and schedule a meeting with your manager. Timing matters!",
  
  // General financial health
  "financial health": "Financial health has 4 pillars: budgeting (track expenses), saving (emergency fund + goals), debt management (pay down high-interest), and investing (long-term growth).",
  "goals": "Set SMART financial goals: Specific, Measurable, Achievable, Relevant, Time-bound. Break big goals into smaller milestones! 🎯",
  
  // App-specific help
  "how to use": "Track your expenses daily, set budgets for categories, and check your financial health score regularly. Consistency is key!",
  "health score": "Your health score is based on: budget adherence (40%), savings rate (30%), tracking consistency (20%), and category balance (10%). Keep tracking to improve! 💪",
  
  // Help
  "help": "I can help with: Budgeting, Saving, Debt Management, Investing, Financial Goals, and understanding your spending. What interests you?",
  "tips": "Here are quick tips: 1) Track daily 2) Save 20% of income 3) Pay off high-interest debt 4) Build emergency fund 5) Invest for long-term 📝"
};

// Contextual responses based on user's financial data
function generateContextualResponse(financialSummary, topic) {
  const { totalIncome, totalExpenses, netSavings, savingsRate, topSpendingCategories } = financialSummary;
  
  if (topic.includes("spending") || topic.includes("expense")) {
    if (topSpendingCategories && topSpendingCategories.length > 0) {
      const top = topSpendingCategories[0];
      return `Based on your data, your top spending category is ${top.category} at $${top.amount.toFixed(2)}. Consider setting a budget limit for this category! 💡`;
    }
  }
  
  if (topic.includes("save") || topic.includes("savings")) {
    if (savingsRate !== undefined) {
      const rate = parseFloat(savingsRate);
      if (rate >= 20) {
        return `Excellent! 🎉 You're saving ${rate}% of your income – that's above the recommended 20%. Keep it up!`;
      } else if (rate > 0) {
        return `You're saving ${rate}% of your income. Try to increase this to 20% for better financial health. Small increases make a big difference! 💪`;
      } else {
        return `Your savings rate is currently low. Try to save at least 10-20% of your income. Start small if needed – even $50/month helps build the habit! 🌱`;
      }
    }
  }
  
  if (topic.includes("income")) {
    if (totalIncome > 0) {
      return `Your total income this month is $${totalIncome.toFixed(2)}. With expenses of $${totalExpenses.toFixed(2)}, your net is $${netSavings.toFixed(2)}. ${netSavings > 0 ? "Great job staying in the positive! 🎉" : "Try to reduce expenses or increase income to improve this. 💪"}`;
    }
  }
  
  return null;
}

// Keyword matching function
function findBestMatch(message, financialSummary) {
  const lowerMessage = message.toLowerCase();
  
  // Check for exact phrase matches first
  for (const [key, response] of Object.entries(budgetTips)) {
    if (lowerMessage.includes(key)) {
      // Try to get contextual response first
      const contextual = generateContextualResponse(financialSummary, lowerMessage);
      return contextual || response;
    }
  }
  
  // Check for partial word matches
  const words = lowerMessage.split(/\s+/);
  for (const word of words) {
    for (const [key, response] of Object.entries(budgetTips)) {
      if (key.includes(word) || word.includes(key)) {
        const contextual = generateContextualResponse(financialSummary, lowerMessage);
        return contextual || response;
      }
    }
  }
  
  // Default response with suggested topics
  return "I'm here to help with your finances! 💡 You can ask me about:\n\n" +
         "• 💰 Saving & Emergency Funds\n" +
         "• 📊 Budgeting & Spending\n" +
         "• 💳 Debt Management\n" +
         "• 📈 Investing & Retirement\n" +
         "• 🎯 Financial Goals\n\n" +
         "What would you like to know?";
}


const UserProfileModel = {

  // =========================================================
  // USER PROFILE METHODS
  // =========================================================

  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        profile_picture_url: true,
        theme_preference: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) throw new Error("User not found");

    return {
      ...user,
      theme: user.theme_preference || 'light'
    };
  },

  async updateProfile(userId, data) {
    const { email } = data;

    if (email) {
      const exists = await prisma.user.findFirst({
        where: { email, NOT: { id: Number(userId) } }
      });
      if (exists) throw new Error("Email already in use");
    }

    return prisma.user.update({
      where: { id: Number(userId) },
      data: {
        username: data.username,
        email: data.email,
        updatedAt: new Date()
      }
    });
  },

  async updatePassword(userId, currentPassword, newPassword) {
    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user) throw new Error("User not found");

    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) throw new Error("Current password is incorrect");

    const hashed = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: Number(userId) },
      data: { password: hashed, updatedAt: new Date() }
    });

    return { success: true };
  },

  async updateProfilePicture(userId, url) {
    return prisma.user.update({
      where: { id: Number(userId) },
      data: { profile_picture_url: url, updatedAt: new Date() }
    });
  },

  async deleteProfilePicture(userId) {
    return prisma.user.update({
      where: { id: Number(userId) },
      data: { profile_picture_url: null, updatedAt: new Date() }
    });
  },

  async deleteAccount(userId) {
    await prisma.user.delete({ where: { id: Number(userId) } });
    return { success: true };
  },

  // =========================================================
  // PREFERENCES
  // =========================================================

  async getPreferences(userId) {
    const pref = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: { theme_preference: true }
    });

    if (!pref) throw new Error("User not found");
    return { theme: pref.theme_preference || "light" };
  },

  async updatePreferences(userId, preferences) {
    await prisma.user.update({
      where: { id: Number(userId) },
      data: {
        theme_preference: preferences.theme,
        updatedAt: new Date()
      }
    });

    return { theme: preferences.theme };
  },

  // =========================================================
  // BUDGET ADHERENCE CALCULATION (FIXED)
  // =========================================================

  async calculateBudgetAdherence(userId, startDate, endDate) {
    try {
      // Get budgets with their categories
      const budgets = await prisma.budget.findMany({
        where: {
          userId: Number(userId),
        },
        include: {
          category: {
            include: {
              expenses: {
                where: {
                  userId: Number(userId),
                  date: {
                    gte: new Date(startDate),
                    lte: new Date(endDate)
                  }
                }
              }
            }
          }
        }
      });

      if (!budgets || budgets.length === 0) {
        return {
          score: 0,
          totalBudgets: 0,
          adherenceRate: 0,
          details: []
        };
      }

      let totalAdherenceScore = 0;
      const details = [];

      budgets.forEach(budget => {
        // Calculate total expenses for this budget's category
        const totalExpenses = budget.category.expenses.reduce((sum, expense) => {
          return sum + parseFloat(expense.amount || 0);
        }, 0);

        const budgetLimit = parseFloat(budget.limitAmount || 0);
        
        // Calculate adherence percentage
        let adherenceScore = 0;
        if (budgetLimit > 0) {
          const usagePercentage = (totalExpenses / budgetLimit) * 100;
          
          // Score calculation:
          // - 100% adherence if spent <= budget
          // - Penalty for overspending
          if (usagePercentage <= 100) {
            adherenceScore = 100;
          } else {
            // Gradual penalty for overspending
            adherenceScore = Math.max(0, 100 - (usagePercentage - 100));
          }
        }

        totalAdherenceScore += adherenceScore;

        details.push({
          categoryId: budget.categoryId,
          categoryName: budget.category?.name || 'Unknown',
          budgetLimit,
          totalExpenses,
          usagePercentage: budgetLimit > 0 ? (totalExpenses / budgetLimit) * 100 : 0,
          adherenceScore,
          isOverBudget: totalExpenses > budgetLimit
        });
      });

      const averageAdherence = budgets.length > 0 ? totalAdherenceScore / budgets.length : 0;
      
      // Scale to 40 points max (as per your system)
      const scaledScore = (averageAdherence / 100) * 40;

      return {
        score: Math.round(scaledScore * 100) / 100,
        totalBudgets: budgets.length,
        adherenceRate: Math.round(averageAdherence),
        details
      };

    } catch (error) {
      console.error('Error calculating budget adherence:', error);
      throw error;
    }
  },

  // =========================================================
  // SAVINGS RATE CALCULATION (FIXED)
  // =========================================================

  async calculateSavingsRate(userId, startDate, endDate) {
    try {
      // Note: You don't have a Transaction model with type='income'
      // For now, we'll calculate based on expenses only
      // You may need to add income tracking later
      
      const expenses = await prisma.expense.aggregate({
        where: {
          userId: Number(userId),
          date: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        },
        _sum: {
          amount: true
        }
      });

      const totalExpenses = parseFloat(expenses._sum.amount || 0);

      // Since you don't have income tracking, we'll use a simplified calculation
      // This assumes a hypothetical monthly income based on expenses
      // TODO: Add proper income tracking
      const estimatedIncome = totalExpenses * 1.5; // Assume income is 1.5x expenses
      const totalSavings = estimatedIncome - totalExpenses;

      let savingsRate = 0;
      if (estimatedIncome > 0) {
        savingsRate = (totalSavings / estimatedIncome) * 100;
      }

      // Scale to 30 points max
      // Ideal savings rate is 20%+
      let scaledScore = 0;
      if (savingsRate >= 20) {
        scaledScore = 30; // Perfect score
      } else if (savingsRate > 0) {
        scaledScore = (savingsRate / 20) * 30;
      } else {
        scaledScore = 0; // Negative savings
      }

      return {
        score: Math.round(scaledScore * 100) / 100,
        totalIncome: estimatedIncome,
        totalExpenses,
        totalSavings,
        savingsRate: Math.round(savingsRate * 100) / 100,
        note: "Income is estimated. Add income tracking for accurate savings rate."
      };

    } catch (error) {
      console.error('Error calculating savings rate:', error);
      throw error;
    }
  },

  // =========================================================
  // CONSISTENCY SCORE CALCULATION (FIXED)
  // =========================================================

  async calculateConsistencyScore(userId, startDate, endDate) {
    try {
      const expenses = await prisma.expense.findMany({
        where: {
          userId: Number(userId),
          date: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        },
        orderBy: {
          date: 'asc'
        }
      });

      if (expenses.length === 0) {
        return {
          score: 0,
          daysTracked: 0,
          totalDays: 0,
          trackingRate: 0
        };
      }

      // Count unique days with expenses
      const uniqueDays = new Set(
        expenses.map(exp => exp.date.toISOString().split('T')[0])
      ).size;

      // Calculate total days in period
      const start = new Date(startDate);
      const end = new Date(endDate);
      const msPerDay = 1000 * 60 * 60 * 24;
      const totalDays = Math.ceil((end - start) / msPerDay) + 1;

      const trackingRate = (uniqueDays / totalDays) * 100;

      // Scale to 20 points max
      const scaledScore = (trackingRate / 100) * 20;

      return {
        score: Math.round(scaledScore * 100) / 100,
        daysTracked: uniqueDays,
        totalDays,
        trackingRate: Math.round(trackingRate * 100) / 100
      };

    } catch (error) {
      console.error('Error calculating consistency score:', error);
      throw error;
    }
  },

  // =========================================================
  // CATEGORY BALANCE CALCULATION (FIXED)
  // =========================================================

  async calculateCategoryBalance(userId, startDate, endDate) {
    try {
      const expensesByCategory = await prisma.expense.groupBy({
        by: ['categoryId'],
        where: {
          userId: Number(userId),
          date: {
            gte: new Date(startDate),
            lte: new Date(endDate)
          }
        },
        _sum: {
          amount: true
        }
      });

      if (expensesByCategory.length === 0) {
        return {
          score: 0,
          categoryCount: 0,
          balanceIndex: 0
        };
      }

      // Calculate balance using coefficient of variation
      const amounts = expensesByCategory.map(cat => parseFloat(cat._sum.amount || 0));
      const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      
      const variance = amounts.reduce((sum, val) => {
        return sum + Math.pow(val - mean, 2);
      }, 0) / amounts.length;
      
      const stdDev = Math.sqrt(variance);
      const coefficientOfVariation = mean > 0 ? (stdDev / mean) : 0;

      // Lower CV = better balance (max score when CV is low)
      let balanceScore = 0;
      if (coefficientOfVariation <= 0.5) {
        balanceScore = 100; // Excellent balance
      } else if (coefficientOfVariation <= 1.0) {
        balanceScore = 75; // Good balance
      } else if (coefficientOfVariation <= 1.5) {
        balanceScore = 50; // Fair balance
      } else {
        balanceScore = 25; // Poor balance
      }

      // Scale to 10 points max
      const scaledScore = (balanceScore / 100) * 10;

      return {
        score: Math.round(scaledScore * 100) / 100,
        categoryCount: expensesByCategory.length,
        balanceIndex: Math.round((1 - Math.min(coefficientOfVariation / 2, 1)) * 100)
      };

    } catch (error) {
      console.error('Error calculating category balance:', error);
      throw error;
    }
  },

  // ===========================
  // CHATBOT METHODS - RULE-BASED
  // ===========================

  // Get financial summary for chatbot
  async getFinancialSummary(userId, context = null, limit = 50) {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // Fetch recent transactions
    const recentTransactions = await prisma.expense.findMany({
      where: { userId: Number(userId) },
      orderBy: { date: 'desc' },
      take: limit
    });

    // Fetch budgets
    const budgets = await prisma.budget.findMany({
      where: { userId: Number(userId) }
    });

    // Build summary
    const currentMonthTxs = recentTransactions.filter(tx => {
      const txDate = new Date(tx.date || tx.createdAt);
      return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    });

    const income = currentMonthTxs
      .filter(tx => tx.type === 'income')
      .reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);

    const expenses = currentMonthTxs
      .filter(tx => tx.type === 'expense')
      .reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);

    const spendingByCategory = {};
    currentMonthTxs.forEach(tx => {
      if (tx.type === 'expense') {
        const category = tx.category || 'Uncategorized';
        spendingByCategory[category] = (spendingByCategory[category] || 0) + parseFloat(tx.amount || 0);
      }
    });

    const budgetStatus = budgets.map(budget => ({
      category: budget.category,
      limit: parseFloat(budget.amount || 0),
      spent: spendingByCategory[budget.category] || 0,
      remaining: parseFloat(budget.amount || 0) - (spendingByCategory[budget.category] || 0)
    }));

    return {
      currentMonth: now.toLocaleString('default', { month: 'long' }),
      totalIncome: income,
      totalExpenses: expenses,
      netSavings: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income * 100).toFixed(1) : 0,
      transactionCount: currentMonthTxs.length,
      topSpendingCategories: Object.entries(spendingByCategory)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([cat, amt]) => ({ category: cat, amount: amt })),
      budgetStatus,
      healthScoreContext: context || null
    };
  },

  // Generate chatbot response using rule-based system
  async chat(userId, message, context = null) {
    if (!message || message.trim().length === 0) {
      throw new Error('Message is required');
    }

    try {
      // Get financial context
      const financialSummary = await this.getFinancialSummary(userId, context);

      // Use keyword matching to generate response
      const reply = findBestMatch(message, financialSummary);

      return reply;

    } catch (error) {
      console.error('Chatbot Error:', error);
      return "I'm here to help with your finances! Ask me about budgeting, saving, debt management, or investing. 💡";
    }
  },

  // Clear chatbot history (not needed for rule-based, but keeping for compatibility)
  clearChatHistory(userId) {
    // No-op for rule-based system
    return true;
  },


  // =========================================================
  // INSIGHTS ENGINE (FIXED)
  // =========================================================

  async generateInsights(userId, startDate, endDate, scores) {
    const insights = [];

    try {
      // Budget adherence insights
      if (scores.budgetAdherence && scores.budgetAdherence.score >= 35) {
        insights.push({ 
          type: "success", 
          message: "🎉 Excellent! You're staying within your budgets" 
        });
      } else if (scores.budgetAdherence && scores.budgetAdherence.score >= 25) {
        insights.push({ 
          type: "warning", 
          message: "⚠️ You're close to budget limits in some categories" 
        });
      } else if (scores.budgetAdherence) {
        insights.push({ 
          type: "danger", 
          message: "❗ You've exceeded budgets in multiple categories" 
        });
      }

      // Consistency insights
      if (scores.consistencyScore && scores.consistencyScore.score >= 16) {
        insights.push({ 
          type: "success", 
          message: "📊 Great job tracking expenses regularly!" 
        });
      } else if (scores.consistencyScore && scores.consistencyScore.score >= 8) {
        insights.push({ 
          type: "info", 
          message: "💡 Try logging expenses daily for better insights" 
        });
      } else if (scores.consistencyScore) {
        insights.push({ 
          type: "warning", 
          message: "📝 Improve tracking consistency for better control" 
        });
      }

      // Top spending category
      const topCategory = await prisma.expense.groupBy({
        by: ["categoryId"],
        where: { 
          userId: Number(userId), 
          date: { 
            gte: new Date(startDate), 
            lte: new Date(endDate) 
          } 
        },
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 1
      });

      if (topCategory.length > 0) {
        const category = await prisma.category.findUnique({
          where: { id: topCategory[0].categoryId },
          select: { name: true }
        });

        const totalSpent = await prisma.expense.aggregate({
          where: { 
            userId: Number(userId), 
            date: { 
              gte: new Date(startDate), 
              lte: new Date(endDate) 
            } 
          },
          _sum: { amount: true }
        });

        const topAmount = parseFloat(topCategory[0]._sum.amount || 0);
        const total = parseFloat(totalSpent._sum.amount || 0);
        
        if (total > 0) {
          const pct = Math.round((topAmount / total) * 100);

          if (pct > 50) {
            insights.push({ 
              type: "info", 
              message: `💰 ${category?.name || 'Unknown'} is ${pct}% of your spending — consider reducing it` 
            });
          } else {
            insights.push({ 
              type: "info", 
              message: `💰 Top spending: ${category?.name || 'Unknown'} (${pct}%)` 
            });
          }
        }
      }

      return insights;

    } catch (error) {
      console.error('Error generating insights:', error);
      return [{
        type: "info",
        message: "Keep tracking your expenses to get personalized insights!"
      }];
    }
  },

  // =========================================================
  // MAIN HEALTH SCORE CALCULATION (FIXED)
  // =========================================================

  async getHealthScore(userId) {
    try {
      // Calculate date range (current month)
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const startDate = firstDay.toISOString().split('T')[0];
      const endDate = lastDay.toISOString().split('T')[0];

      // Calculate all components
      const budgetAdherence = await this.calculateBudgetAdherence(userId, startDate, endDate);
      const savingsRate = await this.calculateSavingsRate(userId, startDate, endDate);
      const consistencyScore = await this.calculateConsistencyScore(userId, startDate, endDate);
      const categoryBalance = await this.calculateCategoryBalance(userId, startDate, endDate);

      // Calculate overall score (max 100)
      const overallScore = Math.min(100, Math.round(
        budgetAdherence.score +
        savingsRate.score +
        consistencyScore.score +
        categoryBalance.score
      ));

      // Generate insights
      const insights = await this.generateInsights(userId, startDate, endDate, {
        budgetAdherence,
        savingsRate,
        consistencyScore,
        categoryBalance
      });

      return {
        overallScore,
        breakdown: {
          budgetAdherence: budgetAdherence.score,
          savingsRate: savingsRate.score,
          consistencyScore: consistencyScore.score,
          categoryBalance: categoryBalance.score
        },
        details: {
          budgetAdherence,
          savingsRate,
          consistencyScore,
          categoryBalance
        },
        insights,
        period: {
          startDate,
          endDate,
          month: now.toLocaleString("default", { month: "long", year: "numeric" })
        }
      };

    } catch (error) {
      console.error('Error calculating health score:', error);
      throw error;
    }
  },
}

module.exports = UserProfileModel;