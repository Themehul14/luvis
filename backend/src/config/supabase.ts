import { createClient } from '@supabase/supabase-js';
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
      };
    };
  };
}

let supabaseClient: ReturnType<typeof createClient<Database>> | null = null;

export const initializeSupabase = async (): Promise<void> => {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase URL and API key are required');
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

    // Test the connection
    const { data, error } = await supabaseClient
      .from('users')
      .select('count')
      .limit(1);

    if (error && error.code !== 'PGRST116') { // PGRST116 is "relation does not exist" which is expected initially
      throw error;
    }

    logger.info('Connected to Supabase successfully');
  } catch (error) {
    logger.error('Supabase initialization error:', error);
    throw error;
  }
};

export const getSupabaseClient = () => {
  if (!supabaseClient) {
    throw new Error('Supabase client not initialized');
  }
  return supabaseClient;
};

export const disconnectSupabase = async (): Promise<void> => {
  try {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
      supabaseClient = null;
      logger.info('Disconnected from Supabase');
    }
  } catch (error) {
    logger.error('Supabase disconnection error:', error);
    throw error;
  }
};
