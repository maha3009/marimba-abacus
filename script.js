/* ============================================================================
   G1747: MARIMBA ABACUS
   Complete 2D Percussion Amphitheater Puzzle Game
   ============================================================================ */

(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     CONSTANTS & STORAGE
     -------------------------------------------------------------------------- */
  const STORAGE_KEY = 'marimba_abacus_g1747_save_v1';

  const STATES = {
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    FINAL_VICTORY: 'FINAL_VICTORY'
  };

  const BEAD_PALETTE = {
    1: { fill: '#4ecdc4', dark: '#1f7a74', glow: 'rgba(78, 205, 196, 0.55)', pitch: 261.63 }, // C4
    2: { fill: '#ffd166', dark: '#a67618', glow: 'rgba(255, 209, 102, 0.55)', pitch: 293.66 }, // D4
    3: { fill: '#f28482', dark: '#9e3b39', glow: 'rgba(242, 132, 130, 0.55)', pitch: 329.63 }, // E4
    4: { fill: '#a78bfa', dark: '#5639a6', glow: 'rgba(167, 139, 250, 0.55)', pitch: 392.00 }, // G4
    5: { fill: '#ff9f43', dark: '#a3560d', glow: 'rgba(255, 159, 67, 0.55)', pitch: 440.00 }, // A4
    6: { fill: '#5cd68d', dark: '#1f7a44', glow: 'rgba(92, 214, 141, 0.55)', pitch: 523.25 }, // C5
    7: { fill: '#f472b6', dark: '#962861', glow: 'rgba(244, 114, 182, 0.55)', pitch: 587.33 }  // D5
  };

  /* --------------------------------------------------------------------------
     WEB AUDIO MARIMBA & PERCUSSION SYNTHESIZER
     -------------------------------------------------------------------------- */
  const AudioEngine = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    volume: 0.65,
    muted: false,
    musicTimer: null,
    musicStep: 0,
    initialized: false,

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = 0.28;
      this.sfxGain.gain.value = 0.85;
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    },

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
      syncAudioUI();
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
      }
      syncAudioUI();
    },

    playMarimbaNote(freq, duration = 0.42, gainLevel = 0.35, targetBus = 'sfx') {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const dest = targetBus === 'music' ? this.musicGain : this.sfxGain;

      // Fundamental warm rosewood bar resonance
      const osc1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      g1.gain.setValueAtTime(0.001, now);
      g1.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
      g1.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc1.connect(g1);
      g1.connect(dest);

      // 4th harmonic overtone typical of tuned marimba bars
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 4, now);
      g2.gain.setValueAtTime(0.001, now);
      g2.gain.linearRampToValueAtTime(gainLevel * 0.22, now + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.28);
      osc2.connect(g2);
      g2.connect(dest);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration * 0.32);
    },

    playBeadSlide(value, col) {
      this.init();
      const base = (BEAD_PALETTE[value] && BEAD_PALETTE[value].pitch) || 329.63;
      const freq = base * (1 + col * 0.025);
      this.playMarimbaNote(freq, 0.24, 0.28);
    },

    playBeadPickup(value) {
      this.init();
      const base = (BEAD_PALETTE[value] && BEAD_PALETTE[value].pitch) || 329.63;
      this.playMarimbaNote(base * 1.25, 0.16, 0.22);
    },

    playColumnBalanced(colIndex) {
      this.init();
      const notes = [392.0, 493.88, 587.33, 783.99];
      const root = notes[colIndex % notes.length];
      this.playMarimbaNote(root, 0.45, 0.34);
      setTimeout(() => this.playMarimbaNote(root * 1.25, 0.48, 0.32), 70);
      setTimeout(() => this.playMarimbaNote(root * 1.5, 0.55, 0.34), 140);
    },

    playIncorrectMove() {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.16);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    },

    playWarningTick() {
      this.init();
      this.playMarimbaNote(880, 0.09, 0.16);
    },

    playCrumble() {
      this.init();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.32);
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    },

    playLevelComplete() {
      this.init();
      const arpeggio = [261.63, 329.63, 392.0, 523.25, 659.25];
      arpeggio.forEach((f, idx) => {
        setTimeout(() => this.playMarimbaNote(f, 0.58, 0.36), idx * 95);
      });
    },

    playFinalVictory() {
      this.init();
      const fanfare = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, idx) => {
        setTimeout(() => this.playMarimbaNote(f, 0.78, 0.38), idx * 110);
      });
      setTimeout(() => {
        this.playMarimbaNote(523.25, 0.9, 0.28);
        this.playMarimbaNote(659.25, 0.9, 0.28);
        this.playMarimbaNote(783.99, 0.9, 0.28);
      }, 820);
    },

    startMusic(levelIndex) {
      this.stopMusic();
      const patterns = [
        [261.63, 329.63, 392.0, 329.63, 293.66, 392.0, 440.0, 392.0], // L1 serene
        [261.63, 392.0, 329.63, 440.0, 293.66, 440.0, 392.0, 523.25], // L2 beat
        [220.0, 329.63, 261.63, 392.0, 246.94, 392.0, 329.63, 493.88], // L3 rhythmic
        [196.0, 293.66, 261.63, 349.23, 220.0, 329.63, 293.66, 392.0], // L4 tense
        [220.0, 261.63, 329.63, 440.0, 246.94, 329.63, 392.0, 493.88], // L5 intense
        [196.0, 261.63, 329.63, 392.0, 220.0, 329.63, 440.0, 523.25]  // L6 boss
      ];
      const temposMs = [540, 440, 390, 360, 320, 285];
      const seq = patterns[levelIndex % patterns.length];
      const interval = temposMs[levelIndex % temposMs.length];

      this.musicStep = 0;
      this.musicTimer = setInterval(() => {
        if (game.state !== STATES.PLAYING && game.state !== STATES.FINAL_VICTORY) return;
        const note = seq[this.musicStep % seq.length];
        this.playMarimbaNote(note, 0.34, 0.16, 'music');
        this.musicStep += 1;
      }, interval);
    },

    stopMusic() {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    }
  };

  /* --------------------------------------------------------------------------
     LEVEL CONFIGURATION (6 DISTINCT PROGRESSIVE LEVELS)
     -------------------------------------------------------------------------- */
  function getLevelConfigs() {
    return [
      {
        id: 1,
        name: 'The First Rhythm',
        difficulty: 'Easy',
        description: 'Learn bead sliding on a two-node marimba abacus with unlimited time.',
        tags: ['2 Columns', 'Unlimited Time', 'Tutorial'],
        cols: 2,
        rows: 4,
        activeStartRow: 2,
        timeLimit: 0,
        maxMistakes: 0,
        speedScaling: false,
        targets: [4, 3],
        malletStart: { col: 0, row: 1 },
        beads: [
          { col: 0, row: 1, value: 3 },
          { col: 0, row: 2, value: 2 },
          { col: 1, row: 0, value: 1 },
          { col: 1, row: 2, value: 1 }
        ],
        dampeners: [],
        unstableTiles: [],
        theme: {
          skyTop: '#2b1b1e',
          skyBottom: '#4c2b21',
          spotlight: 'rgba(255, 209, 102, 0.14)',
          archColor: '#3a201b',
          accent: '#ffd166',
          label: 'Sunlit Courtyard Stage'
        },
        hint: 'Slide beads into the glowing Active Zone below the Gold Bar so each column matches its Target Sum!'
      },
      {
        id: 2,
        name: 'The Beat Challenge',
        difficulty: 'Easy to Medium',
        description: 'Balance three abacus columns under a steady musical countdown.',
        tags: ['3 Columns', '90s Timer', '7 Beads'],
        cols: 3,
        rows: 4,
        activeStartRow: 2,
        timeLimit: 90,
        maxMistakes: 0,
        speedScaling: false,
        targets: [5, 4, 6],
        malletStart: { col: 1, row: 1 },
        beads: [
          { col: 0, row: 0, value: 4 },
          { col: 0, row: 3, value: 1 },
          { col: 1, row: 0, value: 2 },
          { col: 1, row: 1, value: 2 },
          { col: 1, row: 2, value: 3 },
          { col: 2, row: 0, value: 2 },
          { col: 2, row: 3, value: 3 }
        ],
        dampeners: [],
        unstableTiles: [],
        theme: {
          skyTop: '#161730',
          skyBottom: '#2d2346',
          spotlight: 'rgba(130, 170, 255, 0.13)',
          archColor: '#211c3a',
          accent: '#8ecae6',
          label: 'Twilight Bamboo Pavilion'
        },
        hint: 'One extra bead can stay in the Rest Zone above the Gold Bar. Balance all 3 columns before the timer expires!'
      },
      {
        id: 3,
        name: 'Moving Rhythms',
        difficulty: 'Medium',
        description: 'Navigate around moving acoustic dampeners patrolling the middle rails.',
        tags: ['4 Columns', 'Acoustic Dampeners', '105s Timer'],
        cols: 4,
        rows: 5,
        activeStartRow: 2,
        timeLimit: 105,
        maxMistakes: 0,
        speedScaling: false,
        targets: [6, 5, 8, 4],
        malletStart: { col: 0, row: 0 },
        beads: [
          { col: 0, row: 0, value: 5 },
          { col: 0, row: 3, value: 1 },
          { col: 1, row: 0, value: 2 },
          { col: 1, row: 4, value: 4 },
          { col: 2, row: 1, value: 3 },
          { col: 2, row: 4, value: 2 },
          { col: 3, row: 0, value: 4 },
          { col: 3, row: 3, value: 3 }
        ],
        dampeners: [
          { axis: 'h', lane: 2, min: 0, max: 3, pos: 0, dir: 1, speed: 1.05 },
          { axis: 'h', lane: 1, min: 0, max: 3, pos: 3, dir: -1, speed: 1.25 }
        ],
        unstableTiles: [],
        theme: {
          skyTop: '#102429',
          skyBottom: '#1d3c42',
          spotlight: 'rgba(78, 205, 196, 0.13)',
          archColor: '#163036',
          accent: '#4ecdc4',
          label: 'Brass Metronome Hall'
        },
        hint: 'Watch the brass acoustic dampeners! Never slide a bead or move your mallet into a patrolling dampener.'
      },
      {
        id: 4,
        name: 'The Unstable Floor',
        difficulty: 'Medium to Hard',
        description: 'Cracked resonator tiles crumble 2 seconds after you step on them. Plan every path!',
        tags: ['4 Columns', 'Crumbling Tiles (2s)', 'Dampener'],
        cols: 4,
        rows: 5,
        activeStartRow: 2,
        timeLimit: 110,
        maxMistakes: 0,
        speedScaling: false,
        targets: [7, 6, 9, 5],
        malletStart: { col: 0, row: 0 },
        beads: [
          { col: 0, row: 0, value: 5 },
          { col: 0, row: 4, value: 2 },
          { col: 1, row: 0, value: 3 },
          { col: 1, row: 4, value: 1 },
          { col: 2, row: 0, value: 4 },
          { col: 2, row: 1, value: 4 },
          { col: 2, row: 4, value: 3 },
          { col: 3, row: 0, value: 2 },
          { col: 3, row: 4, value: 5 }
        ],
        dampeners: [
          { axis: 'h', lane: 3, min: 0, max: 3, pos: 3, dir: -1, speed: 1.0 }
        ],
        unstableTiles: [
          { col: 1, row: 1 },
          { col: 0, row: 2 },
          { col: 2, row: 2 },
          { col: 1, row: 3 },
          { col: 2, row: 3 },
          { col: 3, row: 3 }
        ],
        theme: {
          skyTop: '#2a1215',
          skyBottom: '#51231b',
          spotlight: 'rgba(255, 145, 77, 0.14)',
          archColor: '#3b1817',
          accent: '#ff9f43',
          label: 'Terracotta Ruins Arena'
        },
        hint: 'Amber cracked tiles crumble 2.0 seconds after you touch them! Cross quickly or use the solid outer wing.'
      },
      {
        id: 5,
        name: 'The Grand Combination',
        difficulty: 'Hard',
        description: 'Five columns, cross-lane dampeners, crumbling tiles, and a tight time limit.',
        tags: ['5 Columns', 'H + V Dampeners', 'Crumbling Floor'],
        cols: 5,
        rows: 5,
        activeStartRow: 2,
        timeLimit: 115,
        maxMistakes: 0,
        speedScaling: false,
        targets: [7, 8, 6, 9, 5],
        malletStart: { col: 0, row: 0 },
        beads: [
          { col: 0, row: 0, value: 5 },
          { col: 1, row: 0, value: 2 },
          { col: 2, row: 0, value: 6 },
          { col: 3, row: 0, value: 3 },
          { col: 4, row: 0, value: 4 },
          { col: 0, row: 3, value: 2 },
          { col: 4, row: 3, value: 3 },
          { col: 0, row: 4, value: 3 },
          { col: 1, row: 4, value: 4 },
          { col: 3, row: 4, value: 5 },
          { col: 4, row: 4, value: 1 }
        ],
        dampeners: [
          { axis: 'h', lane: 1, min: 0, max: 4, pos: 1, dir: 1, speed: 1.3 },
          { axis: 'h', lane: 3, min: 0, max: 4, pos: 4, dir: -1, speed: 1.45 },
          { axis: 'v', lane: 2, min: 0, max: 4, pos: 2, dir: 1, speed: 1.15 }
        ],
        unstableTiles: [
          { col: 1, row: 1 },
          { col: 3, row: 1 },
          { col: 0, row: 2 },
          { col: 2, row: 2 },
          { col: 1, row: 3 },
          { col: 3, row: 3 },
          { col: 2, row: 4 }
        ],
        theme: {
          skyTop: '#120f24',
          skyBottom: '#261b47',
          spotlight: 'rgba(167, 139, 250, 0.16)',
          archColor: '#1b1436',
          accent: '#a78bfa',
          label: 'Midnight Obsidian Conservatory'
        },
        hint: 'Vertical & horizontal dampeners intersect! Column 5 stays solid as an emergency bridge.'
      },
      {
        id: 6,
        name: 'The Final Marimba',
        difficulty: 'Very Hard — Final Boss',
        description: 'Six columns, accelerating dampeners, crumbling tiles, and max 3 mistakes!',
        tags: ['6 Columns', 'Max 3 Mistakes', 'Accelerating Tempo'],
        cols: 6,
        rows: 5,
        activeStartRow: 2,
        timeLimit: 135,
        maxMistakes: 3,
        speedScaling: true,
        targets: [8, 10, 7, 11, 6, 9],
        malletStart: { col: 0, row: 0 },
        beads: [
          { col: 0, row: 0, value: 3 },
          { col: 1, row: 0, value: 6 },
          { col: 2, row: 0, value: 2 },
          { col: 3, row: 0, value: 7 },
          { col: 4, row: 0, value: 4 },
          { col: 5, row: 0, value: 5 },
          { col: 0, row: 2, value: 3 },
          { col: 5, row: 2, value: 2 },
          { col: 0, row: 4, value: 4 },
          { col: 1, row: 4, value: 1 },
          { col: 2, row: 4, value: 6 },
          { col: 3, row: 4, value: 2 },
          { col: 4, row: 4, value: 5 },
          { col: 5, row: 4, value: 3 }
        ],
        dampeners: [
          { axis: 'h', lane: 1, min: 0, max: 5, pos: 1, dir: 1, speed: 1.25 },
          { axis: 'h', lane: 3, min: 0, max: 5, pos: 5, dir: -1, speed: 1.4 },
          { axis: 'v', lane: 1, min: 0, max: 4, pos: 2, dir: 1, speed: 1.1 },
          { axis: 'v', lane: 4, min: 0, max: 4, pos: 3, dir: -1, speed: 1.2 }
        ],
        unstableTiles: [
          { col: 1, row: 1 },
          { col: 3, row: 1 },
          { col: 4, row: 1 },
          { col: 1, row: 2 },
          { col: 2, row: 2 },
          { col: 4, row: 2 },
          { col: 2, row: 3 },
          { col: 3, row: 3 }
        ],
        theme: {
          skyTop: '#240b18',
          skyBottom: '#4a1426',
          spotlight: 'rgba(255, 209, 102, 0.2)',
          archColor: '#320f1e',
          accent: '#ffd166',
          label: 'Grand Golden Amphitheater'
        },
        hint: 'FINAL STAGE: Tempo speeds up over time! You have 3 mistakes max — balance all 6 columns to unleash the Finale!'
      }
    ];
  }

  /* --------------------------------------------------------------------------
     GLOBAL GAME OBJECT & DOM CACHE
     -------------------------------------------------------------------------- */
  const LEVELS = getLevelConfigs();

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    topHud: document.getElementById('top-hud'),
    bottomBar: document.getElementById('bottom-bar'),
    bottomHint: document.getElementById('bottom-hint'),
    ledgerBar: document.getElementById('column-ledger-bar'),
    hudLevel: document.getElementById('hud-level'),
    hudLevelName: document.getElementById('hud-level-name'),
    hudLevelDiff: document.getElementById('hud-level-diff'),
    hudScore: document.getElementById('hud-score'),
    hudTimer: document.getElementById('hud-timer'),
    hudMistakesBox: document.getElementById('hud-mistakes-box'),
    hudMistakes: document.getElementById('hud-mistakes'),
    hudTempoBox: document.getElementById('hud-tempo-box'),
    hudTempo: document.getElementById('hud-tempo'),
    ariaAnnouncer: document.getElementById('aria-announcer'),

    screens: {
      [STATES.MAIN_MENU]: document.getElementById('screen-main-menu'),
      [STATES.LEVEL_SELECT]: document.getElementById('screen-level-select'),
      [STATES.PAUSED]: document.getElementById('screen-paused'),
      [STATES.LEVEL_COMPLETE]: document.getElementById('screen-level-complete'),
      [STATES.GAME_OVER]: document.getElementById('screen-game-over'),
      [STATES.FINAL_VICTORY]: document.getElementById('screen-final-victory')
    },

    menuUnlocked: document.getElementById('menu-unlocked-count'),
    menuStars: document.getElementById('menu-stars-count'),
    menuTotalScore: document.getElementById('menu-total-score'),
    btnPlayLabel: document.getElementById('btn-play-label'),
    levelGrid: document.getElementById('level-grid'),

    pauseLevelInfo: document.getElementById('pause-level-info'),
    completeLevelName: document.getElementById('complete-level-name'),
    completeStars: document.getElementById('complete-stars'),
    completePerformance: document.getElementById('complete-performance'),
    completeBaseScore: document.getElementById('complete-base-score'),
    completeTimeBonus: document.getElementById('complete-time-bonus'),
    completeLevelScore: document.getElementById('complete-level-score'),
    completeTotalScore: document.getElementById('complete-total-score'),
    btnNextLevel: document.getElementById('btn-next-level'),

    gameoverReason: document.getElementById('gameover-reason'),
    gameoverStage: document.getElementById('gameover-stage'),
    gameoverCols: document.getElementById('gameover-cols'),
    gameoverTotalScore: document.getElementById('gameover-total-score'),

    victoryTotalScore: document.getElementById('victory-total-score'),
    victoryTotalStars: document.getElementById('victory-total-stars'),
    victoryRank: document.getElementById('victory-rank'),
    victoryStageList: document.getElementById('victory-stage-list'),

    muteBtns: [
      document.getElementById('btn-mute-hud'),
      document.getElementById('btn-mute-menu'),
      document.getElementById('btn-mute-pause')
    ],
    volumeSliders: [
      document.getElementById('volume-slider-hud'),
      document.getElementById('volume-slider-menu'),
      document.getElementById('volume-slider-pause')
    ]
  };

  const game = {
    state: STATES.MAIN_MENU,
    currentLevelIndex: 0,
    levelConfig: null,
    progress: null,

    // Board geometry (recomputed on level load / render)
    boardRect: { x: 0, y: 0, w: 0, h: 0, cellW: 90, cellH: 80 },

    // Gameplay entities
    beads: [],
    dampeners: [],
    tiles: [], // 2D [row][col]
    mallet: {
      col: 0,
      row: 0,
      visCol: 0,
      visRow: 0,
      strikeAnim: 0,
      lastSafeCol: 0,
      lastSafeRow: 0
    },
    heldBeadId: null,
    heldBeadOrigin: null,
    isPointerDragging: false,
    pointerId: null,

    // Progression & stats in current attempt
    timeRemaining: 0,
    elapsedTime: 0,
    moves: 0,
    mistakes: 0,
    attemptScore: 0,
    awardedCols: new Set(),
    invulnTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    tempoMultiplier: 1.0,
    ambientTime: 0,
    lastWarningSecond: -1,

    // Effects & Finale
    particles: [],
    ripples: [],
    floatingTexts: [],
    finaleAnim: {
      active: false,
      timer: 0,
      duration: 2.3,
      lastSweepCol: -1
    },

    // Menu keyboard navigation index
    menuFocusIdx: 0,
    levelSelectFocusIdx: 0,
    lastFrameTime: 0
  };

  /* --------------------------------------------------------------------------
     1. LEVEL PROGRESSION & SAVE DATA (localStorage)
     -------------------------------------------------------------------------- */
  function createDefaultProgress() {
    return {
      unlockedLevel: 1, // 1..6
      totalScore: 0,
      levelBestScores: [0, 0, 0, 0, 0, 0],
      levelStars: [0, 0, 0, 0, 0, 0],
      levelBestMoves: [0, 0, 0, 0, 0, 0],
      levelBestTimes: [0, 0, 0, 0, 0, 0]
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultProgress();
      const parsed = JSON.parse(raw);
      const base = createDefaultProgress();
      return {
        unlockedLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1)),
        totalScore: Number(parsed.totalScore) || 0,
        levelBestScores: Array.isArray(parsed.levelBestScores) && parsed.levelBestScores.length === 6
          ? parsed.levelBestScores.map((n) => Number(n) || 0)
          : base.levelBestScores,
        levelStars: Array.isArray(parsed.levelStars) && parsed.levelStars.length === 6
          ? parsed.levelStars.map((n) => Math.max(0, Math.min(3, Number(n) || 0)))
          : base.levelStars,
        levelBestMoves: Array.isArray(parsed.levelBestMoves) && parsed.levelBestMoves.length === 6
          ? parsed.levelBestMoves.map((n) => Number(n) || 0)
          : base.levelBestMoves,
        levelBestTimes: Array.isArray(parsed.levelBestTimes) && parsed.levelBestTimes.length === 6
          ? parsed.levelBestTimes.map((n) => Number(n) || 0)
          : base.levelBestTimes
      };
    } catch (_) {
      return createDefaultProgress();
    }
  }

  function saveProgress() {
    try {
      // Recompute totalScore cleanly from best level scores so replays upgrade score cleanly
      game.progress.totalScore = game.progress.levelBestScores.reduce((acc, s) => acc + s, 0);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(game.progress));
    } catch (_) {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }

  function unlockNextLevel(completedLevelNumber) {
    if (completedLevelNumber >= game.progress.unlockedLevel && completedLevelNumber < LEVELS.length) {
      game.progress.unlockedLevel = completedLevelNumber + 1;
    }
    saveProgress();
  }

  function resetSavedProgress() {
    game.progress = createDefaultProgress();
    saveProgress();
    refreshMenuUI();
    renderLevelSelectCards();
  }

  /* --------------------------------------------------------------------------
     2. LEVEL CONFIGURATION & BOARD INITIALIZATION
     -------------------------------------------------------------------------- */
  function loadLevelConfig(levelIndex) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    game.currentLevelIndex = idx;
    const cfg = LEVELS[idx];
    game.levelConfig = cfg;

    // Build tile matrix
    game.tiles = [];
    for (let r = 0; r < cfg.rows; r++) {
      const rowArr = [];
      for (let c = 0; c < cfg.cols; c++) {
        rowArr.push({
          col: c,
          row: r,
          unstable: false,
          state: 'solid', // 'solid' | 'crumbling' | 'crumbled'
          crumbleTimer: 2.0,
          warnedHalfway: false
        });
      }
      game.tiles.push(rowArr);
    }

    for (const ut of cfg.unstableTiles) {
      if (game.tiles[ut.row] && game.tiles[ut.row][ut.col]) {
        game.tiles[ut.row][ut.col].unstable = true;
      }
    }

    // Build beads
    game.beads = cfg.beads.map((b, i) => ({
      id: i + 1,
      col: b.col,
      row: b.row,
      visCol: b.col,
      visRow: b.row,
      value: b.value,
      pulse: 0
    }));

    // Build dampeners
    game.dampeners = cfg.dampeners.map((d, i) => ({
      id: i + 1,
      axis: d.axis,
      lane: d.lane,
      min: d.min,
      max: d.max,
      pos: d.pos,
      dir: d.dir,
      baseSpeed: d.speed
    }));

    // Reset mallet
    game.mallet = {
      col: cfg.malletStart.col,
      row: cfg.malletStart.row,
      visCol: cfg.malletStart.col,
      visRow: cfg.malletStart.row,
      strikeAnim: 0,
      lastSafeCol: cfg.malletStart.col,
      lastSafeRow: cfg.malletStart.row
    };

    game.heldBeadId = null;
    game.heldBeadOrigin = null;
    game.isPointerDragging = false;
    game.moveHistory = [];
    game.timeRemaining = cfg.timeLimit;
    game.elapsedTime = 0;
    game.moves = 0;
    game.mistakes = 0;
    game.attemptScore = 0;
    game.awardedCols = new Set();
    game.invulnTimer = 0;
    game.shakeTimer = 0;
    game.shakeIntensity = 0;
    game.tempoMultiplier = 1.0;
    game.lastWarningSecond = -1;
    game.stageBannerTimer = 2.2;
    game.particles = [];
    game.ripples = [];
    game.floatingTexts = [];
    game.finaleAnim = {
      active: false,
      timer: 0,
      duration: 2.3,
      lastSweepCol: -1
    };

    computeBoardGeometry();
    updateGameplayHUD();
    renderColumnLedgerChips();
  }

  function computeBoardGeometry() {
    const cfg = game.levelConfig;
    if (!cfg) return;
    const W = canvas.width;
    const H = canvas.height;
    const padTop = 128;
    const padBottom = 104;
    const padSide = 96;
    const maxW = W - padSide * 2;
    const maxH = H - padTop - padBottom;

    const cellW = Math.min(118, Math.floor(maxW / cfg.cols));
    const cellH = Math.min(88, Math.floor(maxH / cfg.rows));
    const totalW = cellW * cfg.cols;
    const totalH = cellH * cfg.rows;

    game.boardRect = {
      x: Math.floor((W - totalW) / 2),
      y: Math.floor(padTop + (maxH - totalH) / 2),
      w: totalW,
      h: totalH,
      cellW,
      cellH
    };
  }

  /* --------------------------------------------------------------------------
     3. ABACUS CALCULATIONS
     -------------------------------------------------------------------------- */
  function calculateColumnSums() {
    const cfg = game.levelConfig;
    const sums = new Array(cfg.cols).fill(0);
    for (const bead of game.beads) {
      if (bead.row >= cfg.activeStartRow && bead.col >= 0 && bead.col < cfg.cols) {
        sums[bead.col] += bead.value;
      }
    }
    return sums;
  }

  function isBoardBalanced() {
    const cfg = game.levelConfig;
    const sums = calculateColumnSums();
    for (let c = 0; c < cfg.cols; c++) {
      if (sums[c] !== cfg.targets[c]) return false;
    }
    return true;
  }

  function countBalancedColumns() {
    const cfg = game.levelConfig;
    const sums = calculateColumnSums();
    let count = 0;
    for (let c = 0; c < cfg.cols; c++) {
      if (sums[c] === cfg.targets[c]) count += 1;
    }
    return count;
  }

  function getBeadAt(col, row, excludeBeadId = null) {
    return game.beads.find((b) => b.col === col && b.row === row && b.id !== excludeBeadId) || null;
  }

  function getHeldBead() {
    if (game.heldBeadId === null) return null;
    return game.beads.find((b) => b.id === game.heldBeadId) || null;
  }

  /* --------------------------------------------------------------------------
     4. COLLISION DETECTION & TILE INTERACTION
     -------------------------------------------------------------------------- */
  function isDampenerBlockingCell(col, row) {
    for (const d of game.dampeners) {
      if (d.axis === 'h' && d.lane === row) {
        if (Math.abs(d.pos - col) < 0.48) return true;
      } else if (d.axis === 'v' && d.lane === col) {
        if (Math.abs(d.pos - row) < 0.48) return true;
      }
    }
    return false;
  }

  function isTileCrumbled(col, row) {
    const tile = game.tiles[row] && game.tiles[row][col];
    return !tile || tile.state === 'crumbled';
  }

  function triggerTileStep(col, row) {
    const tile = game.tiles[row] && game.tiles[row][col];
    if (!tile) return;
    if (tile.state === 'solid') {
      game.mallet.lastSafeCol = col;
      game.mallet.lastSafeRow = row;
    }
    if (tile.unstable && tile.state === 'solid') {
      tile.state = 'crumbling';
      tile.crumbleTimer = 2.0; // Exact 2.0-second crumble countdown
      tile.warnedHalfway = false;
      spawnFloatingText(col, row, '2.0s!', '#ff9f43');
      AudioEngine.playWarningTick();
    }
  }

  function findNearestSafeEmptyCell(prefCol, prefRow, forBead = false) {
    const cfg = game.levelConfig;
    let best = null;
    let bestDist = Infinity;
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        if (isTileCrumbled(c, r)) continue;
        if (isDampenerBlockingCell(c, r)) continue;
        if (forBead && getBeadAt(c, r, game.heldBeadId)) continue;
        const dist = Math.abs(c - prefCol) + Math.abs(r - prefRow);
        if (dist < bestDist) {
          bestDist = dist;
          best = { col: c, row: r };
        }
      }
    }
    return best || { col: cfg.malletStart.col, row: cfg.malletStart.row };
  }

  function handleHazardHit(reasonText, col, row) {
    if (game.invulnTimer > 0 || game.finaleAnim.active) return;
    game.invulnTimer = 0.85;
    game.shakeTimer = 0.35;
    game.shakeIntensity = 9;
    game.mistakes += 1;
    game.attemptScore = Math.max(0, game.attemptScore - 75);

    AudioEngine.playIncorrectMove();
    spawnBurst(col, row, '#ff6b6b', 18);
    spawnFloatingText(col, row, reasonText, '#ff6b6b');

    // Return held bead cleanly to its origin if valid
    const held = getHeldBead();
    if (held) {
      const origin = game.heldBeadOrigin;
      if (
        origin &&
        !isTileCrumbled(origin.col, origin.row) &&
        !getBeadAt(origin.col, origin.row, held.id) &&
        !isDampenerBlockingCell(origin.col, origin.row)
      ) {
        held.col = origin.col;
        held.row = origin.row;
      } else {
        const safeSlot = findNearestSafeEmptyCell(held.col, held.row, true);
        held.col = safeSlot.col;
        held.row = safeSlot.row;
      }
      game.heldBeadId = null;
      game.heldBeadOrigin = null;
    }

    // Relocate mallet if standing on crumbled or blocked cell
    if (isTileCrumbled(game.mallet.col, game.mallet.row) || isDampenerBlockingCell(game.mallet.col, game.mallet.row)) {
      if (!isTileCrumbled(game.mallet.lastSafeCol, game.mallet.lastSafeRow) &&
          !isDampenerBlockingCell(game.mallet.lastSafeCol, game.mallet.lastSafeRow)) {
        game.mallet.col = game.mallet.lastSafeCol;
        game.mallet.row = game.mallet.lastSafeRow;
      } else {
        const safe = findNearestSafeEmptyCell(game.mallet.col, game.mallet.row, false);
        game.mallet.col = safe.col;
        game.mallet.row = safe.row;
      }
    }

    updateGameplayHUD();
    renderColumnLedgerChips();

    if (game.levelConfig.maxMistakes > 0 && game.mistakes >= game.levelConfig.maxMistakes) {
      triggerGameOver(`Mistake limit reached (${game.mistakes} / ${game.levelConfig.maxMistakes}).`);
    }
  }

  function checkCollisions() {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return;

    // Check dampener overlap with mallet
    if (isDampenerBlockingCell(game.mallet.col, game.mallet.row)) {
      handleHazardHit('DAMPENED! -75', game.mallet.col, game.mallet.row);
      return;
    }

    // Check dampener overlap with held bead
    const held = getHeldBead();
    if (held && isDampenerBlockingCell(held.col, held.row)) {
      handleHazardHit('BLOCKED! -75', held.col, held.row);
    }
  }

  /* --------------------------------------------------------------------------
     5. OBSTACLE MOVEMENT & UNSTABLE FLOOR TILES
     -------------------------------------------------------------------------- */
  function updateObstacles(dt) {
    const cfg = game.levelConfig;

    // Level 6 dynamic tempo acceleration
    if (cfg.speedScaling) {
      const timeFactor = Math.min(0.65, game.elapsedTime / 140);
      const balancedFactor = countBalancedColumns() * 0.04;
      game.tempoMultiplier = Number((1.0 + timeFactor + balancedFactor).toFixed(2));
    } else {
      game.tempoMultiplier = 1.0;
    }

    for (const d of game.dampeners) {
      d.pos += d.dir * d.baseSpeed * game.tempoMultiplier * dt;
      if (d.pos >= d.max) {
        d.pos = d.max;
        d.dir = -1;
      } else if (d.pos <= d.min) {
        d.pos = d.min;
        d.dir = 1;
      }
    }
  }

  function updateUnstableTiles(dt) {
    const cfg = game.levelConfig;
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const tile = game.tiles[r][c];
        if (tile.state !== 'crumbling') continue;

        tile.crumbleTimer -= dt;
        if (!tile.warnedHalfway && tile.crumbleTimer <= 0.8) {
          tile.warnedHalfway = true;
          AudioEngine.playWarningTick();
        }

        if (tile.crumbleTimer <= 0) {
          tile.crumbleTimer = 0;
          tile.state = 'crumbled';
          AudioEngine.playCrumble();
          spawnBurst(c, r, '#c97b42', 14);

          // If mallet is currently standing on this newly crumbled tile
          if (game.mallet.col === c && game.mallet.row === r) {
            handleHazardHit('CRUMBLED! -75', c, r);
          } else {
            // If a resting bead sits on a crumbled tile, push it gently to nearest solid empty slot
            const strandedBead = getBeadAt(c, r);
            if (strandedBead) {
              const safe = findNearestSafeEmptyCell(c, r, true);
              strandedBead.col = safe.col;
              strandedBead.row = safe.row;
              renderColumnLedgerChips();
            }
          }
        }
      }
    }
  }

  /* --------------------------------------------------------------------------
     6. TIMER MANAGEMENT
     -------------------------------------------------------------------------- */
  function updateTimer(dt) {
    const cfg = game.levelConfig;
    game.elapsedTime += dt;

    if (cfg.timeLimit <= 0) return; // Unlimited time (Level 1)

    game.timeRemaining -= dt;
    if (game.timeRemaining <= 10 && game.timeRemaining > 0) {
      const sec = Math.ceil(game.timeRemaining);
      if (sec !== game.lastWarningSecond) {
        game.lastWarningSecond = sec;
        AudioEngine.playWarningTick();
      }
    }

    if (game.timeRemaining <= 0) {
      game.timeRemaining = 0;
      updateGameplayHUD();
      triggerGameOver('Time expired before every column could balance.');
    }
  }

  /* --------------------------------------------------------------------------
     7. SCORE CALCULATION & WIN EVALUATION
     -------------------------------------------------------------------------- */
  function awardColumnBonuses() {
    const cfg = game.levelConfig;
    const sums = calculateColumnSums();
    let newlyBalanced = false;

    for (let c = 0; c < cfg.cols; c++) {
      if (sums[c] === cfg.targets[c] && !game.awardedCols.has(c)) {
        game.awardedCols.add(c);
        game.attemptScore += 150;
        newlyBalanced = true;
        AudioEngine.playColumnBalanced(c);
        spawnBurst(c, cfg.activeStartRow, '#3dd6a3', 16);
        spawnFloatingText(c, cfg.activeStartRow - 0.3, '+150 BALANCED!', '#3dd6a3');
      }
    }

    if (newlyBalanced) {
      updateGameplayHUD();
    }
  }

  function calculateLevelCompletionScore() {
    const cfg = game.levelConfig;
    const baseClear = 400 + cfg.id * 120;
    const timeBonus = cfg.timeLimit > 0 ? Math.round(game.timeRemaining * 8) : Math.max(80, 260 - game.moves * 6);
    const mistakePenalty = game.mistakes * 80;
    const accuracyBonus = game.mistakes === 0 ? 150 : 0;

    const stageBonus = Math.max(100, baseClear + timeBonus + accuracyBonus - mistakePenalty);
    const totalLevelScore = game.attemptScore + stageBonus;

    // Star rating (1 to 3 stars)
    let stars = 1;
    const timeRatio = cfg.timeLimit > 0 ? game.timeRemaining / cfg.timeLimit : 1;
    if (game.mistakes === 0 && timeRatio >= 0.35) {
      stars = 3;
    } else if (game.mistakes <= 1 && timeRatio >= 0.15) {
      stars = 2;
    }
    // In Level 1, 3 stars if solved cleanly under 25 moves
    if (cfg.id === 1) {
      stars = game.moves <= 18 ? 3 : game.moves <= 30 ? 2 : 1;
    }

    return {
      baseAndMoves: game.attemptScore + baseClear,
      timeAndAccuracyBonus: Math.max(0, timeBonus + accuracyBonus - mistakePenalty),
      levelScore: totalLevelScore,
      stars
    };
  }

  function checkVictoryCondition() {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return;
    if (!isBoardBalanced()) return;

    // Release any held bead cleanly
    game.heldBeadId = null;
    game.heldBeadOrigin = null;
    game.isPointerDragging = false;

    if (game.currentLevelIndex === LEVELS.length - 1) {
      // Level 6 triggers Grand Finale resonance sweep before Final Victory screen!
      game.finaleAnim.active = true;
      game.finaleAnim.timer = 0;
      game.finaleAnim.lastSweepCol = -1;
      AudioEngine.playFinalVictory();
    } else {
      completeCurrentLevel();
    }
  }

  function completeCurrentLevel() {
    const idx = game.currentLevelIndex;
    const cfg = game.levelConfig;
    const result = calculateLevelCompletionScore();

    if (result.levelScore > game.progress.levelBestScores[idx]) {
      game.progress.levelBestScores[idx] = result.levelScore;
    }
    if (result.stars > game.progress.levelStars[idx]) {
      game.progress.levelStars[idx] = result.stars;
    }
    if (game.moves > 0 && (game.progress.levelBestMoves[idx] === 0 || game.moves < game.progress.levelBestMoves[idx])) {
      game.progress.levelBestMoves[idx] = game.moves;
    }
    const clearTime = Math.max(1, Math.round(game.elapsedTime));
    if (game.progress.levelBestTimes[idx] === 0 || clearTime < game.progress.levelBestTimes[idx]) {
      game.progress.levelBestTimes[idx] = clearTime;
    }
    unlockNextLevel(cfg.id);

    if (idx === LEVELS.length - 1) {
      showFinalVictoryScreen();
    } else {
      AudioEngine.playLevelComplete();
      dom.completeLevelName.textContent = `Level ${cfg.id} — ${cfg.name}`;
      dom.completeStars.innerHTML = renderStarsHTML(result.stars);
      if (dom.completePerformance) {
        dom.completePerformance.textContent = `${game.moves} moves • ${clearTime}s • ${game.mistakes} mistakes`;
      }
      dom.completeBaseScore.textContent = `+${result.baseAndMoves.toLocaleString()}`;
      dom.completeTimeBonus.textContent = `+${result.timeAndAccuracyBonus.toLocaleString()}`;
      dom.completeLevelScore.textContent = result.levelScore.toLocaleString();
      dom.completeTotalScore.textContent = game.progress.totalScore.toLocaleString();
      setGameState(STATES.LEVEL_COMPLETE);
    }
  }

  function triggerGameOver(reason) {
    AudioEngine.playIncorrectMove();
    const cfg = game.levelConfig;
    dom.gameoverReason.textContent = reason;
    dom.gameoverStage.textContent = `Level ${cfg.id} — ${cfg.name}`;
    dom.gameoverCols.textContent = `${countBalancedColumns()} / ${cfg.cols}`;
    dom.gameoverTotalScore.textContent = game.progress.totalScore.toLocaleString();
    setGameState(STATES.GAME_OVER);
  }

  /* --------------------------------------------------------------------------
     8. PLAYER INPUT (KEYBOARD + MOUSE DRAG + MENUS)
     -------------------------------------------------------------------------- */
  function stepPlayer(dCol, dRow) {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return false;
    const cfg = game.levelConfig;
    const nextCol = game.mallet.col + dCol;
    const nextRow = game.mallet.row + dRow;

    if (nextCol < 0 || nextCol >= cfg.cols || nextRow < 0 || nextRow >= cfg.rows) {
      return false;
    }

    // Cannot enter a crumbled tile
    if (isTileCrumbled(nextCol, nextRow)) {
      AudioEngine.playIncorrectMove();
      spawnFloatingText(nextCol, nextRow, 'CRUMBLED!', '#ff6b6b');
      return false;
    }

    const held = getHeldBead();
    if (held) {
      // Moving with a bead: cannot collide with another bead or active dampener
      if (getBeadAt(nextCol, nextRow, held.id)) {
        AudioEngine.playIncorrectMove();
        return false;
      }
      if (isDampenerBlockingCell(nextCol, nextRow)) {
        handleHazardHit('DAMPENED! -75', nextCol, nextRow);
        return false;
      }

      const prevMalletCol = game.mallet.col;
      const prevMalletRow = game.mallet.row;
      const fromCol = held.col;
      const fromRow = held.row;

      game.mallet.col = nextCol;
      game.mallet.row = nextRow;
      held.col = nextCol;
      held.row = nextRow;
      held.pulse = 1;
      game.mallet.strikeAnim = 0.55;
      game.moves += 1;
      game.attemptScore += 10;
      game.moveHistory.push({
        beadId: held.id,
        fromCol,
        fromRow,
        toCol: nextCol,
        toRow: nextRow,
        prevMalletCol,
        prevMalletRow
      });

      triggerTileStep(nextCol, nextRow);
      spawnRipple(nextCol, nextRow, (BEAD_PALETTE[held.value] && BEAD_PALETTE[held.value].fill) || '#ffd166');
      AudioEngine.playBeadSlide(held.value, nextCol);
      awardColumnBonuses();
      updateGameplayHUD();
      renderColumnLedgerChips();
      checkVictoryCondition();
      return true;
    } else {
      // Moving empty mallet
      if (isDampenerBlockingCell(nextCol, nextRow)) {
        handleHazardHit('DAMPENED! -75', nextCol, nextRow);
        return false;
      }
      game.mallet.col = nextCol;
      game.mallet.row = nextRow;
      triggerTileStep(nextCol, nextRow);
      return true;
    }
  }

  function undoLastMove() {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return false;
    if (!game.moveHistory || game.moveHistory.length === 0) {
      AudioEngine.playIncorrectMove();
      return false;
    }

    const last = game.moveHistory[game.moveHistory.length - 1];
    const bead = game.beads.find((b) => b.id === last.beadId);
    if (!bead || isTileCrumbled(last.fromCol, last.fromRow) ||
        getBeadAt(last.fromCol, last.fromRow, bead.id) ||
        isDampenerBlockingCell(last.fromCol, last.fromRow)) {
      AudioEngine.playIncorrectMove();
      spawnFloatingText(game.mallet.col, game.mallet.row, 'CANNOT UNDO', '#ff6b6b');
      return false;
    }

    game.moveHistory.pop();
    bead.col = last.fromCol;
    bead.row = last.fromRow;
    bead.pulse = 1;
    game.mallet.col = last.prevMalletCol;
    game.mallet.row = last.prevMalletRow;
    game.heldBeadId = null;
    game.heldBeadOrigin = null;
    game.attemptScore = Math.max(0, game.attemptScore - 10);
    AudioEngine.playBeadSlide(bead.value, bead.col);
    updateGameplayHUD();
    renderColumnLedgerChips();
    return true;
  }

  function toggleGrabBead() {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return;
    AudioEngine.init();
    const held = getHeldBead();

    if (held) {
      // Drop bead cleanly
      game.heldBeadId = null;
      game.heldBeadOrigin = null;
      game.mallet.strikeAnim = 1.0;
      spawnRipple(held.col, held.row, '#ffd166');
      AudioEngine.playBeadSlide(held.value, held.col);
      awardColumnBonuses();
      renderColumnLedgerChips();
      checkVictoryCondition();
    } else {
      const targetBead = getBeadAt(game.mallet.col, game.mallet.row);
      if (targetBead) {
        game.heldBeadId = targetBead.id;
        game.heldBeadOrigin = { col: targetBead.col, row: targetBead.row };
        game.mallet.strikeAnim = 1.0;
        targetBead.pulse = 1;
        spawnRipple(targetBead.col, targetBead.row, '#ffd166');
        AudioEngine.playBeadPickup(targetBead.value);
      } else {
        AudioEngine.playIncorrectMove();
      }
    }
  }

  function canvasEventToGridCell(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;

    const b = game.boardRect;
    const col = Math.floor((cx - b.x) / b.cellW);
    const row = Math.floor((cy - b.y) / b.cellH);

    const cfg = game.levelConfig;
    if (!cfg || col < 0 || col >= cfg.cols || row < 0 || row >= cfg.rows) {
      return null;
    }
    return { col, row };
  }

  function moveTowardsCell(targetCol, targetRow) {
    let safety = 12;
    while ((game.mallet.col !== targetCol || game.mallet.row !== targetRow) && safety-- > 0) {
      const dc = targetCol - game.mallet.col;
      const dr = targetRow - game.mallet.row;
      let moved = false;

      if (Math.abs(dc) >= Math.abs(dr) && dc !== 0) {
        moved = stepPlayer(Math.sign(dc), 0);
        if (!moved && dr !== 0) moved = stepPlayer(0, Math.sign(dr));
      } else if (dr !== 0) {
        moved = stepPlayer(0, Math.sign(dr));
        if (!moved && dc !== 0) moved = stepPlayer(Math.sign(dc), 0);
      }

      if (!moved || game.state !== STATES.PLAYING) break;
    }
  }

  function handleMouseDown(e) {
    if (game.state !== STATES.PLAYING || game.finaleAnim.active) return;
    AudioEngine.init();
    const cell = canvasEventToGridCell(e.clientX, e.clientY);
    if (!cell) return;

    const clickedBead = getBeadAt(cell.col, cell.row);
    const currentlyHeld = getHeldBead();

    if (currentlyHeld && currentlyHeld.id !== (clickedBead && clickedBead.id)) {
      // Slide held bead toward clicked empty tile
      if (!clickedBead) {
        moveTowardsCell(cell.col, cell.row);
        game.isPointerDragging = true;
        canvas.classList.add('dragging');
      }
      return;
    }

    if (clickedBead) {
      if (isTileCrumbled(cell.col, cell.row)) return;
      game.mallet.col = cell.col;
      game.mallet.row = cell.row;
      triggerTileStep(cell.col, cell.row);
      game.heldBeadId = clickedBead.id;
      game.heldBeadOrigin = { col: clickedBead.col, row: clickedBead.row };
      game.mallet.strikeAnim = 1.0;
      clickedBead.pulse = 1;
      game.isPointerDragging = true;
      canvas.classList.add('dragging');
      AudioEngine.playBeadPickup(clickedBead.value);
    } else {
      // Move mallet to clicked tile
      moveTowardsCell(cell.col, cell.row);
    }
  }

  function handleMouseMove(e) {
    if (!game.isPointerDragging || game.state !== STATES.PLAYING || game.finaleAnim.active) return;
    const cell = canvasEventToGridCell(e.clientX, e.clientY);
    if (!cell) return;
    if (cell.col !== game.mallet.col || cell.row !== game.mallet.row) {
      moveTowardsCell(cell.col, cell.row);
    }
  }

  function handleMouseUp() {
    if (!game.isPointerDragging) return;
    game.isPointerDragging = false;
    canvas.classList.remove('dragging');
    const held = getHeldBead();
    if (held && game.state === STATES.PLAYING) {
      game.heldBeadId = null;
      game.heldBeadOrigin = null;
      game.mallet.strikeAnim = 0.85;
      AudioEngine.playBeadSlide(held.value, held.col);
      awardColumnBonuses();
      renderColumnLedgerChips();
      checkVictoryCondition();
    }
  }

  function handleMenuNavigation(e) {
    if (game.state === STATES.MAIN_MENU) {
      const items = Array.from(document.querySelectorAll('#screen-main-menu .menu-focusable'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        game.menuFocusIdx = (game.menuFocusIdx + 1) % items.length;
        updateFocusHighlights(items, game.menuFocusIdx);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        game.menuFocusIdx = (game.menuFocusIdx - 1 + items.length) % items.length;
        updateFocusHighlights(items, game.menuFocusIdx);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        AudioEngine.init();
        items[game.menuFocusIdx].click();
      }
      return true;
    }

    if (game.state === STATES.LEVEL_SELECT) {
      const unlockedCards = Array.from(document.querySelectorAll('#level-grid .level-card:not(.locked)'));
      if (e.key === 'Escape') {
        e.preventDefault();
        setGameState(STATES.MAIN_MENU);
        return true;
      }
      if (!unlockedCards.length) return false;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        game.levelSelectFocusIdx = (game.levelSelectFocusIdx + 1) % unlockedCards.length;
        updateFocusHighlights(unlockedCards, game.levelSelectFocusIdx);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        game.levelSelectFocusIdx = (game.levelSelectFocusIdx - 1 + unlockedCards.length) % unlockedCards.length;
        updateFocusHighlights(unlockedCards, game.levelSelectFocusIdx);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        AudioEngine.init();
        unlockedCards[game.levelSelectFocusIdx].click();
      }
      return true;
    }

    return false;
  }

  function updateFocusHighlights(elements, activeIdx) {
    elements.forEach((el, idx) => {
      el.classList.toggle('kbd-focus', idx === activeIdx);
    });
  }

  function handleKeyDown(e) {
    const rulesModal = document.getElementById('modal-rules');
    const resetModal = document.getElementById('modal-reset-confirm');
    const rulesOpen = !!(rulesModal && rulesModal.classList.contains('active'));
    const resetOpen = !!(resetModal && resetModal.classList.contains('active'));

    if (resetOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeResetConfirmModal();
      }
      return;
    }

    // Allow menu navigation in menu states when no modal is open
    if (!rulesOpen && (game.state === STATES.MAIN_MENU || game.state === STATES.LEVEL_SELECT)) {
      if (handleMenuNavigation(e)) return;
    }

    if (e.key === 'h' || e.key === 'H') {
      const rulesModal = document.getElementById('modal-rules');
      if (rulesModal && rulesModal.classList.contains('active')) {
        e.preventDefault();
        closeRulesModal();
      } else if (game.state === STATES.PLAYING || game.state === STATES.MAIN_MENU) {
        e.preventDefault();
        openRulesModal();
      }
      return;
    }

    // Global shortcuts across active states
    if (e.key === 'Escape') {
      e.preventDefault();
      const rulesModal = document.getElementById('modal-rules');
      if (rulesModal && rulesModal.classList.contains('active')) {
        closeRulesModal();
        return;
      }
      if (game.state === STATES.PLAYING && !game.finaleAnim.active) {
        setGameState(STATES.PAUSED);
      } else if (game.state === STATES.PAUSED) {
        setGameState(STATES.PLAYING);
      }
      return;
    }

    if (e.key === 'z' || e.key === 'Z') {
      if (game.state === STATES.PLAYING && !game.finaleAnim.active) {
        e.preventDefault();
        undoLastMove();
      }
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      if (
        game.state === STATES.PLAYING ||
        game.state === STATES.PAUSED ||
        game.state === STATES.GAME_OVER ||
        game.state === STATES.LEVEL_COMPLETE
      ) {
        e.preventDefault();
        startLevel(game.currentLevelIndex);
      }
      return;
    }

    if (game.state === STATES.PAUSED && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      setGameState(STATES.PLAYING);
      return;
    }

    if (game.state === STATES.GAME_OVER && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      startLevel(game.currentLevelIndex);
      return;
    }

    if (game.state === STATES.LEVEL_COMPLETE && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      startLevel(game.currentLevelIndex + 1);
      return;
    }

    if (game.state !== STATES.PLAYING) return;

    AudioEngine.init();
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        stepPlayer(-1, 0);
        break;
      case 'ArrowRight':
        e.preventDefault();
        stepPlayer(1, 0);
        break;
      case 'ArrowUp':
        e.preventDefault();
        stepPlayer(0, -1);
        break;
      case 'ArrowDown':
        e.preventDefault();
        stepPlayer(0, 1);
        break;
      case ' ':
        e.preventDefault();
        toggleGrabBead();
        break;
    }
  }

  /* --------------------------------------------------------------------------
     9. GAME-STATE MANAGEMENT & UI SYNCHRONIZATION
     -------------------------------------------------------------------------- */
  function setGameState(newState) {
    game.state = newState;

    // Toggle screen overlays
    Object.entries(dom.screens).forEach(([stateKey, el]) => {
      el.classList.toggle('active', stateKey === newState);
    });

    const inBoardView =
      newState === STATES.PLAYING ||
      newState === STATES.PAUSED ||
      newState === STATES.LEVEL_COMPLETE ||
      newState === STATES.GAME_OVER;

    dom.topHud.classList.toggle('hidden', !inBoardView);
    dom.bottomBar.classList.toggle('hidden', !inBoardView);
    dom.ledgerBar.classList.toggle('hidden', !inBoardView);

    if (newState === STATES.MAIN_MENU) {
      AudioEngine.stopMusic();
      refreshMenuUI();
    } else if (newState === STATES.LEVEL_SELECT) {
      AudioEngine.stopMusic();
      renderLevelSelectCards();
    } else if (newState === STATES.PAUSED) {
      const cfg = game.levelConfig;
      dom.pauseLevelInfo.textContent = `Level ${cfg.id} — ${cfg.name}`;
    } else if (newState === STATES.PLAYING) {
      game.lastFrameTime = 0;
      if (!AudioEngine.musicTimer) {
        AudioEngine.startMusic(game.currentLevelIndex);
      }
    }
    if (dom.ariaAnnouncer) {
      const cfg = game.levelConfig;
      if (newState === STATES.PLAYING && cfg) {
        dom.ariaAnnouncer.textContent = `Playing Level ${cfg.id}: ${cfg.name}`;
      } else if (newState === STATES.LEVEL_COMPLETE && cfg) {
        dom.ariaAnnouncer.textContent = `Level ${cfg.id} complete!`;
      } else if (newState === STATES.GAME_OVER) {
        dom.ariaAnnouncer.textContent = 'Game over.';
      } else if (newState === STATES.FINAL_VICTORY) {
        dom.ariaAnnouncer.textContent = 'Final victory achieved across all six stages!';
      }
    }
  }

  function startLevel(levelIndex) {
    AudioEngine.init();
    loadLevelConfig(levelIndex);
    setGameState(STATES.PLAYING);
    AudioEngine.startMusic(levelIndex);
    dom.bottomHint.textContent = game.levelConfig.hint;
  }

  function refreshMenuUI() {
    const unlocked = game.progress.unlockedLevel;
    const totalStars = game.progress.levelStars.reduce((a, b) => a + b, 0);
    dom.menuUnlocked.textContent = `${unlocked} / ${LEVELS.length}`;
    dom.menuStars.textContent = `${totalStars} / ${LEVELS.length * 3}`;
    dom.menuTotalScore.textContent = game.progress.totalScore.toLocaleString();
    dom.btnPlayLabel.textContent = `Play Level ${unlocked}`;
  }

  function renderStarsHTML(count) {
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += i <= count ? '★' : '<span class="star-dim">★</span>';
    }
    return html;
  }

  function renderLevelSelectCards() {
    dom.levelGrid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= game.progress.unlockedLevel;
      const stars = game.progress.levelStars[idx];
      const best = game.progress.levelBestScores[idx];
      const bestMoves = game.progress.levelBestMoves[idx];
      const bestTime = game.progress.levelBestTimes[idx];
      const bestSummary = best > 0
        ? `${best.toLocaleString()} pts${bestMoves ? ` • ${bestMoves}m` : ''}${bestTime ? ` • ${bestTime}s` : ''}`
        : unlocked ? 'Ready' : 'Locked';

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card ${unlocked ? '' : 'locked'}`;
      card.disabled = !unlocked;

      const tagsHtml = lvl.tags.map((t) => `<span class="level-tag">${t}</span>`).join('');
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num-badge">STAGE ${lvl.id} • ${lvl.difficulty}</span>
          <span class="level-status-icon">${unlocked ? '🔓' : '🔒'}</span>
        </div>
        <div class="level-card-title">${lvl.name}</div>
        <div class="level-card-desc">${lvl.description}</div>
        <div class="level-tags">${tagsHtml}</div>
        <div class="level-card-footer">
          <span class="card-stars">${renderStarsHTML(stars)}</span>
          <span>${bestSummary}</span>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => startLevel(idx));
      }
      dom.levelGrid.appendChild(card);
    });
  }

  function showFinalVictoryScreen() {
    const totalStars = game.progress.levelStars.reduce((a, b) => a + b, 0);
    const totalScore = game.progress.totalScore;

    let rank = 'Rhythm Apprentice';
    if (totalStars >= 16) rank = 'Grand Maestro';
    else if (totalStars >= 12) rank = 'Concert Virtuoso';
    else if (totalStars >= 8) rank = 'Skilled Percussionist';

    dom.victoryTotalScore.textContent = totalScore.toLocaleString();
    dom.victoryTotalStars.textContent = `${totalStars} / ${LEVELS.length * 3} ★`;
    dom.victoryRank.textContent = rank;

    dom.victoryStageList.innerHTML = LEVELS.map((lvl, idx) => `
      <div class="victory-stage-row">
        <span><strong>L${lvl.id}:</strong> ${lvl.name}</span>
        <span>
          <span class="card-stars">${renderStarsHTML(game.progress.levelStars[idx])}</span>
          &nbsp;<strong>${game.progress.levelBestScores[idx].toLocaleString()}</strong>
        </span>
      </div>
    `).join('');

    setGameState(STATES.FINAL_VICTORY);
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function updateGameplayHUD() {
    const cfg = game.levelConfig;
    if (!cfg) return;

    dom.hudLevel.textContent = `${cfg.id} / ${LEVELS.length}`;
    dom.hudLevelName.textContent = cfg.name;
    dom.hudLevelDiff.textContent = cfg.difficulty;
    dom.hudScore.textContent = (game.progress.totalScore + game.attemptScore).toLocaleString();

    const timerStat = dom.hudTimer.parentElement;
    timerStat.classList.remove('warning', 'danger');
    if (cfg.timeLimit <= 0) {
      dom.hudTimer.textContent = '∞';
    } else {
      dom.hudTimer.textContent = formatTime(game.timeRemaining);
      if (game.timeRemaining <= 10) timerStat.classList.add('danger');
      else if (game.timeRemaining <= 25) timerStat.classList.add('warning');
    }

    if (cfg.maxMistakes > 0) {
      dom.hudMistakesBox.classList.remove('hidden');
      dom.hudMistakes.textContent = `${game.mistakes} / ${cfg.maxMistakes}`;
      dom.hudMistakesBox.classList.toggle('danger', game.mistakes >= cfg.maxMistakes - 1);
    } else {
      dom.hudMistakesBox.classList.add('hidden');
    }

    if (cfg.speedScaling) {
      dom.hudTempoBox.classList.remove('hidden');
      dom.hudTempo.textContent = `${game.tempoMultiplier.toFixed(2)}x`;
    } else {
      dom.hudTempoBox.classList.add('hidden');
    }
  }

  function renderColumnLedgerChips() {
    const cfg = game.levelConfig;
    if (!cfg) return;
    const sums = calculateColumnSums();
    dom.ledgerBar.innerHTML = sums
      .map((sum, idx) => {
        const target = cfg.targets[idx];
        const delta = target - sum;
        const cls = delta === 0 ? 'balanced' : delta < 0 ? 'over' : '';
        const statusText = delta === 0 ? '✓' : delta > 0 ? `(+${delta})` : `(${delta})`;
        return `<div class="ledger-chip ${cls}">Col ${idx + 1}: <strong>${sum} / ${target}</strong> <span>${statusText}</span></div>`;
      })
      .join('');
  }

  function syncAudioUI() {
    const icon = AudioEngine.muted || AudioEngine.volume === 0 ? '🔇' : AudioEngine.volume < 0.4 ? '🔉' : '🔊';
    dom.muteBtns.forEach((btn) => {
      if (btn) btn.textContent = icon;
    });
    dom.volumeSliders.forEach((slider) => {
      if (slider) slider.value = String(Math.round(AudioEngine.volume * 100));
    });
  }

  /* --------------------------------------------------------------------------
     10. VISUAL PARTICLES & CANVAS RENDERING
     -------------------------------------------------------------------------- */
  function spawnBurst(col, row, color, count = 12) {
    const b = game.boardRect;
    const cx = b.x + (col + 0.5) * b.cellW;
    const cy = b.y + (row + 0.5) * b.cellH;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 140;
      game.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function spawnRipple(col, row, color = '#ffd166') {
    const b = game.boardRect;
    game.ripples.push({
      x: b.x + (col + 0.5) * b.cellW,
      y: b.y + (row + 0.5) * b.cellH,
      radius: 12,
      maxRadius: Math.min(b.cellW, b.cellH) * 0.65,
      life: 0.42,
      maxLife: 0.42,
      color
    });
  }

  function spawnFloatingText(col, row, text, color) {
    const b = game.boardRect;
    game.floatingTexts.push({
      x: b.x + (col + 0.5) * b.cellW,
      y: b.y + (row + 0.2) * b.cellH,
      text,
      color,
      life: 1.05,
      maxLife: 1.05
    });
  }

  function drawRoundedRect(x, y, w, h, radius) {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function renderAmphitheaterBackdrop(cfg) {
    const W = canvas.width;
    const H = canvas.height;
    const t = cfg.theme;

    // Sky / dome gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, t.skyTop);
    sky.addColorStop(1, t.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Amphitheater stone arches in background
    ctx.fillStyle = t.archColor;
    const archCount = 7;
    const archW = W / archCount;
    for (let i = 0; i < archCount; i++) {
      const ax = i * archW + 14;
      drawRoundedRect(ax, 42, archW - 28, H - 110, 48);
      ctx.fill();
    }

    // Diagonal warm stage spotlights
    ctx.save();
    ctx.fillStyle = t.spotlight;
    for (let s = 0; s < 3; s++) {
      const sx = W * (0.22 + s * 0.28) + Math.sin(game.ambientTime * 0.6 + s) * 18;
      ctx.beginPath();
      ctx.moveTo(sx - 40, 0);
      ctx.lineTo(sx + 40, 0);
      ctx.lineTo(sx + 170, H);
      ctx.lineTo(sx - 170, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Subtle musical staff lines across mid-backdrop
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const ly = H * 0.25 + i * 16;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(W, ly);
      ctx.stroke();
    }

    // Floating ambient amphitheater motes & musical notes
    ctx.save();
    for (let m = 0; m < 12; m++) {
      const speed = 14 + (m % 4) * 5;
      const mx = ((m * 113 + game.ambientTime * speed * 0.45) % (W + 40)) - 20;
      const my = ((m * 79 - game.ambientTime * speed + H * 2) % H);
      const pulse = 0.14 + 0.12 * Math.sin(game.ambientTime * 1.8 + m);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = t.accent;
      if (m % 3 === 0) {
        ctx.font = '700 18px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(m % 6 === 0 ? '♫' : '♪', mx, my);
      } else {
        ctx.beginPath();
        ctx.arc(mx, my, 2.2 + (m % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Stage floor crescent
    const floorGrad = ctx.createLinearGradient(0, H - 90, 0, H);
    floorGrad.addColorStop(0, 'rgba(0,0,0,0)');
    floorGrad.addColorStop(1, 'rgba(10, 5, 8, 0.72)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H - 90, W, 90);

    const showBoard = game.state !== STATES.MAIN_MENU && game.state !== STATES.LEVEL_SELECT;

    // Amphitheater subtitle banner at top-left of canvas
    if (showBoard) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`AMPHITHEATER: ${t.label.toUpperCase()}`, 24, 28);

      // Level 1 quick inline callout
      if (cfg.id === 1) {
        ctx.fillStyle = 'rgba(255, 209, 102, 0.88)';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('Tip: Slide beads below the Gold Ledger Bar to add to Column Sum!', W - 24, 28);
      }
    }
  }

  function renderAbacusBoard(cfg) {
    const b = game.boardRect;
    const sums = calculateColumnSums();

    // Outer mahogany marimba frame
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 28;
    const frameGrad = ctx.createLinearGradient(b.x - 24, b.y - 68, b.x - 24, b.y + b.h + 68);
    frameGrad.addColorStop(0, '#4e2418');
    frameGrad.addColorStop(0.5, '#31150e');
    frameGrad.addColorStop(1, '#200d09');
    ctx.fillStyle = frameGrad;
    drawRoundedRect(b.x - 26, b.y - 64, b.w + 52, b.h + 128, 22);
    ctx.fill();
    ctx.restore();

    // Gold inner frame stroke
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 2;
    drawRoundedRect(b.x - 26, b.y - 64, b.w + 52, b.h + 128, 22);
    ctx.stroke();

    // Active Zone ambient glow backing (lower rows)
    const activeY = b.y + cfg.activeStartRow * b.cellH;
    const activeH = (cfg.rows - cfg.activeStartRow) * b.cellH;
    const activeGlow = ctx.createLinearGradient(0, activeY, 0, activeY + activeH);
    activeGlow.addColorStop(0, 'rgba(255, 209, 102, 0.14)');
    activeGlow.addColorStop(1, 'rgba(255, 209, 102, 0.05)');
    ctx.fillStyle = activeGlow;
    drawRoundedRect(b.x - 6, activeY, b.w + 12, activeH + 4, 12);
    ctx.fill();

    // Draw vertical abacus rods and column target/current plaques
    for (let c = 0; c < cfg.cols; c++) {
      const colCenterX = b.x + (c + 0.5) * b.cellW;
      const isBalanced = sums[c] === cfg.targets[c];
      const isOver = sums[c] > cfg.targets[c];

      // Column resonator vertical brass rod
      if (isBalanced) {
        ctx.save();
        const waveAmp = 4 + Math.sin(game.ambientTime * 5 + c) * 2;
        ctx.strokeStyle = 'rgba(61, 214, 163, 0.28)';
        ctx.lineWidth = 10 + waveAmp;
        ctx.beginPath();
        ctx.moveTo(colCenterX, b.y + 8);
        ctx.lineTo(colCenterX, b.y + b.h - 8);
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = isBalanced ? 'rgba(61, 214, 163, 0.85)' : 'rgba(212, 155, 53, 0.42)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(colCenterX, b.y + 8);
      ctx.lineTo(colCenterX, b.y + b.h - 8);
      ctx.stroke();

      // Musical pitch label above target plaque
      const pitchNotes = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5'];
      ctx.fillStyle = isBalanced ? 'rgba(61, 214, 163, 0.85)' : 'rgba(255, 209, 102, 0.55)';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`♪ ${pitchNotes[c % pitchNotes.length]}`, colCenterX, b.y - 54);

      // Target Plaque (Top)
      const plaqueW = Math.min(86, b.cellW - 10);
      ctx.fillStyle = isBalanced ? 'rgba(61, 214, 163, 0.2)' : 'rgba(18, 10, 14, 0.85)';
      ctx.strokeStyle = isBalanced ? '#3dd6a3' : '#ffd166';
      ctx.lineWidth = 2;
      drawRoundedRect(colCenterX - plaqueW / 2, b.y - 50, plaqueW, 38, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isBalanced ? '#3dd6a3' : '#ffd166';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TARGET', colCenterX, b.y - 36);
      ctx.fillStyle = '#fff5e4';
      ctx.font = '800 16px "Segoe UI", sans-serif';
      ctx.fillText(String(cfg.targets[c]), colCenterX, b.y - 18);

      // Current Sum Resonator Plaque (Bottom)
      ctx.fillStyle = isBalanced
        ? 'rgba(61, 214, 163, 0.25)'
        : isOver
          ? 'rgba(255, 107, 107, 0.2)'
          : 'rgba(18, 10, 14, 0.88)';
      ctx.strokeStyle = isBalanced ? '#3dd6a3' : isOver ? '#ff6b6b' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 2;
      drawRoundedRect(colCenterX - plaqueW / 2, b.y + b.h + 12, plaqueW, 38, 9);
      ctx.fill();
      ctx.stroke();

      // Live fill meter bar inside bottom of Current Plaque
      const fillRatio = cfg.targets[c] > 0 ? Math.min(1, Math.max(0, sums[c] / cfg.targets[c])) : 0;
      const meterW = plaqueW - 14;
      const meterX = colCenterX - meterW / 2;
      const meterY = b.y + b.h + 46;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(meterX, meterY, meterW, 3);
      ctx.fillStyle = isBalanced ? '#3dd6a3' : isOver ? '#ff6b6b' : '#ffd166';
      ctx.fillRect(meterX, meterY, meterW * fillRatio, 3);

      const delta = cfg.targets[c] - sums[c];
      const deltaLabel = isBalanced ? 'BALANCED ✓' : isOver ? `OVER +${Math.abs(delta)}` : `NEED +${delta}`;
      ctx.fillStyle = isBalanced ? '#3dd6a3' : isOver ? '#ff6b6b' : '#b8a496';
      ctx.font = '700 10px "Segoe UI", sans-serif';
      ctx.fillText(deltaLabel, colCenterX, b.y + b.h + 26);
      ctx.fillStyle = isBalanced ? '#3dd6a3' : isOver ? '#ff8a8a' : '#fff5e4';
      ctx.font = '800 16px "Segoe UI", sans-serif';
      ctx.fillText(String(sums[c]), colCenterX, b.y + b.h + 44);
    }

    // Horizontal cross-rails along every row
    for (let r = 0; r < cfg.rows; r++) {
      const rowCenterY = b.y + (r + 0.5) * b.cellH;
      ctx.strokeStyle = 'rgba(255, 232, 180, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.x + 12, rowCenterY);
      ctx.lineTo(b.x + b.w - 12, rowCenterY);
      ctx.stroke();
    }

    // Render Grid Tiles (Solid, Unstable, Crumbling, Crumbled)
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        const tile = game.tiles[r][c];
        const tx = b.x + c * b.cellW + 6;
        const ty = b.y + r * b.cellH + 6;
        const tw = b.cellW - 12;
        const th = b.cellH - 12;

        if (tile.state === 'crumbled') {
          // Dark shattered chasm
          ctx.fillStyle = 'rgba(8, 4, 7, 0.92)';
          drawRoundedRect(tx, ty, tw, th, 11);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 107, 107, 0.25)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
          continue;
        }

        const isActiveRow = r >= cfg.activeStartRow;
        let shakeX = 0;
        let shakeY = 0;
        if (tile.state === 'crumbling') {
          const urgency = 1 - tile.crumbleTimer / 2.0;
          shakeX = (Math.random() - 0.5) * (2 + urgency * 5);
          shakeY = (Math.random() - 0.5) * (2 + urgency * 5);
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);
        if (tile.unstable) {
          ctx.fillStyle = tile.state === 'crumbling'
            ? 'rgba(235, 107, 64, 0.34)'
            : 'rgba(244, 162, 97, 0.2)';
          ctx.strokeStyle = tile.state === 'crumbling' ? '#ff6b6b' : '#f4a261';
        } else {
          ctx.fillStyle = isActiveRow
            ? 'rgba(255, 209, 102, 0.11)'
            : 'rgba(255, 255, 255, 0.04)';
          ctx.strokeStyle = isActiveRow
            ? 'rgba(255, 209, 102, 0.28)'
            : 'rgba(255, 255, 255, 0.1)';
        }
        ctx.lineWidth = 1.6;
        drawRoundedRect(tx, ty, tw, th, 11);
        ctx.fill();
        ctx.stroke();

        // Draw fracture cracks & timer ring on unstable tiles
        if (tile.unstable) {
          ctx.strokeStyle = tile.state === 'crumbling' ? 'rgba(255, 220, 190, 0.7)' : 'rgba(244, 162, 97, 0.45)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(tx + 10, ty + 10);
          ctx.lineTo(tx + tw * 0.45, ty + th * 0.5);
          ctx.lineTo(tx + tw - 12, ty + th - 14);
          ctx.moveTo(tx + tw * 0.65, ty + 12);
          ctx.lineTo(tx + tw * 0.45, ty + th * 0.5);
          ctx.stroke();

          if (tile.state === 'crumbling') {
            const pct = Math.max(0, tile.crumbleTimer / 2.0);
            const cx = tx + tw / 2;
            const cy = ty + th / 2;
            ctx.beginPath();
            ctx.arc(cx, cy, Math.min(tw, th) * 0.36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
            ctx.strokeStyle = pct < 0.4 ? '#ff4d4d' : '#ffd166';
            ctx.lineWidth = 3.5;
            ctx.stroke();

            ctx.fillStyle = '#fff';
            ctx.font = '800 11px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(tile.crumbleTimer.toFixed(1), cx, cy + 4);
          }
        }
        ctx.restore();
      }
    }

    // Gold Ledger Divider Bar between Rest Zone and Active Zone
    const divY = b.y + cfg.activeStartRow * b.cellH;
    const barGrad = ctx.createLinearGradient(b.x - 16, divY - 4, b.x - 16, divY + 4);
    barGrad.addColorStop(0, '#fff0b3');
    barGrad.addColorStop(0.5, '#ffd166');
    barGrad.addColorStop(1, '#9e6b16');
    ctx.fillStyle = barGrad;
    drawRoundedRect(b.x - 16, divY - 4, b.w + 32, 8, 4);
    ctx.fill();

    // Zone labels on left edge of divider
    ctx.font = '700 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillText('REST (0)', b.x - 32, divY - 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('ACTIVE (+)', b.x - 32, divY + 20);
  }

  function renderDampeners() {
    const b = game.boardRect;
    for (const d of game.dampeners) {
      let cx, cy;
      if (d.axis === 'h') {
        cx = b.x + (d.pos + 0.5) * b.cellW;
        cy = b.y + (d.lane + 0.5) * b.cellH;

        // Draw track indicator line
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.35)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(b.x + (d.min + 0.25) * b.cellW, cy);
        ctx.lineTo(b.x + (d.max + 0.75) * b.cellW, cy);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        cx = b.x + (d.lane + 0.5) * b.cellW;
        cy = b.y + (d.pos + 0.5) * b.cellH;

        ctx.strokeStyle = 'rgba(255, 107, 107, 0.35)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, b.y + (d.min + 0.25) * b.cellH);
        ctx.lineTo(cx, b.y + (d.max + 0.75) * b.cellH);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Acoustic Dampener felt & brass block
      const pulse = 1 + Math.sin(game.ambientTime * 6 + d.id) * 0.06;
      const rw = b.cellW * 0.62 * pulse;
      const rh = b.cellH * 0.54 * pulse;

      ctx.save();
      ctx.shadowColor = 'rgba(255, 77, 77, 0.55)';
      ctx.shadowBlur = 14;
      const dampGrad = ctx.createLinearGradient(cx - rw / 2, cy - rh / 2, cx + rw / 2, cy + rh / 2);
      dampGrad.addColorStop(0, '#c93b4b');
      dampGrad.addColorStop(1, '#6e1925');
      ctx.fillStyle = dampGrad;
      ctx.strokeStyle = '#ffb3b3';
      ctx.lineWidth = 2;
      drawRoundedRect(cx - rw / 2, cy - rh / 2, rw, rh, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Proximity warning pulse when player's mallet is near this dampener
      const dCol = d.axis === 'h' ? d.pos : d.lane;
      const dRow = d.axis === 'h' ? d.lane : d.pos;
      const dist = Math.hypot(dCol - game.mallet.col, dRow - game.mallet.row);
      if (dist <= 1.35) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 190, 92, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(rw, rh) * (0.72 + Math.sin(game.ambientTime * 12) * 0.08), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Acoustic mute bars icon & travel direction indicator
      ctx.fillStyle = '#ffe5e5';
      ctx.fillRect(cx - 10, cy - 8, 4, 16);
      ctx.fillRect(cx - 2, cy - 11, 4, 22);
      ctx.fillRect(cx + 6, cy - 8, 4, 16);

      ctx.fillStyle = '#ffd166';
      ctx.font = '800 10px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      const arrow = d.axis === 'h' ? (d.dir > 0 ? '▸' : '◂') : (d.dir > 0 ? '▾' : '▴');
      const axOff = d.axis === 'h' ? d.dir * (rw * 0.5 + 8) : 0;
      const ayOff = d.axis === 'v' ? d.dir * (rh * 0.5 + 10) : 3;
      ctx.fillText(arrow, cx + axOff, cy + ayOff);
    }
  }

  function renderBeads() {
    const b = game.boardRect;
    // Draw stationary beads first, held bead last so it floats on top
    const ordered = [...game.beads].sort((a, z) => (a.id === game.heldBeadId ? 1 : z.id === game.heldBeadId ? -1 : 0));

    for (const bead of ordered) {
      const isHeld = bead.id === game.heldBeadId;
      const palette = BEAD_PALETTE[bead.value] || BEAD_PALETTE[1];
      const cx = b.x + (bead.visCol + 0.5) * b.cellW;
      const cy = b.y + (bead.visRow + 0.5) * b.cellH;
      const scale = isHeld ? 1.14 : 1 + bead.pulse * 0.09;
      const rx = Math.min(b.cellW, b.cellH) * 0.36 * scale;
      const ry = Math.min(b.cellW, b.cellH) * 0.3 * scale;

      ctx.save();
      if (isHeld) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 22;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 10;
      }

      // Carved wooden/gem abacus bead ellipse
      const grad = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.35, 2, cx, cy, rx);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, palette.fill);
      grad.addColorStop(1, palette.dark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = isHeld ? 3 : 1.8;
      ctx.strokeStyle = isHeld ? '#fff4cc' : 'rgba(255, 240, 200, 0.6)';
      ctx.stroke();
      ctx.restore();

      // Bead value numeral & tactile dot pips for accessibility
      ctx.fillStyle = '#1b0f13';
      ctx.font = '900 18px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(bead.value), cx, cy - 2);
      ctx.textBaseline = 'alphabetic';

      const pipCount = Math.min(7, bead.value);
      const pipSpacing = 5.2;
      const startX = cx - ((pipCount - 1) * pipSpacing) / 2;
      ctx.fillStyle = 'rgba(27, 15, 19, 0.72)';
      for (let p = 0; p < pipCount; p++) {
        ctx.beginPath();
        ctx.arc(startX + p * pipSpacing, cy + ry * 0.48, 1.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function renderMalletCursor() {
    const b = game.boardRect;
    const cx = b.x + (game.mallet.visCol + 0.5) * b.cellW;
    const cy = b.y + (game.mallet.visRow + 0.5) * b.cellH;
    const held = getHeldBead();

    // Cell focus bracket
    const pad = 7;
    const bx = b.x + game.mallet.visCol * b.cellW + pad;
    const by = b.y + game.mallet.visRow * b.cellH + pad;
    const bw = b.cellW - pad * 2;
    const bh = b.cellH - pad * 2;

    ctx.save();
    if (game.invulnTimer > 0 && Math.floor(game.invulnTimer * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.strokeStyle = held ? '#ffd166' : '#f7ead7';
    ctx.lineWidth = held ? 3 : 2;
    drawRoundedRect(bx, by, bw, bh, 12);
    ctx.stroke();

    // Mallet head + handle angled above cursor cell
    const tilt = -0.35 + game.mallet.strikeAnim * 0.45;
    ctx.translate(cx + 18, cy - 18);
    ctx.rotate(tilt);

    ctx.strokeStyle = '#e7cfa9';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24, -22);
    ctx.stroke();

    ctx.fillStyle = held ? '#ffd166' : '#f4e7d1';
    ctx.strokeStyle = '#7a561a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function renderParticlesAndTexts() {
    for (const r of game.ripples) {
      const pct = 1 - r.life / r.maxLife;
      const rad = r.radius + (r.maxRadius - r.radius) * pct;
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of game.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of game.floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ft.color;
      ctx.font = '800 14px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function renderStageIntroBanner(cfg) {
    if (!game.stageBannerTimer || game.stageBannerTimer <= 0) return;
    const alpha = Math.min(1, game.stageBannerTimer / 0.65);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 280;
    const bh = 34;
    const bx = (canvas.width - bw) / 2;
    const by = 14;
    ctx.fillStyle = 'rgba(20, 11, 16, 0.88)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.65)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(bx, by, bw, bh, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    ctx.font = '800 13px "Palatino Linotype", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${cfg.id} • ${cfg.name.toUpperCase()}`, canvas.width / 2, by + 23);
    ctx.restore();
  }

  function renderFinaleOverlay() {
    if (!game.finaleAnim.active) return;
    const cfg = game.levelConfig;
    const b = game.boardRect;
    const pct = Math.min(1, game.finaleAnim.timer / game.finaleAnim.duration);
    const activeCols = Math.floor(pct * (cfg.cols + 1));

    for (let c = 0; c < Math.min(cfg.cols, activeCols); c++) {
      const colX = b.x + (c + 0.5) * b.cellW;
      const beam = ctx.createLinearGradient(colX, 0, colX, canvas.height);
      beam.addColorStop(0, 'rgba(255, 209, 102, 0.35)');
      beam.addColorStop(1, 'rgba(61, 214, 163, 0.05)');
      ctx.fillStyle = beam;
      ctx.fillRect(colX - b.cellW * 0.42, 0, b.cellW * 0.84, canvas.height);
    }

    ctx.fillStyle = '#ffd166';
    ctx.font = '800 28px "Palatino Linotype", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    ctx.fillText('GRAND MARIMBA HARMONY ACHIEVED!', canvas.width / 2, 72);
    ctx.shadowBlur = 0;
  }

  function renderGameCanvas() {
    const cfg = game.levelConfig || LEVELS[0];
    if (!game.levelConfig) computeBoardGeometry();

    ctx.save();
    if (game.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * game.shakeIntensity;
      const sy = (Math.random() - 0.5) * game.shakeIntensity;
      ctx.translate(sx, sy);
    }

    renderAmphitheaterBackdrop(cfg);
    if (game.levelConfig && game.state !== STATES.MAIN_MENU && game.state !== STATES.LEVEL_SELECT) {
      renderAbacusBoard(cfg);
      renderDampeners();
      renderBeads();
      renderMalletCursor();
      renderParticlesAndTexts();
      renderStageIntroBanner(cfg);
      renderFinaleOverlay();
    }
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
     MAIN LOOP & INITIALIZATION
     -------------------------------------------------------------------------- */
  function updateSimulation(dt) {
    game.ambientTime += dt;

    // Smooth visual interpolation for beads and mallet
    const lerpSpeed = Math.min(1, dt * 18);
    for (const bead of game.beads) {
      bead.visCol += (bead.col - bead.visCol) * lerpSpeed;
      bead.visRow += (bead.row - bead.visRow) * lerpSpeed;
      bead.pulse = Math.max(0, bead.pulse - dt * 3.5);
    }
    game.mallet.visCol += (game.mallet.col - game.mallet.visCol) * lerpSpeed;
    game.mallet.visRow += (game.mallet.row - game.mallet.visRow) * lerpSpeed;
    game.mallet.strikeAnim = Math.max(0, game.mallet.strikeAnim - dt * 4.5);

    if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dt);
    if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);
    if (game.stageBannerTimer > 0 && game.state === STATES.PLAYING) {
      game.stageBannerTimer = Math.max(0, game.stageBannerTimer - dt);
    }

    // Update particles & floating texts
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.life -= dt;
      if (p.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.ripples.length - 1; i >= 0; i--) {
      game.ripples[i].life -= dt;
      if (game.ripples[i].life <= 0) game.ripples.splice(i, 1);
    }
    for (let i = game.floatingTexts.length - 1; i >= 0; i--) {
      const ft = game.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt;
      if (ft.life <= 0) game.floatingTexts.splice(i, 1);
    }

    if (game.state === STATES.FINAL_VICTORY && Math.random() < dt * 7) {
      const randCol = Math.floor(Math.random() * game.levelConfig.cols);
      const randRow = Math.floor(Math.random() * game.levelConfig.rows);
      const colors = ['#ffd166', '#3dd6a3', '#ff9f43', '#a78bfa'];
      spawnBurst(randCol, randRow, colors[Math.floor(Math.random() * colors.length)], 10);
    }

    if (game.state !== STATES.PLAYING) return;

    if (game.finaleAnim.active) {
      game.finaleAnim.timer += dt;
      const cfg = game.levelConfig;
      const sweepCol = Math.min(cfg.cols - 1, Math.floor((game.finaleAnim.timer / game.finaleAnim.duration) * cfg.cols));
      if (sweepCol > game.finaleAnim.lastSweepCol) {
        game.finaleAnim.lastSweepCol = sweepCol;
        spawnBurst(sweepCol, cfg.activeStartRow, '#ffd166', 20);
      }
      if (game.finaleAnim.timer >= game.finaleAnim.duration) {
        game.finaleAnim.active = false;
        completeCurrentLevel();
      }
      return;
    }

    updateObstacles(dt);
    updateUnstableTiles(dt);
    checkCollisions();
    updateTimer(dt);
    updateGameplayHUD();
  }

  function gameLoop(timestamp) {
    if (!game.lastFrameTime) game.lastFrameTime = timestamp;
    const dt = Math.min(0.05, (timestamp - game.lastFrameTime) / 1000);
    game.lastFrameTime = timestamp;

    updateSimulation(dt);
    renderGameCanvas();
    requestAnimationFrame(gameLoop);
  }

  let stateBeforeRules = null;

  function openRulesModal() {
    const modal = document.getElementById('modal-rules');
    if (!modal) return;
    stateBeforeRules = game.state;
    if (game.state === STATES.PLAYING && !game.finaleAnim.active) {
      game.state = STATES.PAUSED;
    }
    modal.classList.add('active');
  }

  function closeRulesModal() {
    const modal = document.getElementById('modal-rules');
    if (!modal) return;
    modal.classList.remove('active');
    if (stateBeforeRules === STATES.PLAYING) {
      game.state = STATES.PLAYING;
    }
    stateBeforeRules = null;
  }

  function openResetConfirmModal() {
    const modal = document.getElementById('modal-reset-confirm');
    if (modal) modal.classList.add('active');
  }

  function closeResetConfirmModal() {
    const modal = document.getElementById('modal-reset-confirm');
    if (modal) modal.classList.remove('active');
  }

  function bindUIEvents() {
    // Rules modal triggers
    const rulesMenuBtn = document.getElementById('btn-rules-menu');
    const rulesHudBtn = document.getElementById('btn-rules-hud');
    const closeRulesBtn = document.getElementById('btn-close-rules');
    if (rulesMenuBtn) rulesMenuBtn.addEventListener('click', openRulesModal);
    if (rulesHudBtn) rulesHudBtn.addEventListener('click', openRulesModal);
    if (closeRulesBtn) closeRulesBtn.addEventListener('click', closeRulesModal);

    // Main Menu buttons
    document.getElementById('btn-play').addEventListener('click', () => {
      startLevel(game.progress.unlockedLevel - 1);
    });
    document.getElementById('btn-level-select').addEventListener('click', () => {
      setGameState(STATES.LEVEL_SELECT);
    });
    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      openResetConfirmModal();
    });
    const confirmResetBtn = document.getElementById('btn-confirm-reset');
    const cancelResetBtn = document.getElementById('btn-cancel-reset');
    if (confirmResetBtn) {
      confirmResetBtn.addEventListener('click', () => {
        resetSavedProgress();
        closeResetConfirmModal();
      });
    }
    if (cancelResetBtn) {
      cancelResetBtn.addEventListener('click', closeResetConfirmModal);
    }

    // Level Select
    document.getElementById('btn-back-to-menu').addEventListener('click', () => {
      setGameState(STATES.MAIN_MENU);
    });

    // HUD buttons
    const undoBtn = document.getElementById('btn-undo-hud');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        undoLastMove();
      });
    }
    document.getElementById('btn-restart-hud').addEventListener('click', () => {
      startLevel(game.currentLevelIndex);
    });
    document.getElementById('btn-pause-hud').addEventListener('click', () => {
      if (game.state === STATES.PLAYING && !game.finaleAnim.active) {
        setGameState(STATES.PAUSED);
      }
    });

    // Pause Modal
    document.getElementById('btn-resume').addEventListener('click', () => {
      setGameState(STATES.PLAYING);
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      startLevel(game.currentLevelIndex);
    });
    document.getElementById('btn-pause-levels').addEventListener('click', () => {
      setGameState(STATES.LEVEL_SELECT);
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      setGameState(STATES.MAIN_MENU);
    });

    // Level Complete Modal
    dom.btnNextLevel.addEventListener('click', () => {
      startLevel(game.currentLevelIndex + 1);
    });
    document.getElementById('btn-replay-level').addEventListener('click', () => {
      startLevel(game.currentLevelIndex);
    });
    document.getElementById('btn-complete-levels').addEventListener('click', () => {
      setGameState(STATES.LEVEL_SELECT);
    });

    // Game Over Modal
    document.getElementById('btn-retry-level').addEventListener('click', () => {
      startLevel(game.currentLevelIndex);
    });
    document.getElementById('btn-gameover-levels').addEventListener('click', () => {
      setGameState(STATES.LEVEL_SELECT);
    });
    document.getElementById('btn-gameover-menu').addEventListener('click', () => {
      setGameState(STATES.MAIN_MENU);
    });

    // Final Victory Modal
    document.getElementById('btn-victory-levels').addEventListener('click', () => {
      setGameState(STATES.LEVEL_SELECT);
    });
    document.getElementById('btn-victory-menu').addEventListener('click', () => {
      setGameState(STATES.MAIN_MENU);
    });

    // Audio Controls
    dom.muteBtns.forEach((btn) => {
      if (btn) {
        btn.addEventListener('click', () => {
          AudioEngine.init();
          AudioEngine.toggleMute();
        });
      }
    });
    dom.volumeSliders.forEach((slider) => {
      if (slider) {
        slider.addEventListener('input', (e) => {
          AudioEngine.init();
          AudioEngine.setVolume(Number(e.target.value) / 100);
        });
      }
    });

    // Keyboard & Pointer Input (supports mouse, trackpad, stylus, and touch)
    window.addEventListener('keydown', handleKeyDown);
    if (window.PointerEvent) {
      canvas.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        game.pointerId = e.pointerId;
        handleMouseDown(e);
      });
      window.addEventListener('pointermove', (e) => {
        if (game.pointerId !== null && e.pointerId !== game.pointerId) return;
        handleMouseMove(e);
      });
      window.addEventListener('pointerup', (e) => {
        if (game.pointerId !== null && e.pointerId !== game.pointerId) return;
        game.pointerId = null;
        handleMouseUp();
      });
      window.addEventListener('pointercancel', () => {
        game.pointerId = null;
        handleMouseUp();
      });
    } else {
      canvas.addEventListener('mousedown', handleMouseDown);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    // Auto-pause when tab loses visibility during active gameplay
    if (document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && game.state === STATES.PLAYING && !game.finaleAnim.active) {
          setGameState(STATES.PAUSED);
        }
      });
    }
  }

  function initGame() {
    game.progress = loadProgress();
    loadLevelConfig(0); // Preload board geometry for backdrop
    bindUIEvents();
    syncAudioUI();

    const params = typeof URLSearchParams !== 'undefined' && window.location
      ? new URLSearchParams(window.location.search || '')
      : null;
    const viewParam = params ? params.get('view') : null;
    if (viewParam === 'levels') {
      setGameState(STATES.LEVEL_SELECT);
    } else if (viewParam === 'play') {
      startLevel(game.progress.unlockedLevel - 1);
    } else {
      setGameState(STATES.MAIN_MENU);
    }

    requestAnimationFrame(gameLoop);
  }

  // Expose minimal debug/test hook cleanly on window without polluting gameplay
  window.__marimbaAbacus = {
    getState: () => game.state,
    getCurrentLevel: () => (game.levelConfig ? game.levelConfig.id : 0),
    getSums: () => calculateColumnSums(),
    getProgress: () => ({ ...game.progress }),
    undoLastMove: () => undoLastMove()
  };

  initGame();
})();
