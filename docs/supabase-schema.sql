-- LUVIS Supabase Database Schema
-- Run this SQL in your Supabase SQL editor to create the required tables

-- Enable Row Level Security
ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;

-- Create custom types
CREATE TYPE provider_type AS ENUM ('google', 'email');
CREATE TYPE match_status AS ENUM ('pending', 'matched', 'expired', 'rejected');
CREATE TYPE content_type AS ENUM ('text', 'image', 'file');

-- Users table
CREATE TABLE public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    address TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE,
    provider provider_type NOT NULL,
    profile_id TEXT UNIQUE,
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles table
CREATE TABLE public.profiles (
    id TEXT PRIMARY KEY, -- This will be the Sui NFT ID
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    age INTEGER NOT NULL CHECK (age >= 18),
    gender TEXT NOT NULL,
    bio TEXT NOT NULL,
    profile_picture_url TEXT DEFAULT '',
    interests TEXT[] DEFAULT '{}',
    location TEXT DEFAULT '',
    is_verified BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    walrus_content_id TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matches table
CREATE TABLE public.matches (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user1_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    user2_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    status match_status DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user1_id, user2_id)
);

-- Messages table
CREATE TABLE public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    recipient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL, -- Encrypted content
    content_type content_type DEFAULT 'text',
    is_read BOOLEAN DEFAULT false,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    encrypted_at TIMESTAMPTZ DEFAULT NOW()
);

-- Likes table
CREATE TABLE public.likes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    liker_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    liked_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(liker_id, liked_id)
);

-- Create indexes for better performance
CREATE INDEX idx_users_address ON public.users(address);
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_profile_id ON public.users(profile_id);

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_username ON public.profiles(username);
CREATE INDEX idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX idx_profiles_age ON public.profiles(age);
CREATE INDEX idx_profiles_gender ON public.profiles(gender);
CREATE INDEX idx_profiles_location ON public.profiles(location);

CREATE INDEX idx_matches_user1_id ON public.matches(user1_id);
CREATE INDEX idx_matches_user2_id ON public.matches(user2_id);
CREATE INDEX idx_matches_status ON public.matches(status);

CREATE INDEX idx_messages_match_id ON public.messages(match_id);
CREATE INDEX idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON public.messages(recipient_id);
CREATE INDEX idx_messages_timestamp ON public.messages(timestamp);

CREATE INDEX idx_likes_liker_id ON public.likes(liker_id);
CREATE INDEX idx_likes_liked_id ON public.likes(liked_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matches_updated_at BEFORE UPDATE ON public.matches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies

-- Users can read their own data
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid()::text = id::text);

-- Users can update their own data
CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid()::text = id::text);

-- Profiles are public for discovery
CREATE POLICY "Profiles are publicly readable" ON public.profiles
    FOR SELECT USING (is_active = true);

-- Users can manage their own profile
CREATE POLICY "Users can manage own profile" ON public.profiles
    FOR ALL USING (auth.uid()::text = user_id::text);

-- Users can view matches they're part of
CREATE POLICY "Users can view own matches" ON public.matches
    FOR SELECT USING (
        auth.uid()::text = user1_id::text OR 
        auth.uid()::text = user2_id::text
    );

-- Users can create matches
CREATE POLICY "Users can create matches" ON public.matches
    FOR INSERT WITH CHECK (
        auth.uid()::text = user1_id::text OR 
        auth.uid()::text = user2_id::text
    );

-- Users can update matches they're part of
CREATE POLICY "Users can update own matches" ON public.matches
    FOR UPDATE USING (
        auth.uid()::text = user1_id::text OR 
        auth.uid()::text = user2_id::text
    );

-- Users can view messages in their matches
CREATE POLICY "Users can view match messages" ON public.messages
    FOR SELECT USING (
        auth.uid()::text = sender_id::text OR 
        auth.uid()::text = recipient_id::text
    );

-- Users can send messages in their matches
CREATE POLICY "Users can send messages" ON public.messages
    FOR INSERT WITH CHECK (auth.uid()::text = sender_id::text);

-- Users can update messages they sent
CREATE POLICY "Users can update own messages" ON public.messages
    FOR UPDATE USING (auth.uid()::text = sender_id::text);

-- Users can view likes they made or received
CREATE POLICY "Users can view own likes" ON public.likes
    FOR SELECT USING (
        auth.uid()::text = liker_id::text OR 
        auth.uid()::text = liked_id::text
    );

-- Users can create likes
CREATE POLICY "Users can create likes" ON public.likes
    FOR INSERT WITH CHECK (auth.uid()::text = liker_id::text);

-- Create a function to handle mutual matches
CREATE OR REPLACE FUNCTION handle_mutual_like()
RETURNS TRIGGER AS $$
BEGIN
    -- Check if there's a mutual like
    IF EXISTS (
        SELECT 1 FROM public.likes 
        WHERE liker_id = NEW.liked_id 
        AND liked_id = NEW.liker_id
    ) THEN
        -- Create a match
        INSERT INTO public.matches (user1_id, user2_id, status)
        VALUES (NEW.liker_id, NEW.liked_id, 'matched')
        ON CONFLICT (user1_id, user2_id) DO NOTHING;
        
        -- Also create the reverse match
        INSERT INTO public.matches (user1_id, user2_id, status)
        VALUES (NEW.liked_id, NEW.liker_id, 'matched')
        ON CONFLICT (user1_id, user2_id) DO NOTHING;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for mutual likes
CREATE TRIGGER trigger_mutual_like
    AFTER INSERT ON public.likes
    FOR EACH ROW EXECUTE FUNCTION handle_mutual_like();

-- Create a function to get potential matches (excluding already liked/rejected users)
CREATE OR REPLACE FUNCTION get_potential_matches(user_id UUID, limit_count INTEGER DEFAULT 20)
RETURNS TABLE (
    id TEXT,
    username TEXT,
    display_name TEXT,
    age INTEGER,
    gender TEXT,
    bio TEXT,
    profile_picture_url TEXT,
    interests TEXT[],
    location TEXT,
    is_verified BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.username,
        p.display_name,
        p.age,
        p.gender,
        p.bio,
        p.profile_picture_url,
        p.interests,
        p.location,
        p.is_verified
    FROM public.profiles p
    WHERE p.user_id != user_id
    AND p.is_active = true
    AND NOT EXISTS (
        SELECT 1 FROM public.likes l 
        WHERE l.liker_id = user_id 
        AND l.liked_id = p.user_id
    )
    AND NOT EXISTS (
        SELECT 1 FROM public.matches m 
        WHERE (m.user1_id = user_id AND m.user2_id = p.user_id)
        OR (m.user2_id = user_id AND m.user1_id = p.user_id)
    )
    ORDER BY p.created_at DESC
    LIMIT limit_count;
END;
$$ language 'plpgsql';

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- Insert some sample data for testing (optional)
-- You can remove this section if you don't want sample data

-- Sample users
INSERT INTO public.users (address, email, provider, is_active) VALUES
('0x1234567890abcdef1234567890abcdef12345678', 'alice@example.com', 'google', true),
('0xabcdef1234567890abcdef1234567890abcdef12', 'bob@example.com', 'email', true),
('0x9876543210fedcba9876543210fedcba98765432', 'charlie@example.com', 'google', true);

-- Sample profiles
INSERT INTO public.profiles (id, user_id, username, display_name, age, gender, bio, location, interests) VALUES
('profile_alice_123', (SELECT id FROM public.users WHERE address = '0x1234567890abcdef1234567890abcdef12345678'), 'alice123', 'Alice Johnson', 25, 'Female', 'Love hiking and photography! Looking for someone to explore the world with.', 'San Francisco, CA', ARRAY['hiking', 'photography', 'travel']),
('profile_bob_456', (SELECT id FROM public.users WHERE address = '0xabcdef1234567890abcdef1234567890abcdef12'), 'bob456', 'Bob Smith', 28, 'Male', 'Software engineer who loves music and cooking. Let''s grab coffee!', 'New York, NY', ARRAY['music', 'cooking', 'technology']),
('profile_charlie_789', (SELECT id FROM public.users WHERE address = '0x9876543210fedcba9876543210fedcba98765432'), 'charlie789', 'Charlie Brown', 30, 'Non-binary', 'Artist and yoga instructor. Passionate about sustainable living and mindfulness.', 'Portland, OR', ARRAY['art', 'yoga', 'sustainability']);

COMMENT ON TABLE public.users IS 'User accounts and authentication data';
COMMENT ON TABLE public.profiles IS 'User profiles with dating information';
COMMENT ON TABLE public.matches IS 'Matches between users';
COMMENT ON TABLE public.messages IS 'Encrypted messages between matched users';
COMMENT ON TABLE public.likes IS 'User likes for discovery';

COMMENT ON FUNCTION get_potential_matches(UUID, INTEGER) IS 'Returns potential matches for a user, excluding already liked or matched users';
COMMENT ON FUNCTION handle_mutual_like() IS 'Automatically creates matches when two users like each other';
