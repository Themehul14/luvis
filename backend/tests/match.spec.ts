import { describe, expect, it } from 'vitest';
import { InMemoryPersistence } from '../src/services/persistence';

const persistence = new InMemoryPersistence();

describe('Matching logic', () => {
  it('creates a match when likes are reciprocal', async () => {
    const alice = await persistence.upsertUser({ address: '0xalice', provider: 'google', email: 'alice@example.com' });
    const bob = await persistence.upsertUser({ address: '0xbob', provider: 'google', email: 'bob@example.com' });

    await persistence.createLike(alice.id, bob.id);
    const result = await persistence.createLike(bob.id, alice.id);

    expect(result.matched).toBe(true);
    expect(result.matchId).toBeDefined();

    const matches = await persistence.listMatches(alice.id);
    expect(matches).toHaveLength(1);
  });
});
