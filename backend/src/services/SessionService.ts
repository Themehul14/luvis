import jwt from 'jsonwebtoken';
import { PersistenceAdapter } from './persistence';

const SESSION_DURATION = 7 * 24 * 60 * 60; // 7 days

export interface SessionPayload {
  userId: string;
  address: string;
}

export class SessionService {
  private secret: string;

  constructor(private persistence: PersistenceAdapter) {
    this.secret = process.env.JWT_SECRET ?? 'dev-secret';
  }

  async createSession(payload: SessionPayload): Promise<{ token: string; expiresAt: Date }> {
    const expiresAt = new Date(Date.now() + SESSION_DURATION * 1000);
    const token = jwt.sign(payload, this.secret, { expiresIn: SESSION_DURATION });
    await this.persistence.createSession(payload.userId, token, expiresAt);
    return { token, expiresAt };
  }

  async verify(token: string): Promise<SessionPayload | null> {
    try {
      const decoded = jwt.verify(token, this.secret) as SessionPayload;
      const session = await this.persistence.findSession(token);
      if (!session) {
        return null;
      }
      return decoded;
    } catch {
      return null;
    }
  }
}
