import { randomUUID } from 'crypto';
import { getSupabaseClient, Database, isSupabaseInitialized } from '../config/supabase';
import { logger } from '../utils/logger';

type Tables = Database['public']['Tables'];

type UserRow = Tables['users']['Row'];
type ProfileRow = Tables['profiles']['Row'];
type MatchRow = Tables['matches']['Row'];
type LikeRow = Tables['likes']['Row'];
type MessageRow = Tables['messages']['Row'];

type UserInsert = Tables['users']['Insert'];
type UserUpdate = Tables['users']['Update'];
type ProfileInsert = Tables['profiles']['Insert'];
type ProfileUpdate = Tables['profiles']['Update'];
type MatchInsert = Tables['matches']['Insert'];
type MatchUpdateStatus = Tables['matches']['Update']['status'];
type LikeInsert = Tables['likes']['Insert'];
type MessageInsert = Tables['messages']['Insert'];

interface MemoryAuthUser {
  id: string;
  email: string;
  password: string;
  created_at: string;
  userId?: string;
}

class InMemorySupabaseAdapter {
  private users = new Map<string, UserRow>();
  private profiles = new Map<string, ProfileRow>();
  private matches = new Map<string, MatchRow>();
  private likes = new Map<string, LikeRow>();
  private messages = new Map<string, MessageRow>();
  private authUsers = new Map<string, MemoryAuthUser>();

  private now(): string {
    return new Date().toISOString();
  }

  private normalizeEmail(email?: string | null): string | null {
    if (!email) {
      return null;
    }
    return email.toLowerCase();
  }

  async createUser(userData: UserInsert): Promise<UserRow> {
    const id = userData.id ?? randomUUID();
    const timestamp = this.now();
    const row: UserRow = {
      id,
      address: userData.address,
      provider: userData.provider,
      is_active: userData.is_active ?? true,
      last_login: userData.last_login ?? timestamp,
      created_at: userData.created_at ?? timestamp,
      updated_at: userData.updated_at ?? timestamp,
    };

    if (userData.email !== undefined) {
      row.email = userData.email;
    }

    if (userData.profile_id !== undefined) {
      row.profile_id = userData.profile_id;
    }

    this.users.set(id, row);

    const normalizedEmail = this.normalizeEmail(userData.email);
    if (normalizedEmail) {
      const authUser = this.authUsers.get(normalizedEmail);
      if (authUser) {
        authUser.userId = id;
      }
    }

    return row;
  }

  async getUserById(id: string): Promise<UserRow | null> {
    return this.users.get(id) ?? null;
  }

  async getUserByAddress(address: string): Promise<UserRow | null> {
    for (const user of this.users.values()) {
      if (user.address === address || this.normalizeEmail(user.email) === address.toLowerCase()) {
        return user;
      }
    }
    return null;
  }

  async updateUser(id: string, updates: UserUpdate): Promise<UserRow> {
    const existing = this.users.get(id);
    if (!existing) {
      throw new Error('User not found');
    }

    const updated: UserRow = {
      ...existing,
      updated_at: this.now(),
    };

    if (updates.address !== undefined) {
      updated.address = updates.address;
    }

    if (updates.email !== undefined) {
      updated.email = updates.email;
    }

    if (updates.provider !== undefined) {
      updated.provider = updates.provider;
    }

    if (updates.profile_id !== undefined) {
      updated.profile_id = updates.profile_id;
    }

    if (updates.is_active !== undefined) {
      updated.is_active = updates.is_active;
    }

    if (updates.last_login !== undefined) {
      updated.last_login = updates.last_login;
    }

    if (updates.created_at !== undefined) {
      updated.created_at = updates.created_at;
    }

    if (updates.updated_at !== undefined) {
      updated.updated_at = updates.updated_at;
    }

    this.users.set(id, updated);
    return updated;
  }

  async createProfile(profileData: ProfileInsert): Promise<ProfileRow> {
    const id = profileData.id ?? randomUUID();
    const timestamp = this.now();
    const row: ProfileRow = {
      id,
      user_id: profileData.user_id,
      username: profileData.username,
      display_name: profileData.display_name,
      age: profileData.age,
      gender: profileData.gender,
      bio: profileData.bio,
      profile_picture_url: profileData.profile_picture_url,
      interests: profileData.interests ?? [],
      location: profileData.location,
      is_verified: profileData.is_verified ?? false,
      is_active: profileData.is_active ?? true,
      walrus_content_id: profileData.walrus_content_id,
      created_at: profileData.created_at ?? timestamp,
      updated_at: profileData.updated_at ?? timestamp,
    };

    this.profiles.set(id, row);

    const user = this.users.get(profileData.user_id);
    if (user) {
      user.profile_id = id;
      user.updated_at = timestamp;
      this.users.set(user.id, user);
    }

    return row;
  }

  async getProfileById(id: string): Promise<ProfileRow | null> {
    return this.profiles.get(id) ?? null;
  }

  async getProfileByUserId(userId: string): Promise<ProfileRow | null> {
    for (const profile of this.profiles.values()) {
      if (profile.user_id === userId) {
        return profile;
      }
    }
    return null;
  }

  async updateProfile(id: string, updates: ProfileUpdate): Promise<ProfileRow> {
    const existing = this.profiles.get(id);
    if (!existing) {
      throw new Error('Profile not found');
    }

    const updated: ProfileRow = {
      ...existing,
      updated_at: this.now(),
    };

    if (updates.user_id !== undefined) {
      updated.user_id = updates.user_id;
    }
    if (updates.username !== undefined) {
      updated.username = updates.username;
    }
    if (updates.display_name !== undefined) {
      updated.display_name = updates.display_name;
    }
    if (updates.age !== undefined) {
      updated.age = updates.age;
    }
    if (updates.gender !== undefined) {
      updated.gender = updates.gender;
    }
    if (updates.bio !== undefined) {
      updated.bio = updates.bio;
    }
    if (updates.profile_picture_url !== undefined) {
      updated.profile_picture_url = updates.profile_picture_url;
    }
    if (updates.interests !== undefined) {
      updated.interests = updates.interests;
    }
    if (updates.location !== undefined) {
      updated.location = updates.location;
    }
    if (updates.is_verified !== undefined) {
      updated.is_verified = updates.is_verified;
    }
    if (updates.is_active !== undefined) {
      updated.is_active = updates.is_active;
    }
    if (updates.walrus_content_id !== undefined) {
      updated.walrus_content_id = updates.walrus_content_id;
    }
    if (updates.created_at !== undefined) {
      updated.created_at = updates.created_at;
    }
    if (updates.updated_at !== undefined) {
      updated.updated_at = updates.updated_at;
    }

    this.profiles.set(id, updated);
    return updated;
  }

  async getAllProfiles(limit: number = 50, offset: number = 0) {
    const profiles = Array.from(this.profiles.values())
      .filter((profile) => profile.is_active !== false)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

    return profiles.slice(offset, offset + limit);
  }

  async createMatch(matchData: MatchInsert): Promise<MatchRow> {
    const id = matchData.id ?? randomUUID();
    const timestamp = this.now();
    const row: MatchRow = {
      id,
      user1_id: matchData.user1_id,
      user2_id: matchData.user2_id,
      status: matchData.status ?? 'pending',
      created_at: matchData.created_at ?? timestamp,
      updated_at: matchData.updated_at ?? timestamp,
    };

    this.matches.set(id, row);
    return row;
  }

  async getMatchesByUserId(userId: string) {
    return Array.from(this.matches.values())
      .filter((match) =>
        (match.user1_id === userId || match.user2_id === userId) && match.status === 'matched'
      )
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  async updateMatchStatus(id: string, status: MatchUpdateStatus): Promise<MatchRow> {
    const existing = this.matches.get(id);
    if (!existing) {
      throw new Error('Match not found');
    }

    const updated: MatchRow = {
      ...existing,
      updated_at: this.now(),
      status: status ?? existing.status,
    };

    this.matches.set(id, updated);
    return updated;
  }

  async createLike(likeData: LikeInsert): Promise<LikeRow> {
    const id = likeData.id ?? randomUUID();
    const timestamp = this.now();
    const row: LikeRow = {
      id,
      liker_id: likeData.liker_id,
      liked_id: likeData.liked_id,
      created_at: likeData.created_at ?? timestamp,
    };

    this.likes.set(id, row);
    return row;
  }

  async checkMutualLike(likerId: string, likedId: string) {
    for (const like of this.likes.values()) {
      if (like.liker_id === likedId && like.liked_id === likerId) {
        return like;
      }
    }
    return null;
  }

  async createMessage(messageData: MessageInsert): Promise<MessageRow> {
    const id = messageData.id ?? randomUUID();
    const timestamp = this.now();
    const row: MessageRow = {
      id,
      match_id: messageData.match_id,
      sender_id: messageData.sender_id,
      recipient_id: messageData.recipient_id,
      content: messageData.content,
      content_type: messageData.content_type ?? 'text',
      is_read: messageData.is_read ?? false,
      timestamp: messageData.timestamp ?? timestamp,
      encrypted_at: messageData.encrypted_at ?? timestamp,
    };

    this.messages.set(id, row);
    return row;
  }

  async getMessagesByMatchId(matchId: string, limit: number = 50, offset: number = 0) {
    const messages = Array.from(this.messages.values())
      .filter((message) => message.match_id === matchId)
      .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));

    return messages.slice(offset, offset + limit);
  }

  async markMessagesAsRead(matchId: string, userId: string) {
    const updated: MessageRow[] = [];
    for (const message of this.messages.values()) {
      if (message.match_id === matchId && message.sender_id !== userId && !message.is_read) {
        const next: MessageRow = {
          ...message,
          is_read: true,
        };
        this.messages.set(message.id, next);
        updated.push(next);
      }
    }
    return updated;
  }

  async signUpWithEmail(email: string, password: string) {
    const normalizedEmail = this.normalizeEmail(email);
    if (!normalizedEmail) {
      throw new Error('Email is required');
    }

    if (this.authUsers.has(normalizedEmail)) {
      throw new Error('User already exists');
    }

    const id = randomUUID();
    const timestamp = this.now();

    this.authUsers.set(normalizedEmail, {
      id,
      email,
      password,
      created_at: timestamp,
    });

    return {
      user: {
        id,
        email,
        aud: 'authenticated',
        created_at: timestamp,
      },
      session: {
        access_token: `mock-access-${id}`,
        refresh_token: `mock-refresh-${id}`,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: {
          id,
          email,
        },
      },
    };
  }

  async signInWithEmail(email: string, password: string) {
    const normalizedEmail = this.normalizeEmail(email);
    if (!normalizedEmail) {
      throw new Error('Email is required');
    }

    const authUser = this.authUsers.get(normalizedEmail);
    if (!authUser || authUser.password !== password) {
      throw new Error('Invalid email or password');
    }

    return {
      user: {
        id: authUser.id,
        email: authUser.email,
        aud: 'authenticated',
        created_at: authUser.created_at,
      },
      session: {
        access_token: `mock-access-${authUser.id}`,
        refresh_token: `mock-refresh-${authUser.id}`,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: {
          id: authUser.id,
          email: authUser.email,
        },
      },
    };
  }

  async signInWithGoogle() {
    return {
      provider: 'google',
      url: 'https://example.com/mock-google-oauth',
    };
  }

  async signOut() {
    return { error: null };
  }

  subscribeToMessages(matchId: string, callback: (payload: any) => void) {
    logger.info(`Subscribed to in-memory messages for match ${matchId}`);
    return {
      unsubscribe: () => {
        logger.info(`Unsubscribed from in-memory messages for match ${matchId}`);
      },
      emitMock: (payload: any) => callback(payload),
    };
  }

  subscribeToMatches(userId: string, callback: (payload: any) => void) {
    logger.info(`Subscribed to in-memory matches for user ${userId}`);
    return {
      unsubscribe: () => {
        logger.info(`Unsubscribed from in-memory matches for user ${userId}`);
      },
      emitMock: (payload: any) => callback(payload),
    };
  }

  async getCurrentUser() {
    const iterator = this.authUsers.values().next();
    if (iterator.done) {
      return null;
    }
    const authUser = iterator.value;
    return {
      id: authUser.id,
      email: authUser.email,
      created_at: authUser.created_at,
    };
  }
}

export class SupabaseService {
  private supabase: ReturnType<typeof getSupabaseClient> | null;
  private static memoryAdapter = new InMemorySupabaseAdapter();
  private useMemory: boolean;

  constructor() {
    this.supabase = null;
    this.useMemory = !isSupabaseInitialized();

    if (!this.useMemory) {
      try {
        this.supabase = getSupabaseClient();
      } catch (error) {
        logger.warn('Supabase client unavailable during service initialization. Falling back to in-memory store.', error);
        this.useMemory = true;
      }
    } else {
      logger.warn('Supabase not configured. Using in-memory data store.');
    }
  }

  private ensureClient() {
    if (this.useMemory) {
      throw new Error('Supabase client not available in in-memory mode');
    }
    if (!this.supabase) {
      this.supabase = getSupabaseClient();
    }
    return this.supabase;
  }

  // User Management
  async createUser(userData: Tables['users']['Insert']): Promise<Tables['users']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.createUser(userData);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('users')
        .insert(userData)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to create user');
      }
      return data as Tables['users']['Row'];
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  async getUserById(id: string): Promise<Tables['users']['Row'] | null> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getUserById(id);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('users')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        const { code } = error as { code?: string };
        if (code && code !== 'PGRST116') {
          throw error;
        }
        return null;
      }
      return data as Tables['users']['Row'] | null;
    } catch (error) {
      logger.error('Error getting user by ID:', error);
      throw error;
    }
  }

  async getUserByAddress(address: string): Promise<Tables['users']['Row'] | null> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getUserByAddress(address);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('users')
        .select('*')
        .eq('address', address)
        .single();

      if (error) {
        const { code } = error as { code?: string };
        if (code && code !== 'PGRST116') {
          throw error;
        }
        return null;
      }
      return data as Tables['users']['Row'] | null;
    } catch (error) {
      logger.error('Error getting user by address:', error);
      throw error;
    }
  }

  async updateUser(id: string, updates: Tables['users']['Update']): Promise<Tables['users']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.updateUser(id, updates);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('users')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to update user');
      }
      return data as Tables['users']['Row'];
    } catch (error) {
      logger.error('Error updating user:', error);
      throw error;
    }
  }

  // Profile Management
  async createProfile(profileData: Tables['profiles']['Insert']): Promise<Tables['profiles']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.createProfile(profileData);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('profiles')
        .insert(profileData)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to create profile');
      }
      return data as Tables['profiles']['Row'];
    } catch (error) {
      logger.error('Error creating profile:', error);
      throw error;
    }
  }

  async getProfileById(id: string): Promise<Tables['profiles']['Row'] | null> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getProfileById(id);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        const { code } = error as { code?: string };
        if (code && code !== 'PGRST116') {
          throw error;
        }
        return null;
      }
      return data as Tables['profiles']['Row'] | null;
    } catch (error) {
      logger.error('Error getting profile by ID:', error);
      throw error;
    }
  }

  async getProfileByUserId(userId: string): Promise<Tables['profiles']['Row'] | null> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getProfileByUserId(userId);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        const { code } = error as { code?: string };
        if (code && code !== 'PGRST116') {
          throw error;
        }
        return null;
      }
      return data as Tables['profiles']['Row'] | null;
    } catch (error) {
      logger.error('Error getting profile by user ID:', error);
      throw error;
    }
  }

  async updateProfile(id: string, updates: Tables['profiles']['Update']): Promise<Tables['profiles']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.updateProfile(id, updates);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to update profile');
      }
      return data as Tables['profiles']['Row'];
    } catch (error) {
      logger.error('Error updating profile:', error);
      throw error;
    }
  }

  async getAllProfiles(limit: number = 50, offset: number = 0) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getAllProfiles(limit, offset);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('profiles')
        .select('*')
        .eq('is_active', true)
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting all profiles:', error);
      throw error;
    }
  }

  // Match Management
  async createMatch(matchData: Tables['matches']['Insert']): Promise<Tables['matches']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.createMatch(matchData);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('matches')
        .insert(matchData)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to create match');
      }
      return data as Tables['matches']['Row'];
    } catch (error) {
      logger.error('Error creating match:', error);
      throw error;
    }
  }

  async getMatchesByUserId(userId: string) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getMatchesByUserId(userId);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('matches')
        .select('*')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
        .eq('status', 'matched')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting matches by user ID:', error);
      throw error;
    }
  }

  async updateMatchStatus(id: string, status: Tables['matches']['Update']['status']): Promise<Tables['matches']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.updateMatchStatus(id, status);
    }
    try {
      const updateData: Tables['matches']['Update'] = {
        updated_at: new Date().toISOString(),
      };
      if (status) {
        updateData.status = status;
      }

      const { data, error } = await this.ensureClient()
        .from('matches')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to update match');
      }
      return data as Tables['matches']['Row'];
    } catch (error) {
      logger.error('Error updating match status:', error);
      throw error;
    }
  }

  // Like Management
  async createLike(likeData: Tables['likes']['Insert']): Promise<Tables['likes']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.createLike(likeData);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('likes')
        .insert(likeData)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to create like');
      }
      return data as Tables['likes']['Row'];
    } catch (error) {
      logger.error('Error creating like:', error);
      throw error;
    }
  }

  async checkMutualLike(likerId: string, likedId: string) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.checkMutualLike(likerId, likedId);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('likes')
        .select('*')
        .eq('liker_id', likedId)
        .eq('liked_id', likerId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      logger.error('Error checking mutual like:', error);
      throw error;
    }
  }

  // Message Management
  async createMessage(messageData: Tables['messages']['Insert']): Promise<Tables['messages']['Row']> {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.createMessage(messageData);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;
      if (!data) {
        throw new Error('Failed to create message');
      }
      return data as Tables['messages']['Row'];
    } catch (error) {
      logger.error('Error creating message:', error);
      throw error;
    }
  }

  async getMessagesByMatchId(matchId: string, limit: number = 50, offset: number = 0) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getMessagesByMatchId(matchId, limit, offset);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('timestamp', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting messages by match ID:', error);
      throw error;
    }
  }

  async markMessagesAsRead(matchId: string, userId: string) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.markMessagesAsRead(matchId, userId);
    }
    try {
      const { data, error } = await this.ensureClient()
        .from('messages')
        .update({ is_read: true })
        .eq('match_id', matchId)
        .neq('sender_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error marking messages as read:', error);
      throw error;
    }
  }

  // Authentication
  async signUpWithEmail(email: string, password: string) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.signUpWithEmail(email, password);
    }
    try {
      const { data, error } = await this.ensureClient().auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error signing up with email:', error);
      throw error;
    }
  }

  async signInWithEmail(email: string, password: string) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.signInWithEmail(email, password);
    }
    try {
      const { data, error } = await this.ensureClient().auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error signing in with email:', error);
      throw error;
    }
  }

  async signInWithGoogle() {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.signInWithGoogle();
    }
    try {
      const { data, error } = await this.ensureClient().auth.signInWithOAuth({
        provider: 'google',
      });

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error signing in with Google:', error);
      throw error;
    }
  }

  async signOut() {
    if (this.useMemory) {
      await SupabaseService.memoryAdapter.signOut();
      return;
    }
    try {
      const { error } = await this.ensureClient().auth.signOut();
      if (error) throw error;
    } catch (error) {
      logger.error('Error signing out:', error);
      throw error;
    }
  }

  // Real-time subscriptions
  subscribeToMessages(matchId: string, callback: (payload: any) => void) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.subscribeToMessages(matchId, callback);
    }
    return this.ensureClient()
      .channel(`messages:${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${matchId}`,
        },
        callback
      )
      .subscribe();
  }

  subscribeToMatches(userId: string, callback: (payload: any) => void) {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.subscribeToMatches(userId, callback);
    }
    return this.ensureClient()
      .channel(`matches:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `user1_id=eq.${userId}`,
        },
        callback
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `user2_id=eq.${userId}`,
        },
        callback
      )
      .subscribe();
  }

  // Utility methods
  async getCurrentUser() {
    if (this.useMemory) {
      return SupabaseService.memoryAdapter.getCurrentUser();
    }
    try {
      const { data: { user }, error } = await this.ensureClient().auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      logger.error('Error getting current user:', error);
      throw error;
    }
  }

  getClient() {
    return this.ensureClient();
  }
}
