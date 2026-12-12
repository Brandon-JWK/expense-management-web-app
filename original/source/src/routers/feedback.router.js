const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { authenticateToken } = require('../middleware/auth.middleware');

// GET all feedback
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const currentUserId = req.user.id;
    
    const feedbacks = await prisma.feedback.findMany({
      where: {
        isRemoved: false
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Format the response to match your frontend expectations
    const formattedFeedbacks = feedbacks.map(feedback => ({
      id: feedback.id,
      rating: feedback.rating,
      title: feedback.title,
      comment: feedback.comment,
      isanonymous: feedback.isAnonymous,
      created_at: feedback.createdAt,
      user_id: feedback.userId,
      display_name: (feedback.isAnonymous && feedback.userId !== currentUserId) 
        ? 'Anonymous User' 
        : feedback.user.name
    }));

    res.json({ 
      success: true, 
      data: formattedFeedbacks 
    });
  } catch (error) {
    console.error('Error fetching feedback:', error);
    next(error);
  }
});

// GET user's own feedback
router.get('/my-feedback', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    const feedbacks = await prisma.feedback.findMany({
      where: {
        userId: userId,
        isRemoved: false
      },
      include: {
        user: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const formattedFeedbacks = feedbacks.map(feedback => ({
      id: feedback.id,
      rating: feedback.rating,
      title: feedback.title,
      comment: feedback.comment,
      isanonymous: feedback.isAnonymous,
      created_at: feedback.createdAt,
      user_id: feedback.userId,
      display_name: feedback.user.name
    }));

    res.json({ 
      success: true, 
      data: formattedFeedbacks 
    });
  } catch (error) {
    console.error('Error fetching user feedback:', error);
    next(error);
  }
});

// POST new feedback or UPDATE existing
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { id, rating, title, comment, isAnonymous } = req.body;
    const userId = req.user.id;

    // Validation
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ 
        success: false, 
        message: 'Rating must be between 1 and 5' 
      });
    }

    if (!comment || comment.trim().length < 1) {
      return res.status(400).json({ 
        success: false, 
        message: 'Comment is required' 
      });
    }

    if (id) {
      // UPDATE existing feedback
      const existingFeedback = await prisma.feedback.findFirst({
        where: {
          id: id,
          userId: userId
        }
      });

      if (!existingFeedback) {
        return res.status(404).json({ 
          success: false, 
          message: 'Feedback not found or unauthorized' 
        });
      }

      const updatedFeedback = await prisma.feedback.update({
        where: { id: id },
        data: {
          rating: rating,
          title: title || null,
          comment: comment.trim(),
          isAnonymous: isAnonymous || false
        }
      });

      return res.json({ 
        success: true, 
        message: 'Feedback updated successfully',
        data: updatedFeedback 
      });
    } else {
      // CREATE new feedback
      const newFeedback = await prisma.feedback.create({
        data: {
          userId: userId,
          rating: rating,
          title: title || null,
          comment: comment.trim(),
          isAnonymous: isAnonymous || false
        }
      });

      res.status(201).json({ 
        success: true, 
        message: 'Feedback submitted successfully',
        data: newFeedback 
      });
    }
  } catch (error) {
    console.error('Error saving feedback:', error);
    next(error);
  }
});

// DELETE feedback
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const feedbackId = req.params.id;
    const userId = req.user.id;

    // Check if feedback exists and belongs to user
    const existingFeedback = await prisma.feedback.findFirst({
      where: {
        id: feedbackId,
        userId: userId
      }
    });

    if (!existingFeedback) {
      return res.status(404).json({ 
        success: false, 
        message: 'Feedback not found or unauthorized' 
      });
    }

    // Soft delete by marking as removed
    await prisma.feedback.update({
      where: { id: feedbackId },
      data: {
        isRemoved: true,
        removedAt: new Date(),
        removedBy: userId
      }
    });

    // OR hard delete (uncomment if you prefer):
    // await prisma.feedback.delete({
    //   where: { id: feedbackId }
    // });

    res.json({ 
      success: true, 
      message: 'Feedback deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    next(error);
  }
});

// GET feedback statistics
router.get('/statistics', async (req, res, next) => {
  try {
    const stats = await prisma.feedback.aggregate({
      where: {
        isRemoved: false
      },
      _count: true,
      _avg: {
        rating: true
      }
    });

    const ratingCounts = await prisma.feedback.groupBy({
      by: ['rating'],
      where: {
        isRemoved: false
      },
      _count: true
    });

    const ratingCountMap = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    };

    ratingCounts.forEach(item => {
      ratingCountMap[item.rating] = item._count;
    });

    res.json({
      success: true,
      data: {
        totalFeedback: stats._count,
        averageRating: stats._avg.rating || 0,
        fiveStarCount: ratingCountMap[5],
        fourStarCount: ratingCountMap[4],
        threeStarCount: ratingCountMap[3],
        twoStarCount: ratingCountMap[2],
        oneStarCount: ratingCountMap[1]
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    next(error);
  }
});

module.exports = router;
