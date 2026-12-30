import type { Branch, Route } from '../data/content';

export type SessionState =
  | 'BRIEFING'
  | 'ROUTE_SELECTED'
  | 'COMMON_COMPLETED'
  | 'BRANCH_SELECTED'
  | 'CHRONOS_CORE'
  | 'FINAL_WORD_RECOVERED'
  | 'COMPLETED';

export interface SessionSummary {
  sessionId: string;
  status: string;
  state: SessionState;
  agent: { displayName: string; agentCode: string };
  selectedRoute: Route | null;
  selectedBranch: Branch | null;
  currentChallengeId: string | null;
  collectedFragments: string[];
  completedChallengeIds: string[];
  completedRoutes?: Route[];
  hintLevels: Record<string, number>;
  endingId: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface ChallengeAttemptResponse {
  accepted: boolean;
  completed: boolean;
  feedbackCode: string;
  feedbackText: string;
  awardedFragments?: string[];
  nextState?: SessionState;
  recoveredWord?: string;
  state?: SessionState;
  endingId?: string;
}

export interface HintResponse {
  challengeId: string;
  hintLevel: number;
  hintText: string;
  hints: string[];
  maxHintLevel: number;
}

export interface CertificateResponse {
  displayName: string;
  agentCode: string;
  route: Route;
  branch: Branch;
  endingId: string;
  fragments: string[];
  wish: string;
  completedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  displayName: string;
  route: Route | null;
  branch: Branch | null;
  createdAt: string;
}

export interface CanvasLoadResponse {
  elements: Array<Record<string, unknown>>;
  serverTime: string;
  count: number;
}

export interface CanvasSaveResponse {
  saved: number;
  count: number;
  serverTime: string;
}

export interface EchoQuestionOption {
  id: string;
  target: 'echo' | 'vega';
  question: string;
}

export interface EchoTranscriptMessage {
  id: string;
  role: 'echo' | 'user' | 'vega';
  sender: string;
  text: string;
}

export interface EchoStepResponse {
  askedIds: string[];
  messages: EchoTranscriptMessage[];
  latestMessages: EchoTranscriptMessage[];
  nextQuestions: EchoQuestionOption[];
  canDecide: boolean;
  hasProof: boolean;
  vegaCleared: boolean;
  statusLabel: string;
}

export interface EchoDecisionResponse {
  choice: 'TRUST' | 'VERIFY';
  outcome: 'granted' | 'insufficient' | 'busted';
  message: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  reply: string;
  provider: 'gemini' | 'groq' | 'openrouter' | 'fallback';
  model: string;
  pageKey: string;
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const API_BASE = ((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || '').replace(/\/$/, '');
const SESSION_TOKEN_KEY = 'fl_session_token';

export function getStoredSessionToken(): string | null {
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY) || window.sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(SESSION_TOKEN_KEY, token);
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(SESSION_TOKEN_KEY);
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredSessionToken();
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } }).error;
    throw new ApiClientError(res.status, err?.code || 'REQUEST_FAILED', err?.message || `HTTP ${res.status}`);
  }
  return data as T;
}

export const apiClient = {
  redeemEntry(archiveCode: string) {
    return request<{ sessionId: string; sessionToken?: string; agent: { displayName: string; agentCode: string }; state: SessionState }>(
      '/api/v1/entry/redeem',
      { method: 'POST', body: JSON.stringify({ archiveCode }) },
    );
  },

  getSession() {
    return request<SessionSummary>('/api/v1/sessions/me');
  },

  selectRoute(route: Route) {
    return request<SessionSummary>('/api/v1/sessions/me/route', {
      method: 'POST',
      body: JSON.stringify({ route }),
    });
  },

  selectBranch(branch: Branch) {
    return request<SessionSummary>('/api/v1/sessions/me/branch', {
      method: 'POST',
      body: JSON.stringify({ branch }),
    });
  },

  submitChallenge(challengeId: string, payload: Record<string, unknown>) {
    return request<ChallengeAttemptResponse>(`/api/v1/sessions/me/challenges/${encodeURIComponent(challengeId)}/attempts`, {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(payload),
    });
  },

  submitFinal(payload: Record<string, unknown>) {
    return request<ChallengeAttemptResponse>('/api/v1/sessions/me/final-puzzle/attempts', {
      method: 'POST',
      headers: { 'Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify(payload),
    });
  },

  requestHint(challengeId: string) {
    return request<HintResponse>(`/api/v1/sessions/me/challenges/${encodeURIComponent(challengeId)}/hints`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  completeReveal() {
    return request<SessionSummary>('/api/v1/sessions/me/reveal-complete', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  getCertificate() {
    return request<CertificateResponse>('/api/v1/sessions/me/certificate');
  },

  resetSession() {
    return request<SessionSummary>('/api/v1/sessions/me/reset', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  recordChallengeVisit(challengeId: string) {
    return request<{ challengeId: string; visitorCount: number }>(
      `/api/v1/challenges/${encodeURIComponent(challengeId)}/visit`,
      { method: 'POST', body: JSON.stringify({}) },
    );
  },

  getChallengeVisits() {
    return request<{ counts: Record<string, number> }>('/api/v1/challenges/visits');
  },

  listLeaderboard() {
    return request<{ entries: LeaderboardEntry[] }>('/api/v1/leaderboard');
  },

  submitLeaderboardEntry(displayName: string) {
    return request<{ entry: LeaderboardEntry; entries: LeaderboardEntry[] }>('/api/v1/leaderboard', {
      method: 'POST',
      body: JSON.stringify({ displayName }),
    });
  },

  getCanvas(since?: string | null) {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';
    return request<CanvasLoadResponse>(`/api/v1/canvas${query}`);
  },

  saveCanvasElements(elements: Array<Record<string, unknown>>, authorName: string) {
    return request<CanvasSaveResponse>('/api/v1/canvas/elements', {
      method: 'POST',
      body: JSON.stringify({ elements, authorName }),
    });
  },

  echoStep(questionSequence: string[]) {
    return request<EchoStepResponse>('/api/v1/echo/step', {
      method: 'POST',
      body: JSON.stringify({ questionSequence }),
    });
  },

  echoDecide(questionSequence: string[], choice: 'TRUST' | 'VERIFY') {
    return request<EchoDecisionResponse>('/api/v1/echo/decide', {
      method: 'POST',
      body: JSON.stringify({ questionSequence, choice }),
    });
  },

  chat(payload: { message: string; pageKey?: string; hintLevel?: number; history?: ChatTurn[] }) {
    return request<ChatResponse>('/api/v1/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
