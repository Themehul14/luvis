import { NextFunction, Response } from 'express';
import { sponsorExecute } from '../lib/sui';
import { WalrusService } from '../services/WalrusService';
import { getPersistenceAdapter } from '../services/persistence';
import { AuthenticatedRequest } from '../middleware/requireAuth';
import { createError } from '../middleware/errorHandler';
import { z } from 'zod';

const persistence = getPersistenceAdapter();
const walrus = new WalrusService();

const profileSchema = z.object({
  displayName: z.string().min(1),
  bio: z.string().min(10),
  gender: z.string(),
  age: z.number().int().min(18).max(120),
  location: z.string().optional(),
  interests: z.array(z.string()).default([]),
  images: z.array(z.string()).min(1).max(4),
});

export class ProfileController {
  async upsert(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const auth = req.auth;
      if (!auth) {
        throw createError('Unauthorized', 401);
      }
      const parsed = profileSchema.parse(req.body);
      const imageUploads = await Promise.all(
        parsed.images.map(async (image) => {
          const base64 = image.includes(',') ? image.split(',').pop() ?? '' : image;
          const buffer = Buffer.from(base64, 'base64');
          const uploaded = await walrus.upload(buffer);
          return uploaded;
        })
      );

      const transaction = await sponsorExecute('create', [auth.address, parsed.displayName]);

      const profile = await persistence.createOrUpdateProfile(auth.userId, {
        displayName: parsed.displayName,
        bio: parsed.bio,
        gender: parsed.gender,
        age: parsed.age,
        location: parsed.location ?? null,
        interests: parsed.interests,
        imageCids: imageUploads.map((upload) => upload.cid),
        walrusBundleId: imageUploads[0]?.bundleId ?? null,
        suiAddress: auth.address,
        onChainId: transaction.digest,
        active: true,
      });

      res.json({
        profile: {
          ...profile,
          createdAt: profile.createdAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        },
        transaction,
      });
    } catch (error) {
      next(error);
    }
  }

  async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const auth = req.auth;
      if (!auth) {
        throw createError('Unauthorized', 401);
      }
      const profile = await persistence.getProfileByUserId(auth.userId);
      if (!profile) {
        res.status(404).json({ message: 'Profile not found' });
        return;
      }
      res.json({
        profile: {
          ...profile,
          createdAt: profile.createdAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
