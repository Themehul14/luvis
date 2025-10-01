import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import io, { Socket } from 'socket.io-client';
import {
  completeZkLogin,
  fetchFeed,
  fetchHealthStatus,
  fetchHistory,
  fetchMatches,
  fetchProfile,
  likeProfile as apiLikeProfile,
  sendMessage,
  setAuthToken,
  upsertProfile,
  verifyGoogle,
} from './api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';

type Stage = 'welcome' | 'profile' | 'discover';

type FeedProfile = {
  id: string;
  displayName: string;
  bio: string;
  age: number;
  gender: string;
  interests: string[];
  location?: string;
  imageCids: string[];
};

type Match = {
  id: string;
  userAId: string;
  userBId: string;
  createdAt: string;
};

type Message = {
  id: string;
  matchId: string;
  senderId: string;
  nonce: string;
  cid: string;
  plaintext?: string;
  createdAt: string;
};

const defaultProfileForm = {
  displayName: '',
  bio: '',
  gender: '',
  age: 21,
  location: '',
  interests: '' as string | string[],
  images: [] as string[],
};

function usePersistedToken() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('luvis.jwt'));
  const update = useCallback((value: string | null) => {
    if (value) {
      localStorage.setItem('luvis.jwt', value);
    } else {
      localStorage.removeItem('luvis.jwt');
    }
    setToken(value);
  }, []);
  return [token, update] as const;
}

function AppShell() {
  const [jwt, setJwt] = usePersistedToken();
  const [stage, setStage] = useState<Stage>('welcome');
  const [health, setHealth] = useState<{ ok: boolean; db: boolean; supabase: boolean; sui: boolean; timestamp: string } | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [profileForm, setProfileForm] = useState(defaultProfileForm);
  const [feed, setFeed] = useState<FeedProfile[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchHealthStatus()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    setAuthToken(jwt ?? null);
    if (!jwt) {
      setStage('welcome');
      setProfile(null);
      setMatches([]);
      setMessages([]);
      setFeed([]);
      setSelectedMatch(null);
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const s = io(API_BASE_URL, { transports: ['websocket'] });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [jwt]);

  useEffect(() => {
    if (!socket) return;
    socket.on('chat:new_message', ({ matchId, message }: { matchId: string; message: Message }) => {
      setMessages((prev) => (selectedMatch && matchId === selectedMatch.id ? [...prev, message] : prev));
    });
    return () => {
      socket.off('chat:new_message');
    };
  }, [socket, selectedMatch]);

  const loadProfile = useCallback(async () => {
    try {
      const data = await fetchProfile();
      setProfile(data);
      setStage('discover');
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setStage('profile');
      } else {
        setError('Unable to load profile');
      }
    }
  }, []);

  const loadDiscovery = useCallback(async () => {
    try {
      const [feedData, matchData] = await Promise.all([fetchFeed(), fetchMatches()]);
      setFeed(feedData);
      setMatches(matchData);
    } catch (err) {
      setError('Unable to load discovery data');
    }
  }, []);

  useEffect(() => {
    if (jwt) {
      loadProfile().then(() => loadDiscovery().catch(() => undefined));
    }
  }, [jwt, loadProfile, loadDiscovery]);

  const handleGoogleSuccess = async (credential: string | undefined) => {
    if (!credential) {
      setError('Missing Google credential');
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const { verificationId } = await verifyGoogle(credential);
      const { jwt: token } = await completeZkLogin(verificationId);
      setJwt(token);
    } catch (err: any) {
      setError(err?.message ?? 'Failed to authenticate');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const payload = {
        displayName: profileForm.displayName,
        bio: profileForm.bio,
        gender: profileForm.gender,
        age: Number(profileForm.age),
        location: profileForm.location,
        interests: typeof profileForm.interests === 'string'
          ? profileForm.interests.split(',').map((item) => item.trim()).filter(Boolean)
          : profileForm.interests,
        images: profileForm.images,
      };
      const result = await upsertProfile(payload);
      setProfile(result.profile);
      setStage('discover');
      await loadDiscovery();
    } catch (err: any) {
      setError(err?.response?.data?.error?.message ?? 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach((value) => {
      binary += String.fromCharCode(value);
    });
    const base64 = btoa(binary);
    setProfileForm((prev) => ({ ...prev, images: [base64] }));
  };

  const selectMatch = async (match: Match) => {
    setSelectedMatch(match);
    socket?.emit('join_match', match.id);
    try {
      const history = await fetchHistory(match.id);
      setMessages(history);
    } catch {
      setMessages([]);
    }
  };

  const sendChat = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMatch) return;
    const form = event.currentTarget;
    const input = form.elements.namedItem('message') as HTMLInputElement;
    if (!input.value.trim()) return;
    try {
      const { message } = await sendMessage(selectedMatch.id, input.value.trim());
      setMessages((prev) => [...prev, message]);
      input.value = '';
    } catch {
      setError('Failed to send message');
    }
  };

  const handleLike = async (profileId: string) => {
    try {
      const result = await apiLikeProfile(profileId);
      if (result.matched) {
        await loadDiscovery();
      }
      setFeed((prev) => prev.filter((profile) => profile.id !== profileId));
    } catch {
      setError('Failed to like profile');
    }
  };

  const logout = () => {
    setJwt(null);
  };

  const healthText = useMemo(() => {
    if (!health) return 'offline';
    if (!health.db || !health.supabase || !health.sui) return 'degraded';
    return 'healthy';
  }, [health]);

  return (
    <div className="app-shell">
      <header>
        <h1>LUVIS Preview</h1>
        <span className={`status status-${healthText}`}>Backend: {healthText}</span>
        {jwt && <button onClick={logout}>Sign out</button>}
      </header>
      {error && <div className="error-banner">{error}</div>}
      {!jwt && (
        <section className="welcome">
          <h2>zkLogin with Google</h2>
          <p>Connect your Google identity to mint your Sui profile NFT.</p>
      <GoogleLogin
        onSuccess={(res) => handleGoogleSuccess(res.credential)}
        onError={() => setError('Google sign-in failed')}
        useOneTap
      />
        </section>
      )}
      {jwt && stage === 'profile' && (
        <section className="profile-editor">
          <h2>Create your profile</h2>
          <form onSubmit={handleProfileSubmit}>
            <label>
              Display name
              <input
                value={profileForm.displayName}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, displayName: e.target.value }))}
                required
              />
            </label>
            <label>
              Bio
              <textarea
                value={profileForm.bio}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, bio: e.target.value }))}
                required
              />
            </label>
            <label>
              Gender
              <input
                value={profileForm.gender}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, gender: e.target.value }))}
                required
              />
            </label>
            <label>
              Age
              <input
                type="number"
                min={18}
                value={profileForm.age}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, age: Number(e.target.value) }))}
                required
              />
            </label>
            <label>
              Location
              <input
                value={profileForm.location}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, location: e.target.value }))}
              />
            </label>
            <label>
              Interests (comma separated)
              <input
                value={typeof profileForm.interests === 'string' ? profileForm.interests : profileForm.interests.join(', ')}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, interests: e.target.value }))}
              />
            </label>
            <label>
              Profile image
              <input type="file" accept="image/*" onChange={handleFileChange} required />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </section>
      )}
      {jwt && stage === 'discover' && (
        <main className="discover-grid">
          <section className="feed">
            <h2>Swipe Deck</h2>
            {feed.length === 0 && <p>No more profiles right now.</p>}
            {feed.map((item) => (
              <article key={item.id} className="profile-card">
                <h3>{item.displayName}</h3>
                <p>{item.bio}</p>
                <p>
                  {item.age} · {item.gender}
                </p>
                <p>{item.location}</p>
                <div className="interests">
                  {item.interests.map((interest) => (
                    <span key={interest}>{interest}</span>
                  ))}
                </div>
                <button onClick={() => handleLike(item.id)}>Like</button>
              </article>
            ))}
          </section>
          <section className="matches">
            <h2>Matches</h2>
            {matches.map((match) => (
              <button key={match.id} onClick={() => selectMatch(match)} className={selectedMatch?.id === match.id ? 'active' : ''}>
                Match {match.id.slice(0, 6)}
              </button>
            ))}
          </section>
          <section className="chat">
            <h2>Chat</h2>
            {selectedMatch ? (
              <div className="chat-window">
                <div className="messages">
                  {messages.map((message) => (
                    <div key={message.id} className={message.senderId === profile?.userId ? 'me' : 'them'}>
                      <span>{message.plaintext ?? '(encrypted)'}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat}>
                  <input name="message" placeholder="Say hi" />
                  <button type="submit">Send</button>
                </form>
              </div>
            ) : (
              <p>Select a match to start chatting.</p>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AppShell />
    </GoogleOAuthProvider>
  );
}
