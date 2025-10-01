import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const encodeToken = (payload: Record<string, unknown>) => Buffer.from(JSON.stringify(payload)).toString('base64url');

const sampleImage = Buffer.from('demo-image');

describe('End-to-end flow', () => {
  const { app, server, io } = createApp();

  afterAll(() => {
    io.close();
    server.close();
  });

  const login = async (sub: string, email: string) => {
    const agent = request(app);
    const verify = await agent.post('/api/auth/google/verify').send({ id_token: encodeToken({ sub, email, name: sub }) });
    const complete = await agent.post('/api/auth/zklogin/complete').send({ verificationId: verify.body.verificationId });
    return { jwt: complete.body.jwt, agent };
  };

  const createProfile = async (agent: request.SuperTest<request.Test>, token: string, overrides: Partial<any> = {}) => {
    const payload = {
      displayName: overrides.displayName ?? 'Demo',
      bio: overrides.bio ?? 'Web3 dating pioneer',
      gender: overrides.gender ?? 'Non-binary',
      age: overrides.age ?? 28,
      location: overrides.location ?? 'Earth',
      interests: overrides.interests ?? ['zkLogin', 'Move'],
      images: [sampleImage.toString('base64')],
    };
    const response = await agent.post('/api/profile').set('Authorization', `Bearer ${token}`).send(payload);
    expect(response.status).toBe(200);
    return response.body.profile;
  };

  it('authenticates, creates profiles, matches and chats', async () => {
    const alice = await login('alice', 'alice@example.com');
    const bob = await login('bob', 'bob@example.com');

    const aliceProfile = await createProfile(alice.agent, alice.jwt, { displayName: 'Alice' });
    const bobProfile = await createProfile(bob.agent, bob.jwt, { displayName: 'Bob' });

    const feedForAlice = await alice.agent
      .get('/api/match/feed')
      .set('Authorization', `Bearer ${alice.jwt}`);
    expect(feedForAlice.body.feed.some((item: any) => item.id === bobProfile.id)).toBe(true);

    await alice.agent
      .post('/api/match/like')
      .set('Authorization', `Bearer ${alice.jwt}`)
      .send({ to_profile_id: bobProfile.id });

    const bobLike = await bob.agent
      .post('/api/match/like')
      .set('Authorization', `Bearer ${bob.jwt}`)
      .send({ to_profile_id: aliceProfile.id });

    expect(bobLike.body.matched).toBe(true);
    const matchId = bobLike.body.match_id;
    expect(matchId).toBeDefined();

    const historyBefore = await alice.agent
      .get('/api/chat/history')
      .set('Authorization', `Bearer ${alice.jwt}`)
      .query({ match_id: matchId });
    expect(historyBefore.body.messages).toHaveLength(0);

    const send = await alice.agent
      .post('/api/chat/send')
      .set('Authorization', `Bearer ${alice.jwt}`)
      .send({ match_id: matchId, plaintext: 'hi bob' });

    expect(send.status).toBe(201);

    const historyAfter = await bob.agent
      .get('/api/chat/history')
      .set('Authorization', `Bearer ${bob.jwt}`)
      .query({ match_id: matchId });
    expect(historyAfter.body.messages.length).toBeGreaterThan(0);
  });
});
