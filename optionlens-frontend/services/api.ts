import type {
  AnalysisResult,
  OptionChainSnapshot,
  Strategy,
  StrategyLeg,
  User,
} from '../types';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

const TOKEN_KEY = 'optionlens_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? data.errors.join('\n')
        : data?.message ?? `Request failed (${res.status})`;
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }
  return data as T;
}

export const api = {
  register: (body: { email: string; password: string; name: string }) =>
    request<{ accessToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getProfile: () => request<User>('/auth/profile'),

  uploadOptionChain: (formData: FormData) =>
    request<OptionChainSnapshot>('/option-chain/upload', {
      method: 'POST',
      body: formData,
    }),

  listOptionChains: () => request<OptionChainSnapshot[]>('/option-chain'),

  getOptionChain: (id: string) =>
    request<OptionChainSnapshot>(`/option-chain/${id}`),

  createStrategy: (body: {
    name: string;
    underlying: string;
    expiry: string;
    spotPrice: number;
    lotSize: number;
    snapshotId?: string;
    legs: StrategyLeg[];
  }) =>
    request<Strategy>('/strategies', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listStrategies: () => request<Strategy[]>('/strategies'),

  getStrategy: (id: string) => request<Strategy>(`/strategies/${id}`),

  deleteStrategy: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/strategies/${id}`, {
      method: 'DELETE',
    }),

  analyzeStrategy: (strategyId: string, snapshotTime?: string) =>
    request<AnalysisResult>(`/results/analyze/${strategyId}`, {
      method: 'POST',
      body: JSON.stringify(snapshotTime ? { snapshotTime } : {}),
    }),

  getLatestResult: (strategyId: string) =>
    request<AnalysisResult>(`/results/${strategyId}`),

  explainStrategy: (strategyId: string) =>
    request<{ explanation: string; provider: string }>(
      `/ai/explain/${strategyId}`,
      { method: 'POST' },
    ),
};
