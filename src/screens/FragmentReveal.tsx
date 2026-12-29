import { useEffect, useState } from 'react';
import { Branch, Route, VOICES } from '../data/content';
import { PipFace } from '../components/ui';
import { CyberBackdrop } from './Intro';
import { sfx } from '../utils/deviceAndSensors';
import { playVoice, stopVoice } from '../utils/voice';

const GLYPHS = 'ΔΛΞΠΣΦΨΩ01#@*✦◇';

/** Short cipher-scramble decode animation for revealed words. */
function useScrambleDecode(target: string, delayMs = 0) {
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [shown, setShown] = useState(reduced ? target : '');
  const [done, setDone] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setShown(target);
      setDone(true);
      return;
    }
    let frame = 0;
    let intervalId = 0;
    const startTimer = window.setTimeout(() => {
      const total = target.length * 3 + 12;
      intervalId = window.setInterval(() => {
        frame += 1;
        const locked = Math.floor((frame - 4) / 3);
        const next = target
          .split('')
          .map((ch, i) => {
            if (ch === ' ') return ' ';
            if (i < locked) return ch;
            return GLYPHS[(i * 7 + frame * 5) % GLYPHS.length];
          })
          .join('');
        setShown(next);
        if (frame >= total) {
          setShown(target);
          setDone(true);
          window.clearInterval(intervalId);
        }
      }, 38);
    }, delayMs);

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(intervalId);
    };
  }, [target, delayMs, reduced]);

  return { shown: shown || '·'.repeat(target.length), done };
}

const PIP_AFTER_WORD: Record<Branch, string> = {
  MIRROR: 'Hope your wrists survived. Now actually write this anchor word down before NULL quizzes you.',
  DRAWER: 'Sparkling clean. Wait—please wipe off your charging port before continuing.',
  RADIO: 'Your neighbors hate us both now. Worth it—lock this anchor word in your brain.',
  PULSE: 'Five gold stars for clapping at a screen alone. Save this anchor word.',
  TRUST: 'Peak acrobatics. Keep that anchor word safe—it matters at the end.',
  VERIFY: 'Fastest thumb in the bureau. Tattoo this anchor word onto your memory.',
};

export function FragmentReveal({
  route,
  branch,
  fragment,
  anchor,
  completedRoutes,
  allRoutesDone,
  onContinue,
}: {
  route: Route;
  branch: Branch;
  fragment: string;
  anchor: string;
  completedRoutes: Route[];
  allRoutesDone: boolean;
  onContinue: () => void;
}) {
  const fragText = useScrambleDecode(fragment, 120);
  const anchorText = useScrambleDecode(anchor, 420);
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const count = completedRoutes.length;
  const routeOrder: Route[] = ['LENS', 'FREQUENCY', 'CONTACT'];

  useEffect(() => {
    playVoice(VOICES.pipAfterBranch[branch]);
    return () => stopVoice();
  }, [branch]);

  const handleCopy = async () => {
    sfx.stepLock(1);
    try {
      await navigator.clipboard?.writeText(anchor);
    } catch {
      // Clipboard may fail on insecure HTTP — still show check feedback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="stage center frag-stage">
      <CyberBackdrop variant="core" />

      <div className="hud-strip core-hud-strip">
        <span className="hud-pill">
          <i className="live gold" />
          DECRYPTED // {route}
        </span>
        <span className="hud-pill muted">FILES: {count}/3</span>
        <span className="hud-pill muted">BRANCH: {branch}</span>
      </div>

      <header className="frag-head">
        <p className="eyebrow frag-eyebrow">Signal fragment recovered</p>
        <h1 className="glitch frag-title">Archive Unlocked</h1>
      </header>

      <div className="frag-progress-strip" role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={3}>
        {routeOrder.map((rKey, idx) => {
          const isDone = completedRoutes.includes(rKey);
          const isNow = rKey === route;
          return (
            <div key={rKey} className={`frag-prog-node ${isDone ? 'is-done' : ''} ${isNow ? 'is-now' : ''}`}>
              <span className="frag-prog-dot">{isDone ? '✓' : idx + 1}</span>
              <span className="frag-prog-label">{rKey}</span>
            </div>
          );
        })}
      </div>

      <section className="panel holo-panel frag-card frag-card--evidence" aria-label="Evidence fragment">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="banner-scan" aria-hidden="true" />
        <div className="frag-card-top">
          <span className="file-code">EVIDENCE // {route} · {branch}</span>
          <span className="frag-chip cyan">{fragText.done ? 'VERIFIED' : 'DECODING'}</span>
        </div>
        <p className="frag-evidence-word" aria-label={fragment}>{fragText.shown}</p>
        <span className="frag-sub">Recovered transmission fragment</span>
      </section>

      <section className="panel holo-panel frag-card frag-card--anchor" aria-label="Anchor word">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="frag-anchor-aura" aria-hidden="true" />
        <div className="banner-scan gold" aria-hidden="true" />
        <div className="frag-card-top">
          <span className="file-code gold-text">ANCHOR WORD // 0{Math.max(1, count)}</span>
          <span className="frag-chip gold">⚠ MEMORIZE</span>
        </div>
        <p className="frag-anchor-word" aria-label={anchor}>{anchorText.shown}</p>
        <p className="frag-help">
          NULL will demand every anchor word before the final seal. Do not lose this one.
        </p>
        <div className="frag-card-actions">
          <button type="button" className="ghost frag-action-btn" onClick={handleCopy}>
            {copied ? '✓ COPIED' : 'COPY WORD'}
          </button>
          <button
            type="button"
            className={`ghost frag-action-btn ${savedNote ? 'is-saved' : ''}`}
            aria-pressed={savedNote}
            onClick={() => { sfx.stepLock(2); setSavedNote((v) => !v); }}
          >
            {savedNote ? '✓ WROTE IT DOWN' : '✎ MARK SAVED'}
          </button>
        </div>
      </section>

      <div className="bubble holo-panel frag-pip-card">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <PipFace />
        <div>
          <span className="core-pip-tag"><i className="live gold" />PIP-7</span>
          <p>{PIP_AFTER_WORD[branch]}</p>
        </div>
      </div>

      <button className="btn gold frag-cta" onClick={onContinue}>
        {allRoutesDone ? (
          <>
            <span>ENTER CHRONOS CORE</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </>
        ) : (
          <>
            <span>CONTINUE TO NEXT FILE ({count}/3)</span>
            <span className="cta-arrow" aria-hidden="true">→</span>
          </>
        )}
      </button>
    </main>
  );
}
