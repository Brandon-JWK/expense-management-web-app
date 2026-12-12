/**
 * Gamification Setup Script
 * Run this once to seed all badges and achievements into the database
 * 
 * Usage: node scripts/setup-gamification.js
 */

const GamificationModel = require('../../models/Gamification.model');

async function setupGamification() {
  console.log('🎮 Setting up gamification system...\n');

  try {
    // Seed badges and achievements
    const result = await GamificationModel.seedBadgesAndAchievements();
    
    if (result.success) {
      console.log('✅ Gamification system setup complete!\n');
      console.log('📊 Summary:');
      console.log('   - All badges have been added to the database');
      console.log('   - All achievements have been added to the database');
      console.log('   - Users can now start earning badges and completing achievements!\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

setupGamification();