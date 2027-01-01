-- MeFriend App - PostgreSQL Database Schema
-- Main tables for user management, calls, chat, wallet, and rooms

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- USER MANAGEMENT
-- ============================================================================

-- Enum types
CREATE TYPE user_gender AS ENUM ('M', 'F', 'Other');
CREATE TYPE user_status AS ENUM ('active', 'suspended', 'deleted');
CREATE TYPE call_status AS ENUM ('initiated', 'ringing', 'accepted', 'ended', 'missed', 'declined');
CREATE TYPE call_type AS ENUM ('audio', 'video');
CREATE TYPE room_type AS ENUM ('public', 'private');

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    country_code VARCHAR(5) DEFAULT '+91',
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    google_id VARCHAR(255) UNIQUE,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL CHECK (age >= 18),
    gender user_gender NOT NULL,
    bio TEXT,
    profile_photo_url VARCHAR(500),
    status user_status DEFAULT 'active',
    is_verified BOOLEAN DEFAULT FALSE,
    is_verified_badge BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_online_at TIMESTAMP WITH TIME ZONE,
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- User profiles (extended info)
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    languages TEXT[] DEFAULT '{}',  -- Array of language codes
    interests TEXT[] DEFAULT '{}',  -- Array of interest tags
    city VARCHAR(100),
    country VARCHAR(100),
    device_id VARCHAR(255),
    is_online BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- WALLET & COINS
-- ============================================================================

CREATE TABLE coin_packs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL,
    coins INT NOT NULL,
    price_paise INT NOT NULL,  -- Price in paise (e.g., 1000 = ₹10)
    display_badge VARCHAR(50),  -- e.g., "Most Popular", "Best Value"
    is_active BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coin_balance INT DEFAULT 0 CHECK (coin_balance >= 0),
    total_coins_earned INT DEFAULT 0,
    total_coins_spent INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE coin_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL,  -- 'purchase', 'call_debit', 'gift', 'refund'
    amount INT NOT NULL,  -- Can be negative for debit
    balance_before INT NOT NULL,
    balance_after INT NOT NULL,
    reference_id VARCHAR(255),  -- Call ID, purchase token, etc.
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Google Play purchase tracking
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    coin_pack_id UUID NOT NULL REFERENCES coin_packs(id),
    purchase_token VARCHAR(500) UNIQUE NOT NULL,  -- Google Play purchase token
    order_id VARCHAR(255) UNIQUE NOT NULL,
    amount_paise INT NOT NULL,
    currency VARCHAR(3) DEFAULT 'INR',
    status VARCHAR(50) DEFAULT 'pending',  -- pending, completed, failed
    purchase_time TIMESTAMP WITH TIME ZONE,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Free call usage tracker (abuse prevention)
CREATE TABLE free_call_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone_number VARCHAR(20) NOT NULL,
    device_id VARCHAR(255) NOT NULL,
    free_minutes_used INT DEFAULT 0,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, phone_number, device_id)
);

-- ============================================================================
-- CALLS
-- ============================================================================

CREATE TABLE calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    caller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    callee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    call_type call_type NOT NULL,  -- 'audio' or 'video'
    status call_status DEFAULT 'initiated',
    is_free_call BOOLEAN DEFAULT FALSE,
    coins_per_minute INT NOT NULL DEFAULT 10,  -- Can vary
    duration_seconds INT DEFAULT 0,
    coins_charged INT DEFAULT 0,
    agora_channel_id VARCHAR(255),  -- Agora or other provider
    agora_token VARCHAR(500),
    call_start_time TIMESTAMP WITH TIME ZONE,
    call_end_time TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Call recordings metadata
CREATE TABLE call_recordings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id UUID NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
    recording_url VARCHAR(500),
    duration_seconds INT,
    file_size_bytes INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- CHAT & MESSAGING
-- ============================================================================

CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_1_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_2_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_1_id, user_2_id),
    CHECK (user_1_id < user_2_id)  -- Ensure consistent ordering
);

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT,
    message_type VARCHAR(50) DEFAULT 'text',  -- 'text', 'image', 'emoji'
    image_url VARCHAR(500),
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Conversation settings per user
CREATE TABLE conversation_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_muted BOOLEAN DEFAULT FALSE,
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(conversation_id, user_id)
);

-- ============================================================================
-- POSTS & SOCIAL (Facebook-style)
-- ============================================================================

CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_url VARCHAR(500),
    likes_count INT DEFAULT 0,
    comments_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE post_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(post_id, user_id)
);

CREATE TABLE post_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE follows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(follower_id, following_id),
    CHECK (follower_id != following_id)
);

-- ============================================================================
-- ROOM FRIEND (Group voice rooms)
-- ============================================================================

CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    host_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    topic VARCHAR(50),  -- e.g., 'music', 'cricket', 'movies'
    room_type room_type DEFAULT 'public',
    max_members INT DEFAULT 10,
    current_members INT DEFAULT 0,
    coins_per_minute INT DEFAULT 0,  -- 0 for free, >0 for paid rooms
    thumbnail_url VARCHAR(500),
    agora_room_id VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE room_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    left_at TIMESTAMP WITH TIME ZONE,
    is_muted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- SAFETY & MODERATION
-- ============================================================================

CREATE TABLE blocks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(blocker_id, blocked_id),
    CHECK (blocker_id != blocked_id)
);

CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reported_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    report_type VARCHAR(50) NOT NULL,  -- 'nudity', 'harassment', 'fraud', 'inappropriate'
    report_reason TEXT NOT NULL,
    report_status VARCHAR(50) DEFAULT 'pending',  -- pending, reviewing, resolved, dismissed
    image_url VARCHAR(500),  -- Optional: screenshot of issue
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    action_taken TEXT  -- Logged action by admin
);

-- ============================================================================
-- NOTIFICATIONS
-- ============================================================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,  -- 'incoming_call', 'new_message', 'low_balance'
    reference_id VARCHAR(255),  -- Call ID, message ID, etc.
    title VARCHAR(100) NOT NULL,
    body TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- INDEXES (for performance)
-- ============================================================================

CREATE INDEX idx_users_phone ON users(phone_number);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_last_online ON users(last_online_at);

CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);
CREATE INDEX idx_user_profiles_city ON user_profiles(city);
CREATE INDEX idx_user_profiles_is_online ON user_profiles(is_online);

CREATE INDEX idx_wallets_user_id ON wallets(user_id);

CREATE INDEX idx_coin_transactions_user_id ON coin_transactions(user_id);
CREATE INDEX idx_coin_transactions_created ON coin_transactions(created_at);
CREATE INDEX idx_coin_transactions_type ON coin_transactions(transaction_type);

CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_status ON purchases(status);
CREATE INDEX idx_purchases_purchase_token ON purchases(purchase_token);

CREATE INDEX idx_calls_caller ON calls(caller_id);
CREATE INDEX idx_calls_callee ON calls(callee_id);
CREATE INDEX idx_calls_status ON calls(status);
CREATE INDEX idx_calls_created ON calls(created_at);

CREATE INDEX idx_conversations_user_1 ON conversations(user_1_id);
CREATE INDEX idx_conversations_user_2 ON conversations(user_2_id);
CREATE INDEX idx_conversations_last_message ON conversations(last_message_at);

CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_is_read ON messages(is_read);
CREATE INDEX idx_messages_created ON messages(created_at);

CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_created ON posts(created_at);

CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);

CREATE INDEX idx_rooms_host_id ON rooms(host_id);
CREATE INDEX idx_rooms_topic ON rooms(topic);
CREATE INDEX idx_rooms_is_active ON rooms(is_active);

CREATE INDEX idx_room_members_room_id ON room_members(room_id);
CREATE INDEX idx_room_members_user_id ON room_members(user_id);

CREATE INDEX idx_blocks_blocker ON blocks(blocker_id);
CREATE INDEX idx_blocks_blocked ON blocks(blocked_id);

CREATE INDEX idx_reports_reporter ON reports(reporter_id);
CREATE INDEX idx_reports_reported_user ON reports(reported_user_id);
CREATE INDEX idx_reports_status ON reports(report_status);
CREATE INDEX idx_reports_created ON reports(created_at);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at);

-- ============================================================================
-- SEED DATA: Coin Packs
-- ============================================================================

INSERT INTO coin_packs (name, coins, price_paise, display_badge, sort_order) VALUES
('Starter', 49, 4900, NULL, 1),
('Basic', 99, 9900, NULL, 2),
('Popular', 199, 19900, 'Most Popular', 3),
('Value', 499, 49900, 'Best Value', 4)
ON CONFLICT DO NOTHING;

-- Test profiles for in-app call testing
INSERT INTO users (id, phone_number, name, age, gender, bio, profile_photo_url, status, is_verified)
VALUES
('10000000-0000-4000-8000-000000000001', '9000000001', 'Aarohi', 23, 'F', 'Music lover and coffee enthusiast', 'https://randomuser.me/api/portraits/women/44.jpg', 'active', TRUE),
('10000000-0000-4000-8000-000000000002', '9000000002', 'Ananya', 21, 'F', 'Dance, travel and movies', 'https://randomuser.me/api/portraits/women/68.jpg', 'active', TRUE),
('10000000-0000-4000-8000-000000000003', '9000000003', 'Priya', 25, 'F', 'Fitness and tech conversation', 'https://randomuser.me/api/portraits/women/32.jpg', 'active', TRUE),
('10000000-0000-4000-8000-000000000004', '9000000004', 'Arjun', 24, 'M', 'Cricket fan and gamer', 'https://randomuser.me/api/portraits/men/32.jpg', 'active', TRUE),
('10000000-0000-4000-8000-000000000005', '9000000005', 'Kabir', 27, 'M', 'Photography and travel', 'https://randomuser.me/api/portraits/men/46.jpg', 'active', TRUE),
('10000000-0000-4000-8000-000000000006', '9000000006', 'Rohan', 22, 'M', 'Music and startup ideas', 'https://randomuser.me/api/portraits/men/75.jpg', 'active', TRUE)
ON CONFLICT (phone_number) DO UPDATE SET
    name = EXCLUDED.name,
    age = EXCLUDED.age,
    gender = EXCLUDED.gender,
    bio = EXCLUDED.bio,
    profile_photo_url = EXCLUDED.profile_photo_url,
    status = EXCLUDED.status,
    is_verified = EXCLUDED.is_verified;

INSERT INTO user_profiles (user_id, languages, interests, is_online)
SELECT id, ARRAY['English', 'Hindi'], ARRAY['Music', 'Movies'], TRUE
FROM users WHERE phone_number IN ('9000000001','9000000002','9000000003','9000000004','9000000005','9000000006')
ON CONFLICT (user_id) DO UPDATE SET is_online = TRUE;

INSERT INTO wallets (user_id, coin_balance, total_coins_earned, total_coins_spent)
SELECT id, 500, 500, 0
FROM users WHERE phone_number IN ('9000000001','9000000002','9000000003','9000000004','9000000005','9000000006')
ON CONFLICT (user_id) DO NOTHING;

-- Seven fictional 21+ AI companions
INSERT INTO users (id, phone_number, name, age, gender, bio, profile_photo_url, status, is_verified)
VALUES
('20000000-0000-4000-8000-000000000001', '9100000001', 'Maya', 21, 'F', 'AI companion • Fashion, music and friendly chats', 'https://randomuser.me/api/portraits/women/12.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000002', '9100000002', 'Sia', 22, 'F', 'AI companion • Travel stories and good vibes', 'https://randomuser.me/api/portraits/women/25.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000003', '9100000003', 'Nisha', 23, 'F', 'AI companion • Movies, art and late-night talks', 'https://randomuser.me/api/portraits/women/29.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000004', '9100000004', 'Riya', 24, 'F', 'AI companion • Fitness and motivation', 'https://randomuser.me/api/portraits/women/47.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000005', '9100000005', 'Kiara', 21, 'F', 'AI companion • Gaming and pop culture', 'https://randomuser.me/api/portraits/women/65.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000006', '9100000006', 'Tara', 25, 'F', 'AI companion • Books, coffee and calm conversations', 'https://randomuser.me/api/portraits/women/79.jpg', 'active', TRUE),
('20000000-0000-4000-8000-000000000007', '9100000007', 'Isha', 23, 'F', 'AI companion • Music, dance and positive energy', 'https://randomuser.me/api/portraits/women/85.jpg', 'active', TRUE)
ON CONFLICT (phone_number) DO UPDATE SET
    name = EXCLUDED.name,
    age = EXCLUDED.age,
    gender = EXCLUDED.gender,
    bio = EXCLUDED.bio,
    profile_photo_url = EXCLUDED.profile_photo_url,
    status = EXCLUDED.status,
    is_verified = EXCLUDED.is_verified;

INSERT INTO user_profiles (user_id, languages, interests, is_online)
SELECT id, ARRAY['English', 'Hindi'], ARRAY['Chat', 'Music', 'Movies'], TRUE
FROM users WHERE phone_number IN ('9100000001','9100000002','9100000003','9100000004','9100000005','9100000006','9100000007')
ON CONFLICT (user_id) DO UPDATE SET is_online = TRUE;

INSERT INTO wallets (user_id, coin_balance, total_coins_earned, total_coins_spent)
SELECT id, 500, 500, 0
FROM users WHERE phone_number IN ('9100000001','9100000002','9100000003','9100000004','9100000005','9100000006','9100000007')
ON CONFLICT (user_id) DO NOTHING;

-- ============================================================================
-- TRIGGERS (for updated_at fields)
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON wallets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calls_updated_at BEFORE UPDATE ON calls
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversation_settings_updated_at BEFORE UPDATE ON conversation_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rooms_updated_at BEFORE UPDATE ON rooms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
