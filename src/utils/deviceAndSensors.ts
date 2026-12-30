/* Device detection, permission helpers, Web Audio analyzers, and procedural SFX for mini-activities. */

export type SensorStatus = 'idle' | 'granted' | 'denied' | 'unavailable' | 'insecure';

export interface SensorPermissionsState {
  mic: SensorStatus;
  motion: SensorStatus;
  audio: SensorStatus;
}

export function isSecureSensorContext(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  );
}

/** Combined heuristic to detect phones/tablets vs desktop browsers. */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const mobileUA = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|webOS|BlackBerry/i.test(ua);
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return mobileUA || (coarse && hasTouch);
}

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new AudioCtx();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export async function unlockAudio(): Promise<SensorStatus> {
  const ctx = getAudioCtx();
  if (!ctx) return 'unavailable';
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    // Tiny silent/soft chime to confirm unlock on iOS
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    g.gain.setValueAtTime(0.03, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.13);
    return 'granted';
  } catch {
    return 'denied';
  }
}

export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Haptics unavailable (e.g. iOS Safari or desktop)
  }
}

/** Procedural sound effects — work independently of the small UI beep helper. */
export const sfx = {
  tone(freq: number, ms = 120, gain = 0.055, type: OscillatorType = 'sine', endFreq?: number) {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + ms / 1000);
      }
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + ms / 1000);
      o.connect(g).connect(ctx.destination);
      o.start(now);
      o.stop(now + ms / 1000 + 0.02);
    } catch {
      // Ignore audio errors
    }
  },
  rattle(progress: number) {
    this.tone(120 + progress * 2.8, 70, 0.05, 'triangle', 190 + progress * 3.4);
  },
  clapPop(index: number) {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    this.tone(notes[index % notes.length], 170, 0.075, 'triangle', notes[index % notes.length] * 1.15);
  },
  tapZap(progress: number) {
    this.tone(240 + progress * 5.2, 65, 0.045, 'square', 360 + progress * 5.8);
  },
  whoosh(intensity: number) {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state !== 'running') return;
    try {
      const dur = 0.14;
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 280 + intensity * 650;
      filter.Q.value = 1.2;
      const g = ctx.createGain();
      const now = ctx.currentTime;
      g.gain.setValueAtTime(0.01 + intensity * 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.01);
    } catch {
      // Ignore audio errors
    }
  },
  stepLock(step: number) {
    this.tone(440 + step * 140, 140, 0.065, 'sine', 600 + step * 160);
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, 260, 0.07, 'triangle', f * 1.02), i * 85);
    });
  },
  boing() {
    this.tone(240, 180, 0.04, 'sine', 120);
  },
};

export async function requestMicPermission(): Promise<SensorStatus> {
  if (typeof navigator === 'undefined') return 'unavailable';
  if (!isSecureSensorContext()) return 'insecure';
  if (!navigator.mediaDevices?.getUserMedia) return 'unavailable';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    // Release immediately after probing permission
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') return 'unavailable';
    return 'denied';
  }
}

type MotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

export function probeMotionEvent(timeoutMs = 700): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('devicemotion', onMotion);
      window.removeEventListener('deviceorientation', onOrientation);
      resolve(ok);
    };
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity ?? e.acceleration;
      if (a && (a.x !== null || a.y !== null || a.z !== null)) {
        finish(true);
      }
    };
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null || e.beta !== null || e.gamma !== null) {
        finish(true);
      }
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);
    window.addEventListener('devicemotion', onMotion, { passive: true });
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
  });
}

export async function requestMotionPermission(): Promise<SensorStatus> {
  if (typeof window === 'undefined') return 'unavailable';
  if (!isSecureSensorContext()) {
    return 'insecure';
  }
  if (!('DeviceMotionEvent' in window) && !('DeviceOrientationEvent' in window)) {
    return 'unavailable';
  }
  try {
    const dme = window.DeviceMotionEvent as MotionEventWithPermission | undefined;
    const doe = window.DeviceOrientationEvent as OrientationEventWithPermission | undefined;

    if (typeof dme?.requestPermission === 'function') {
      const mRes = await dme.requestPermission();
      let oRes: 'granted' | 'denied' = mRes;
      if (typeof doe?.requestPermission === 'function') {
        try {
          oRes = await doe.requestPermission();
        } catch {
          oRes = mRes;
        }
      }
      return mRes === 'granted' || oRes === 'granted' ? 'granted' : 'denied';
    }

    // On Android/desktop browsers without requestPermission (e.g. Brave),
    // verify real sensor readings arrive instead of assuming permission is granted.
    if (isMobileDevice()) {
      const received = await probeMotionEvent(700);
      return received ? 'granted' : 'denied';
    }
    return 'granted';
  } catch {
    return 'denied';
  }
}

export interface MicMetrics {
  rms: number;       // 0..1 overall volume
  peak: number;      // 0..1 peak sample amplitude
  lowEnergy: number; // 0..1 wind/rumble (60–350 Hz)
  midEnergy: number; // 0..1 speech (800–4000 Hz)
  blowScore: number; // 0..1 heuristic likelihood of blowing on bottom mic
}

export interface MicAnalyzer {
  getMetrics: () => MicMetrics;
  stop: () => void;
}

export async function createMicAnalyzer(): Promise<MicAnalyzer> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const ctx = AudioCtx ? new AudioCtx() : getAudioCtx();
  if (!ctx) {
    stream.getTracks().forEach((t) => t.stop());
    throw new Error('Web Audio API unavailable');
  }
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => {});
  }

  const source = ctx.createMediaStreamSource(stream);
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.25;
  source.connect(analyser);

  const timeData = new Uint8Array(analyser.fftSize);
  const freqData = new Uint8Array(analyser.frequencyBinCount);
  const binHz = ctx.sampleRate / analyser.fftSize;

  const avgRange = (minHz: number, maxHz: number): number => {
    const start = Math.max(0, Math.floor(minHz / binHz));
    const end = Math.min(freqData.length - 1, Math.ceil(maxHz / binHz));
    if (end <= start) return 0;
    let sum = 0;
    for (let i = start; i <= end; i++) sum += freqData[i];
    return sum / ((end - start + 1) * 255);
  };

  return {
    getMetrics: () => {
      analyser.getByteTimeDomainData(timeData);
      analyser.getByteFrequencyData(freqData);

      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < timeData.length; i++) {
        const v = (timeData[i] - 128) / 128;
        const abs = Math.abs(v);
        if (abs > peak) peak = abs;
        sumSq += v * v;
      }
      const rms = Math.min(1, Math.sqrt(sumSq / timeData.length) * 2.2);
      const lowEnergy = avgRange(55, 360);
      const midEnergy = avgRange(800, 4000);
      const ratio = lowEnergy / Math.max(0.03, midEnergy);
      // Blowing directly into the charging-port mic yields strong low-end rumble relative to speech mids
      const blowRaw = lowEnergy > 0.14 ? lowEnergy * Math.min(1.6, ratio * 0.65) : 0;
      const blowScore = Math.max(0, Math.min(1, blowRaw * 1.9));

      return { rms, peak, lowEnergy, midEnergy, blowScore };
    },
    stop: () => {
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      stream.getTracks().forEach((t) => t.stop());
      if (ctx !== sharedCtx) {
        ctx.close().catch(() => {});
      }
    },
  };
}
