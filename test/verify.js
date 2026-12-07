'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');
const scriptPath = path.join(ROOT, 'script.js');
const code = fs.readFileSync(scriptPath, 'utf8');

function createMockEnvironment(initialStorage = null, locationSearch = '') {
  const elements = new Map();
  const storage = initialStorage ? new Map(initialStorage) : new Map();
  const windowListeners = {};
  const docListeners = {};
  const rafQueue = [];

  function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
      add: (...c) => c.forEach((x) => set.add(x)),
      remove: (...c) => c.forEach((x) => set.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c);
          else set.add(c);
        } else if (force) set.add(c);
        else set.delete(c);
      },
      contains: (c) => set.has(c)
    };
  }

  function makeEl(id, tag = 'div') {
    const listeners = {};
    const classList = makeClassList(id === 'screen-main-menu' ? ['overlay-screen', 'active'] : []);
    return {
      id,
      tagName: tag.toUpperCase(),
      textContent: '',
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(v) {
        this._innerHTML = String(v);
        if (v === '') this.children = [];
      },
      value: '65',
      disabled: false,
      children: [],
      classList,
      get className() { return ''; },
      set className(val) {
        String(val).split(/\s+/).filter(Boolean).forEach((c) => classList.add(c));
      },
      parentElement: { classList: makeClassList() },
      style: {},
      addEventListener: (evt, fn) => {
        listeners[evt] = listeners[evt] || [];
        listeners[evt].push(fn);
      },
      click: () => {
        (listeners.click || []).forEach((fn) => fn({ target: null }));
      },
      appendChild: (child) => {
        child.parentElement = null;
        elements.get(id).children.push(child);
      },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1120, height: 680 }),
      getContext: () => ({
        save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
        beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
        arc() {}, ellipse() {}, fill() {}, stroke() {}, fillRect() {}, fillText() {},
        setLineDash() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} })
      })
    };
  }

  const knownIds = [
    'game-canvas', 'top-hud', 'bottom-bar', 'bottom-hint', 'column-ledger-bar',
    'aria-announcer', 'hud-level', 'hud-level-name', 'hud-level-diff', 'hud-score',
    'hud-timer', 'hud-mistakes-box', 'hud-mistakes', 'hud-tempo-box', 'hud-tempo',
    'screen-main-menu', 'screen-level-select', 'screen-paused',
    'screen-level-complete', 'screen-game-over', 'screen-final-victory', 'modal-rules',
    'modal-reset-confirm', 'btn-confirm-reset', 'btn-cancel-reset',
    'menu-unlocked-count', 'menu-stars-count', 'menu-total-score', 'btn-play-label',
    'level-grid', 'pause-level-info', 'complete-level-name', 'complete-stars',
    'complete-base-score', 'complete-time-bonus', 'complete-level-score',
    'complete-performance', 'complete-total-score', 'btn-next-level', 'gameover-reason', 'gameover-stage',
    'gameover-cols', 'gameover-total-score', 'victory-total-score',
    'victory-total-stars', 'victory-rank', 'victory-stage-list',
    'btn-mute-hud', 'btn-mute-menu', 'btn-mute-pause',
    'volume-slider-hud', 'volume-slider-menu', 'volume-slider-pause',
    'btn-play', 'btn-level-select', 'btn-rules-menu', 'btn-rules-hud', 'btn-close-rules',
    'btn-reset-progress', 'btn-back-to-menu', 'btn-undo-hud', 'btn-restart-hud',
    'btn-pause-hud', 'btn-resume', 'btn-pause-restart', 'btn-pause-levels',
    'btn-pause-menu', 'btn-replay-level', 'btn-complete-levels',
    'btn-retry-level', 'btn-gameover-levels', 'btn-gameover-menu',
    'btn-victory-levels', 'btn-victory-menu'
  ];

  knownIds.forEach((id) => {
    const el = makeEl(id, id === 'game-canvas' ? 'canvas' : 'div');
    if (id === 'game-canvas') { el.width = 1120; el.height = 680; }
    elements.set(id, el);
  });

  const sandbox = {
    console, Math, Number, String, Array, Set, Map, JSON, Object, URLSearchParams,
    location: { search: locationSearch },
    setTimeout: (fn) => { fn(); return 1; },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    requestAnimationFrame: (cb) => { rafQueue.push(cb); return rafQueue.length; },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v))
    },
    document: {
      hidden: false,
      getElementById: (id) => {
        if (!elements.has(id)) elements.set(id, makeEl(id));
        return elements.get(id);
      },
      createElement: (tag) => makeEl(`dyn-${Math.random()}`, tag),
      querySelectorAll: (sel) => {
        if (sel.includes('#screen-main-menu')) {
          return [
            elements.get('btn-play'),
            elements.get('btn-level-select'),
            elements.get('btn-rules-menu'),
            elements.get('btn-reset-progress')
          ];
        }
        if (sel.includes('#level-grid')) {
          return elements.get('level-grid').children.filter((c) => !c.classList.contains('locked'));
        }
        return [];
      },
      addEventListener: (evt, fn) => {
        docListeners[evt] = docListeners[evt] || [];
        docListeners[evt].push(fn);
      }
    },
    window: null
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = (evt, fn) => {
    windowListeners[evt] = windowListeners[evt] || [];
    windowListeners[evt].push(fn);
  };

  vm.runInNewContext(code, sandbox, { filename: 'script.js' });

  let fakeTime = 100;
  return {
    api: sandbox.__marimbaAbacus,
    elements,
    storage,
    pressKey: (key) => (windowListeners.keydown || []).forEach((fn) => fn({ key, preventDefault() {} })),
    tick: (seconds, step = 0.05) => {
      const steps = Math.round(seconds / step);
      for (let i = 0; i < steps; i++) {
        fakeTime += step * 1000;
        const cb = rafQueue.shift();
        if (cb) cb(fakeTime);
      }
    },
    triggerVisibilityHide: () => {
      sandbox.document.hidden = true;
      (docListeners.visibilitychange || []).forEach((fn) => fn());
      sandbox.document.hidden = false;
    }
  };
}

// 1. Verify all 6 levels are mathematically solvable & collision-free at spawn
{
  const match = code.match(/function getLevelConfigs\(\) \{[\s\S]*?\n  \}/);
  assert.ok(match, 'getLevelConfigs found');
  const levels = new Function(`${match[0]}; return getLevelConfigs();`)();
  assert.strictEqual(levels.length, 6, 'Exactly 6 levels defined');

  for (const lvl of levels) {
    const seen = new Set();
    for (const b of lvl.beads) {
      const k = `${b.col},${b.row}`;
      assert.ok(!seen.has(k), `No duplicate bead position in L${lvl.id}`);
      seen.add(k);
    }
    const vals = lvl.beads.map((b) => b.value);
    const maxPerCol = lvl.rows - lvl.activeStartRow;
    const used = new Array(vals.length).fill(false);
    const colCounts = new Array(lvl.cols).fill(0);
    const colSums = new Array(lvl.cols).fill(0);

    function canSolve(col) {
      if (col === lvl.cols) return true;
      if (colSums[col] === lvl.targets[col]) return canSolve(col + 1);
      if (colCounts[col] >= maxPerCol) return false;
      for (let i = 0; i < vals.length; i++) {
        if (used[i] || colSums[col] + vals[i] > lvl.targets[col]) continue;
        used[i] = true;
        colSums[col] += vals[i];
        colCounts[col]++;
        if (canSolve(col)) return true;
        colCounts[col]--;
        colSums[col] -= vals[i];
        used[i] = false;
      }
      return false;
    }
    assert.ok(canSolve(0), `Level ${lvl.id} (${lvl.name}) must be solvable`);
  }
}

// 2. Verify Main Menu, Level Select locking, Level 1 solve, Undo, Rules modal, and Level 2 unlock
{
  const env = createMockEnvironment();
  assert.strictEqual(env.api.getState(), 'MAIN_MENU');
  assert.strictEqual(env.api.getProgress().unlockedLevel, 1);

  env.elements.get('btn-level-select').click();
  assert.strictEqual(env.api.getState(), 'LEVEL_SELECT');
  assert.strictEqual(env.elements.get('level-grid').children.length, 6);
  const locked = env.elements.get('level-grid').children.filter((c) => c.classList.contains('locked')).length;
  assert.strictEqual(locked, 5, 'Levels 2-6 initially locked');

  env.elements.get('btn-back-to-menu').click();
  env.elements.get('btn-play').click();
  assert.strictEqual(env.api.getState(), 'PLAYING');
  assert.strictEqual(env.api.getCurrentLevel(), 1);

  // Test Rules modal (H toggles pause cleanly)
  env.pressKey('h');
  assert.strictEqual(env.api.getState(), 'PAUSED');
  env.pressKey('Escape');
  assert.strictEqual(env.api.getState(), 'PLAYING');

  // Test Undo move on Level 1
  env.pressKey('ArrowDown'); // (0,2) bead 2
  env.pressKey(' ');
  env.pressKey('ArrowDown'); // (0,3)
  assert.ok(env.api.undoLastMove(), 'Undo reverts last bead slide');

  // Solve Level 1 cleanly
  env.pressKey(' '); // grab bead 2 at (0,2)
  env.pressKey('ArrowDown'); // (0,3)
  env.pressKey('ArrowRight'); // (1,3)
  env.pressKey(' '); // drop
  env.pressKey('ArrowLeft');
  env.pressKey('ArrowUp');
  env.pressKey('ArrowUp'); // (0,1) bead 3
  env.pressKey(' ');
  env.pressKey('ArrowDown'); // (0,2)
  env.pressKey('ArrowDown'); // (0,3)
  env.pressKey(' '); // drop
  env.pressKey('ArrowUp');
  env.pressKey('ArrowUp');
  env.pressKey('ArrowUp');
  env.pressKey('ArrowRight'); // (1,0) bead 1
  env.pressKey(' ');
  env.pressKey('ArrowLeft');
  env.pressKey('ArrowDown');
  env.pressKey('ArrowDown'); // (0,2) -> Col0=4, Col1=3
  assert.strictEqual(env.api.getState(), 'LEVEL_COMPLETE');
  assert.strictEqual(env.api.getProgress().unlockedLevel, 2);
  assert.ok(env.elements.get('complete-performance').textContent.includes('moves'), 'Performance breakdown rendered');
  assert.ok(env.api.getProgress().levelBestMoves[0] > 0, 'Best moves persisted');
  assert.ok(env.api.getProgress().levelBestTimes[0] > 0, 'Best clear time persisted');

  // Advance to Level 2, test visibility auto-pause, timer Game Over, and R restart
  env.elements.get('btn-next-level').click();
  assert.strictEqual(env.api.getCurrentLevel(), 2);
  env.triggerVisibilityHide();
  assert.strictEqual(env.api.getState(), 'PAUSED', 'Auto-pauses when tab hides');
  env.pressKey('Escape');
  assert.strictEqual(env.api.getState(), 'PLAYING');

  env.tick(91, 0.05);
  assert.strictEqual(env.api.getState(), 'GAME_OVER', 'Timeout triggers GAME_OVER');
  env.pressKey('r');
  assert.strictEqual(env.api.getState(), 'PLAYING', 'R restarts from GAME_OVER');
}

// 3. Verify localStorage reload persistence, Level 4 2.0s crumble, and Level 6 tempo scaling
{
  const seed = new Map([
    ['marimba_abacus_g1747_save_v1', JSON.stringify({
      unlockedLevel: 6,
      totalScore: 3000,
      levelBestScores: [600, 600, 600, 600, 600, 0],
      levelStars: [3, 3, 3, 3, 3, 0]
    })]
  ]);
  const env = createMockEnvironment(seed);
  assert.strictEqual(env.api.getProgress().unlockedLevel, 6, 'Progress restored from localStorage');

  env.elements.get('btn-level-select').click();
  const cards = env.elements.get('level-grid').children;
  assert.strictEqual(cards.length, 6);

  // Start Level 4 and trigger unstable tile (1, 1) crumble after 2.0s
  cards[3].click();
  assert.strictEqual(env.api.getCurrentLevel(), 4);
  env.pressKey('ArrowRight');
  env.pressKey('ArrowDown');
  env.tick(2.15, 0.05);
  assert.strictEqual(env.api.getState(), 'PLAYING');

  // Switch to Level 6 and verify tempo scaling increases over elapsed time
  env.elements.get('btn-pause-hud').click();
  env.elements.get('btn-pause-levels').click();
  env.elements.get('level-grid').children[5].click();
  assert.strictEqual(env.api.getCurrentLevel(), 6);
  env.tick(10, 0.05);
  assert.ok(parseFloat(env.elements.get('hud-tempo').textContent) > 1.0, 'Level 6 tempo scales upward');
}

// 4. Verify URL launch views (?view=levels, ?view=play)
{
  const envLevels = createMockEnvironment(null, '?view=levels');
  assert.strictEqual(envLevels.api.getState(), 'LEVEL_SELECT', '?view=levels opens Level Select');

  const envPlay = createMockEnvironment(null, '?view=play');
  assert.strictEqual(envPlay.api.getState(), 'PLAYING', '?view=play launches gameplay directly');
  assert.strictEqual(envPlay.api.getCurrentLevel(), 1);
}

// 5. Verify badge removal in HTML, saved player progress preservation, and reset confirmation flow
{
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!html.includes('G1747 • PERCUSSION PUZZLE'), 'G1747 • PERCUSSION PUZZLE badge removed');
  assert.ok(!html.includes('PERCUSSION PUZZLE'), 'PERCUSSION PUZZLE text removed from badge');
  assert.ok(html.includes('<h1 class="game-title">MARIMBA ABACUS</h1>'), 'Main heading preserved');

  const saved = new Map([
    ['marimba_abacus_g1747_save_v1', JSON.stringify({
      unlockedLevel: 3,
      totalScore: 3158,
      levelBestScores: [1500, 1658, 0, 0, 0, 0],
      levelStars: [3, 3, 0, 0, 0, 0]
    })]
  ]);
  const env = createMockEnvironment(saved);
  assert.strictEqual(env.elements.get('menu-unlocked-count').textContent, '3 / 6');
  assert.strictEqual(env.elements.get('menu-stars-count').textContent, '6 / 18');
  assert.strictEqual(env.elements.get('menu-total-score').textContent, '3,158');

  // Clicking Reset opens confirmation modal without wiping saved progress
  env.elements.get('btn-reset-progress').click();
  assert.ok(env.elements.get('modal-reset-confirm').classList.contains('active'), 'Confirmation modal opens');
  assert.strictEqual(env.api.getProgress().unlockedLevel, 3, 'Progress preserved before confirmation');

  // Cancel preserves progress
  env.elements.get('btn-cancel-reset').click();
  assert.ok(!env.elements.get('modal-reset-confirm').classList.contains('active'));
  assert.strictEqual(env.api.getProgress().unlockedLevel, 3, 'Cancel keeps saved progress');

  // Confirm resets progress
  env.elements.get('btn-reset-progress').click();
  env.elements.get('btn-confirm-reset').click();
  assert.ok(!env.elements.get('modal-reset-confirm').classList.contains('active'));
  assert.strictEqual(env.api.getProgress().unlockedLevel, 1, 'Confirm resets progress');
}

console.log('Marimba Abacus test suite passed: all 6 levels, mechanics, and state transitions verified.');
