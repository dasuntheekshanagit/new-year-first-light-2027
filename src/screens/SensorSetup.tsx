import { useState } from 'react';
import { PipFace } from '../components/ui';
import { CyberBackdrop } from './Intro';
import {
  SensorPermissionsState,
  SensorStatus,
  isMobileDevice,
  isSecureSensorContext,
  requestMicPermission,
  requestMotionPermission,
  unlockAudio,
} from '../utils/deviceAndSensors';

const STATUS_LABEL: Record<SensorStatus, string> = {
  idle: 'PENDING',
  granted: 'READY',
  denied: 'BLOCKED',
  unavailable: 'NOT FOUND',
  insecure: 'NEEDS HTTPS',
};

export function SensorSetup({
  permissions,
  onChange,
  onDone,
}: {
  permissions: SensorPermissionsState;
  onChange: (next: SensorPermissionsState) => void;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const mobile = isMobileDevice();
  const secure = isSecureSensorContext();

  const allGranted =
    permissions.mic === 'granted' &&
    permissions.motion === 'granted' &&
    permissions.audio === 'granted';

  const hasMicIssue = permissions.mic !== 'granted' && permissions.mic !== 'idle';
  const hasMotionIssue = permissions.motion !== 'granted' && permissions.motion !== 'idle';
  const hasIssue = attempted && (hasMicIssue || hasMotionIssue);
  const blockedList = [
    hasMicIssue ? 'Microphone' : null,
    hasMotionIssue ? 'Motion & Gyroscope' : null,
  ].filter(Boolean) as string[];

  const handleEnable = async () => {
    setBusy(true);
    setAttempted(true);
    try {
      // Request motion permission first inside the tap gesture (required by Safari & iOS Brave)
      const motionPromise = requestMotionPermission();
      const audioPromise = unlockAudio();
      const [motion, audio] = await Promise.all([motionPromise, audioPromise]);
      const mic = await requestMicPermission();
      const next: SensorPermissionsState = { audio, motion, mic };
      onChange(next);
      if (mic === 'granted' && motion === 'granted' && audio === 'granted') {
        window.setTimeout(onDone, 650);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="stage center sensor-stage">
      <CyberBackdrop variant="briefing" />

      <div className="hud-strip">
        <span className="hud-pill">
          <i className={`live ${allGranted ? 'gold' : ''}`} />
          {allGranted ? 'HARDWARE ONLINE' : 'HARDWARE // CHECK'}
        </span>
        <span className="hud-pill muted">{mobile ? 'DEVICE: MOBILE' : 'DEVICE: DESKTOP'}</span>
        <span className="hud-pill muted">{secure ? 'SECURE LINK' : 'HTTP MODE'}</span>
      </div>

      <header className="sensor-head">
        <p className="eyebrow">Pre-mission calibration</p>
        <h1 className="glitch">Sync Your Device</h1>
        <p className="lead">
          Some files fight back. Unlock your microphone, motion sensors, and audio so we can run
          the real physical challenges between puzzles.
        </p>
      </header>

      {!mobile && (
        <div className="device-warning holo-panel">
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <span className="device-warning-icon" aria-hidden="true">📱</span>
          <div>
            <strong>Desktop Detected — Phone Recommended</strong>
            <p>
              Unless you plan on shaking your entire monitor and screaming at a webcam, switch to
              your phone for the full experience. Touch/click fallbacks are active if you stay here.
            </p>
          </div>
        </div>
      )}

      {!secure && (
        <div className="device-warning insecure holo-panel">
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <span className="device-warning-icon" aria-hidden="true">🔒</span>
          <div>
            <strong>Insecure Connection (HTTP)</strong>
            <p>
              Testing over a LAN IP blocks mobile mic &amp; motion sensors in most browsers. Use
              HTTPS for real sensors—or hit continue below to use touch fallbacks.
            </p>
          </div>
        </div>
      )}

      <section className="panel holo-panel sensor-grid-card" aria-label="Sensor permissions">
        <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="sensor-row">
          <div className="sensor-meta">
            <span className="sensor-icon" aria-hidden="true">🎙</span>
            <div>
              <strong>Microphone</strong>
              <span>For scream, clap &amp; charging-port blow checks (never recorded)</span>
            </div>
          </div>
          <span className={`sensor-chip ${permissions.mic}`}>{STATUS_LABEL[permissions.mic]}</span>
        </div>

        <div className="sensor-row">
          <div className="sensor-meta">
            <span className="sensor-icon" aria-hidden="true">📐</span>
            <div>
              <strong>Motion &amp; Gyroscope</strong>
              <span>For shake &amp; rotate phone challenges</span>
            </div>
          </div>
          <span className={`sensor-chip ${permissions.motion}`}>{STATUS_LABEL[permissions.motion]}</span>
        </div>

        <div className="sensor-row">
          <div className="sensor-meta">
            <span className="sensor-icon" aria-hidden="true">🔊</span>
            <div>
              <strong>Audio Output</strong>
              <span>For sound effects, cues &amp; dramatic reactions</span>
            </div>
          </div>
          <span className={`sensor-chip ${permissions.audio}`}>{STATUS_LABEL[permissions.audio]}</span>
        </div>
      </section>

      <div className="pip-sensor-note panel holo-panel">
        <PipFace />
        <p>
          {allGranted
            ? 'All sensors locked in. I am legally required to say: please do not throw your phone.'
            : hasIssue
              ? `${blockedList.join(' & ')} unavailable. Fallback mode will ONLY be used for blocked sensors — working sensors stay active!`
              : 'Tap below once to arm everything. Headphones on, volume up, dignity optional.'}
        </p>
      </div>

      {hasIssue && (
        <div className="device-warning insecure holo-panel" role="alert">
          <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
          <span className="device-warning-icon" aria-hidden="true">⚠</span>
          <div>
            <strong>Partial Sensor Access ({blockedList.join(', ')} Blocked)</strong>
            <p>
              Tap <strong>Retry Sensor Check</strong> after allowing access in your browser site
              settings.{' '}
              {hasMotionIssue && (
                <>
                  In <strong>Brave</strong>, allow <strong>Motion sensors</strong> in Site settings
                  (or lower Shields). On <strong>iOS</strong>, check Settings → Apps → your browser
                  → Motion &amp; Orientation.{' '}
                </>
              )}
              If you continue anyway, only the blocked sensor&apos;s challenge will use touch
              fallback.
            </p>
          </div>
        </div>
      )}

      <div className="sensor-actions">
        {allGranted ? (
          <button className="btn gold" onClick={onDone}>
            ENTER BRIEFING →
          </button>
        ) : (
          <>
            <button className="btn gold" disabled={busy} onClick={handleEnable}>
              {busy ? 'CALIBRATING...' : attempted ? 'RETRY SENSOR CHECK' : 'ENABLE SENSORS & ENTER'}
            </button>
            <button className="ghost sensor-skip-btn" onClick={onDone}>
              {hasIssue ? 'CONTINUE WITH TOUCH FALLBACK →' : 'Skip for now (use touch fallbacks)'}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
