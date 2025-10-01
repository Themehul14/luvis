import { Request, Response, NextFunction } from 'express';
import { SessionService } from '../services/SessionService';
import { getPersistenceAdapter } from '../services/persistence';
import { createError } from './errorHandler';

const sessionService = new SessionService(getPersistenceAdapter());

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    address: string;
  };
}

export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const header = req.get('authorization');
    if (!header) {
      throw createError('Missing Authorization header', 401);
    }
    const [, token] = header.split(' ');
    if (!token) {
      throw createError('Invalid Authorization header', 401);
    }
    const payload = await sessionService.verify(token);
    if (!payload) {
      throw createError('Invalid or expired session', 401);
    }
    req.auth = payload;
    next();
  } catch (error) {
    next(error);
  }
};
