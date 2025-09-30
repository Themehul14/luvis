import { getSupabaseClient, Database } from '../config/supabase';
import { logger } from '../utils/logger';

type Tables = Database['public']['Tables'];

export class SupabaseService {
  private supabase = getSupabaseClient();

  // User Management
  async createUser(userData: Tables['users']['Insert']) {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .insert(userData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error creating user:', error);
      throw error;
    }
  }

  async getUserById(id: string) {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting user by ID:', error);
      throw error;
    }
  }

  async getUserByAddress(address: string) {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .select('*')
        .eq('address', address)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting user by address:', error);
      throw error;
    }
  }

  async updateUser(id: string, updates: Tables['users']['Update']) {
    try {
      const { data, error } = await this.supabase
        .from('users')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error updating user:', error);
      throw error;
    }
  }

  // Profile Management
  async createProfile(profileData: Tables['profiles']['Insert']) {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error creating profile:', error);
      throw error;
    }
  }

  async getProfileById(id: string) {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting profile by ID:', error);
      throw error;
    }
  }

  async getProfileByUserId(userId: string) {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error getting profile by user ID:', error);
      throw error;
    }
  }

  async updateProfile(id: string, updates: Tables['profiles']['Update']) {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error updating profile:', error);
      throw error;
    }
  }

  async getAllProfiles(limit: number = 50, offset: number = 0) {
    try {
      const { data, error } = await this.supabase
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
  async createMatch(matchData: Tables['matches']['Insert']) {
    try {
      const { data, error } = await this.supabase
        .from('matches')
        .insert(matchData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error creating match:', error);
      throw error;
    }
  }

  async getMatchesByUserId(userId: string) {
    try {
      const { data, error } = await this.supabase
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

  async updateMatchStatus(id: string, status: Tables['matches']['Update']['status']) {
    try {
      const { data, error } = await this.supabase
        .from('matches')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error updating match status:', error);
      throw error;
    }
  }

  // Like Management
  async createLike(likeData: Tables['likes']['Insert']) {
    try {
      const { data, error } = await this.supabase
        .from('likes')
        .insert(likeData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error creating like:', error);
      throw error;
    }
  }

  async checkMutualLike(likerId: string, likedId: string) {
    try {
      const { data, error } = await this.supabase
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
  async createMessage(messageData: Tables['messages']['Insert']) {
    try {
      const { data, error } = await this.supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Error creating message:', error);
      throw error;
    }
  }

  async getMessagesByMatchId(matchId: string, limit: number = 50, offset: number = 0) {
    try {
      const { data, error } = await this.supabase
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
    try {
      const { data, error } = await this.supabase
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
    try {
      const { data, error } = await this.supabase.auth.signUp({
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
    try {
      const { data, error } = await this.supabase.auth.signInWithPassword({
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
    try {
      const { data, error } = await this.supabase.auth.signInWithOAuth({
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
    try {
      const { error } = await this.supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      logger.error('Error signing out:', error);
      throw error;
    }
  }

  // Real-time subscriptions
  subscribeToMessages(matchId: string, callback: (payload: any) => void) {
    return this.supabase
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
    return this.supabase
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
    try {
      const { data: { user }, error } = await this.supabase.auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      logger.error('Error getting current user:', error);
      throw error;
    }
  }

  getClient() {
    return this.supabase;
  }
}
