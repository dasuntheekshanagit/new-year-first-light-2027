# Operation First Light: Stage 1 (UI prototype)

## Run
    npm install
    npm run dev            # http://localhost:5173
    npm run build          # static site in dist/ (serve from the domain root)
    npm run build:single   # one HTML file in dist-single/

Access code: CHRONOS27. Designer preview: add ?preview=1. Personalise: add ?name=Nimal.

## Screens (state-driven, no URL routes)
gate, briefing, files, common (3), branch (6), fragment, core (6 finals), light, null, ending (6), certificate

## Components
- src/components/ui.tsx: Img (fallback), Emblem, Speaker, Modal, PipChat, Assist (hints + chat), Orderer (drag or tap), Feedback, useCheck
- src/screens/: Intro, Common, BranchGames, Finals, Endings
- src/data/content.ts: copy, asset map, WhatsApp URL, hints
- src/data/mockApi.ts: all answer checks (replace with server calls in Stage 2)

## Assets (put in public/assets/)
tcb-logo.svg, vega-portrait, pip7-reference, echo-portrait, null-silhouette, tcb-headquarters, chronos-core,
mission-poster, office-corrupted, mirror-a/b/c, evidence-drawer, radio-console, memory-panel,
echo-communication, report-a, report-b, ending-city (.webp)

After adding office-corrupted.webp, re-tune the SPOTS boxes in src/screens/Common.tsx.

## Placeholders
- All artwork (CSS/SVG fallbacks)
- Hints and Vega's caution (content.ts)
- Messages M1-M7 and report field values (Finals.tsx)
- WhatsApp URL

## Assumptions
- Originals in CONTACT/TRUST are marked with a solid diamond signature, so the puzzle is solvable.
- Keys match lock shapes; waveform tiles match levels; power modules match IN/OUT shapes.
- Returning to the briefing keeps the chosen file and resets the current puzzle.
- Refreshing the page restarts (no persistence in Stage 1).
- The downloaded certificate is drawn with a text "TCB" mark, not the logo file.

## Stage 2 note
Validation, the correct mirror/records and hints are all visible in the browser bundle.
Move answers and solution data server-side.
