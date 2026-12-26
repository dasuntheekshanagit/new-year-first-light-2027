import { useEffect, useRef, useState } from 'react';
import { beep } from './ui';

type Phase = 'converge' | 'countdown' | 'burst' | 'exit';

const ANCHOR_PILLS = ['CURIOSITY', 'HOPE', 'CONNECTION', 'LIGHT'] as const;

const SPARK_COLORS = [
  '#ffc861', // celebration gold
  '#ffe7a8', // warm starlight
  '#4fd8ff', // chronos cyan
  '#a78bfa', // multiverse violet
  '#f472b6', // nebula rose
  '#e0f2fe', // icy white
];

type Star = {
  x: number;
  y: number;
  z: number;
  pz: number;
  color: string;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  trail: { x: number; y: number }[];
};

type Shockwave = {
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  width: number;
};

export function NewYearTransition({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const phaseRef = useRef<Phase>('converge');
  const [phase, setPhase] = useState<Phase>('converge');
  const [count, setCount] = useState<number>(3);
  const [anchorIdx, setAnchorIdx] = useState<number>(0);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  };

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      phaseRef.current = 'burst';
      setPhase('burst');
      const t = window.setTimeout(finish, 1800);
      return () => window.clearTimeout(t);
    }

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    // Anchor word flash cadence during multiverse convergence
    at(450, () => setAnchorIdx(1));
    at(950, () => setAnchorIdx(2));
    at(1450, () => setAnchorIdx(3));

    // Phase 2: Midnight countdown (3 -> 2 -> 1)
    at(2100, () => {
      phaseRef.current = 'countdown';
      setPhase('countdown');
      setCount(3);
      beep(380, 90);
    });
    at(2850, () => {
      setCount(2);
      beep(460, 90);
    });
    at(3600, () => {
      setCount(1);
      beep(560, 110);
    });

    // Phase 3: Supernova + fireworks + Happy New Year 2027 reveal
    at(4350, () => {
      phaseRef.current = 'burst';
      setPhase('burst');
      beep(880, 320);
      window.setTimeout(() => beep(1174, 240), 140);
    });

    // Phase 4: Graceful dissolve into Ending page
    at(6900, () => {
      phaseRef.current = 'exit';
      setPhase('exit');
    });
    at(7550, finish);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 3D multiverse warp stars
    const STAR_COUNT = 220;
    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * width * 1.8,
      y: (Math.random() - 0.5) * height * 1.8,
      z: Math.random() * width,
      pz: width,
      color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
    }));

    const sparks: Spark[] = [];
    const shockwaves: Shockwave[] = [];
    let burstStarted = false;
    let lastFirework = 0;
    let warpSpeed = 28;
    let flashAlpha = 0;
    let lastCountPulse = 0;

    const spawnFirework = (cx: number, cy: number, count = 68, power = 1) => {
      const primary = SPARK_COLORS[Math.floor(Math.random() * 4)];
      const secondary = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = (1.6 + Math.random() * 4.8) * power;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.009 + Math.random() * 0.011,
          size: 1.4 + Math.random() * 2.2,
          color: i % 3 === 0 ? secondary : primary,
          gravity: 0.045,
          drag: 0.978,
          trail: [],
        });
      }
      shockwaves.push({
        r: 4,
        maxR: 90 + Math.random() * 80,
        alpha: 0.45,
        color: primary,
        width: 2,
      });
    };

    const startTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const currentPhase = phaseRef.current;
      const cx = width / 2;
      const cy = height / 2;

      // Soft trail fade instead of hard clear for smooth motion streaks
      ctx.fillStyle =
        currentPhase === 'converge'
          ? 'rgba(5, 9, 22, 0.28)'
          : currentPhase === 'countdown'
            ? 'rgba(5, 9, 22, 0.22)'
            : 'rgba(5, 9, 22, 0.18)';
      ctx.fillRect(0, 0, width, height);

      // Subtle central multiverse nebula glow
      const nebulaR = Math.max(width, height) * (currentPhase === 'burst' ? 0.58 : 0.42);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, nebulaR);
      if (currentPhase === 'burst' || currentPhase === 'exit') {
        grad.addColorStop(0, 'rgba(255, 200, 97, 0.22)');
        grad.addColorStop(0.38, 'rgba(167, 139, 250, 0.12)');
        grad.addColorStop(0.7, 'rgba(79, 216, 255, 0.06)');
        grad.addColorStop(1, 'rgba(5, 9, 22, 0)');
      } else {
        grad.addColorStop(0, 'rgba(79, 216, 255, 0.22)');
        grad.addColorStop(0.42, 'rgba(124, 58, 237, 0.14)');
        grad.addColorStop(1, 'rgba(5, 9, 22, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Target warp speed by phase
      const targetSpeed =
        currentPhase === 'converge' ? 32 : currentPhase === 'countdown' ? 9 : 2.2;
      warpSpeed += (targetSpeed - warpSpeed) * 0.05;

      // Update & draw 3D starfield / warp lines
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.pz = s.z;
        s.z -= warpSpeed;
        if (s.z <= 1) {
          s.x = (Math.random() - 0.5) * width * 1.8;
          s.y = (Math.random() - 0.5) * height * 1.8;
          s.z = width;
          s.pz = width;
        }
        const sx = (s.x / s.z) * width * 0.5 + cx;
        const sy = (s.y / s.z) * height * 0.5 + cy;
        const px = (s.x / s.pz) * width * 0.5 + cx;
        const py = (s.y / s.pz) * height * 0.5 + cy;
        const depth = 1 - s.z / width;

        ctx.beginPath();
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.min(0.95, Math.max(0.08, depth * 0.95));
        ctx.lineWidth = Math.max(0.7, depth * (warpSpeed > 12 ? 2.6 : 1.8));
        ctx.moveTo(px, py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Countdown shockwave pulses every 750ms
      if (currentPhase === 'countdown' && elapsed - lastCountPulse > 740) {
        lastCountPulse = elapsed;
        shockwaves.push({
          r: 20,
          maxR: Math.min(width, height) * 0.48,
          alpha: 0.72,
          color: '#4fd8ff',
          width: 3,
        });
      }

      // Trigger supernova & fireworks cascade on entering 'burst'
      if ((currentPhase === 'burst' || currentPhase === 'exit') && !burstStarted) {
        burstStarted = true;
        flashAlpha = 0.72;
        lastFirework = elapsed;
        shockwaves.push(
          { r: 10, maxR: Math.max(width, height) * 0.75, alpha: 0.95, color: '#ffe7a8', width: 6 },
          { r: 4, maxR: Math.max(width, height) * 0.6, alpha: 0.85, color: '#4fd8ff', width: 4 },
          { r: 2, maxR: Math.max(width, height) * 0.45, alpha: 0.75, color: '#a78bfa', width: 3 },
        );
        // Central grand burst
        spawnFirework(cx, cy, 110, 1.45);
        // Flanking bursts
        window.setTimeout(() => spawnFirework(width * 0.22, height * 0.3, 58, 1.05), 180);
        window.setTimeout(() => spawnFirework(width * 0.78, height * 0.28, 58, 1.05), 320);
        window.setTimeout(() => spawnFirework(width * 0.3, height * 0.72, 48, 0.95), 520);
        window.setTimeout(() => spawnFirework(width * 0.74, height * 0.68, 54, 1.0), 680);
      }

      // Ongoing celebratory fireworks during reveal
      if (burstStarted && currentPhase === 'burst' && elapsed - lastFirework > 480) {
        lastFirework = elapsed;
        const fx = width * (0.14 + Math.random() * 0.72);
        const fy = height * (0.16 + Math.random() * 0.56);
        spawnFirework(fx, fy, 46 + Math.floor(Math.random() * 30), 0.9 + Math.random() * 0.35);
      }

      // Render shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.08 + 2.5;
        sw.alpha -= 0.018;
        if (sw.alpha <= 0.01 || sw.r >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(cx, cy, sw.r, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha;
        ctx.lineWidth = sw.width;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Render firework sparks with comet trails
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 6) p.trail.shift();

        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j++) {
            ctx.lineTo(p.trail[j].x, p.trail[j].y);
          }
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = p.alpha * 0.55;
          ctx.lineWidth = p.size * 0.9;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Supernova flash decay
      if (flashAlpha > 0.005) {
        const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.75);
        flashGrad.addColorStop(0, `rgba(255, 245, 214, ${flashAlpha})`);
        flashGrad.addColorStop(0.5, `rgba(255, 200, 97, ${flashAlpha * 0.45})`);
        flashGrad.addColorStop(1, 'rgba(79, 216, 255, 0)');
        ctx.fillStyle = flashGrad;
        ctx.fillRect(0, 0, width, height);
        flashAlpha *= 0.9;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className={`nyt-overlay phase-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label="Multiverse New Year 2027 transition"
    >
      <canvas ref={canvasRef} className="nyt-canvas" aria-hidden="true" />

      {/* Multiverse portal rings */}
      <div className="nyt-portal" aria-hidden="true">
        <span className="nyt-ring nyt-ring-outer" />
        <span className="nyt-ring nyt-ring-mid" />
        <span className="nyt-ring nyt-ring-inner" />
        <span className="nyt-core-glow" />
      </div>

      {/* Phase-specific centered choreography */}
      <div className="nyt-center">
        {phase === 'converge' && (
          <div className="nyt-block nyt-converge">
            <p className="nyt-kicker">
              <i className="nyt-dot" aria-hidden="true" />
              MULTIVERSE CONVERGENCE // 00:00
            </p>
            <h1 className="nyt-title-sub">MERGING TIMELINES</h1>
            <div className="nyt-anchors" aria-live="polite">
              {ANCHOR_PILLS.map((word, idx) => (
                <span key={word} className={`nyt-pill ${idx <= anchorIdx ? 'on' : ''}`}>
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}

        {phase === 'countdown' && (
          <div className="nyt-block nyt-countdown" key={count}>
            <p className="nyt-kicker">ALL 4 ANCHORS BOUND</p>
            <div className="nyt-num" aria-live="assertive">{count}</div>
            <p className="nyt-clock">23:59:5{10 - count}</p>
          </div>
        )}

        {(phase === 'burst' || phase === 'exit') && (
          <div className="nyt-block nyt-reveal">
            <p className="nyt-kicker gold">TIMELINE 2027 // FIRST LIGHT RESTORED</p>
            <h1 className="nyt-hny">HAPPY NEW YEAR</h1>
            <p className="nyt-year">2027</p>
            <p className="nyt-subline">Across every branch, the light found its way home.</p>
          </div>
        )}
      </div>

      <button type="button" className="nyt-skip" onClick={finish}>
        SKIP →
      </button>
    </div>
  );
}
