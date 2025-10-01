import { Request, Response, NextFunction } from 'express';
import { GoogleAuthService } from '../services/GoogleAuthService';
import { deriveSuiAddressFromSeed } from '../lib/sui';
import { getPersistenceAdapter } from '../services/persistence';
import { SessionService } from '../services/SessionService';
import { createError } from '../middleware/errorHandler';

const persistence = getPersistenceAdapter();
const sessionService = new SessionService(persistence);
const googleAuthService = new GoogleAuthService();

export class AuthController {
  async verifyGoogleToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id_token: idToken } = req.body;
      if (!idToken) {
        throw createError('id_token is required', 400);
      }
      const { verificationId, claims } = await googleAuthService.verifyIdToken(idToken);
      res.json({ verificationId, claims });
    } catch (error) {
      next(error);
    }
  }

  async completeZkLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { verificationId } = req.body;
      if (!verificationId) {
        throw createError('verificationId is required', 400);
      }
      const claims = googleAuthService.consumeVerification(verificationId);
      if (!claims) {
        throw createError('Verification window expired', 400);
      }

      const suiAddress = deriveSuiAddressFromSeed(claims.sub);
      const user = await persistence.upsertUser({
        address: suiAddress,
        email: claims.email ?? null,
        provider: 'google',
        displayName: claims.name ?? null,
        photoUrl: claims.picture ?? null,
      });

      await persistence.updateUserProfileMeta(user.id, {
        displayName: claims.name ?? null,
        photoUrl: claims.picture ?? null,
      });

      const { token, expiresAt } = await sessionService.createSession({
        userId: user.id,
        address: suiAddress,
      });

      res.json({
        jwt: token,
        suiAddress,
        expiresAt: expiresAt.toISOString(),
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          photoUrl: user.photoUrl,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
