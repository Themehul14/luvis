export interface UserRecord {
  id: string;
  address: string;
  email?: string | null;
  provider: 'google' | 'email';
  displayName?: string | null;
  photoUrl?: string | null;
  lastLogin: Date;
}

export interface ProfileRecord {
  id: string;
  userId: string;
  displayName: string;
  bio: string;
  gender: string;
  age: number;
  location?: string | null;
  interests: string[];
  imageCids: string[];
  walrusBundleId?: string | null;
  suiAddress: string;
  onChainId?: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LikeRecord {
  id: string;
  fromUserId: string;
  toUserId: string;
  createdAt: Date;
}

export interface MatchRecord {
  id: string;
  userAId: string;
  userBId: string;
  createdAt: Date;
  active: boolean;
}

export interface ChatKeyRecord {
  id: string;
  matchId: string;
  sealedKey: string;
  createdAt: Date;
}

export interface MessageRecord {
  id: string;
  matchId: string;
  senderId: string;
  cid: string;
  nonce: string;
  plaintext?: string | null;
  createdAt: Date;
}

export interface SessionRecord {
  id: string;
  userId: string;
  jwt: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface PersistenceAdapter {
  upsertUser(user: Omit<UserRecord, 'id' | 'lastLogin'> & { lastLogin?: Date }): Promise<UserRecord>;
  updateUserProfileMeta(userId: string, meta: Partial<Pick<UserRecord, 'displayName' | 'photoUrl'>>): Promise<void>;
  createSession(userId: string, jwt: string, expiresAt: Date): Promise<SessionRecord>;
  findSession(jwt: string): Promise<SessionRecord | null>;
  createOrUpdateProfile(
    userId: string,
    profile: Omit<ProfileRecord, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }
  ): Promise<ProfileRecord>;
  getProfileByUserId(userId: string): Promise<ProfileRecord | null>;
  getProfileById(profileId: string): Promise<ProfileRecord | null>;
  listFeed(userId: string): Promise<ProfileRecord[]>;
  createLike(fromUserId: string, toUserId: string): Promise<{ like: LikeRecord; matched: boolean; matchId?: string }>;
  listMatches(userId: string): Promise<MatchRecord[]>;
  getMatch(matchId: string): Promise<MatchRecord | null>;
  getOrCreateChatKey(matchId: string, sealedKey: string): Promise<ChatKeyRecord>;
  getChatKey(matchId: string): Promise<ChatKeyRecord | null>;
  saveMessage(message: Omit<MessageRecord, 'id' | 'createdAt'> & { id?: string }): Promise<MessageRecord>;
  listMessages(matchId: string): Promise<MessageRecord[]>;
}

export interface PersistenceFactoryOptions {
  useSupabase: boolean;
}
