/* Central content. Player-facing copy, asset paths and preview config live here. */

const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;

export const ASSETS = {
  logo: asset('tcb-logo.jpg'),
  vega: asset('vega-portrait.jpg'),
  pip: asset('pip7-reference.jpeg'),
  echo: asset('echo-portrait.jpg'),
  nul: asset('null-silhouette.gif'),
  hq: asset('tcb-headquarters.jpeg'),
  briefing: asset('tcb-briefing.jpeg'),
  core: asset('chronos-core.jpeg'),
  coreDark: asset('chronos-core-dark.jpeg'),
  poster: asset('mission-poster.jpeg'),
  certificate: asset('mission-certificate.jpeg'),
  seal: asset('mission-seal.jpeg'),
  office: asset('office-corrupted.jpeg'),
  mirrorA: asset('mirror-a.jpeg'),
  mirrorB: asset('mirror-b.jpeg'),
  mirrorC: asset('mirror-c.jpeg'),
  drawer: asset('evidence-drawer.jpeg'),
  radio: asset('radio-console.jpeg'),
  signalFrameA: asset('signal-frame-a.jpeg'),
  signalFrameB: asset('signal-frame-b.jpeg'),
  signalFrameC: asset('signal-frame-c.jpeg'),
  signalFrameD: asset('signal-frame-d.jpeg'),
  finalWaveForm: asset('final-wave-form.jpeg'),
  memory: asset('memory-panel.jpeg'),
  echoIntro: asset('echo-intro.jpeg'),
  echoComm: asset('echo-communication.jpeg'),
  reportA: asset('report-a.jpeg'),
  reportB: asset('report-b.jpeg'),
  ending: asset('ending-city.jpeg'),
  introVideo: asset('intro-transmission.mp4'),
  coreVideo: asset('core-activation.mp4'),
  finalWordGif: asset('final-word-recover.gif'),
  radioAudio: asset('radio-transmission.mp3'),
};

export const VOICES = {
  vegaBriefing: asset('vega-briefing.mp3'),
  vegaCaution: asset('vega-caution.mp3'),
  pipIntro: asset('pip-intro.mp3'),
  sysUplink: asset('sys-uplink.mp3'),
  echoOpening: asset('echo-opening.mp3'),
  echoQaTrust: asset('echo-qa-trust.mp3'),
  echoQaChronos: asset('echo-qa-chronos.mp3'),
  echoQaWho: asset('echo-qa-who.mp3'),
  nullLines: [
    asset('null-01.mp3'),
    asset('null-02.mp3'),
    asset('null-03.mp3'),
    asset('null-04-vega.mp3'),
    asset('null-05.mp3'),
    asset('null-06-pip.mp3'),
  ] as const,
  pipAfterBranch: {
    MIRROR: asset('pip-after-mirror.mp3'),
    DRAWER: asset('pip-after-drawer.mp3'),
    RADIO: asset('pip-after-radio.mp3'),
    PULSE: asset('pip-after-pulse.mp3'),
    TRUST: asset('pip-after-trust.mp3'),
    VERIFY: asset('pip-after-verify.mp3'),
  } as Record<Branch, string>,
};

export type Route = 'LENS' | 'FREQUENCY' | 'CONTACT';
export type Branch = 'MIRROR' | 'DRAWER' | 'RADIO' | 'PULSE' | 'TRUST' | 'VERIFY';

export const ROUTES: Record<Route, { task: string; anchor: string; branches: [Branch, string][]; title: string; instruction: string }> = {
  LENS: {
    task: 'Investigate evidence', anchor: 'CURIOSITY', title: 'The Corrupted Photograph',
    instruction: 'One room, two truths—three scars refuse to match. Trust your eye, zoom in close, and catch what slipped the glass.',
    branches: [['MIRROR', 'FOLLOW THE REFLECTION'], ['DRAWER', 'OPEN THE ARCHIVE DRAWER']],
  },
  FREQUENCY: {
    task: 'Recover a signal', anchor: 'HOPE', title: 'Reconstruct the Transmission',
    instruction: 'Four frozen beats of a broken call. First wakes the dark, last sings it clear—set them where they fall.',
    branches: [['RADIO', 'TUNE THE RADIO'], ['PULSE', 'REPLAY THE SEQUENCE']],
  },
  CONTACT: {
    task: 'Interview a witness', anchor: 'CONNECTION', title: 'Meet ECHO',
    instruction: 'A voice from the seam waits in the haze. Ask what you must—then choose which truth you raise.',
    branches: [['TRUST', 'TRUST ECHO'], ['VERIFY', 'VERIFY THE RECORDS']],
  },
};

export const BRANCHES: Record<Branch, { route: Route; fragment: string; title: string; instruction: string; finalTitle: string; finalInstruction: string; wish: string; certMessage: string }> = {
  MIRROR: {
    route: 'LENS', fragment: 'ECHO', title: 'Mirror Identification',
    instruction: 'Three glass twins, yet only one remembers what you saw. No words will guide you—read the quiet law.',
    finalTitle: 'Align the Layers', finalInstruction: 'No straight line opens the vault. Twist each ring to the hour it witnessed and engage the lock.',
    wish: "...may 2027 finally show you a reflection that isn't judging your sleep schedule. Stay curious, trust the weird timeline, and maybe don't stare too long at the mirror—it has opinions.",
    certMessage: 'Every fractured reflection has been aligned. The final dossier of this cycle is sealed—you saw past the illusion and closed the ledger cleanly.',
  },
  DRAWER: {
    route: 'LENS', fragment: 'TRACE', title: 'Evidence Timeline',
    instruction: 'Paper forgets when midnight turns the page. Lay the past beneath the dawn, from earliest to age.',
    finalTitle: 'Five Keys, Five Locks', finalInstruction: 'Five mouths wait in silence; five teeth hold the key. Feed them in order and set the vault free.',
    wish: "...may 2027 hand you secrets worth digging up, paths nobody bothered to label, and at least one drawer that isn't full of expired receipts. Keep exploring—the archive is watching.",
    certMessage: 'Every hidden record has been traced and restored in sequence. This chapter’s archive is complete, locked with honor, and ready for the next turn.',
  },
  RADIO: {
    route: 'FREQUENCY', fragment: 'FREQUENCY', title: 'Find the Stable Frequency',
    instruction: 'Noise hides a whisper beneath four drifting dials. Smooth the wave on the monitor—then lock the signal to hear what waits inside.',
    finalTitle: 'Join the Waveform', finalInstruction: 'From spark to end the current flows. Where one beat rests, the next one grows.',
    wish: "...may 2027 tune out the static, mute the group chats that should've been emails, and lock onto a frequency that actually plays something good. Keep the dials steady, Agent.",
    certMessage: 'Through a long season of static and drift, you held the dials steady until the signal cleared. The last transmission of this cycle is logged complete.',
  },
  PULSE: {
    route: 'FREQUENCY', fragment: 'PULSE', title: 'Memory Sequence',
    instruction: 'Light speaks three times; listen with your eyes. Echo all three patterns before the silence dies.',
    finalTitle: 'Restore the Power', finalInstruction: 'From source to core a single thread must run. Match what exits to what enters, one by one.',
    wish: "...may 2027 bring the kind of chaotic momentum that looks suspiciously like a plan. Keep the rhythm alive—the timeline has survived worse decisions than yours.",
    certMessage: 'Beat by beat, you kept the rhythm until every circuit returned to life. This cycle closes at full power—carry that steady momentum forward.',
  },
  TRUST: {
    route: 'CONTACT', fragment: 'TRUST', title: 'Supporting Message',
    instruction: 'Before the hour broke, a warning crossed the wire. Find the proof that spoke before the fire.',
    finalTitle: 'The Original Messages', finalInstruction: 'Fakes wear loud masks; truth signs small and neat. Keep only ◆E, from first beat to last beat.',
    wish: "...may 2027 send you rare people who pass the background check, memories that don't need redacting, and friendships worth surviving another glitch in the clock.",
    certMessage: 'Across shifting signals, you verified what mattered and safeguarded the original record. This chapter closes cleanly in trusted hands.',
  },
  VERIFY: {
    route: 'CONTACT', fragment: 'PROOF', title: 'Rebuild the Event Timeline',
    instruction: 'Clocks bend at midnight when archives lie awake. Stitch the night together—oldest first, for truth’s sake.',
    finalTitle: 'Compare the Reports', finalInstruction: 'Twin pages breathe, yet five small wounds were sewn. Touch every lie that B now calls its own.',
    wish: "...may 2027 give you sharp eyes for nonsense, ironclad receipts for every plot twist, and people who actually match their own timestamps.",
    certMessage: 'Every discrepancy has been checked, weighed, and reconciled. This cycle’s record stands verified—nothing left unresolved behind you.',
  },
};

export const BRIEFING = "Welcome, Agent 27. I'm Director Vega. You're now connected to the Temporal Continuity Bureau. We received a transmission from a source we cannot identify. CHRONOS has divided the incoming signal into three investigation files. I need you to investigate one of them and recover the missing information.";
export const PIP_INTRO = 'Hello, Agent! I am PIP-7, your official intelligence assistant. I have been rated 4.8 out of 5 for mission support. The other 0.2 points were apparently lost during a software update.';

export const ECHO_OPENING = 'I sent a warning before CHRONOS failed. Vega will tell you I caused the incident. I need you to investigate before the Bureau deletes the original record.';
export const ECHO_QA: [string, string][] = [
  ['Why should I trust you?', "You shouldn't. Check the timestamps."],
  ['What is CHRONOS?', 'A lock on too many doors.'],
  ['Who are you?', 'Someone from the other side.'],
];
// PLACEHOLDER copy: the brief did not supply Vega's caution.
export const VEGA_CAUTION = 'Careful, Agent. We cannot confirm who ECHO is. How you proceed is your call.';

export const NULL_LINES: [string, string][] = [
  ['NULL', 'You finally found me. I was never trying to destroy your timeline.'],
  ['NULL', 'You kept searching for the original message. But I sent you fragments from different futures because there is no single future to recover.'],
  ['NULL', 'You have to choose what comes next.'],
  ['Vega', 'Then what exactly have we been recovering?'],
  ['NULL', 'Possibility.'],
  ['PIP-7', "So... we spent this entire operation looking for a message that didn't exist yet? I am requesting a software update."],
];

// Cryptic, rhyming hints with varied simple ciphers (Caesar shifts, Atbash, A1Z26, Morse, reversed) and ancient languages (Latin, Greek) at tier 3.
export const HINTS: Record<string, [string, string, string]> = {
  LENS: [
    'What stands in front is plain and still; what answers back obeys no will.',
    'Three things betray the second room—the hour, the hinge, the card of gloom.',
    'Old tongue of Rome (Latin) — translate the three flaws: JANUA · HOROLOGIUM · CHARTA CAERULEA',
  ],
  FREQUENCY: [
    'A sleeping box won’t sing a note until a twist unlocks its throat.',
    'First wake the hand, then turn the wheel, wait for green, then watch it heal.',
    'Sealed whisper (step each letter back 5 places, one full hand) — PJD · INFQ · FSYJSSF · BFAJKTWR',
  ],
  CONTACT: [
    'No blade waits in a question asked; shadows soften when unmasked.',
    'Hear the echo, keep your guard, then pick the path that fits your card.',
    'Mirror cipher (flip the alphabet end-to-end, A↔Z) — GIFHG LI EVIRUB',
  ],
  MIRROR: [
    'Two are painted lies in sheen; only one holds all you’ve seen.',
    'Hold the master close and trace the hinge, the hands, the desk’s small space.',
    'Sealed whisper (rewind every letter by 7 places, one week) — LEOPIPA I — AOL ISBL VUL',
  ],
  DRAWER: [
    'Midnight wears a trickster’s face; zero follows after late’s embrace.',
    'Count from twenty-three’s low hum till zero-three has finally come.',
    'Sealed whisper (walk each letter back 4 places, one compass rose) — E → F → G → H',
  ],
  RADIO: [
    'Four dials guard the silent line; turn each till the jagged wave grows calm.',
    'Start above six, fall to two, touch nothing, then mirror the second mark.',
    'Signal burst (decode each dot and dash in Morse code) — --... · ..--- · ----- · ..---',
  ],
  PULSE: [
    'Three rounds awake the glowing row; watch each beat before you go.',
    'Four first, then five, then five once more—one slip resets the current floor.',
    'Sealed whisper (slide each letter back 2 places, one pair; keep R1–R3) — R1 UVCT·OQQP·EKTENG·VTKCPING | R2 FKCOQPF·EKTENG·UVCT·OQQP·VTKCPING | R3 VTKCPING·FKCOQPF·OQQP·UVCT·EKTENG',
  ],
  TRUST: [
    'A warning whispered after night is just an echo dressed in fright.',
    'Only one beat struck before the clock rang twenty-three and fifty-four.',
    'Old script of Athens (Greek) — translate to find the file: ΕΓΓΡΑΦΟ Α',
  ],
  VERIFY: [
    'After midnight starts a new parade; don’t let the smaller numbers trade.',
    'Begin at fifty-four past eleven; end where zero-two is given.',
    'Number cipher (swap each number for its seat in the alphabet, 1=A) — 1 → 2 → 3 → 4',
  ],
  'final-MIRROR': [
    'Each ring is a clock face of twelve hours. Read the vault log from outer gate to inner core.',
    'Three before twelve is nine. Two past two is four. One past six is seven.',
    'Old tongue of Rome (Latin) — translate the three vault hours: NOVEM · QUATTUOR · SEPTEM',
  ],
  'final-DRAWER': [
    'Every mouth has just one bite; left to right will set it right.',
    'Count the notches, match the groove—wrong teeth never make it move.',
    'Sealed whisper (step each letter back 4 places; leave digits alone) — O3 · O1 · O5 · O2 · O4',
  ],
  'final-RADIO': [
    'A river breaks if banks don’t kiss; match the ridge or lose the bliss.',
    'Where START begins, the first must ride; where END awaits, the last will glide.',
    'Mirror cipher (flip the alphabet end-to-end, A↔Z) — Y · W · Z · X · V',
  ],
  'final-PULSE': [
    'Power walks a shaped-lock road; exit shapes become the code.',
    'Feed the core what matches out; one wrong link and sparks go out.',
    'Sealed whisper (roll each letter back 8 places; keep numbers intact) — V2 · V5 · V1 · V4 · V3',
  ],
  'final-TRUST': [
    'Counterfeits shout loud and bold; the diamond-E is quietly old.',
    'Keep five true stamps, discard the rest, then rank them by their earliest crest.',
    'Sealed whisper (walk each letter back 5 places; digits stay put) — R1 · R2 · R4 · R5 · R7',
  ],
  'final-VERIFY': [
    'Read both shadows side by side; five small fractures try to hide.',
    'Check who walked, what stood ajar, the hue, the hum, the midnight star.',
    'Flipped transmission (read each word backward, tail to head) — TNEGA · ROOD · REDLOF · LANGIS · PMATSEMIT',
  ],
};
