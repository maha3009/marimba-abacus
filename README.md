# G1747: Marimba Abacus

A polished, 6-stage 2D percussion amphitheater puzzle game built with **HTML5 Canvas**, **CSS3**, **Vanilla JavaScript**, and the **Web Audio API**.

**Play Live:** https://maha3009.github.io/marimba-abacus/

---

## Game Concept

In **Marimba Abacus**, you control a concert mallet over a carved wooden percussion abacus inside six distinct musical amphitheaters. Slide pitched resonance beads vertically between the **Rest Zone (0)** and the **Active Resonance Zone (+)**—or horizontally across columns—to match every column's target sum before the musical ledger locks.

---

## Key Features

- **6 Progressive Concert Stages** — Each stage introduces a distinct amphitheater atmosphere, layout, and mechanic escalation.
- **Tactile Abacus & Mallet Mechanics** — Smoothly slide numbered, color-and-pip-coded beads via keyboard or direct mouse/touch drag.
- **Moving Acoustic Dampeners** — Horizontal and vertical patrolling felt blocks with directional indicators and proximity warning rings.
- **Unstable Floor Tiles (2.0s Crumble)** — Cracked amber tiles begin a visible 2.0-second countdown when stepped on before shattering into impassable chasms.
- **Boss Tempo Acceleration & Mistake Cap** — Stage 6 escalates dampener speed dynamically and enforces a 3-mistake limit before triggering a Grand Finale harmony sweep.
- **Procedural Web Audio Synthesizer** — Warm rosewood marimba bar synthesis, level-specific ostinato background music, warning ticks, crumble SFX, mute toggle, and volume sliders.
- **Undo & Accessibility** — Single-step bead undo (`Z`), How-to-Play modal (`H`), `aria-live` state announcements, and dot-pip bead markings.
- **Persistent Progression** — Unlocks, total score, 1–3 star ratings, best moves, and best clear times saved in `localStorage`.

---

## Six Levels Overview

| Stage | Title | Difficulty | Grid | Key Mechanics |
| :---: | :--- | :--- | :---: | :--- |
| **1** | The First Rhythm | Easy | 2 × 4 | Two-node abacus, unlimited time, interactive onboarding tip |
| **2** | The Beat Challenge | Easy–Medium | 3 × 4 | 3 columns, spare bead in Rest Zone, 90s countdown |
| **3** | Moving Rhythms | Medium | 4 × 5 | 2 horizontal moving acoustic dampeners, 105s timer |
| **4** | The Unstable Floor | Medium–Hard | 4 × 5 | Cracked tiles crumble 2.0s after stepping + moving dampener |
| **5** | The Grand Combination | Hard | 5 × 5 | Intersecting horizontal & vertical dampeners + 7 unstable tiles |
| **6** | The Final Marimba | Very Hard (Boss) | 6 × 5 | 4 accelerating dampeners, 8 unstable tiles, max 3 mistakes, Finale sweep |

---

## Controls

### Keyboard
- `Arrow Keys` — Move the mallet cursor (or slide the currently held bead) and navigate menus
- `Space` — Grab / drop a bead at the mallet cursor (or confirm menu selections)
- `Z` — Undo the last bead slide
- `H` — Toggle the How to Play handbook
- `R` — Restart the current level
- `Escape` — Pause / resume gameplay

### Mouse & Touch
- **Click & Drag** any bead directly along available rails into the glowing Active Zone
- **Click** tiles to step the mallet, or use HUD and modal buttons

---

## Screenshots

### Main Menu
![Marimba Abacus Main Menu](assets/screenshots/main-menu.png)

### Stage Selection (1–6)
![Marimba Abacus Level Select](assets/screenshots/level-select.png)

### Stage 1 – The First Rhythm
![Marimba Abacus Gameplay Stage 1](assets/screenshots/gameplay-level1.png)

---

## Technologies Used

- **HTML5 Canvas** — Custom 2D rendering for amphitheater backdrops, mahogany abacus frame, animated beads, ripples, particles, and mallet cursor
- **CSS3** — Responsive glassmorphism panels, HUD status badges, and modal transitions
- **JavaScript (ES6+)** — Modular game state machine, collision detection, level solver data, and `localStorage` persistence
- **Web Audio API** — Zero-dependency synthesized marimba notes, music loops, and sound effects

---

## Setup & Local Run

1. Clone the repository:
   ```bash
   git clone https://github.com/maha3009/marimba-abacus.git
   cd marimba-abacus
   ```
2. Open `index.html` directly in any modern browser, or serve locally:
   ```bash
   npx serve .
   ```
3. Run the automated verification test suite (requires Node.js):
   ```bash
   npm test
   ```

---

## Project Structure

```text
marimba-abacus/
├── assets/
│   ├── mallet-icon.svg
│   ├── marimba-crest.svg
│   ├── note-icon.svg
│   └── screenshots/
│       ├── gameplay-level1.png
│       ├── level-select.png
│       └── main-menu.png
├── test/
│   └── verify.js
├── .gitignore
├── index.html
├── package.json
├── README.md
├── script.js
└── style.css
```
