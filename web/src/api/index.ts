import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
};

export async function fetchHealthStatus() {
  const { data } = await axios.get(`${API_BASE_URL}/health`);
  return data as { ok: boolean; db: boolean; supabase: boolean; sui: boolean; timestamp: string };
}

export async function verifyGoogle(idToken: string) {
  const { data } = await api.post('/auth/google/verify', { id_token: idToken });
  return data as { verificationId: string; claims: { sub: string; email?: string; name?: string; picture?: string } };
}

export async function completeZkLogin(verificationId: string) {
  const { data } = await api.post('/auth/zklogin/complete', { verificationId });
  return data as { jwt: string; suiAddress: string; expiresAt: string; user: { id: string; displayName?: string; email?: string } };
}

export async function fetchProfile() {
  const { data } = await api.get('/profile/me');
  return data.profile;
}

export async function upsertProfile(payload: {
  displayName: string;
  bio: string;
  gender: string;
  age: number;
  location?: string;
  interests: string[];
  images: string[];
}) {
  const { data } = await api.post('/profile', payload);
  return data;
}

export async function fetchFeed() {
  const { data } = await api.get('/match/feed');
  return data.feed as any[];
}

export async function likeProfile(profileId: string) {
  const { data } = await api.post('/match/like', { to_profile_id: profileId });
  return data as { matched: boolean; match_id?: string };
}

export async function fetchMatches() {
  const { data } = await api.get('/match/list');
  return data.matches as any[];
}

export async function fetchThreads() {
  const { data } = await api.get('/chat/threads');
  return data.matches as any[];
}

export async function fetchHistory(matchId: string) {
  const { data } = await api.get('/chat/history', { params: { match_id: matchId } });
  return data.messages as any[];
}

export async function sendMessage(matchId: string, plaintext: string) {
  const { data } = await api.post('/chat/send', { match_id: matchId, plaintext });
  return data;
}

export default api;
