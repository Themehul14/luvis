import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { logger } from '../utils/logger';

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
        Insert: {
          id?: string;
          address: string;
          email?: string;
          provider: 'google' | 'email';
          profile_id?: string;
          is_active?: boolean;
          last_login?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          address?: string;
          email?: string;
          provider?: 'google' | 'email';
          profile_id?: string;
          is_active?: boolean;
          last_login?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          user_id: string;
          username: string;
          display_name: string;
          age: number;
          gender: string;
          bio: string;
          profile_picture_url: string;
          interests: string[];
          location: string;
          is_verified?: boolean;
          is_active?: boolean;
          walrus_content_id: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          username?: string;
          display_name?: string;
          age?: number;
          gender?: string;
          bio?: string;
          profile_picture_url?: string;
          interests?: string[];
          location?: string;
          is_verified?: boolean;
          is_active?: boolean;
          walrus_content_id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          user1_id: string;
          user2_id: string;
          status?: 'pending' | 'matched' | 'expired' | 'rejected';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user1_id?: string;
          user2_id?: string;
          status?: 'pending' | 'matched' | 'expired' | 'rejected';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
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
        Insert: {
          id?: string;
          match_id: string;
          sender_id: string;
          recipient_id: string;
          content: string;
          content_type?: 'text' | 'image' | 'file';
          is_read?: boolean;
          timestamp?: string;
          encrypted_at?: string;
        };
        Update: {
          id?: string;
          match_id?: string;
          sender_id?: string;
          recipient_id?: string;
          content?: string;
          content_type?: 'text' | 'image' | 'file';
          is_read?: boolean;
          timestamp?: string;
          encrypted_at?: string;
        };
        Relationships: [];
      };
      likes: {
        Row: {
          id: string;
          liker_id: string;
          liked_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          liker_id: string;
          liked_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          liker_id?: string;
          liked_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

let supabaseClient: SupabaseClient<Database> | null = null;
let supabaseInitialized = false;

export const initializeSupabase = async (): Promise<boolean> => {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      logger.warn('Supabase credentials missing. Falling back to in-memory data store.');
      supabaseClient = null;
      supabaseInitialized = false;
      return false;
    }

    supabaseClient = createClient<Database>(supabaseUrl, supabaseKey, {
      auth: {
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

    try {
      // Test the connection (optional in offline environments)
      const { error } = await supabaseClient
        .from('users')
        .select('count')
        .limit(1);

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      supabaseInitialized = true;
      logger.info('Connected to Supabase successfully');
      return true;
    } catch (connectionError) {
      logger.warn('Supabase connectivity check skipped:', connectionError);
      supabaseInitialized = true;
      return true;
    }
  } catch (error) {
    logger.error('Supabase initialization error. Continuing with in-memory data store:', error);
    supabaseClient = null;
    supabaseInitialized = false;
    return false;
  }
};

export const isSupabaseInitialized = (): boolean => supabaseInitialized;

export const getSupabaseClient = (): SupabaseClient<Database> => {
  if (!supabaseClient || !supabaseInitialized) {
    throw new Error('Supabase client not initialized');
  }
  return supabaseClient;
};

export const disconnectSupabase = async (): Promise<void> => {
  try {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
      supabaseClient = null;
      supabaseInitialized = false;
      logger.info('Disconnected from Supabase');
    }
  } catch (error) {
    logger.error('Supabase disconnection error:', error);
    throw error;
  }
};
