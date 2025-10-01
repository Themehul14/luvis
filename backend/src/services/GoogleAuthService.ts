import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { randomUUID } from 'crypto';
import { logger } from '../utils/logger';

export interface GoogleClaims {
  sub: string;
  email?: string | null;
  name?: string | null;
  picture?: string | null;
}

export class GoogleAuthService {
  private client: OAuth2Client | null;
  private pending = new Map<string, { claims: GoogleClaims; expiresAt: number }>();

  constructor() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    this.client = clientId ? new OAuth2Client(clientId) : null;
  }

  async verifyIdToken(idToken: string): Promise<{ verificationId: string; claims: GoogleClaims }> {
    const claims = await this.verify(idToken);
    const verificationId = randomUUID();
    this.pending.set(verificationId, {
      claims,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return { verificationId, claims };
  }

  consumeVerification(verificationId: string): GoogleClaims | null {
    const stored = this.pending.get(verificationId);
    if (!stored) {
      return null;
    }
    if (stored.expiresAt < Date.now()) {
      this.pending.delete(verificationId);
      return null;
    }
    this.pending.delete(verificationId);
    return stored.claims;
  }

  private async verify(idToken: string): Promise<GoogleClaims> {
    if (this.client) {
      try {
        const options: { idToken: string; audience?: string | string[] } = { idToken };
        const audience = process.env.GOOGLE_CLIENT_ID;
        if (audience) {
          options.audience = audience;
        }
        const ticket = await this.client.verifyIdToken(options);
        const payload = ticket.getPayload();
        if (!payload || !payload.sub) {
          throw new Error('Missing Google subject');
        }
        return this.normalizeClaims(payload);
      } catch (error) {
        logger.error('Failed to verify Google token with OAuth2Client', error);
        throw error;
      }
    }

    // Offline fallback for development and tests: accept base64url JSON string containing the payload.
    try {
      const decoded = Buffer.from(idToken, 'base64url').toString('utf-8');
      const payload = JSON.parse(decoded) as TokenPayload;
      if (!payload.sub) {
        throw new Error('Missing subject in offline token');
      }
      return this.normalizeClaims(payload);
    } catch (error) {
      throw new Error('Invalid Google token payload');
    }
  }

  private normalizeClaims(payload: TokenPayload): GoogleClaims {
    return {
      sub: payload.sub!,
      email: payload.email ?? null,
      name: payload.name ?? payload.email ?? null,
      picture: payload.picture ?? null,
    };
  }
}
