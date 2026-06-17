import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = '/api';

export function getToken() {
  return localStorage.getItem('ascend_token');
}

export function setToken(token: string) {
  localStorage.setItem('ascend_token', token);
}

export function clearToken() {
  localStorage.removeItem('ascend_token');
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: any = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });
  
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Network error');
  }
  return res.json();
}

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [hasOnboarded, setHasOnboarded] = useState<boolean | null>(null);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchApi('/me');
        setUser(data.user);
        setStats(data.stats);
        setAchievements(data.achievements || []);
        setHasOnboarded(data.has_onboarded);
        setAiFeedback(data.aiFeedback);
      } catch (err) {
        clearToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    if (getToken()) load();
    else setLoading(false);
  }, []);

  return { user, stats, achievements, hasOnboarded, aiFeedback, loading };
}
