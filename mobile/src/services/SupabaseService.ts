import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Supabase configuration
const supabaseUrl = 'https://kxbsgifmwjuproymctgm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4YnNnaWZtd2p1cHJveW1jdGdtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyMzg2MTUsImV4cCI6MjA3NDgxNDYxNX0.0SPjU6YaxsU61QLvnT6I-nUi5aRbwyW3air8rPWDP8M';

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          address: string;
          email?: string;
          provider: 'google' | 'email';
          profile_id?: string;
          is_active: boolean;
          last_login: string;
          created_at: string;
          updated_at: string;
        };
      };
      profiles: {
        Row: {
          id: string;
          user_id: string;
          username: string;
          display_name: string;
          age: number;
          gender: string;
          bio: string;
          profile_picture_url: string;
          interests: string[];
          location: string;
          is_verified: boolean;
          is_active: boolean;
          walrus_content_id: string;
          created_at: string;
          updated_at: string;
        };
      };
      matches: {
        Row: {
          id: string;
          user1_id: string;
          user2_id: string;
          status: 'pending' | 'matched' | 'expired' | 'rejected';
          created_at: string;
          updated_at: string;
        };
      };
      messages: {
        Row: {
          id: string;
          match_id: string;
          sender_id: string;
          recipient_id: string;
          content: string;
          content_type: 'text' | 'image' | 'file';
          is_read: boolean;
          timestamp: string;
          encrypted_at: string;
        };
      };
      likes: {
        Row: {
          id: string;
          liker_id: string;
          liked_id: string;
          created_at: string;
        };
      };
    };
  };
}

// Create Supabase client
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export class SupabaseService {
  // Authentication methods
  async signUpWithEmail(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase sign up error:', error);
      throw error;
    }
  }

  async signInWithEmail(email: string, password: string) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase sign in error:', error);
      throw error;
    }
  }

  async signInWithGoogle() {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase Google sign in error:', error);
      throw error;
    }
  }

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      console.error('Supabase sign out error:', error);
      throw error;
    }
  }

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      console.error('Supabase get current user error:', error);
      throw error;
    }
  }

  async getSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      return session;
    } catch (error) {
      console.error('Supabase get session error:', error);
      throw error;
    }
  }

  // User management
  async createUser(userData: any) {
    try {
      const { data, error } = await supabase
        .from('users')
        .insert(userData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase create user error:', error);
      throw error;
    }
  }

  async getUserByAddress(address: string) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('address', address)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase get user by address error:', error);
      throw error;
    }
  }

  async updateUser(id: string, updates: any) {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase update user error:', error);
      throw error;
    }
  }

  // Profile management
  async createProfile(profileData: any) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase create profile error:', error);
      throw error;
    }
  }

  async getProfileByUserId(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase get profile by user ID error:', error);
      throw error;
    }
  }

  async getAllProfiles(limit: number = 50, offset: number = 0) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('is_active', true)
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase get all profiles error:', error);
      throw error;
    }
  }

  // Match management
  async createMatch(matchData: any) {
    try {
      const { data, error } = await supabase
        .from('matches')
        .insert(matchData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase create match error:', error);
      throw error;
    }
  }

  async getMatchesByUserId(userId: string) {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
        .eq('status', 'matched')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase get matches by user ID error:', error);
      throw error;
    }
  }

  // Like management
  async createLike(likeData: any) {
    try {
      const { data, error } = await supabase
        .from('likes')
        .insert(likeData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase create like error:', error);
      throw error;
    }
  }

  async checkMutualLike(likerId: string, likedId: string) {
    try {
      const { data, error } = await supabase
        .from('likes')
        .select('*')
        .eq('liker_id', likedId)
        .eq('liked_id', likerId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      return data;
    } catch (error) {
      console.error('Supabase check mutual like error:', error);
      throw error;
    }
  }

  // Message management
  async createMessage(messageData: any) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase create message error:', error);
      throw error;
    }
  }

  async getMessagesByMatchId(matchId: string, limit: number = 50, offset: number = 0) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('timestamp', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase get messages by match ID error:', error);
      throw error;
    }
  }

  async markMessagesAsRead(matchId: string, userId: string) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('match_id', matchId)
        .neq('sender_id', userId)
        .eq('is_read', false);

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Supabase mark messages as read error:', error);
      throw error;
    }
  }

  // Real-time subscriptions
  subscribeToMessages(matchId: string, callback: (payload: any) => void) {
    return supabase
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
    return supabase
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
}

export default new SupabaseService();
