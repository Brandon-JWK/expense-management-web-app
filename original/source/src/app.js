const express = require('express');
const createError = require('http-errors');
const path = require('path');
require("./cron"); // make sure cron runs alongside your server
// Routers
const somethingRouter = require('./routers/Something.router');
const personRouter = require('./routers/Person.router');
const profileRouter = require('./routers/profileRoutes');
const authRouter = require('./routers/Auth.router');
const expenseRouter = require('./routers/Expense.router');
const categoryRouter = require('./routers/Category.router');
const budgetRouter = require('./routers/Budget.router');
const notificationRouter = require('./routers/Notification.router');
const notificationSettingRouter = require('./routers/NotificationSetting.router');
const healthScoreRouter = require('./routers/healthScore.router');
const gamificationRouter = require('./routers/Gamification.router');
const feedbackRouter = require('./routers/feedback.router');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve public folder
app.use(express.static(path.join(__dirname, 'public')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
// Routers

// Route Definitions
app.use('/somethings', somethingRouter);
app.use('/persons', personRouter);
app.use('/auth', authRouter);
app.use('/profile', profileRouter);
app.use('/expense', expenseRouter);
app.use('/category', categoryRouter);
app.use('/budget', budgetRouter);
app.use('/notification', notificationRouter);
app.use('/gamification', gamificationRouter);
// ... other routes ...
app.use('/api/notification-settings', notificationSettingRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/health-score', healthScoreRouter);
const chatbotRouter = require('./routers/chatBot.router');
   app.use('/api/chatbot', chatbotRouter);
// Default Route → login page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// 404 handler (Filters out browser noise like .well-known)
app.use((req, res, next) => {
  if (req.originalUrl.includes('.well-known') || req.originalUrl.includes('favicon.ico')) {
    return res.status(404).end();
  }
  next(createError(404, `Unknown resource ${req.method} ${req.originalUrl}`));
});

// Error handler
app.use((error, req, res, next) => {
  // Only log full stack trace for 500 errors
  if (error.status === 404) {
    console.warn(`404 Not Found: ${req.method} ${req.originalUrl}`);
  } else {
    console.error('SERVER ERROR:', error);
  }

  res
    .status(error.status || 500)
    .json({ 
        error: error.message || 'Unknown Server Error!',
        status: error.status || 500 
    });
});

module.exports = app;
