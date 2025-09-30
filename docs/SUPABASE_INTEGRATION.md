# LUVIS Supabase Integration Guide

This guide covers the complete integration of Supabase into the LUVIS Web3 dating application, providing a robust backend infrastructure with authentication, database, and real-time features.

## 🚀 Quick Start

### 1. Set Up Environment Configuration

```bash
# Run the environment setup script
./scripts/setup-env.sh
```

This creates the necessary `.env` files with your Supabase credentials.

### 2. Create Database Schema

1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Select your project: `kxbsgifmwjuproymctgm`
3. Navigate to SQL Editor
4. Copy and paste the contents of `docs/supabase-schema.sql`
5. Execute the SQL to create all tables, indexes, and policies

### 3. Start Development Servers

```bash
# Backend
cd backend
npm install
npm run dev

# Mobile (in a new terminal)
cd mobile
npm install
npm start
```

## 📊 Database Schema

### Core Tables

#### `users`
- Stores user authentication data and Sui addresses
- Links to Supabase Auth users
- Tracks profile ownership

#### `profiles`
- Stores user profile information
- Links to Sui NFT profile IDs
- Contains dating-specific data (age, gender, bio, etc.)

#### `matches`
- Tracks mutual matches between users
- Automatically created when two users like each other
- Supports match status (pending, matched, expired, rejected)

#### `messages`
- Stores encrypted chat messages
- Links to matches for conversation threading
- Supports different content types (text, image, file)

#### `likes`
- Tracks user likes for discovery
- Triggers automatic match creation on mutual likes
- Prevents duplicate likes

### Security Features

- **Row Level Security (RLS)** enabled on all tables
- **Custom policies** ensure users can only access their own data
- **Automatic triggers** for mutual match detection
- **Data encryption** for sensitive information

## 🔐 Authentication Flow

### Google OAuth Integration

1. User clicks "Sign in with Google"
2. Google OAuth flow completes
3. Supabase creates user session
4. LUVIS derives Sui address from OAuth data
5. User record created/updated in `users` table

### Email/Password Authentication

1. User enters email and password
2. Supabase Auth handles verification
3. Sui keypair generated for user
4. User record created with Sui address

### Session Management

- Supabase handles JWT tokens automatically
- Sessions persist across app restarts
- Automatic token refresh
- Secure logout with session cleanup

## 💬 Real-Time Features

### Live Messaging

```typescript
// Subscribe to new messages in a match
const subscription = supabaseService.subscribeToMessages(matchId, (payload) => {
  console.log('New message:', payload.new);
  // Update UI with new message
});
```

### Match Notifications

```typescript
// Subscribe to new matches
const subscription = supabaseService.subscribeToMatches(userId, (payload) => {
  console.log('New match:', payload.new);
  // Show match notification
});
```

### Real-Time Profile Updates

- Profile changes broadcast to connected users
- Live status updates (online/offline)
- Real-time like notifications

## 🔧 API Endpoints

### Authentication

- `POST /api/auth/google` - Google OAuth verification
- `POST /api/auth/register` - Email registration
- `POST /api/auth/login` - Email login
- `POST /api/auth/refresh` - Token refresh
- `POST /api/auth/logout` - Logout

### Profile Management

- `POST /api/profile` - Create profile
- `GET /api/profile/:id` - Get profile
- `PUT /api/profile/:id` - Update profile
- `DELETE /api/profile/:id` - Delete profile

### Discovery & Matching

- `GET /api/discovery` - Get potential matches
- `POST /api/like` - Like a profile
- `GET /api/matches` - Get user matches
- `POST /api/match/:id/chat` - Start chat

### Messaging

- `GET /api/messages/:matchId` - Get messages
- `POST /api/messages` - Send message
- `PUT /api/messages/:id/read` - Mark as read

## 🛡️ Security Best Practices

### Data Protection

- All sensitive data encrypted at rest
- Messages encrypted end-to-end with Seal Protocol
- Profile data stored in Walrus decentralized storage
- Sui addresses derived securely from OAuth

### Access Control

- Row Level Security policies enforce data access
- Users can only access their own data
- Public profiles visible for discovery
- Private messages protected by encryption

### Privacy Features

- Likes are private until mutual
- Messages encrypted with Seal Protocol
- User location data hashed/obfuscated
- Optional profile verification

## 📱 Mobile App Integration

### Supabase Client Setup

```typescript
import { supabase } from './services/SupabaseService';

// Initialize with AsyncStorage for persistence
const supabase = createClient(url, key, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
  },
});
```

### Authentication State Management

```typescript
// Zustand store with Supabase integration
const useAuthStore = create((set, get) => ({
  user: null,
  session: null,
  
  signInWithGoogle: async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google'
    });
    // Handle response
  },
  
  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null });
  },
}));
```

## 🔄 Data Synchronization

### Offline Support

- Supabase handles offline data sync
- Messages queued when offline
- Automatic sync when connection restored
- Local storage for critical data

### Real-Time Updates

- WebSocket connections for live updates
- Optimistic UI updates
- Conflict resolution for concurrent edits
- Background sync for non-critical data

## 🚀 Deployment

### Production Configuration

1. **Supabase Production Setup**
   - Create production Supabase project
   - Update environment variables
   - Run schema migration
   - Configure custom domains

2. **Backend Deployment**
   ```bash
   # Build and deploy backend
   cd backend
   npm run build
   # Deploy to your preferred platform
   ```

3. **Mobile App Distribution**
   ```bash
   # Build mobile app
   cd mobile
   npm run build:android  # or build:ios
   # Distribute via app stores
   ```

### Environment Variables

Update these in production:

- `SUPABASE_URL` - Production Supabase URL
- `SUPABASE_ANON_KEY` - Production anon key
- `SUPABASE_SERVICE_KEY` - Production service key
- `GOOGLE_CLIENT_ID` - Production OAuth credentials
- `SUI_PACKAGE_ID` - Deployed contract package ID

## 🔍 Monitoring & Analytics

### Built-in Supabase Analytics

- Database query performance
- Authentication metrics
- Real-time connection monitoring
- Error tracking and logging

### Custom Metrics

- User engagement tracking
- Match success rates
- Message delivery statistics
- Profile completion rates

## 🆘 Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Check Supabase project settings
   - Verify OAuth redirect URLs
   - Ensure proper API key configuration

2. **Database Connection Issues**
   - Verify Supabase URL and keys
   - Check RLS policies
   - Review database permissions

3. **Real-Time Connection Problems**
   - Check WebSocket support
   - Verify network connectivity
   - Review subscription setup

### Debug Mode

Enable debug logging:

```typescript
// In Supabase client configuration
const supabase = createClient(url, key, {
  auth: {
    debug: true,
  },
});
```

## 📚 Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Auth Guide](https://supabase.com/docs/guides/auth)
- [Real-time Features](https://supabase.com/docs/guides/realtime)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

## 🤝 Support

For issues or questions:

1. Check the troubleshooting section above
2. Review Supabase documentation
3. Check project logs and error messages
4. Contact the development team

---

**Note**: This integration provides a solid foundation for the LUVIS dating app. The combination of Supabase's robust backend services with Sui blockchain features creates a powerful Web3 dating platform with excellent user experience and data security.
