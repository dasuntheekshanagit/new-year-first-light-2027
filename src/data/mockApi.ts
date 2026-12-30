import { apiClient, setStoredSessionToken } from '../api/client';

export function isPreviewMode(): boolean {
  return new URLSearchParams(location.search).get('preview') === '1';
}

const SESSION_STORAGE_KEY = 'fl_session_id';

export function getStoredSessionId(): string | null {
  try {
    return sessionStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionId(sessionId: string): void {
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export async function check(puzzle: string, answer: string): Promise<boolean> {
  if (isPreviewMode()) {
    await new Promise((r) => setTimeout(r, 200));
    return true;
  }

  try {
    if (puzzle === 'access') {
      const res = await apiClient.redeemEntry(answer);
      setStoredSessionId(res.sessionId);
      if (res.sessionToken) {
        setStoredSessionToken(res.sessionToken);
      }
      return true;
    }
    if (puzzle === 'FREQUENCY') {
      const res = await apiClient.submitChallenge('FREQ_RECONSTRUCT', { orderedItems: answer.split(',') });
      return res.accepted;
    }
    if (puzzle === 'MIRROR') {
      const res = await apiClient.submitChallenge('MIRROR', { selectedOption: answer });
      return res.accepted;
    }
    if (puzzle === 'DRAWER' || puzzle === 'VERIFY') {
      const res = await apiClient.submitChallenge(puzzle, { orderedItems: answer.split(',') });
      return res.accepted;
    }
    if (puzzle === 'RADIO') {
      const res = await apiClient.submitChallenge('RADIO', { frequency: Number(answer) });
      return res.accepted;
    }
    if (puzzle === 'PULSE') {
      const res = await apiClient.submitChallenge('PULSE', { sequence: answer.split(',') });
      return res.accepted;
    }
    if (puzzle === 'TRUST') {
      const res = await apiClient.submitChallenge('TRUST', { selectedRecord: answer });
      return res.accepted;
    }
    if (puzzle === 'final-MIRROR') {
      const res = await apiClient.submitFinal({ layers: answer.split(',').map(Number) });
      return res.accepted;
    }
    if (puzzle === 'final-ALIGN') {
      const res = await apiClient.submitFinal({ stage: 'ALIGN', layers: answer.split(',').map(Number) });
      return res.accepted;
    }
    if (puzzle === 'final-DRAWER' || puzzle === 'final-RADIO' || puzzle === 'final-PULSE' || puzzle === 'final-TRUST') {
      const res = await apiClient.submitFinal({ orderedItems: answer.split(',') });
      return res.accepted;
    }
    if (puzzle === 'final-VERIFY') {
      const res = await apiClient.submitFinal({ selectedFields: answer.split(',') });
      return res.accepted;
    }
    return false;
  } catch {
    return false;
  }
}
