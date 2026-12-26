import { useCallback, useEffect, useRef, useState } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { apiClient } from '../api/client';
import { isPreviewMode } from '../data/mockApi';

type AnyElement = Record<string, unknown> & {
  id: string;
  type: string;
  version?: number;
  isDeleted?: boolean;
};

const PREVIEW_STORAGE_KEY = 'first_light_shared_canvas_v1';
const SAVE_DEBOUNCE_MS = 1400;
const MAX_BATCH = 100;

function readPreviewElements(): AnyElement[] {
  try {
    const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnyElement[]) : [];
  } catch {
    return [];
  }
}

function writePreviewElements(elements: AnyElement[]) {
  try {
    const compact = elements.filter((el) => el.type !== 'image' && !el.isDeleted);
    localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota issues in preview
  }
}

export default function SharedCanvas({
  name,
  onBack,
}: {
  name: string;
  onBack: () => void;
}) {
  const preview = isPreviewMode();
  const [loaded, setLoaded] = useState(false);
  const [initialElements, setInitialElements] = useState<AnyElement[]>([]);
  const [syncState, setSyncState] = useState<'loading' | 'idle' | 'pending' | 'saving' | 'saved' | 'error'>('loading');
  const [elementCount, setElementCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const excalidrawApiRef = useRef<{
    updateScene: (data: { elements: AnyElement[] }) => void;
    getSceneElements: () => readonly AnyElement[];
  } | null>(null);

  const knownVersionsRef = useRef<Map<string, number>>(new Map());
  const pendingRef = useRef<Map<string, AnyElement>>(new Map());
  const timerRef = useRef<number | null>(null);
  const lastSyncRef = useRef<string | null>(null);

  const indexVersions = (elements: AnyElement[]) => {
    const map = knownVersionsRef.current;
    for (const el of elements) {
      if (!el?.id) continue;
      const v = typeof el.version === 'number' ? el.version : 0;
      const prev = map.get(el.id) ?? -1;
      if (v > prev) map.set(el.id, v);
    }
  };

  const loadFull = useCallback(async () => {
    setSyncState('loading');
    setErrorMsg(null);
    if (preview) {
      const els = readPreviewElements();
      indexVersions(els);
      setInitialElements(els);
      setElementCount(els.length);
      setLoaded(true);
      setSyncState('idle');
      return;
    }
    try {
      const res = await apiClient.getCanvas();
      const els = res.elements as AnyElement[];
      indexVersions(els);
      lastSyncRef.current = res.serverTime;
      setElementCount(res.count);
      setInitialElements(els);
      setLoaded(true);
      setSyncState('saved');
    } catch {
      setLoaded(true);
      setSyncState('error');
      setErrorMsg('Could not load saved drawings. Your new strokes will retry when saving.');
    }
  }, [preview]);

  useEffect(() => {
    void loadFull();
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [loadFull]);

  const flushPending = useCallback(async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const items = Array.from(pendingRef.current.values());
    if (items.length === 0) return;

    if (preview) {
      pendingRef.current.clear();
      const scene = excalidrawApiRef.current?.getSceneElements() ?? items;
      writePreviewElements(Array.from(scene));
      setElementCount(scene.filter((el) => !el.isDeleted && el.type !== 'image').length);
      setSyncState('saved');
      return;
    }

    setSyncState('saving');
    setErrorMsg(null);
    try {
      let lastServerTime = lastSyncRef.current;
      let latestCount = elementCount;
      for (let i = 0; i < items.length; i += MAX_BATCH) {
        const batch = items.slice(i, i + MAX_BATCH);
        const res = await apiClient.saveCanvasElements(batch, name || 'Agent');
        lastServerTime = res.serverTime;
        latestCount = res.count;
        for (const el of batch) {
          const v = typeof el.version === 'number' ? el.version : 0;
          knownVersionsRef.current.set(el.id, Math.max(knownVersionsRef.current.get(el.id) ?? -1, v));
          pendingRef.current.delete(el.id);
        }
      }
      if (lastServerTime) lastSyncRef.current = lastServerTime;
      setElementCount(latestCount);
      setSyncState(pendingRef.current.size > 0 ? 'pending' : 'saved');
    } catch {
      setSyncState('error');
      setErrorMsg('Save failed — tap Save to retry.');
    }
  }, [elementCount, name, preview]);

  const handleRefresh = useCallback(async () => {
    if (preview) {
      const els = readPreviewElements();
      excalidrawApiRef.current?.updateScene({ elements: els });
      setElementCount(els.length);
      setSyncState('saved');
      return;
    }
    await flushPending();
    setSyncState('loading');
    setErrorMsg(null);
    try {
      const res = await apiClient.getCanvas(lastSyncRef.current);
      const incoming = res.elements as AnyElement[];
      if (incoming.length > 0 && excalidrawApiRef.current) {
        const current = Array.from(excalidrawApiRef.current.getSceneElements());
        const byId = new Map<string, AnyElement>();
        for (const el of current) byId.set(el.id, el);
        for (const el of incoming) {
          const existing = byId.get(el.id);
          const inVer = typeof el.version === 'number' ? el.version : 0;
          const exVer = existing && typeof existing.version === 'number' ? existing.version : -1;
          if (inVer >= exVer) {
            byId.set(el.id, el);
            knownVersionsRef.current.set(el.id, inVer);
          }
        }
        const merged = Array.from(byId.values());
        excalidrawApiRef.current.updateScene({ elements: merged });
        setElementCount(merged.filter((el) => !el.isDeleted && el.type !== 'image').length);
      } else {
        setElementCount((prev) => (lastSyncRef.current ? prev : res.count));
      }
      lastSyncRef.current = res.serverTime;
      setSyncState('saved');
    } catch {
      setSyncState('error');
      setErrorMsg('Could not refresh canvas right now.');
    }
  }, [flushPending, preview]);

  const handleChange = useCallback(
    (elements: readonly AnyElement[]) => {
      if (!loaded) return;
      let queued = false;
      for (const el of elements) {
        if (!el?.id || el.type === 'image') continue;
        const version = typeof el.version === 'number' ? el.version : 0;
        const known = knownVersionsRef.current.get(el.id);
        if (known === undefined || version > known) {
          const pendingExisting = pendingRef.current.get(el.id);
          const pendingVer =
            pendingExisting && typeof pendingExisting.version === 'number' ? pendingExisting.version : -1;
          if (version > pendingVer) {
            pendingRef.current.set(el.id, el);
            queued = true;
          }
        }
      }
      if (!queued) return;
      setSyncState('pending');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        void flushPending();
      }, SAVE_DEBOUNCE_MS);
    },
    [flushPending, loaded],
  );

  const statusLabel =
    syncState === 'loading'
      ? 'SYNCING...'
      : syncState === 'saving'
        ? 'SAVING...'
        : syncState === 'pending'
          ? 'UNSAVED CHANGES'
          : syncState === 'error'
            ? 'SYNC ERROR'
            : preview
              ? 'LOCAL PREVIEW'
              : `SAVED · ${elementCount}`;

  return (
    <main className="canvas-screen" aria-label="Shared infinite canvas">
      <header className="canvas-topbar">
        <button
          type="button"
          className="ghost canvas-back"
          onClick={() => {
            void flushPending().finally(onBack);
          }}
        >
          ← LEDGER
        </button>

        <div className="canvas-title-wrap">
          <strong>SHARED CANVAS</strong>
          <span className={`canvas-status status-${syncState}`}>
            <i className="live gold" aria-hidden="true" />
            {statusLabel}
          </span>
        </div>

        <div className="canvas-actions">
          <button type="button" className="ghost canvas-act-btn" onClick={() => void handleRefresh()}>
            ↻ REFRESH
          </button>
          <button
            type="button"
            className="btn gold canvas-act-btn save"
            disabled={syncState === 'saving' || syncState === 'loading'}
            onClick={() => void flushPending()}
          >
            {syncState === 'saving' ? 'SAVING' : 'SAVE'}
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="canvas-banner-error" role="alert">
          {errorMsg}
        </div>
      )}

      <div className="canvas-body">
        {!loaded ? (
          <div className="canvas-loading">
            <span className="canvas-spinner" aria-hidden="true" />
            <p>Loading shared canvas...</p>
          </div>
        ) : (
          <Excalidraw
            excalidrawAPI={(api) => {
              excalidrawApiRef.current = api as unknown as {
                updateScene: (data: { elements: AnyElement[] }) => void;
                getSceneElements: () => readonly AnyElement[];
              };
            }}
            theme="dark"
            initialData={{
              elements: initialElements as never,
              appState: {
                viewBackgroundColor: '#070d1a',
                currentItemStrokeColor: '#ffd884',
              } as never,
            }}
            onChange={(elements) => handleChange(elements as unknown as readonly AnyElement[])}
            UIOptions={{
              canvasActions: {
                loadScene: false,
                saveToActiveFile: false,
                export: false,
                toggleTheme: false,
              },
            }}
          />
        )}
      </div>
    </main>
  );
}
