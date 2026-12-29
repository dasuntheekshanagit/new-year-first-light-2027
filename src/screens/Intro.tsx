import type { JSX } from 'react';
import { useEffect, useState } from 'react';
import { ASSETS, BRIEFING, PIP_INTRO, ROUTES, Route, VOICES } from '../data/content';
import { Emblem, Feedback, Img, PipChat, PipFace, useCheck } from '../components/ui';
import { isPreviewMode } from '../data/mockApi';
import { apiClient } from '../api/client';
import { isMobileDevice, unlockAudio } from '../utils/deviceAndSensors';
import { playVoice, stopVoice } from '../utils/voice';

/** Decorative animated futuristic background for Briefing, Classified Files & Chronos Core. */
export function CyberBackdrop({ variant = 'briefing' }: { variant?: 'briefing' | 'files' | 'core' }) {
  return (
    <div className={`cyber-bg cyber-bg--${variant}`} aria-hidden="true">
      <div className="cyber-bg-grid" />
      <div className="cyber-bg-orb orb-a" />
      <div className="cyber-bg-orb orb-b" />
      <div className="cyber-bg-ring ring-outer" />
      <div className="cyber-bg-ring ring-inner" />
      <div className="cyber-bg-scan" />
      <div className="cyber-bg-motes">
        <i /><i /><i /><i /><i /><i /><i /><i /><i /><i />
      </div>
    </div>
  );
}

/** Character-by-character typing animation with a blinking cursor. */
function useTypewriter(text: string, active: boolean, instant: boolean, speed = 16) {
  const [count, setCount] = useState(instant ? text.length : 0);

  useEffect(() => {
    if (instant) {
      setCount(text.length);
      return;
    }
    if (!active) {
      setCount(0);
      return;
    }
    let i = 0;
    setCount(0);
    const timer = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(timer);
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, active, instant, speed]);

  const done = instant || count >= text.length;
  return { shown: text.slice(0, instant ? text.length : count), done };
}

export function Gate({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('');
  const [help, setHelp] = useState(false);
  const mobile = isMobileDevice();
  const { status, submit, reset } = useCheck('access', onDone);
  return (
    <main className="stage gate">
      <video className="backdrop video-backdrop" src={ASSETS.introVideo} poster={ASSETS.hq} autoPlay loop muted playsInline aria-hidden="true" />
      <Emblem size={88} />
      <p className="eyebrow">TEMPORAL CONTINUITY BUREAU</p>
      <h1 className="glitch">TRANSMISSION ARCHIVE</h1>
      <p className="lead">The signal was corrupted, but some things remain untouched. Ignore the noise. Find what survived.</p>
      <div className="gate-audio-pill" role="note">
        <span className="gate-eq" aria-hidden="true"><i /><i /><i /></span>
        <span><strong>TURN VOLUME UP</strong> · Headphones recommended for the full experience</span>
      </div>
      {!mobile && (
        <div className="gate-desktop-note" role="note">
          <span aria-hidden="true">📱</span>
          <span>Playing on desktop? Switch to a <strong>phone</strong> for the full physical experience (shake, blow, clap &amp; more).</span>
        </div>
      )}
      <form className="panel" onSubmit={(e) => { e.preventDefault(); void unlockAudio(); submit(code); }}>
        <label htmlFor="code">Access code (9 characters)</label>
        <input id="code" className="code" value={code} maxLength={9} autoComplete="off" autoCapitalize="characters" spellCheck={false}
          aria-invalid={status === 'error'}
          onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/\s/g, '')); reset(); }} placeholder="·········" />
        <button className="btn" disabled={code.length !== 9 || status === 'loading'}>VERIFY TRANSMISSION</button>
        <Feedback status={status} ok="Transmission verified." error="The archive doesn't recognise that code." />
      </form>
      <button className="pip-help" onClick={() => setHelp(true)}><PipFace /><span>Need help?</span></button>
      {help && (
        <PipChat
          onClose={() => setHelp(false)}
          pageKey="GATE"
          hintLevel={1}
          hint="Something in your invitation survived the noise. Nine characters."
        />
      )}
    </main>
  );
}

const SYS_LINE = 'CHRONOS uplink stabilized. 3 classified investigation files queued for review.';

export function Briefing({ name, onDone }: { name: string; onDone: () => void }) {
  const [skip, setSkip] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  const vega = useTypewriter(BRIEFING, true, skip, 15);
  const [pipReady, setPipReady] = useState(skip);
  useEffect(() => {
    if (skip) { setPipReady(true); return; }
    if (!vega.done) return;
    const t = window.setTimeout(() => setPipReady(true), 420);
    return () => window.clearTimeout(t);
  }, [vega.done, skip]);

  const pip = useTypewriter(PIP_INTRO, pipReady, skip, 14);
  const sys = useTypewriter(SYS_LINE, pip.done, skip, 14);
  const allDone = sys.done;

  useEffect(() => {
    playVoice(VOICES.vegaBriefing);
    return () => stopVoice();
  }, []);

  useEffect(() => {
    if (pipReady && !skip) playVoice(VOICES.pipIntro);
  }, [pipReady, skip]);

  useEffect(() => {
    if (pip.done && !skip) playVoice(VOICES.sysUplink);
  }, [pip.done, skip]);

  return (
    <main className="stage briefing-stage">
      <CyberBackdrop variant="briefing" />

      <div className="hud-strip">
        <span className="hud-pill"><i className="live" />CLEARANCE VERIFIED</span>
        <span className="hud-pill muted">LINK: ENCRYPTED</span>
        <span className="hud-pill muted">NODE: CHRONOS-07</span>
      </div>

      <header className="briefing-head">
        <p className="eyebrow">Mission briefing // Priority Alpha</p>
        <h1 className="glitch briefing-title">{name}, you&apos;re in</h1>
      </header>

      <div className="briefing-banner">
        <Img src={ASSETS.briefing} alt="TCB Briefing Room" className="banner" />
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="banner-scan" aria-hidden="true" />
        <div className="banner-meta" aria-hidden="true">
          <span>SECTOR 04 · BRIEFING ROOM</span>
          <span>REC ● 00:01</span>
        </div>
      </div>

      <div className="briefing-feed" onClick={() => !allDone && setSkip(true)}>
        <section className={`comms panel holo-panel briefing-msg ${vega.done ? 'settled' : 'typing'}`}>
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="portrait-frame">
            <Img src={ASSETS.vega} alt="Director Vega" className="portrait">
              <svg viewBox="0 0 100 100" className="silhouette" aria-hidden="true">
                <circle cx="50" cy="36" r="19" /><path d="M14 100c2-28 18-40 36-40s34 12 36 40z" />
              </svg>
            </Img>
            <div className={`wave-bars ${vega.done ? '' : 'active'}`} aria-hidden="true">
              <i /><i /><i /><i /><i />
            </div>
          </div>
          <div className="msg-body">
            <p className="eyebrow msg-meta">
              <span><i className="live" />Director Vega</span>
              <span className="msg-role">COMMAND</span>
            </p>
            <p className="typed-text">
              {vega.shown}
              {!vega.done && <span className="type-cursor" aria-hidden="true" />}
            </p>
          </div>
        </section>

        <section className={`pip-float panel holo-panel briefing-msg pip-msg ${vega.done ? 'visible' : 'queued'} ${pip.done ? 'settled' : 'typing'}`}>
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="pip-avatar-wrap">
            <PipFace />
            <span className={`pip-ring ${pipReady && !pip.done ? 'active' : ''}`} aria-hidden="true" />
          </div>
          <div className="msg-body">
            <p className="eyebrow msg-meta">
              <span className="gold-text"><i className="live gold" />PIP-7</span>
              <span className="msg-role">AI ASSISTANT · 4.8★</span>
            </p>
            {!pipReady && vega.done ? (
              <p className="typing-dots" aria-label="PIP-7 is typing"><i /><i /><i /><span>decrypting response</span></p>
            ) : (
              <p className="typed-text">
                {pip.shown}
                {pipReady && !pip.done && <span className="type-cursor gold" aria-hidden="true" />}
              </p>
            )}
          </div>
        </section>

        <div className={`sys-dispatch ${pip.done ? 'visible' : ''}`}>
          <span className="sys-tag">SYS // CHRONOS</span>
          <span className="sys-text">
            {sys.shown}
            {pip.done && !sys.done && <span className="type-cursor" aria-hidden="true" />}
          </span>
        </div>
      </div>

      <div className="briefing-actions">
        {!allDone && (
          <button type="button" className="ghost skip-btn" onClick={() => setSkip(true)}>
            Skip transmission
          </button>
        )}
        <button className={`btn briefing-cta ${allDone ? 'ready' : ''}`} onClick={onDone}>
          <span>VIEW CLASSIFIED FILES</span>
          <span className="cta-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </main>
  );
}

const ICONS: Record<Route, JSX.Element> = {
  LENS: <><rect x="8" y="14" width="44" height="36" rx="3" /><path d="M14 42l11-13 9 10 6-6 8 9" /><circle cx="54" cy="44" r="13" /><path d="M63 53l11 11" /></>,
  FREQUENCY: <><path d="M4 40h10l5-18 7 36 7-48 8 58 7-40 6 22 5-10h17" /></>,
  CONTACT: <><circle cx="30" cy="24" r="13" /><path d="M8 66c2-19 12-26 22-26s20 7 22 26M52 22q8 12 0 24M62 14q14 20 0 40" /></>,
};

const FILE_META: Record<Route, { index: string; code: string; domain: string }> = {
  LENS: { index: '01', code: 'ARC-741', domain: 'OPTICAL FORENSICS' },
  FREQUENCY: { index: '02', code: 'SIG-209', domain: 'SIGNAL RECOVERY' },
  CONTACT: { index: '03', code: 'WIT-884', domain: 'WITNESS PROTOCOL' },
};

export function Files({
  fixed,
  completedRoutes = [],
  onPick,
  onEnterCore,
}: {
  fixed: Route | null;
  completedRoutes?: Route[];
  onPick: (r: Route) => void;
  onEnterCore?: () => void;
}) {
  const [chosen, setChosen] = useState<Route | null>(null);
  const allDone = completedRoutes.length >= 3;
  const pct = Math.round((completedRoutes.length / 3) * 100);

  const pick = async (r: Route) => {
    setChosen(r);
    if (!isPreviewMode() && fixed !== r) {
      try {
        await apiClient.selectRoute(r);
      } catch {
        setChosen(null);
        return;
      }
    }
    setTimeout(() => onPick(r), 420);
  };

  return (
    <main className="stage wide files-stage">
      <CyberBackdrop variant="files" />

      <div className="hud-strip">
        <span className="hud-pill"><i className={`live ${allDone ? 'gold' : ''}`} />{allDone ? 'VAULT UNLOCKED' : 'ARCHIVE // TCB-VAULT-03'}</span>
        <span className="hud-pill muted">LEVEL: CLASSIFIED</span>
        <span className="hud-pill muted">SYNC: {pct}%</span>
      </div>

      <header className="files-head">
        <p className="eyebrow">Classified files</p>
        <h1 className="glitch">{allDone ? 'All files recovered' : 'Complete all 3 files'}</h1>
        <p className="lead">
          {allDone
            ? 'Every file has been investigated. Enter CHRONOS CORE to recover the final word, or revisit any file.'
            : 'To unlock CHRONOS CORE, investigate all three files. Each file opens its own unique flow.'}
        </p>
      </header>

      <div className="files-progress holo-progress" role="progressbar" aria-valuenow={completedRoutes.length} aria-valuemin={0} aria-valuemax={3}>
        <div className="files-progress-top">
          <span>FILES COMPLETED: <strong>{completedRoutes.length} / 3</strong></span>
          <div className="anomaly-dots" aria-hidden="true">
            {(['LENS', 'FREQUENCY', 'CONTACT'] as Route[]).map((r) => (
              <i key={r} className={completedRoutes.includes(r) ? 'on' : ''} />
            ))}
          </div>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="files files-grid">
        {(Object.keys(ROUTES) as Route[]).map((r, idx) => {
          const isDone = completedRoutes.includes(r);
          const isCurrent = !isDone && fixed === r;
          const meta = FILE_META[r];
          const statusLabel = isDone ? 'DECRYPTED' : isCurrent ? 'IN PROGRESS' : 'RESTRICTED';
          const actionLabel = chosen === r ? 'OPENING...' : isDone ? 'REVISIT FILE' : isCurrent ? 'RESUME FILE' : 'OPEN FILE';
          return (
            <button
              key={r}
              style={{ ['--stagger' as string]: `${idx * 90}ms` }}
              className={`file file-card panel ${chosen === r ? 'chosen' : chosen ? 'dim' : ''} ${isDone ? 'completed' : isCurrent ? 'current' : ''}`}
              disabled={!!chosen}
              onClick={() => pick(r)}
            >
              <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
              <div className="file-card-sheen" aria-hidden="true" />
              <div className="file-card-top">
                <span className="file-code">FILE {meta.index} // {meta.code}</span>
                <span className={`file-stamp ${isDone ? 'done' : isCurrent ? 'active' : ''}`}>{statusLabel}</span>
              </div>
              <div className="file-icon-ring">
                <svg viewBox="0 0 80 72" aria-hidden="true">{ICONS[r]}</svg>
              </div>
              <div className="file-card-body">
                <span className="file-domain">{meta.domain}</span>
                <strong>FILE {r}</strong>
                <span className="file-task">{ROUTES[r].task}</span>
              </div>
              <div className="file-card-foot">
                <span className={`file-action ${isDone ? 'done' : ''}`}>{actionLabel}</span>
                <span className="file-arrow" aria-hidden="true">→</span>
              </div>
            </button>
          );
        })}
      </div>

      {allDone && onEnterCore && (
        <button className="btn gold files-core-cta" onClick={onEnterCore}>
          <span>ENTER CHRONOS CORE</span>
          <span className="cta-arrow" aria-hidden="true">→</span>
        </button>
      )}
    </main>
  );
}
