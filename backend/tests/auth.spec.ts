import { describe, expect, it } from 'vitest';
import { GoogleAuthService } from '../src/services/GoogleAuthService';

const encodeToken = (payload: Record<string, unknown>) => Buffer.from(JSON.stringify(payload)).toString('base64url');

describe('GoogleAuthService', () => {
  it('verifies an offline token and issues a verification id', async () => {
    const service = new GoogleAuthService();
    const token = encodeToken({ sub: 'user-123', email: 'demo@example.com', name: 'Demo User' });
    const { verificationId, claims } = await service.verifyIdToken(token);
    expect(claims.sub).toBe('user-123');
    const resolved = service.consumeVerification(verificationId);
    expect(resolved?.email).toBe('demo@example.com');
  });

  it('rejects invalid payloads', async () => {
    const service = new GoogleAuthService();
    await expect(service.verifyIdToken('invalid')).rejects.toThrow();
  });
});
