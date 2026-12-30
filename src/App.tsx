import { Suspense, lazy, useEffect, useState } from 'react';
import { ASSETS, BRANCHES, Branch, ROUTES, Route } from './data/content';
import { Assist, Emblem, Modal, VisitorBadge, setSound } from './components/ui';
import { Briefing, CyberBackdrop, Files, Gate } from './screens/Intro';
import { CommonPuzzle } from './screens/Common';
import { BranchGame } from './screens/BranchGames';
import { FinalPuzzle, Layers } from './screens/Finals';
import { Certificate, Ending, Null, Sphere } from './screens/Endings';
import { NewYearTransition } from './components/NewYearTransition';
import { SensorSetup } from './screens/SensorSetup';
import { BRANCH_TO_ACTIVITY, MiniActivity } from './screens/MiniActivity';
import { FragmentReveal } from './screens/FragmentReveal';
import { SensorPermissionsState } from './utils/deviceAndSensors';
import { ApiClientError, apiClient, SessionState, SessionSummary, setStoredSessionToken } from './api/client';
import { isPreviewMode } from './data/mockApi';

const SharedCanvas = lazy(() => import('./screens/SharedCanvas'));

type Screen = 'gate' | 'sensors' | 'briefing' | 'files' | 'common' | 'branch' | 'activity' | 'fragment' | 'core' | 'light' | 'null' | 'transition' | 'ending' | 'certificate' | 'canvas';
const PROGRESS: Partial<Record<Screen, number>> = { common: 1, branch: 2, activity: 2, fragment: 2, core: 3, light: 3 };

const STATE_TO_SCREEN: Record<SessionState, Screen> = {
  BRIEFING: 'briefing',
  ROUTE_SELECTED: 'common',
  COMMON_COMPLETED: 'common',
  BRANCH_SELECTED: 'branch',
  CHRONOS_CORE: 'core',
  FINAL_WORD_RECOVERED: 'light',
  COMPLETED: 'ending',
};

const params = new URLSearchParams(location.search);

const HINT_KEY_TO_ID: Record<string, string> = {
  LENS: 'LENS_ANOMALIES',
  FREQUENCY: 'FREQ_RECONSTRUCT',
  CONTACT: 'CONTACT_ECHO',
};

export default function App() {
  const [screen, setScreen] = useState<Screen>('gate');
  const [route, setRoute] = useState<Route | null>(null);
  const [branch, setBranch] = useState<Branch>('MIRROR');
  const [completedRoutes, setCompletedRoutes] = useState<Route[]>([]);
  const [name, setName] = useState(params.get('name')?.slice(0, 28) || 'Agent 27');
  const [session, setSession] = useState<SessionSummary | null>(null);
  const [muted, setMuted] = useState(false);
  const [exit, setExit] = useState(false);
  const [alignStage, setAlignStage] = useState(false);
  const [run, setRun] = useState(0); // remounts a screen on preview jumps
  const [postSensorScreen, setPostSensorScreen] = useState<Screen>('briefing');
  const [permissions, setPermissions] = useState<SensorPermissionsState>({
    mic: 'idle',
    motion: 'idle',
    audio: 'idle',
  });

  const hydrateSession = async (afterSensors = false) => {
    if (isPreviewMode()) {
      if (afterSensors) {
        setPostSensorScreen('briefing');
        setScreen('sensors');
      } else {
        setScreen('briefing');
      }
      return;
    }
    try {
      const s = await apiClient.getSession();
      setSession(s);
      setName(s.agent.displayName);
      if (s.selectedRoute) setRoute(s.selectedRoute);
      if (s.selectedBranch) setBranch(s.selectedBranch);
      setCompletedRoutes(s.completedRoutes ?? []);
      const bKey = s.selectedBranch ?? 'MIRROR';
      setAlignStage(
        s.state === 'CHRONOS_CORE' &&
        bKey !== 'MIRROR' &&
        (s.currentChallengeId === 'final-MIRROR' || s.completedChallengeIds.includes(`final-${bKey}`)) &&
        !s.completedChallengeIds.includes('final-MIRROR'),
      );
      const nextScreen = STATE_TO_SCREEN[s.state] || 'briefing';
      if (afterSensors) {
        setPostSensorScreen(nextScreen);
        setScreen('sensors');
      } else {
        setScreen(nextScreen);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setStoredSessionToken(null);
      }
      // If we just redeemed the access code on the gate, still advance to sensor setup
      // so browsers with strict cookie/storage policies don't trap the player on the gate.
      if (afterSensors) {
        setPostSensorScreen('briefing');
        setScreen('sensors');
      }
    }
  };

  useEffect(() => { hydrateSession(); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [screen, run, alignStage]);

  const jump = (s: Screen, b?: Branch, r?: Route) => {
    if (b) { setBranch(b); setRoute(BRANCHES[b].route); }
    if (r) setRoute(r);
    setAlignStage(false);
    setRun((n) => n + 1); setScreen(s);
  };

  const handleReplay = async () => {
    if (!isPreviewMode()) {
      try {
        const fresh = await apiClient.resetSession();
        setSession(fresh);
      } catch {
        return;
      }
    }
    setRoute(null);
    setBranch('MIRROR');
    setCompletedRoutes([]);
    setAlignStage(false);
    setRun((n) => n + 1);
    setScreen('briefing');
  };

  const b = BRANCHES[branch];
  const r: Route = route ?? 'LENS';
  const allRoutesDone = completedRoutes.length >= 3;
  const inMission = screen in PROGRESS;

  return (
    <>
      {inMission && (
        <header className="topbar">
          <button className="ghost" onClick={() => setExit(true)} aria-label="Back to briefing">←</button>
          <Emblem size={30} />
          <div className="where"><strong>FILE {r}</strong><span>{name.toUpperCase()}</span></div>
          <div className="progress" role="progressbar" aria-label="Mission progress" aria-valuenow={PROGRESS[screen]} aria-valuemin={1} aria-valuemax={3}>
            {[1, 2, 3].map((i) => <i key={i} className={i <= PROGRESS[screen]! ? 'on' : ''} />)}
            <span>{PROGRESS[screen]}/3</span>
          </div>
          <button className="ghost" aria-label="Sound" aria-pressed={!muted} onClick={() => { setSound(muted); setMuted(!muted); }}>{muted ? '🔇' : '🔊'}</button>
        </header>
      )}

      <div key={`${screen}-${run}`} className="scene">
        {screen === 'gate' && <Gate onDone={() => { void hydrateSession(true); }} />}
        {screen === 'sensors' && (
          <SensorSetup
            permissions={permissions}
            onChange={(next) => {
              setPermissions(next);
              if (next.audio === 'granted') {
                setSound(true);
                setMuted(false);
              }
            }}
            onDone={() => setScreen(postSensorScreen)}
          />
        )}
        {screen === 'briefing' && <Briefing name={name} onDone={() => setScreen('files')} />}
        {screen === 'files' && (
          <Files
            fixed={route}
            completedRoutes={completedRoutes}
            onEnterCore={() => { setAlignStage(false); setScreen('core'); }}
            onPick={(x) => {
              if (x !== route) {
                setSession((prev) => (prev ? {
                  ...prev,
                  selectedRoute: x,
                  selectedBranch: null,
                  state: prev.completedChallengeIds.includes(HINT_KEY_TO_ID[x]) ? 'COMMON_COMPLETED' : 'ROUTE_SELECTED',
                } : prev));
              }
              setRoute(x);
              setScreen('common');
            }}
          />
        )}

        {screen === 'common' && (
          <main className={`stage${r === 'FREQUENCY' || r === 'CONTACT' ? ' wide' : ''}`}>
            <VisitorBadge challengeId={HINT_KEY_TO_ID[r] || r} />
            <h1>{ROUTES[r].title}</h1>
            <p className="lead">{ROUTES[r].instruction}</p>
            <CommonPuzzle
              route={r}
              commonCompleted={session?.completedChallengeIds.includes(HINT_KEY_TO_ID[r]) ?? false}
              onBranch={(x) => {
                setBranch(x);
                setSession((prev) => (prev ? { ...prev, selectedBranch: x, state: 'BRANCH_SELECTED' } : prev));
                setScreen('branch');
              }}
            />
            <Assist hintKey={r} initialLevel={session?.hintLevels[HINT_KEY_TO_ID[r] || r] ?? 0} />
          </main>
        )}

        {screen === 'branch' && (
          <main className={`stage${branch === 'RADIO' ? ' wide' : ''}`}>
            <VisitorBadge challengeId={branch} />
            <h1>{b.title}</h1>
            <p className="lead">{b.instruction}</p>
            <BranchGame branch={branch} onSolved={() => {
              const branchRoute = BRANCHES[branch].route;
              setCompletedRoutes((prev) => (prev.includes(branchRoute) ? prev : [...prev, branchRoute]));
              setSession((prev) => {
                if (!prev) return prev;
                const nextIds = prev.completedChallengeIds.includes(branch)
                  ? prev.completedChallengeIds
                  : [...prev.completedChallengeIds, branch];
                const nextRoutes = prev.completedRoutes?.includes(branchRoute)
                  ? prev.completedRoutes
                  : [...(prev.completedRoutes ?? []), branchRoute];
                return {
                  ...prev,
                  completedChallengeIds: nextIds,
                  completedRoutes: nextRoutes,
                  state: nextRoutes.length >= 3 ? 'CHRONOS_CORE' : prev.state,
                };
              });
              setScreen('activity');
            }} />
            <Assist hintKey={branch} initialLevel={session?.hintLevels[branch] ?? 0} />
          </main>
        )}

        {screen === 'activity' && (
          <MiniActivity
            branch={branch}
            permissions={permissions}
            onPermissionsChange={(next) => {
              setPermissions(next);
              if (next.audio === 'granted') {
                setSound(true);
                setMuted(false);
              }
            }}
            onDone={() => setScreen('fragment')}
          />
        )}

        {screen === 'fragment' && (
          <FragmentReveal
            route={r}
            branch={branch}
            fragment={b.fragment}
            anchor={ROUTES[r].anchor}
            completedRoutes={completedRoutes}
            allRoutesDone={allRoutesDone}
            onContinue={() => {
              if (allRoutesDone) {
                setAlignStage(false);
                setScreen('core');
              } else {
                setScreen('files');
              }
            }}
          />
        )}

        {screen === 'core' && (() => {
          const twoStepCore = branch !== 'MIRROR';
          const mirrorAlreadyDone = session?.completedChallengeIds.includes('final-MIRROR') ?? false;
          const showingAlign = twoStepCore && (alignStage || ((session?.completedChallengeIds.includes(`final-${branch}`) ?? false) && !mirrorAlreadyDone));
          const activeHintKey = showingAlign ? 'final-MIRROR' : `final-${branch}`;
          return (
            <main className="stage center core-stage">
              <CyberBackdrop variant="core" />
              <div className="hud-strip core-hud-strip">
                <span className="hud-pill"><i className="live gold" />CORE // CHRONOS-07</span>
                {twoStepCore && (
                  <span className="hud-pill muted">LOCK: {showingAlign ? '2 / 2' : '1 / 2'}</span>
                )}
                <span className="hud-pill muted">SEAL: {showingAlign ? 'ALIGN' : branch}</span>
              </div>
              <VisitorBadge challengeId={activeHintKey} />
              <header className="core-head">
                <p className="eyebrow">{showingAlign ? 'Final lock engaged' : 'Temporal convergence'}</p>
                <h1 className="glitch core-title">CHRONOS CORE</h1>
              </header>
              <div className="core-sphere-wrap">
                <Sphere />
              </div>
              <p className="frags core-frags"><span>{ROUTES[r].anchor}</span><span>{b.fragment}</span></p>
              <p className="lead">
                {showingAlign
                  ? 'Discrepancies isolated. Set the three chronos vault dials using the seal log to release the final word.'
                  : 'You have recovered an anchor fragment. CHRONOS can now establish a connection to the original transmission.'}
              </p>
              <div className="bubble holo-panel core-pip-card">
                <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
                <span className="core-pip-tag"><i className="live gold" />PIP-7</span>
                <p>
                  {showingAlign
                    ? 'A three-ring combination lock! Read the three hours in the seal log and twist each dial with your thumb.'
                    : 'The core is responding. I would recommend not touching anything glowing.'}
                </p>
              </div>
              <section className="panel final holo-panel core-final">
                <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
                <div className="core-final-head">
                  <span className="file-code">PROTOCOL // {showingAlign ? 'FINAL-ALIGN' : `FINAL-${branch}`}</span>
                  <h2>{showingAlign ? BRANCHES.MIRROR.finalTitle : b.finalTitle}</h2>
                  <p>{showingAlign ? BRANCHES.MIRROR.finalInstruction : b.finalInstruction}</p>
                </div>
                {showingAlign ? (
                  <Layers
                    puzzleKey="final-ALIGN"
                    onSolved={() => {
                      setSession((prev) => {
                        if (!prev) return prev;
                        const nextIds = prev.completedChallengeIds.includes('final-MIRROR')
                          ? prev.completedChallengeIds
                          : [...prev.completedChallengeIds, 'final-MIRROR'];
                        return { ...prev, completedChallengeIds: nextIds, state: 'FINAL_WORD_RECOVERED' };
                      });
                      setAlignStage(false);
                      setScreen('light');
                    }}
                  />
                ) : (
                  <FinalPuzzle
                    branch={branch}
                    onSolved={() => {
                      const finalKey = `final-${branch}`;
                      setSession((prev) => {
                        if (!prev) return prev;
                        const nextIds = prev.completedChallengeIds.includes(finalKey)
                          ? prev.completedChallengeIds
                          : [...prev.completedChallengeIds, finalKey];
                        return {
                          ...prev,
                          completedChallengeIds: nextIds,
                          state: branch === 'MIRROR' || mirrorAlreadyDone ? 'FINAL_WORD_RECOVERED' : 'CHRONOS_CORE',
                        };
                      });
                      if (twoStepCore) {
                        setAlignStage(true);
                      } else {
                        setScreen('light');
                      }
                    }}
                  />
                )}
              </section>
              <Assist hintKey={activeHintKey} initialLevel={session?.hintLevels[activeHintKey] ?? 0} />
            </main>
          );
        })()}

        {screen === 'light' && (
          <main className="stage center light-stage">
            <CyberBackdrop variant="core" />
            <div className="hud-strip core-hud-strip">
              <span className="hud-pill"><i className="live gold" />SIGNAL // DECODED</span>
              <span className="hud-pill muted">WORD: 4 / 4</span>
              <span className="hud-pill muted">STATUS: RECOVERED</span>
            </div>
            <p className="eyebrow light-eyebrow">Final word recovered</p>
            <div className="light-media-frame panel holo-panel">
              <div className="hud-corners" aria-hidden="true"><i /><i /><i /><i /></div>
              <img className="light-gif" src={ASSETS.finalWordGif} alt="CHRONOS core revealing the final word" />
              <div className="banner-scan" aria-hidden="true" />
            </div>
            <h1 className="light-word">LIGHT</h1>
            <p className="help light-help">✎ Remember this final word along with the three anchors you recovered.</p>
            <button className="btn gold light-cta" onClick={() => setScreen('null')}>OPEN THE SIGNAL</button>
          </main>
        )}

        {screen === 'null' && (
          <Null
            onBack={() => setScreen('files')}
            onDone={() => {
              if (!isPreviewMode()) {
                void apiClient.completeReveal().catch(() => {});
              }
              setScreen('transition');
            }}
          />
        )}
        {screen === 'transition' && (
          <NewYearTransition onDone={() => setScreen('ending')} />
        )}
        {screen === 'ending' && <Ending branch={branch} onSave={() => setScreen('certificate')} onReplay={handleReplay} />}
        {screen === 'certificate' && (
          <Certificate
            branch={branch}
            name={name}
            setName={setName}
            onReplay={handleReplay}
            onOpenCanvas={() => setScreen('canvas')}
          />
        )}
        {screen === 'canvas' && (
          <Suspense
            fallback={
              <main className="stage center canvas-fallback">
                <span className="canvas-spinner" aria-hidden="true" />
                <p className="eyebrow">Loading shared canvas...</p>
              </main>
            }
          >
            <SharedCanvas name={name} onBack={() => setScreen('certificate')} />
          </Suspense>
        )}
      </div>

      {exit && (
        <Modal title="Leave this puzzle?" onClose={() => setExit(false)}>
          <p>Progress on this puzzle will reset. Your file stays the same.</p>
          <button className="btn" onClick={() => { setExit(false); setScreen('briefing'); }}>RETURN TO BRIEFING</button>
        </Modal>
      )}

      {params.get('preview') === '1' && <Preview jump={jump} />}
    </>
  );
}

function Preview({ jump }: { jump: (s: Screen, b?: Branch, r?: Route) => void }) {
  const [open, setOpen] = useState(false);
  const branches = Object.keys(BRANCHES) as Branch[];
  const group = (title: string, items: [string, () => void][]) => (
    <fieldset><legend>{title}</legend>{items.map(([l, fn]) => <button key={l} onClick={() => { fn(); setOpen(false); }}>{l}</button>)}</fieldset>
  );
  return (
    <div className="preview">
      {open && (
        <nav aria-label="Developer preview">
          <strong>DEVELOPMENT PREVIEW</strong>
          {group('Start', [['Access gate', () => jump('gate')], ['Sensor setup', () => jump('sensors')], ['Briefing', () => jump('briefing')], ['Route selection', () => jump('files')]])}
          {group('Common puzzles', (Object.keys(ROUTES) as Route[]).map((x) => [x, () => jump('common', undefined, x)]))}
          {group('Branch games', branches.map((x) => [x, () => jump('branch', x)]))}
          {group('Mini-activities', branches.map((x) => [`${x} (${BRANCH_TO_ACTIVITY[x]})`, () => jump('activity', x)]))}
          {group('Fragment reveal', branches.map((x) => [x, () => jump('fragment', x)]))}
          {group('Final puzzles', branches.map((x) => [x, () => jump('core', x)]))}
          {group('Reveal', [['NULL', () => jump('null')], ['New Year Transition', () => jump('transition')]])}
          {group('Endings', branches.map((x) => [x, () => jump('ending', x)]))}
          {group('Certificates', branches.map((x) => [x, () => jump('certificate', x)]))}
          {group('Canvas', [['Shared canvas', () => jump('canvas')]])}
        </nav>
      )}
      <button onClick={() => setOpen(!open)}>{open ? 'Close preview' : 'DEV PREVIEW'}</button>
    </div>
  );
}
