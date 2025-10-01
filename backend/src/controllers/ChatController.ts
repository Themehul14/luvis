import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/requireAuth';
import { createError } from '../middleware/errorHandler';
import { getPersistenceAdapter } from '../services/persistence';
import { ChatCryptoService } from '../services/ChatCryptoService';
import { WalrusService } from '../services/WalrusService';

const persistence = getPersistenceAdapter();
const cryptoService = new ChatCryptoService();
const walrus = new WalrusService();

export class ChatController {
  async threads(req: AuthenticatedRequest, res: Response, next: NextFunction) {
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

  async history(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw createError('Unauthorized', 401);
      }
      const matchId = req.query.match_id as string;
      if (!matchId) {
        throw createError('match_id is required', 400);
      }
      const match = await persistence.getMatch(matchId);
      if (!match) {
        throw createError('Match not found', 404);
      }
      const messages = await persistence.listMessages(matchId);
      res.json({ messages });
    } catch (error) {
      next(error);
    }
  }

  async send(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.auth) {
        throw createError('Unauthorized', 401);
      }
      const { match_id: matchId, plaintext } = req.body;
      if (!matchId || !plaintext) {
        throw createError('match_id and plaintext are required', 400);
      }
      const match = await persistence.getMatch(matchId);
      if (!match) {
        throw createError('Match not found', 404);
      }
      if (match.userAId !== req.auth.userId && match.userBId !== req.auth.userId) {
        throw createError('Forbidden', 403);
      }

      const existingKey = await persistence.getChatKey(matchId);
      let keyBuffer: Buffer;
      if (!existingKey) {
        keyBuffer = cryptoService.generateKey();
        await persistence.getOrCreateChatKey(matchId, keyBuffer.toString('base64'));
      } else {
        keyBuffer = Buffer.from(existingKey.sealedKey, 'base64');
      }

      const { ciphertext, nonce } = cryptoService.encrypt(plaintext, keyBuffer);
      const upload = await walrus.upload(ciphertext);

      const message = await persistence.saveMessage({
        matchId,
        senderId: req.auth.userId,
        cid: upload.cid,
        nonce: nonce.toString('base64'),
        plaintext,
      });

      const io = req.app.get('io');
      if (io) {
        const room = `match:${matchId}`;
        io.to(room).emit('chat:new_message', {
          matchId,
          message,
        });
      }

      res.status(201).json({
        message,
        upload,
      });
    } catch (error) {
      next(error);
    }
  }
}
