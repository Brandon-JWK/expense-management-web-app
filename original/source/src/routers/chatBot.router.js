const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const UserProfileModel = require('../models/userProfile');

// POST /api/chatbot - Send a message to the AI
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { message } = req.body;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Call the fixed chat method in the model
    const reply = await UserProfileModel.chat(userId, message);

    res.json({ reply });
  } catch (error) {
    console.error('Chatbot Route Error:', error);
    res.status(500).json({ 
      error: 'Failed to generate response',
      reply: 'Sorry, I encountered an internal error. Please try again later.' 
    });
  }
});

// DELETE /api/chatbot/history - Clear a user's specific history
router.delete('/history', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;
    UserProfileModel.clearChatHistory(userId);
    res.json({ message: 'Conversation history cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear history' });
  }
});

module.exports = router;