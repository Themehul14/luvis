import { randomUUID } from 'crypto';
import {
  ChatKeyRecord,
  LikeRecord,
  MatchRecord,
  MessageRecord,
  PersistenceAdapter,
  ProfileRecord,
  SessionRecord,
  UserRecord,
} from './types';

const now = () => new Date();

export class InMemoryPersistence implements PersistenceAdapter {
  private users = new Map<string, UserRecord>();
  private profiles = new Map<string, ProfileRecord>();
  private likes = new Map<string, LikeRecord>();
  private matches = new Map<string, MatchRecord>();
  private chatKeys = new Map<string, ChatKeyRecord>();
  private messages = new Map<string, MessageRecord[]>();
  private sessions = new Map<string, SessionRecord>();

  async upsertUser(user: Omit<UserRecord, 'id' | 'lastLogin'> & { lastLogin?: Date }): Promise<UserRecord> {
    let record = [...this.users.values()].find((u) => u.address === user.address || (user.email && u.email === user.email));
    if (!record) {
      record = {
        id: randomUUID(),
        address: user.address,
        email: user.email ?? null,
        provider: user.provider,
        displayName: user.displayName ?? null,
        photoUrl: user.photoUrl ?? null,
        lastLogin: user.lastLogin ?? now(),
      };
      this.users.set(record.id, record);
    } else {
      record.email = user.email ?? record.email ?? null;
      record.displayName = user.displayName ?? record.displayName ?? null;
      record.photoUrl = user.photoUrl ?? record.photoUrl ?? null;
      record.lastLogin = user.lastLogin ?? now();
    }

    return { ...record };
  }

  async updateUserProfileMeta(userId: string, meta: Partial<Pick<UserRecord, 'displayName' | 'photoUrl'>>): Promise<void> {
    const existing = this.users.get(userId);
    if (existing) {
      existing.displayName = meta.displayName ?? existing.displayName ?? null;
      existing.photoUrl = meta.photoUrl ?? existing.photoUrl ?? null;
    }
  }

  async createSession(userId: string, jwt: string, expiresAt: Date): Promise<SessionRecord> {
    const record: SessionRecord = {
      id: randomUUID(),
      userId,
      jwt,
      expiresAt,
      createdAt: now(),
    };
    this.sessions.set(record.jwt, record);
    return record;
  }

  async findSession(jwt: string): Promise<SessionRecord | null> {
    const session = this.sessions.get(jwt);
    if (!session) {
      return null;
    }
    if (session.expiresAt.getTime() < Date.now()) {
      this.sessions.delete(jwt);
      return null;
    }
    return { ...session };
  }

  async createOrUpdateProfile(
    userId: string,
    profile: Omit<ProfileRecord, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }
  ): Promise<ProfileRecord> {
    const timestamp = now();
    const existing = [...this.profiles.values()].find((p) => p.userId === userId);

    const id = existing?.id ?? profile.id ?? randomUUID();
    const record: ProfileRecord = {
      id,
      userId,
      displayName: profile.displayName,
      bio: profile.bio,
      gender: profile.gender,
      age: profile.age,
      location: profile.location ?? null,
      interests: [...profile.interests],
      imageCids: [...profile.imageCids],
      walrusBundleId: profile.walrusBundleId ?? null,
      suiAddress: profile.suiAddress,
      onChainId: profile.onChainId ?? existing?.onChainId ?? null,
      active: profile.active,
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };

    this.profiles.set(id, record);
    return { ...record };
  }

  async getProfileByUserId(userId: string): Promise<ProfileRecord | null> {
    const profile = [...this.profiles.values()].find((p) => p.userId === userId);
    return profile ? { ...profile } : null;
  }

  async getProfileById(profileId: string): Promise<ProfileRecord | null> {
    const profile = this.profiles.get(profileId);
    return profile ? { ...profile } : null;
  }

  async listFeed(userId: string): Promise<ProfileRecord[]> {
    const seen = new Set(
      [...this.likes.values()].filter((like) => like.fromUserId === userId).map((like) => like.toUserId)
    );
    seen.add(userId);
    return [...this.profiles.values()].filter((profile) => !seen.has(profile.userId) && profile.active).map((profile) => ({ ...profile }));
  }

  async createLike(fromUserId: string, toUserId: string): Promise<{ like: LikeRecord; matched: boolean; matchId?: string }> {
    const like: LikeRecord = {
      id: randomUUID(),
      fromUserId,
      toUserId,
      createdAt: now(),
    };
    this.likes.set(like.id, like);

    const reciprocal = [...this.likes.values()].find((l) => l.fromUserId === toUserId && l.toUserId === fromUserId);
    if (reciprocal) {
      const existing = [...this.matches.values()].find(
        (m) => (m.userAId === fromUserId && m.userBId === toUserId) || (m.userAId === toUserId && m.userBId === fromUserId)
      );
      if (existing) {
        return { like, matched: true, matchId: existing.id };
      }
      const match: MatchRecord = {
        id: randomUUID(),
        userAId: fromUserId,
        userBId: toUserId,
        createdAt: now(),
        active: true,
      };
      this.matches.set(match.id, match);
      return { like, matched: true, matchId: match.id };
    }

    return { like, matched: false };
  }

  async listMatches(userId: string): Promise<MatchRecord[]> {
    return [...this.matches.values()].filter((match) => match.userAId === userId || match.userBId === userId).map((match) => ({ ...match }));
  }

  async getMatch(matchId: string): Promise<MatchRecord | null> {
    const match = this.matches.get(matchId);
    return match ? { ...match } : null;
  }

  async getOrCreateChatKey(matchId: string, sealedKey: string): Promise<ChatKeyRecord> {
    let key = this.chatKeys.get(matchId);
    if (!key) {
      key = {
        id: randomUUID(),
        matchId,
        sealedKey,
        createdAt: now(),
      };
      this.chatKeys.set(matchId, key);
    }
    return { ...key };
  }

  async getChatKey(matchId: string): Promise<ChatKeyRecord | null> {
    const key = this.chatKeys.get(matchId);
    return key ? { ...key } : null;
  }

  async saveMessage(message: Omit<MessageRecord, 'id' | 'createdAt'> & { id?: string }): Promise<MessageRecord> {
    const record: MessageRecord = {
      id: message.id ?? randomUUID(),
      matchId: message.matchId,
      senderId: message.senderId,
      cid: message.cid,
      nonce: message.nonce,
      plaintext: message.plaintext ?? null,
      createdAt: now(),
    };
    const collection = this.messages.get(record.matchId) ?? [];
    collection.push(record);
    this.messages.set(record.matchId, collection);
    return { ...record };
  }

  async listMessages(matchId: string): Promise<MessageRecord[]> {
    return [...(this.messages.get(matchId) ?? [])].map((message) => ({ ...message }));
  }
}
