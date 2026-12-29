import { useEffect, useRef, useState } from 'react';
import { Branch } from '../data/content';
import { PipFace } from '../components/ui';
import { CyberBackdrop } from './Intro';
import {
  MicAnalyzer,
  SensorPermissionsState,
  createMicAnalyzer,
  isSecureSensorContext,
  requestMicPermission,
  requestMotionPermission,
  sfx,
  unlockAudio,
  vibrate,
} from '../utils/deviceAndSensors';

export type ActivityType = 'shake' | 'blow' | 'scream' | 'clap' | 'rotate' | 'tap';

export const BRANCH_TO_ACTIVITY: Record<Branch, ActivityType> = {
  MIRROR: 'shake',
  DRAWER: 'blow',
  RADIO: 'scream',
  PULSE: 'clap',
  TRUST: 'rotate',
  VERIFY: 'tap',
};

const ACTIVITY_META: Record<
  ActivityType,
  { code: string; title: string; subtitle: string; icon: string; badge: string; sensor: 'mic' | 'motion' | 'touch' }
> = {
  shake: {
    code: 'ACT // KINETIC-01',
    title: 'Unjam the Fragment',
    subtitle: 'Shake your phone to knock the anchor word loose.',
    icon: '📳',
    badge: 'MOTION',
    sensor: 'motion',
  },
  blow: {
    code: 'ACT // AERO-02',
    title: 'Dust Off the Archive',
    subtitle: 'Blow into your charging port (bottom mic) to clear the ancient dust.',
    icon: '💨',
    badge: 'MICROPHONE',
    sensor: 'mic',
  },
  scream: {
    code: 'ACT // SONIC-03',
    title: 'Overload the Transmitter',
    subtitle: 'Scream, yell, or unleash your best villain laugh to power the signal.',
    icon: '📢',
    badge: 'MICROPHONE',
    sensor: 'mic',
  },
  clap: {
    code: 'ACT // PULSE-04',
    title: 'Sync the Rhythm Lock',
    subtitle: 'Clap 5 times to lock the frequency seal.',
    icon: '👏',
    badge: 'MICROPHONE',
    sensor: 'mic',
  },
  rotate: {
    code: 'ACT // GYRO-05',
    title: 'Flip the Signal',
    subtitle: 'Complete all 5 tilt moves and hold each position steady to decrypt.',
    icon: '🔄',
    badge: 'GYROSCOPE',
    sensor: 'motion',
  },
  tap: {
    code: 'ACT // DEFIB-06',
    title: 'Defibrillate the Core',
    subtitle: 'Rapid-tap hard! The charge drains fast — don’t let up!',
    icon: '⚡',
    badge: 'RAPID TOUCH',
    sensor: 'touch',
  },
};

function PipReaction({ text, mood }: { text: string; mood: 'idle' | 'active' | 'done' }) {
  return (
    <div className={`act-pip holo-panel mood-${mood}`} role="status" aria-live="polite">
      <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="act-pip-avatar">
        <PipFace />
      </div>
      <div className="act-pip-copy">
        <span className="core-pip-tag"><i className="live gold" />PIP-7</span>
        <p key={text} className="act-pip-line">{text}</p>
      </div>
    </div>
  );
}

function SensorBlockedBanner({
  sensorKind,
  reason,
  retrying,
  onRetry,
}: {
  sensorKind: 'mic' | 'motion';
  reason: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  const label = sensorKind === 'mic' ? 'Microphone' : 'Motion & Gyroscope';
  return (
    <div className="act-sensor-warn" role="alert">
      <div className="act-sensor-warn-copy">
        <strong>⚠ {label} unavailable — using fallback</strong>
        <span>{reason}</span>
      </div>
      <button type="button" className="ghost act-retry-btn" disabled={retrying} onClick={onRetry}>
        {retrying ? 'CHECKING...' : 'RETRY ACCESS'}
      </button>
    </div>
  );
}

/* ─────────────────────────── 1. SHAKE ─────────────────────────── */
function ShakeGame({
  useSensor,
  onComplete,
}: {
  useSensor: boolean;
  onComplete: () => void;
}) {
  const [energy, setEnergy] = useState(0); // 0..100
  const [shaking, setShaking] = useState(false);
  const [slowRoast, setSlowRoast] = useState(false);
  const doneRef = useRef(false);
  const energyRef = useRef(0);
  const lastHitRef = useRef(Date.now());
  const lastMagRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const addEnergy = (amount: number) => {
    if (doneRef.current) return;
    lastHitRef.current = Date.now();
    setSlowRoast(false);
    setShaking(true);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => setShaking(false), 180);

    const next = Math.min(100, energyRef.current + amount);
    energyRef.current = next;
    setEnergy(next);
    sfx.rattle(next);
    vibrate(25);

    if (next >= 100) {
      doneRef.current = true;
      sfx.complete();
      vibrate([60, 40, 120]);
      onComplete();
    }
  };

  useEffect(() => {
    const decay = window.setInterval(() => {
      if (doneRef.current) return;
      const idleMs = Date.now() - lastHitRef.current;
      if (idleMs > 900 && energyRef.current > 0) {
        const next = Math.max(0, energyRef.current - 1.6);
        energyRef.current = next;
        setEnergy(next);
        if (idleMs > 2400 && energyRef.current > 8 && energyRef.current < 85) {
          setSlowRoast(true);
        }
      }
    }, 100);
    return () => window.clearInterval(decay);
  }, []);

  useEffect(() => {
    if (!useSensor) return;
    const onMotion = (e: DeviceMotionEvent) => {
      if (doneRef.current) return;
      const acc = e.accelerationIncludingGravity ?? e.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const mag = Math.sqrt(x * x + y * y + z * z);
      if (lastMagRef.current !== null) {
        const delta = Math.abs(mag - lastMagRef.current);
        if (delta > 6.5) {
          addEnergy(Math.min(9.5, delta * 0.55));
        }
      }
      lastMagRef.current = mag;
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [useSensor]);

  const pct = Math.round(energy);
  const copy =
    pct >= 100
      ? 'BOOM. Fragment knocked loose. Your biceps send their regards.'
      : slowRoast
        ? 'Did you just gently rock it to sleep? This is a sci-fi mission, not a lullaby.'
        : pct === 0
          ? 'The fragment is stuck. Shake your phone like it owes you money.'
          : pct < 25
            ? "That's it? My grandma stirs tea harder than that. Come on, babe, harder."
            : pct < 50
              ? 'Still warming up? Put some wrist into it, Agent.'
              : pct < 75
                ? "OH okay, now we're cooking! Try not to launch it through a window."
                : "YES! The timeline is crying! Don't stop now, you absolute maniac!";

  return (
    <div className="act-game">
      <div className={`act-orb-stage ${shaking ? 'is-shaking' : ''} ${pct >= 100 ? 'is-done' : ''}`}>
        <div
          className="act-energy-orb"
          style={{ ['--pct' as string]: `${pct}%` }}
          onClick={!useSensor ? () => addEnergy(8) : undefined}
        >
          <div className="act-orb-ring" aria-hidden="true" />
          <div className="act-orb-core">
            <strong>{pct}%</strong>
            <span>{pct >= 100 ? 'UNLOCKED' : 'SHAKE!'}</span>
          </div>
          {shaking && (
            <div className="act-sparks" aria-hidden="true">
              <i /><i /><i /><i /><i /><i />
            </div>
          )}
        </div>
      </div>

      <div className="act-meter-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="act-meter-fill cyan-gold" style={{ width: `${pct}%` }} />
      </div>

      <PipReaction text={copy} mood={pct >= 100 ? 'done' : shaking ? 'active' : 'idle'} />

      {!useSensor && (
        <div className="act-controls">
          <button
            type="button"
            className="btn gold act-big-btn"
            disabled={pct >= 100}
            onPointerDown={() => addEnergy(10)}
          >
            TAP RAPIDLY TO SHAKE (FALLBACK)
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── 2. BLOW ─────────────────────────── */
function BlowGame({
  useSensor,
  onMicFailure,
  onComplete,
}: {
  useSensor: boolean;
  onMicFailure: () => void;
  onComplete: () => void;
}) {
  const [cleared, setCleared] = useState(0); // 0..100
  const [blowing, setBlowing] = useState(false);
  const [calibrating, setCalibrating] = useState(useSensor);
  const [holdActive, setHoldActive] = useState(false);
  const [intensity, setIntensity] = useState(0);
  const doneRef = useRef(false);
  const clearedRef = useRef(0);
  const holdRef = useRef(false);
  const lastSoundRef = useRef(0);

  holdRef.current = holdActive;

  useEffect(() => {
    let raf = 0;
    let analyzer: MicAnalyzer | null = null;
    let cancelled = false;

    // Ambient baseline calibration prevents room fans / hum from auto-passing the challenge
    let calibStart = 0;
    let ambientLowSum = 0;
    let ambientRmsSum = 0;
    let ambientSamples = 0;
    let ambientLow = 0.08;
    let ambientRms = 0.06;
    let calibrated = !useSensor;
    let sustainedMs = 0;

    setCalibrating(useSensor);

    const start = async () => {
      if (useSensor) {
        try {
          analyzer = await createMicAnalyzer();
        } catch {
          if (!cancelled) {
            setCalibrating(false);
            onMicFailure();
          }
          return;
        }
      }
      if (cancelled) {
        analyzer?.stop();
        return;
      }

      let last = performance.now();
      calibStart = last;

      const tick = (now: number) => {
        const dt = Math.min(0.08, (now - last) / 1000);
        last = now;

        if (!doneRef.current) {
          let level = 0;
          let active = false;

          if (holdRef.current) {
            level = 0.85;
            active = true;
            sustainedMs = 250;
          } else if (analyzer) {
            const m = analyzer.getMetrics();
            if (!calibrated) {
              ambientLowSum += m.lowEnergy;
              ambientRmsSum += m.rms;
              ambientSamples += 1;
              if (now - calibStart >= 650 && ambientSamples >= 5) {
                ambientLow = ambientLowSum / ambientSamples;
                ambientRms = ambientRmsSum / ambientSamples;
                calibrated = true;
                setCalibrating(false);
              }
              raf = requestAnimationFrame(tick);
              return;
            }

            const lowDelta = m.lowEnergy - ambientLow;
            const rmsDelta = m.rms - ambientRms;
            const isRealWind =
              m.rms > 0.08 &&
              rmsDelta > 0.05 &&
              m.lowEnergy > Math.max(0.14, ambientLow * 1.45) &&
              lowDelta > 0.07 &&
              m.lowEnergy >= m.midEnergy * 0.55;

            if (isRealWind) {
              sustainedMs += dt * 1000;
              level = Math.min(1, (lowDelta * 2.8 + rmsDelta * 1.8));
            } else {
              sustainedMs = Math.max(0, sustainedMs - dt * 500);
              level = 0;
            }
            active = sustainedMs >= 90;
          }

          setBlowing(active);
          setIntensity(Math.min(1, level));

          if (active) {
            const next = Math.min(100, clearedRef.current + dt * (26 + level * 42));
            clearedRef.current = next;
            setCleared(next);
            if (now - lastSoundRef.current > 150) {
              lastSoundRef.current = now;
              sfx.whoosh(level);
              vibrate(18);
            }
            if (next >= 100) {
              doneRef.current = true;
              setBlowing(false);
              sfx.complete();
              vibrate([50, 40, 110]);
              onComplete();
            }
          } else if (clearedRef.current > 0 && !holdRef.current) {
            const next = Math.max(0, clearedRef.current - dt * 2.8);
            clearedRef.current = next;
            setCleared(next);
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      analyzer?.stop();
    };
  }, [useSensor]);

  const pct = Math.round(cleared);
  const dustOpacity = Math.max(0, 1 - pct / 100);
  const copy =
    pct >= 100
      ? 'Spotless. Wait... did you just spit on your charging port? Gross. Here is your word.'
      : calibrating
        ? 'Hold on — measuring room noise so your ceiling fan doesn’t cheat for you...'
        : pct === 0
          ? 'This file is ancient. Blow into your charging port to clear the dust. Yes, like an old game cartridge.'
          : pct < 26
            ? "That barely moved a molecule. Big breath, chief—you're blowing dust, not making a wish."
            : pct < 58
              ? 'Whoa, easy! Save some oxygen for 2027. I can see the signal peeking out!'
              : "Don't pass out on me now! One more good puff and we're golden!";

  return (
    <div className="act-game">
      <div className={`act-dust-vault holo-panel ${blowing ? 'is-blowing' : ''}`}>
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="act-dust-reveal">
          <span className="eyebrow gold-text">DECRYPTED</span>
          <strong>{pct >= 100 ? 'CLEAN!' : '???????'}</strong>
        </div>
        <div
          className="act-dust-cloud"
          style={{
            opacity: dustOpacity,
            transform: `translateY(${-intensity * 18}px) scale(${1 + intensity * 0.08})`,
          }}
          aria-hidden="true"
        >
          <span className="dust-label">{calibrating ? 'CALIBRATING MIC...' : `${pct}% DUST CLEARED`}</span>
        </div>
        {blowing && (
          <div className="act-wind-streaks" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </div>
        )}
      </div>

      <div className="act-mic-target">
        <span>{calibrating ? 'SILENCE FOR 1 SECOND…' : '↓ BLOW INTO CHARGING PORT (BOTTOM MIC) ↓'}</span>
      </div>

      <div className="act-meter-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="act-meter-fill cyan-gold" style={{ width: `${pct}%` }} />
      </div>

      <PipReaction text={copy} mood={pct >= 100 ? 'done' : blowing ? 'active' : 'idle'} />

      {!useSensor && (
        <div className="act-controls">
          <button
            type="button"
            className="btn gold act-big-btn"
            disabled={pct >= 100}
            onPointerDown={() => setHoldActive(true)}
            onPointerUp={() => setHoldActive(false)}
            onPointerLeave={() => setHoldActive(false)}
            onPointerCancel={() => setHoldActive(false)}
          >
            {holdActive ? 'BLOWING… HOLD!' : 'HOLD TO BLOW DUST (FALLBACK)'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── 3. SCREAM ─────────────────────────── */
function ScreamGame({
  useSensor,
  onMicFailure,
  onComplete,
}: {
  useSensor: boolean;
  onMicFailure: () => void;
  onComplete: () => void;
}) {
  const [charge, setCharge] = useState(0); // 0..100
  const [level, setLevel] = useState(0);   // 0..1 live meter
  const [holdActive, setHoldActive] = useState(false);
  const doneRef = useRef(false);
  const chargeRef = useRef(0);
  const holdRef = useRef(false);
  const lastSoundRef = useRef(0);

  holdRef.current = holdActive;

  useEffect(() => {
    let raf = 0;
    let analyzer: MicAnalyzer | null = null;
    let cancelled = false;
    let ambient = 0.06;
    let samples = 0;

    const start = async () => {
      if (useSensor) {
        try {
          analyzer = await createMicAnalyzer();
        } catch {
          if (!cancelled) onMicFailure();
          return;
        }
      }
      if (cancelled) {
        analyzer?.stop();
        return;
      }

      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.08, (now - last) / 1000);
        last = now;

        if (!doneRef.current) {
          let vol = 0;
          if (holdRef.current) {
            vol = 0.92;
          } else if (analyzer) {
            const m = analyzer.getMetrics();
            if (samples < 25) {
              ambient = ambient * 0.8 + m.rms * 0.2;
              samples += 1;
            }
            vol = Math.max(0, Math.min(1, (m.rms - ambient * 1.25) * 2.2));
          }
          setLevel(vol);

          if (vol > 0.28) {
            const next = Math.min(100, chargeRef.current + dt * (24 + vol * 52));
            chargeRef.current = next;
            setCharge(next);
            if (now - lastSoundRef.current > 130) {
              lastSoundRef.current = now;
              sfx.tone(180 + next * 5.4, 90, 0.04, 'sawtooth', 220 + next * 6);
              vibrate(15);
            }
            if (next >= 100) {
              doneRef.current = true;
              sfx.complete();
              vibrate([70, 30, 120]);
              onComplete();
            }
          } else if (chargeRef.current > 0 && !holdRef.current) {
            const next = Math.max(0, chargeRef.current - dt * 10);
            chargeRef.current = next;
            setCharge(next);
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      analyzer?.stop();
    };
  }, [useSensor]);

  const pct = Math.round(charge);
  const loud = level > 0.28;
  const bars = Array.from({ length: 14 }, (_, i) => {
    const wave = Math.sin(i * 0.7 + level * 12) * 0.5 + 0.5;
    return Math.max(10, Math.round((level * 0.75 + wave * level * 0.4) * 100));
  });

  const copy =
    pct >= 100
      ? 'TRANSMISSION BOOSTED. Also, RIP to anyone within 10 meters of you.'
      : pct === 0
        ? "Radio's dead. Scream at the phone to wake it up. No, really."
        : pct < 25
          ? 'Excuse me, was that a whisper? Are you hiding from your mom? SCREAM!'
          : pct < 55
            ? 'Getting warmer. Sounded slightly like a confused goat, though. Louder!'
            : pct < 85
              ? "YESSS! Wake the neighbors! Let the whole street know you're saving 2027!"
              : 'OH MY GOD, MY MIC IS MELTING—HOLD IT! ALMOST—';

  return (
    <div className="act-game">
      <div className={`act-reactor ${loud ? 'is-loud' : ''}`}>
        <div className="act-eq-bars" aria-hidden="true">
          {bars.map((h, i) => (
            <i
              key={i}
              style={{
                height: `${h}%`,
                background:
                  pct > 75 ? 'var(--red)' : pct > 40 ? 'var(--gold)' : 'var(--cyan)',
              }}
            />
          ))}
        </div>
        <div className="act-reactor-readout">
          <strong>{pct}%</strong>
          <span>{loud ? 'OVERLOADING!' : 'WAITING FOR NOISE'}</span>
        </div>
      </div>

      <div className="act-meter-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`act-meter-fill ${pct > 75 ? 'hot' : 'cyan-gold'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <PipReaction text={copy} mood={pct >= 100 ? 'done' : loud ? 'active' : 'idle'} />

      {!useSensor && (
        <div className="act-controls">
          <button
            type="button"
            className="btn gold act-big-btn"
            disabled={pct >= 100}
            onPointerDown={() => setHoldActive(true)}
            onPointerUp={() => setHoldActive(false)}
            onPointerLeave={() => setHoldActive(false)}
            onPointerCancel={() => setHoldActive(false)}
          >
            {holdActive ? 'SCREAMING… HOLD!' : 'HOLD TO SCREAM (FALLBACK)'}
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── 4. CLAP ─────────────────────────── */
const CLAP_TARGET = 5;

function ClapGame({
  useSensor,
  onMicFailure,
  onComplete,
}: {
  useSensor: boolean;
  onMicFailure: () => void;
  onComplete: () => void;
}) {
  const [count, setCount] = useState(0);
  const [rippleId, setRippleId] = useState(0);
  const [idleRoast, setIdleRoast] = useState(false);
  const doneRef = useRef(false);
  const countRef = useRef(0);
  const lastClapRef = useRef(0);
  const lastActivityRef = useRef(Date.now());

  const registerClap = () => {
    if (doneRef.current) return;
    const now = Date.now();
    if (now - lastClapRef.current < 260) return;
    lastClapRef.current = now;
    lastActivityRef.current = now;
    setIdleRoast(false);

    const next = Math.min(CLAP_TARGET, countRef.current + 1);
    countRef.current = next;
    setCount(next);
    setRippleId((r) => r + 1);
    sfx.clapPop(next - 1);
    vibrate(35);

    if (next >= CLAP_TARGET) {
      doneRef.current = true;
      window.setTimeout(() => sfx.complete(), 180);
      vibrate([50, 40, 120]);
      onComplete();
    }
  };

  useEffect(() => {
    const t = window.setInterval(() => {
      if (doneRef.current) return;
      if (Date.now() - lastActivityRef.current > 4500 && countRef.current < CLAP_TARGET) {
        setIdleRoast(true);
      }
    }, 500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!useSensor) return;
    let raf = 0;
    let analyzer: MicAnalyzer | null = null;
    let cancelled = false;
    let avg = 0.08;

    const start = async () => {
      try {
        analyzer = await createMicAnalyzer();
      } catch {
        if (!cancelled) onMicFailure();
        return;
      }
      if (cancelled) {
        analyzer.stop();
        return;
      }

      const tick = () => {
        if (!doneRef.current && analyzer) {
          const m = analyzer.getMetrics();
          const spike = m.peak - avg;
          // Cap baseline update so previous claps & echo don't push the threshold out of reach
          avg = avg * 0.94 + Math.min(m.rms, 0.18) * 0.06;
          if (m.peak > 0.30 && spike > 0.16) {
            registerClap();
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      analyzer?.stop();
    };
  }, [useSensor]);

  const copy =
    count >= CLAP_TARGET
      ? 'FIVE! Bravo! Standing ovation. Now unlock your prize.'
      : idleRoast
        ? "Hello? Waiting on you. Clap, don't golf-whisper."
        : count === 0
          ? 'Clap 5 times to sync the lock. Hands together, Agent. You know how clapping works.'
          : count === 1
            ? 'One clap. Very polite. Like a golf tournament. Do it again.'
            : count === 2
              ? 'Two! Wait—did someone just hear you clap at your phone alone?'
              : count === 3
                ? 'Three! Keep that energy, you magnificent seal.'
                : 'Four! One more clap and I promise to pretend this was deeply dignified.';

  return (
    <div className="act-game">
      <div className="act-clap-stage" onClick={!useSensor ? registerClap : undefined}>
        {rippleId > 0 && <span key={rippleId} className="act-ripple" aria-hidden="true" />}
        <div className="act-clap-rings">
          {Array.from({ length: CLAP_TARGET }, (_, i) => (
            <span key={i} className={`act-clap-dot ${i < count ? 'on' : ''}`}>
              {i < count ? '✓' : i + 1}
            </span>
          ))}
        </div>
        <strong className="act-clap-count">{count} / {CLAP_TARGET}</strong>
      </div>

      <PipReaction text={copy} mood={count >= CLAP_TARGET ? 'done' : count > 0 ? 'active' : 'idle'} />

      {!useSensor && (
        <div className="act-controls">
          <button type="button" className="btn gold act-big-btn" disabled={count >= CLAP_TARGET} onClick={registerClap}>
            TAP TO CLAP ({count}/{CLAP_TARGET})
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── 5. ROTATE (TRUST — HARDER 5-STEP HOLD) ─────────────────────────── */
const ROTATE_STEPS = [
  { id: 'left', label: 'TILT LEFT', arrow: '↺', hint: 'Tilt left past 48° and hold' },
  { id: 'right', label: 'TILT RIGHT', arrow: '↻', hint: 'Tilt right past 48° and hold' },
  { id: 'flat', label: 'LEVEL FLAT', arrow: '◎', hint: 'Lay phone flat face-up and hold' },
  { id: 'up', label: 'NOSE UP', arrow: '↑', hint: 'Stand upright & tilt up past 68°' },
  { id: 'flip', label: 'FLIP UPSIDE DOWN', arrow: '⇅', hint: 'Flip completely upside down!' },
] as const;

const HOLD_REQUIRED_MS = 450;

function matchesRotateStep(step: number, beta: number, gamma: number): boolean {
  if (step === 0) return gamma < -48;
  if (step === 1) return gamma > 48;
  if (step === 2) return Math.abs(beta) < 18 && Math.abs(gamma) < 18;
  if (step === 3) return beta > 68 && Math.abs(gamma) < 35;
  if (step === 4) return beta < -22 || Math.abs(beta) > 142;
  return false;
}

function RotateGame({
  useSensor,
  onComplete,
}: {
  useSensor: boolean;
  onComplete: () => void;
}) {
  const [step, setStep] = useState(0); // 0..5
  const [holdPct, setHoldPct] = useState(0); // 0..100
  const [tilt, setTilt] = useState({ beta: 0, gamma: 0 });
  const [idleRoast, setIdleRoast] = useState(false);
  const [holdingBtn, setHoldingBtn] = useState(false);
  const doneRef = useRef(false);
  const stepRef = useRef(0);
  const lastStepRef = useRef(Date.now());
  const holdStartRef = useRef<number | null>(null);
  const tiltRef = useRef({ beta: 0, gamma: 0 });
  const holdingBtnRef = useRef(false);

  holdingBtnRef.current = holdingBtn;

  const advance = () => {
    if (doneRef.current || stepRef.current >= ROTATE_STEPS.length) return;
    lastStepRef.current = Date.now();
    holdStartRef.current = null;
    setHoldPct(0);
    setIdleRoast(false);
    const next = stepRef.current + 1;
    stepRef.current = next;
    setStep(next);
    sfx.stepLock(next);
    vibrate(45);
    if (next >= ROTATE_STEPS.length) {
      doneRef.current = true;
      window.setTimeout(() => sfx.complete(), 180);
      vibrate([60, 40, 120]);
      onComplete();
    }
  };

  useEffect(() => {
    if (!useSensor) return;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (doneRef.current) return;
      const beta = e.beta ?? 0;
      const gamma = e.gamma ?? 0;
      tiltRef.current = { beta, gamma };
      setTilt({ beta, gamma });
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [useSensor]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (doneRef.current) return;
      const now = Date.now();
      const cur = stepRef.current;

      if (now - lastStepRef.current > 5000 && cur < ROTATE_STEPS.length) {
        setIdleRoast(true);
      }

      const inZone = useSensor
        ? matchesRotateStep(cur, tiltRef.current.beta, tiltRef.current.gamma)
        : holdingBtnRef.current;

      if (inZone) {
        if (holdStartRef.current === null) holdStartRef.current = now;
        const elapsed = now - holdStartRef.current;
        const pct = Math.min(100, Math.round((elapsed / HOLD_REQUIRED_MS) * 100));
        setHoldPct(pct);
        if (elapsed >= HOLD_REQUIRED_MS) {
          advance();
        }
      } else {
        holdStartRef.current = null;
        setHoldPct(0);
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [useSensor]);

  const currentTarget = ROTATE_STEPS[Math.min(ROTATE_STEPS.length - 1, step)];
  const copy =
    step >= ROTATE_STEPS.length
      ? "LOCKED. Hope you're proud—you just looked weird in public for a word."
      : idleRoast
        ? 'Rotate the PHONE, Agent. Rotating your head does literally nothing.'
        : step === 0
          ? "Signal's scrambled. Tilt LEFT hard and HOLD it steady. No accidental wiggles."
          : step === 1
            ? 'Good. Now swing RIGHT past 48° and keep your hands steady.'
            : step === 2
              ? 'Lay the phone completely FLAT face-up like a nervous waiter.'
              : step === 3
                ? 'Now stand it UP straight (nose to the sky). Hold!'
                : 'Final lock! Flip it UPSIDE DOWN and hold. Dramatic flair mandatory.';

  const bx = Math.max(-42, Math.min(42, tilt.gamma * 0.85));
  const by = Math.max(-42, Math.min(42, (tilt.beta - 35) * 0.55));

  return (
    <div className="act-game">
      <div className="act-gyro-stage">
        <div
          className={`act-gyro-compass ${holdPct > 0 ? 'is-locking' : ''}`}
          style={{ ['--hold' as string]: `${holdPct}%` }}
        >
          <div className="act-gyro-hold-ring" aria-hidden="true" />
          <div className="act-gyro-cross" aria-hidden="true" />
          <div
            className={`act-gyro-bubble ${step >= ROTATE_STEPS.length ? 'is-done' : ''}`}
            style={{ transform: `translate(${bx}px, ${by}px)` }}
            aria-hidden="true"
          />
          <span className="act-gyro-arrow">{step >= ROTATE_STEPS.length ? '✓' : currentTarget.arrow}</span>
        </div>

        <span className="act-gyro-hint">
          {step >= ROTATE_STEPS.length ? 'ALL 5 ANGLES LOCKED' : `${step + 1}/${ROTATE_STEPS.length} · ${currentTarget.hint}`}
        </span>

        <div className="act-gyro-steps">
          {ROTATE_STEPS.map((s, i) => (
            <span key={s.id} className={`act-gyro-pill ${i < step ? 'on' : i === step ? 'now' : ''}`}>
              {i < step ? '✓' : s.arrow} {s.label}
            </span>
          ))}
        </div>
      </div>

      <PipReaction text={copy} mood={step >= ROTATE_STEPS.length ? 'done' : holdPct > 0 || step > 0 ? 'active' : 'idle'} />

      {!useSensor && (
        <div className="act-controls">
          <button
            type="button"
            className="btn gold act-big-btn"
            disabled={step >= ROTATE_STEPS.length}
            onPointerDown={() => setHoldingBtn(true)}
            onPointerUp={() => setHoldingBtn(false)}
            onPointerLeave={() => setHoldingBtn(false)}
            onPointerCancel={() => setHoldingBtn(false)}
          >
            {step >= ROTATE_STEPS.length
              ? 'DECRYPTED!'
              : holdingBtn
                ? `HOLDING… ${holdPct}%`
                : `HOLD TO SIMULATE: ${currentTarget.label}`}
          </button>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── 6. RAPID TAP (VERIFY — HARDER) ─────────────────────────── */
function RapidTapGame({ onComplete }: { onComplete: () => void }) {
  const [charge, setCharge] = useState(0); // 0..100
  const [taps, setTaps] = useState(0);
  const [zapping, setZapping] = useState(false);
  const [slowRoast, setSlowRoast] = useState(false);
  const doneRef = useRef(false);
  const chargeRef = useRef(0);
  const lastTapRef = useRef(Date.now());
  const zapTimerRef = useRef<number | null>(null);

  const hitTap = () => {
    if (doneRef.current) return;
    lastTapRef.current = Date.now();
    setSlowRoast(false);
    setZapping(true);
    if (zapTimerRef.current) window.clearTimeout(zapTimerRef.current);
    zapTimerRef.current = window.setTimeout(() => setZapping(false), 110);

    setTaps((t) => t + 1);
    // Harder gain so players must maintain genuinely fast rapid taps
    const next = Math.min(100, chargeRef.current + 3.1);
    chargeRef.current = next;
    setCharge(next);
    sfx.tapZap(next);
    vibrate(14);

    if (next >= 100) {
      doneRef.current = true;
      sfx.complete();
      vibrate([50, 30, 120]);
      onComplete();
    }
  };

  useEffect(() => {
    const decay = window.setInterval(() => {
      if (doneRef.current) return;
      const idleMs = Date.now() - lastTapRef.current;
      // Shorter grace window and stronger resistance as charge approaches 100%
      if (idleMs > 160 && chargeRef.current > 0) {
        const resistance = 2.1 + (chargeRef.current / 100) * 1.9;
        const next = Math.max(0, chargeRef.current - resistance);
        chargeRef.current = next;
        setCharge(next);
        if (idleMs > 1500 && chargeRef.current > 5 && chargeRef.current < 85) {
          setSlowRoast(true);
        }
      }
    }, 90);
    return () => window.clearInterval(decay);
  }, []);

  const pct = Math.round(charge);
  const copy =
    pct >= 100
      ? 'CLEAR! Core revived! Fastest thumb in the Temporal Continuity Bureau.'
      : slowRoast
        ? "We're losing the patient! Did you stop to check a text? TAP!"
        : pct === 0
          ? 'The core flatlined! Mash FAST — the charge fights back hard!'
          : pct < 30
            ? 'Oh come on, my toaster charges faster than that. Faster!'
            : pct < 60
              ? 'Pulse detected! Do NOT slow down or it bleeds right back out!'
              : pct < 88
                ? 'VOLTS RISING! Resistance is spiking — hammer that glass!'
                : 'ALMOST AT 100%! DON’T BLINK, GO GO GO—';

  return (
    <div className="act-game">
      <button
        type="button"
        className={`act-defib-btn ${zapping ? 'is-zapping' : ''} ${pct >= 100 ? 'is-done' : ''}`}
        disabled={pct >= 100}
        onPointerDown={hitTap}
      >
        <span className="act-defib-icon" aria-hidden="true">⚡</span>
        <strong>{pct}%</strong>
        <span className="act-defib-sub">{pct >= 100 ? 'REVIVED!' : 'TAP! TAP! TAP!'}</span>
        {zapping && <span className="act-ripple gold" aria-hidden="true" />}
      </button>

      <div className="act-meter-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`act-meter-fill ${pct > 70 ? 'hot' : 'cyan-gold'}`} style={{ width: `${pct}%` }} />
      </div>

      <span className="act-tap-counter">{taps} jolts delivered</span>

      <PipReaction text={copy} mood={pct >= 100 ? 'done' : zapping ? 'active' : 'idle'} />
    </div>
  );
}

/* ─────────────────────────── Main Container ─────────────────────────── */
export function MiniActivity({
  branch,
  permissions,
  onPermissionsChange,
  onDone,
}: {
  branch: Branch;
  permissions: SensorPermissionsState;
  onPermissionsChange: (next: SensorPermissionsState) => void;
  onDone: () => void;
}) {
  const type = BRANCH_TO_ACTIVITY[branch];
  const meta = ACTIVITY_META[type];
  const secure = isSecureSensorContext();
  const [runtimeMicFailed, setRuntimeMicFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Strictly evaluate ONLY the sensor needed for THIS challenge
  const sensorAllowed =
    meta.sensor === 'touch'
      ? true
      : meta.sensor === 'mic'
        ? secure && permissions.mic === 'granted' && !runtimeMicFailed
        : secure && permissions.motion === 'granted';

  const blockReason = !secure
    ? 'Browsers require HTTPS to access this sensor. Switch to HTTPS for real hardware mode.'
    : meta.sensor === 'mic'
      ? runtimeMicFailed
        ? 'Microphone stopped responding. Check browser permissions and retry.'
        : permissions.mic === 'unavailable'
          ? 'No microphone was detected on this device.'
          : 'Microphone access was not granted yet.'
      : permissions.motion === 'unavailable'
        ? 'Motion sensors are not available on this device.'
        : 'Motion & Gyroscope access was not granted yet.';

  // Ensure audio is unlocked when entering the screen
  useEffect(() => {
    void unlockAudio();
  }, []);

  const handleRetryAccess = async () => {
    if (meta.sensor === 'touch') return;
    setRetrying(true);
    try {
      await unlockAudio();
      if (meta.sensor === 'mic') {
        const mic = await requestMicPermission();
        setRuntimeMicFailed(false);
        onPermissionsChange({ ...permissions, mic });
      } else {
        const motion = await requestMotionPermission();
        onPermissionsChange({ ...permissions, motion });
      }
    } finally {
      setRetrying(false);
    }
  };

  const handleComplete = () => {
    setCompleted(true);
    window.setTimeout(onDone, 1650);
  };

  return (
    <main className="stage center act-stage">
      <CyberBackdrop variant="core" />

      <div className="hud-strip core-hud-strip">
        <span className="hud-pill">
          <i className={`live ${completed ? 'gold' : ''}`} />
          {meta.code}
        </span>
        <span className="hud-pill muted">{sensorAllowed ? meta.badge : 'FALLBACK MODE'}</span>
        <span className="hud-pill muted">{completed ? 'CLEARED' : 'IN PROGRESS'}</span>
      </div>

      <header className="act-head">
        <p className="eyebrow">Bonus security check</p>
        <h1 className="glitch act-title">
          <span className="act-head-icon" aria-hidden="true">{meta.icon}</span> {meta.title}
        </h1>
        <p className="lead">{meta.subtitle}</p>
      </header>

      {!sensorAllowed && meta.sensor !== 'touch' && !completed && (
        <SensorBlockedBanner
          sensorKind={meta.sensor}
          reason={blockReason}
          retrying={retrying}
          onRetry={() => { void handleRetryAccess(); }}
        />
      )}

      <section className={`panel holo-panel act-card ${completed ? 'is-complete' : ''}`}>
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        {type === 'shake' && (
          <ShakeGame
            useSensor={sensorAllowed}
            onComplete={handleComplete}
          />
        )}
        {type === 'blow' && (
          <BlowGame
            useSensor={sensorAllowed}
            onMicFailure={() => setRuntimeMicFailed(true)}
            onComplete={handleComplete}
          />
        )}
        {type === 'scream' && (
          <ScreamGame
            useSensor={sensorAllowed}
            onMicFailure={() => setRuntimeMicFailed(true)}
            onComplete={handleComplete}
          />
        )}
        {type === 'clap' && (
          <ClapGame
            useSensor={sensorAllowed}
            onMicFailure={() => setRuntimeMicFailed(true)}
            onComplete={handleComplete}
          />
        )}
        {type === 'rotate' && (
          <RotateGame
            useSensor={sensorAllowed}
            onComplete={handleComplete}
          />
        )}
        {type === 'tap' && <RapidTapGame onComplete={handleComplete} />}
      </section>

      {completed && (
        <button className="btn gold act-reveal-now" onClick={onDone}>
          REVEAL FRAGMENT →
        </button>
      )}
    </main>
  );
}
