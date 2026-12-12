const prisma = require('./prismaClient');
const { Prisma } = require('@prisma/client');

class FeedbackModel {
  /**
   * Create new feedback
   */
  static async create(userId, data) {
    try {
      const feedback = await prisma.feedback.create({
        data: {
          userId,
          rating: data.rating,
          title: data.title || null,
          comment: data.comment,
          isAnonymous: data.isAnonymous !== undefined ? data.isAnonymous : true,
          userAgent: data.userAgent || null,
          ipAddress: data.ipAddress || null,
        },
      });
      return feedback;
    } catch (error) {
      throw new Error(`Error creating feedback: ${error.message}`);
    }
  }

  /**
   * Get all public feedback (not removed)
   */
  static async getAllPublic() {
    try {
      const feedbacks = await prisma.feedback.findMany({
        where: {
          isRemoved: false,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          responses: {
            include: {
              admin: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Format feedback to handle anonymous users
      return feedbacks.map(feedback => ({
        id: feedback.id,
        userName: feedback.isAnonymous ? 'Anonymous User' : feedback.user.name,
        userEmail: feedback.isAnonymous ? null : feedback.user.email,
        rating: feedback.rating,
        title: feedback.title,
        comment: feedback.comment,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt,
        helpfulCount: feedback.helpfulCount,
        notHelpfulCount: feedback.notHelpfulCount,
        responses: feedback.responses,
        isOwner: false, // Will be set by controller
      }));
    } catch (error) {
      throw new Error(`Error fetching public feedback: ${error.message}`);
    }
  }

  /**
   * Get feedback by ID
   */
  static async getById(id) {
    try {
      const feedback = await prisma.feedback.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          responses: {
            include: {
              admin: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });
      return feedback;
    } catch (error) {
      throw new Error(`Error fetching feedback: ${error.message}`);
    }
  }

  /**
   * Get feedback by user ID
   */
  static async getByUserId(userId) {
    try {
      const feedbacks = await prisma.feedback.findMany({
        where: {
          userId,
          isRemoved: false,
        },
        include: {
          responses: {
            include: {
              admin: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
      return feedbacks;
    } catch (error) {
      throw new Error(`Error fetching user feedback: ${error.message}`);
    }
  }

  /**
   * Update feedback
   */
  static async update(id, userId, data) {
    try {
      // Check if user owns this feedback
      const feedback = await prisma.feedback.findUnique({
        where: { id },
      });

      if (!feedback) {
        throw new Error('Feedback not found');
      }

      if (feedback.userId !== userId) {
        throw new Error('Unauthorized to update this feedback');
      }

      const updated = await prisma.feedback.update({
        where: { id },
        data: {
          rating: data.rating,
          title: data.title,
          comment: data.comment,
          isAnonymous: data.isAnonymous,
        },
      });
      return updated;
    } catch (error) {
      throw new Error(`Error updating feedback: ${error.message}`);
    }
  }

  /**
   * Delete feedback (soft delete)
   */
  static async delete(id, userId) {
    try {
      // Check if user owns this feedback
      const feedback = await prisma.feedback.findUnique({
        where: { id },
      });

      if (!feedback) {
        throw new Error('Feedback not found');
      }

      if (feedback.userId !== userId) {
        throw new Error('Unauthorized to delete this feedback');
      }

      // Soft delete
      await prisma.feedback.delete({
        where: { id },
      });
      return true;
    } catch (error) {
      throw new Error(`Error deleting feedback: ${error.message}`);
    }
  }

  /**
   * Get feedback statistics
   */
  static async getStatistics() {
    try {
      const stats = await prisma.feedback.aggregate({
        where: {
          isRemoved: false,
        },
        _count: true,
        _avg: {
          rating: true,
        },
      });

      const ratingDistribution = await prisma.feedback.groupBy({
        by: ['rating'],
        where: {
          isRemoved: false,
        },
        _count: true,
      });

      const distribution = {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0,
      };

      ratingDistribution.forEach(item => {
        distribution[item.rating] = item._count;
      });

      return {
        totalFeedback: stats._count,
        averageRating: stats._avg.rating || 0,
        fiveStarCount: distribution[5],
        fourStarCount: distribution[4],
        threeStarCount: distribution[3],
        twoStarCount: distribution[2],
        oneStarCount: distribution[1],
      };
    } catch (error) {
      throw new Error(`Error fetching statistics: ${error.message}`);
    }
  }

  /**
   * Admin: Get moderation queue (flagged and low-rated feedback)
   */
  static async getModerationQueue() {
    try {
      const feedbacks = await prisma.feedback.findMany({
        where: {
          OR: [
            { isFlagged: true },
            { rating: { lte: 2 } },
          ],
          isRemoved: false,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: [
          { isFlagged: 'desc' },
          { rating: 'asc' },
          { createdAt: 'desc' },
        ],
      });

      return feedbacks.map(feedback => ({
        ...feedback,
        moderationPriority: feedback.isFlagged ? 'flagged' : feedback.rating <= 2 ? 'low_rating' : 'normal',
      }));
    } catch (error) {
      throw new Error(`Error fetching moderation queue: ${error.message}`);
    }
  }

  /**
   * Admin: Remove feedback
   */
  static async adminRemove(feedbackId, adminId, removalReason) {
    try {
      const updated = await prisma.feedback.update({
        where: { id: feedbackId },
        data: {
          isRemoved: true,
          removedBy: adminId,
          removedAt: new Date(),
          removalReason: removalReason || 'Removed by admin',
        },
      });
      return updated;
    } catch (error) {
      throw new Error(`Error removing feedback: ${error.message}`);
    }
  }

  /**
   * Admin: Flag feedback
   */
  static async adminFlag(feedbackId) {
    try {
      const updated = await prisma.feedback.update({
        where: { id: feedbackId },
        data: {
          isFlagged: true,
        },
      });
      return updated;
    } catch (error) {
      throw new Error(`Error flagging feedback: ${error.message}`);
    }
  }

  /**
   * Admin: Unflag feedback
   */
  static async adminUnflag(feedbackId) {
    try {
      const updated = await prisma.feedback.update({
        where: { id: feedbackId },
        data: {
          isFlagged: false,
        },
      });
      return updated;
    } catch (error) {
      throw new Error(`Error unflagging feedback: ${error.message}`);
    }
  }

  /**
   * Add admin response to feedback
   */
  static async addResponse(feedbackId, adminId, responseText) {
    try {
      const response = await prisma.feedbackResponse.create({
        data: {
          feedbackId,
          adminId,
          response: responseText,
        },
      });
      return response;
    } catch (error) {
      throw new Error(`Error adding response: ${error.message}`);
    }
  }

  /**
   * Vote helpful/not helpful on feedback
   */
  static async vote(feedbackId, userId, isHelpful) {
    try {
      // Check if user already voted
      const existingVote = await prisma.feedbackHelpfulVote.findUnique({
        where: {
          feedbackId_userId: {
            feedbackId,
            userId,
          },
        },
      });

      if (existingVote) {
        // Update existing vote
        if (existingVote.isHelpful !== isHelpful) {
          await prisma.feedbackHelpfulVote.update({
            where: {
              id: existingVote.id,
            },
            data: {
              isHelpful,
            },
          });
        }
      } else {
        // Create new vote
        await prisma.feedbackHelpfulVote.create({
          data: {
            feedbackId,
            userId,
            isHelpful,
          },
        });
      }

      return true;
    } catch (error) {
      throw new Error(`Error voting on feedback: ${error.message}`);
    }
  }
}

module.exports = FeedbackModel;
