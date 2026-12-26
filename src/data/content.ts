/* Central content. Player-facing copy, asset paths and preview config live here. */

export const ASSETS = {
  logo: '/assets/tcb-logo.jpg',
  vega: '/assets/vega-portrait.jpg',
  pip: '/assets/pip7-reference.jpeg',
  echo: '/assets/echo-portrait.jpg',
  nul: '/assets/null-silhouette.gif',
  hq: '/assets/tcb-headquarters.jpeg',
  briefing: '/assets/tcb-briefing.jpeg',
  core: '/assets/chronos-core.jpeg',
  coreDark: '/assets/chronos-core-dark.jpeg',
  poster: '/assets/mission-poster.jpeg',
  certificate: '/assets/mission-certificate.jpeg',
  seal: '/assets/mission-seal.jpeg',
  office: '/assets/office-corrupted.jpeg',
  mirrorA: '/assets/mirror-a.jpeg',
  mirrorB: '/assets/mirror-b.jpeg',
  mirrorC: '/assets/mirror-c.jpeg',
  drawer: '/assets/evidence-drawer.jpeg',
  radio: '/assets/radio-console.jpeg',
  signalFrameA: '/assets/signal-frame-a.jpeg',
  signalFrameB: '/assets/signal-frame-b.jpeg',
  signalFrameC: '/assets/signal-frame-c.jpeg',
  signalFrameD: '/assets/signal-frame-d.jpeg',
  finalWaveForm: '/assets/final-wave-form.jpeg',
  memory: '/assets/memory-panel.jpeg',
  echoIntro: '/assets/echo-intro.jpeg',
  echoComm: '/assets/echo-communication.jpeg',
  reportA: '/assets/report-a.jpeg',
  reportB: '/assets/report-b.jpeg',
  ending: '/assets/ending-city.jpeg',
  introVideo: '/assets/intro-transmission.mp4',
  coreVideo: '/assets/core-activation.mp4',
  finalWordGif: '/assets/final-word-recover.gif',
  radioAudio: '/assets/radio-transmission.mp3',
};

export const WHATSAPP_URL = 'https://wa.me/0000000000'; // placeholder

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
    wish: 'May 2027 bring you unexpected discoveries, new perspectives and opportunities you never imagined. Stay curious enough to explore the unknown and brave enough to create your own timeline.',
    certMessage: 'Every fractured reflection has been aligned. The final dossier of this cycle is sealed—you saw past the illusion and closed the ledger cleanly.',
  },
  DRAWER: {
    route: 'LENS', fragment: 'TRACE', title: 'Evidence Timeline',
    instruction: 'Paper forgets when midnight turns the page. Lay the past beneath the dawn, from earliest to age.',
    finalTitle: 'Five Keys, Five Locks', finalInstruction: 'Five mouths wait in silence; five teeth hold the key. Feed them in order and set the vault free.',
    wish: 'May your curiosity lead you towards wonderful opportunities. May you always find interesting paths, exciting challenges and reasons to keep exploring.',
    certMessage: 'Every hidden record has been traced and restored in sequence. This chapter’s archive is complete, locked with honor, and ready for the next turn.',
  },
  RADIO: {
    route: 'FREQUENCY', fragment: 'FREQUENCY', title: 'Find the Stable Frequency',
    instruction: 'Noise hides a whisper beneath four drifting dials. Smooth the wave on the monitor—then lock the signal to hear what waits inside.',
    finalTitle: 'Join the Waveform', finalInstruction: 'From spark to end the current flows. Where one beat rests, the next one grows.',
    wish: "May you find the right frequency in a world full of noise. Here's to new opportunities, good moments and a year that sounds better than the last!",
    certMessage: 'Through a long season of static and drift, you held the dials steady until the signal cleared. The last transmission of this cycle is logged complete.',
  },
  PULSE: {
    route: 'FREQUENCY', fragment: 'PULSE', title: 'Memory Sequence',
    instruction: 'Light speaks three times; listen with your eyes. Echo all three patterns before the silence dies.',
    finalTitle: 'Restore the Power', finalInstruction: 'From source to core a single thread must run. Match what exits to what enters, one by one.',
    wish: 'May your 2027 be full of energy, exciting adventures and unforgettable moments. Keep your momentum, enjoy the journey and make every moment count.',
    certMessage: 'Beat by beat, you kept the rhythm until every circuit returned to life. This cycle closes at full power—carry that steady momentum forward.',
  },
  TRUST: {
    route: 'CONTACT', fragment: 'TRUST', title: 'Supporting Message',
    instruction: 'Before the hour broke, a warning crossed the wire. Find the proof that spoke before the fire.',
    finalTitle: 'The Original Messages', finalInstruction: 'Fakes wear loud masks; truth signs small and neat. Keep only ◆E, from first beat to last beat.',
    wish: "May you meet wonderful people, build meaningful connections and find reasons to trust the journey ahead. Here's to friendships and memories worth keeping.",
    certMessage: 'Across shifting signals, you verified what mattered and safeguarded the original record. This chapter closes cleanly in trusted hands.',
  },
  VERIFY: {
    route: 'CONTACT', fragment: 'PROOF', title: 'Rebuild the Event Timeline',
    instruction: 'Clocks bend at midnight when archives lie awake. Stitch the night together—oldest first, for truth’s sake.',
    finalTitle: 'Compare the Reports', finalInstruction: 'Twin pages breathe, yet five small wounds were sewn. Touch every lie that B now calls its own.',
    wish: 'May you always find clarity when things get complicated, confidence when making decisions and people who make the journey worthwhile.',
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

// Cryptic, rhyming hints with light Caesar (+3, shift back −3) whispers at tier 3.
export const HINTS: Record<string, [string, string, string]> = {
  LENS: [
    'What stands in front is plain and still; what answers back obeys no will.',
    'Three things betray the second room—the hour, the hinge, the card of gloom.',
    'Cipher (−3): GRRU · FORFN · EOXH FDUG',
  ],
  FREQUENCY: [
    'A sleeping box won’t sing a note until a twist unlocks its throat.',
    'First wake the hand, then turn the wheel, wait for green, then watch it heal.',
    'Cipher (−3): NHB · GLDO · DQWHQQD · ZDYHIRUP',
  ],
  CONTACT: [
    'No blade waits in a question asked; shadows soften when unmasked.',
    'Hear the echo, keep your guard, then pick the path that fits your card.',
    'Cipher (−3): WUXVW RU YHULIB',
  ],
  MIRROR: [
    'Two are painted lies in sheen; only one holds all you’ve seen.',
    'Hold the master close and trace the hinge, the hands, the desk’s small space.',
    'Cipher (−3): HAKLELW E — WKH EOXH RQH',
  ],
  DRAWER: [
    'Midnight wears a trickster’s face; zero follows after late’s embrace.',
    'Count from twenty-three’s low hum till zero-three has finally come.',
    'Cipher (−3): D → E → F → G',
  ],
  RADIO: [
    'Four dials guard the silent line; turn each till the jagged wave grows calm.',
    'Start above six, fall to two, touch nothing, then mirror the second mark.',
    'Cipher (−3): 7 · 2 · 0 · 2',
  ],
  PULSE: [
    'Three rounds awake the glowing row; watch each beat before you go.',
    'Four first, then five, then five once more—one slip resets the current floor.',
    'Cipher (−3): R1 VWDU·PRRQ·FLUFOH·WULDQJOH | R2 GLDPRQG·FLUFOH·VWDU·PRRQ·WULDQJOH | R3 WULDQJOH·GLDPRQG·PRRQ·VWDU·FLUFOH',
  ],
  TRUST: [
    'A warning whispered after night is just an echo dressed in fright.',
    'Only one beat struck before the clock rang twenty-three and fifty-four.',
    'Cipher (−3): UHFRUG D',
  ],
  VERIFY: [
    'After midnight starts a new parade; don’t let the smaller numbers trade.',
    'Begin at fifty-four past eleven; end where zero-two is given.',
    'Cipher (−3): D → E → F → G',
  ],
  'final-MIRROR': [
    'Each ring is a clock face of twelve hours. Read the vault log from outer gate to inner core.',
    'Three before twelve is nine. Two past two is four. One past six is seven.',
    'Cipher (−3): QLQH (270°) · IRXU (120°) · VHYHQ (210°)',
  ],
  'final-DRAWER': [
    'Every mouth has just one bite; left to right will set it right.',
    'Count the notches, match the groove—wrong teeth never make it move.',
    'Cipher (−3): N3 · N1 · N5 · N2 · N4 (shift −3 on letters only)',
  ],
  'final-RADIO': [
    'A river breaks if banks don’t kiss; match the ridge or lose the bliss.',
    'Where START begins, the first must ride; where END awaits, the last will glide.',
    'Cipher (−3): E · G · D · F · H',
  ],
  'final-PULSE': [
    'Power walks a shaped-lock road; exit shapes become the code.',
    'Feed the core what matches out; one wrong link and sparks go out.',
    'Cipher (−3): Q2 · Q5 · Q1 · Q4 · Q3',
  ],
  'final-TRUST': [
    'Counterfeits shout loud and bold; the diamond-E is quietly old.',
    'Keep five true stamps, discard the rest, then rank them by their earliest crest.',
    'Cipher (−3): P1 · P2 · P4 · P5 · P7',
  ],
  'final-VERIFY': [
    'Read both shadows side by side; five small fractures try to hide.',
    'Check who walked, what stood ajar, the hue, the hum, the midnight star.',
    'Cipher (−3): DJHQW · GRRU · IROGHU · VLJQDO · WLPHVWDPS',
  ],
};
