import { NextFunction, Response } from 'express';
import { getPersistenceAdapter } from '../services/persistence';
import { AuthenticatedRequest } from '../middleware/requireAuth';
import { createError } from '../middleware/errorHandler';

const persistence = getPersistenceAdapter();

export class DiscoveryController {
  async feed(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw createError('Unauthorized', 401);
      }
      const feed = await persistence.listFeed(req.auth.userId);
      res.json({
        feed: feed.map((profile) => ({
          ...profile,
          createdAt: profile.createdAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        })),
      });
    } catch (error) {
      next(error);
    }
  }

  async like(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw createError('Unauthorized', 401);
      }
      const { to_profile_id: toProfileId } = req.body;
      if (!toProfileId) {
        throw createError('to_profile_id is required', 400);
      }
      const targetProfile = await persistence.getProfileById(toProfileId);
      if (!targetProfile) {
        throw createError('Target profile not found', 404);
      }
      const { matched, matchId } = await persistence.createLike(req.auth.userId, targetProfile.userId);
      res.json({ matched, match_id: matchId });
    } catch (error) {
      next(error);
    }
  }

  async matches(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw createError('Unauthorized', 401);
      }
      const matches = await persistence.listMatches(req.auth.userId);
      res.json({ matches });
    } catch (error) {
      next(error);
    }
  }
}
