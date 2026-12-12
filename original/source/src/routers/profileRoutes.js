const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const UserProfileModel = require('../models/userProfile');
const { authenticateToken } = require('../middleware/auth.middleware');

// ✅ Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'public/uploads/profile-pictures');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) return cb(null, true);
    cb(new Error('Only JPEG and PNG images are allowed'));
  }
});

// GET /profile/preferences
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    const prefs = await UserProfileModel.getPreferences(req.user.id);
    res.json(prefs || { theme: 'light' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /profile/preferences
router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const { theme } = req.body;
    if (!theme || !['light', 'dark'].includes(theme)) {
      return res.status(400).json({ error: 'Invalid theme value' });
    }
    const updated = await UserProfileModel.updatePreferences(req.user.id, { theme });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /profile
router.get('/', authenticateToken, async (req, res) => {
  try {
    const profile = await UserProfileModel.getProfile(req.user.id);
    if (!profile) return res.status(404).json({ error: 'Profile not found' });
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /profile
router.put('/', authenticateToken, async (req, res) => {
  try {
    const { username, email } = req.body;
    if (!username || username.trim().length < 2)
      return res.status(400).json({ error: 'Username must be at least 2 characters' });
    if (!email || !email.includes('@') || !email.includes('.'))
      return res.status(400).json({ error: 'Invalid email format' });

    const updatedProfile = await UserProfileModel.updateProfile(req.user.id, {
      username: username.trim(),
      email: email.trim()
    });

    res.json({ success: true, message: 'Profile updated', profile: updatedProfile });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /profile/password
router.put('/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ error: 'Both passwords are required' });
    if (newPassword.length < 6)
      return res.status(400).json({ error: 'New password must be at least 6 characters' });

    await UserProfileModel.updatePassword(req.user.id, currentPassword, newPassword);
    res.json({ success: true, message: 'Password updated' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /profile/picture
router.post('/picture', authenticateToken, upload.single('profilePicture'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const pictureUrl = `/uploads/profile-pictures/${req.file.filename}`;

    // Delete old picture
    const currentProfile = await UserProfileModel.getProfile(req.user.id);
    if (currentProfile.profile_picture_url?.startsWith('/uploads')) {
      const oldPath = path.join(__dirname, '..', 'public', currentProfile.profile_picture_url.replace(/^\//, ""));
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const updatedProfile = await UserProfileModel.updateProfilePicture(req.user.id, pictureUrl);

    res.json({
      success: true,
      message: 'Profile picture uploaded',
      profile_picture_url: updatedProfile.profile_picture_url
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /profile/picture (avatar)
router.put('/picture', authenticateToken, async (req, res) => {
  try {
    const { avatarUrl } = req.body;
    if (!avatarUrl) return res.status(400).json({ error: 'Avatar URL required' });

    const updatedProfile = await UserProfileModel.updateProfilePicture(req.user.id, avatarUrl);

    res.json({
      success: true,
      message: 'Avatar updated',
      profile_picture_url: updatedProfile.profile_picture_url
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /profile/picture
router.delete('/picture', authenticateToken, async (req, res) => {
  try {
    const currentProfile = await UserProfileModel.getProfile(req.user.id);
    if (currentProfile.profile_picture_url?.startsWith('/uploads')) {
      const pathToDelete = path.join(__dirname, '..', 'public', currentProfile.profile_picture_url.replace(/^\//, ""));
      if (fs.existsSync(pathToDelete)) fs.unlinkSync(pathToDelete);
    }

    await UserProfileModel.deleteProfilePicture(req.user.id);

    res.json({ success: true, message: 'Profile picture deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /profile
router.delete('/', authenticateToken, async (req, res) => {
  try {
    const currentProfile = await UserProfileModel.getProfile(req.user.id);
    if (currentProfile.profile_picture_url?.startsWith('/uploads')) {
      const pathToDelete = path.join(__dirname, '..', 'public', currentProfile.profile_picture_url.replace(/^\//, ""));
      if (fs.existsSync(pathToDelete)) fs.unlinkSync(pathToDelete);
    }

    await UserProfileModel.deleteAccount(req.user.id);

    res.json({ success: true, message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /profile/health-score
router.get('/health-score', authenticateToken, async (req, res) => {
  try {
    // You must implement this function depending on your data
    const healthScore = await UserProfileModel.getHealthScore(req.user.id);

    if (!healthScore) {
      return res.status(404).json({ error: "Health score not found" });
    }

    res.json(healthScore);

  } catch (error) {
    console.error("Health score error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
