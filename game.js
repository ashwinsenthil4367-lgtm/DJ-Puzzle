(() => {
  "use strict";

  // ============================================================================
  // 1. CONFIGURATION & CONSTANTS
  // ============================================================================
  const CANVAS_W = 960;
  const CANVAS_H = 600;

  const GRID_ROWS = 7;
  const GRID_COLS = 7;
  const TILE_SIZE = 48;
  const TILE_GAP = 5;
  const GRID_ORIGIN_X = 390;
  const GRID_ORIGIN_Y = 160;

  const INSTRUMENTS = {
    KICK:  { key: "KICK",  name: "Kick",  color: "#ff2a85", glow: "rgba(255, 42, 133, 0.55)", symbol: "◉" },
    SNARE: { key: "SNARE", name: "Snare", color: "#00f0ff", glow: "rgba(0, 240, 255, 0.55)",  symbol: "✕" },
    HAT:   { key: "HAT",   name: "Hat",   color: "#ffe600", glow: "rgba(255, 230, 0, 0.55)",  symbol: "▲" },
    BASS:  { key: "BASS",  name: "Bass",  color: "#9d4edd", glow: "rgba(157, 78, 221, 0.55)", symbol: "◆" },
    LEAD:  { key: "LEAD",  name: "Lead",  color: "#38ef7d", glow: "rgba(56, 239, 125, 0.55)", symbol: "★" }
  };

  const TILE_TYPES = [
    { id: 0, ...INSTRUMENTS.KICK },
    { id: 1, ...INSTRUMENTS.SNARE },
    { id: 2, ...INSTRUMENTS.HAT },
    { id: 3, ...INSTRUMENTS.BASS },
    { id: 4, ...INSTRUMENTS.LEAD }
  ];

  /**
   * Normalizes a musical step into an array of instrument keys.
   * Empty string ("") or null/undefined represents silence ([]).
   */
  function parseStepInstruments(step) {
    if (!step || step === "") return [];
    if (Array.isArray(step)) return step.filter((s) => s && INSTRUMENTS[s]);
    return INSTRUMENTS[step] ? [step] : [];
  }

  /**
   * Compares two musical steps regardless of instrument order.
   */
  function stepsMatch(stepA, stepB) {
    const a = Array.from(new Set(parseStepInstruments(stepA))).sort();
    const b = Array.from(new Set(parseStepInstruments(stepB))).sort();
    if (a.length !== b.length) return false;
    return a.every((val, idx) => val === b[idx]);
  }

  const INITIAL_MOVES = 25;
  const STARTING_SCORE = 500;
  const MAX_ATTEMPTS = 5;
  const BASE_TARGET_SCORE = 1200;
  const STORAGE_KEY_UNLOCKED = "dj_puzzle_unlocked_level";
  const LEVELS = window.DJ_LEVELS || [];

  // ============================================================================
  // 2. PROCEDURAL WEB AUDIO ENGINE (No external assets required)
  // ============================================================================
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.noiseBuffer = null;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    getNoiseBuffer() {
      if (!this.ctx) return null;
      if (!this.noiseBuffer) {
        const bufferSize = this.ctx.sampleRate * 0.25;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.noiseBuffer;
    }

    toggle() {
      this.enabled = !this.enabled;
      return this.enabled;
    }

    playTone(freq, type = "sine", duration = 0.12, gainVal = 0.12) {
      if (!this.enabled) return;
      const ctx = this.init();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration);
    }

    playInstrument(key) {
      if (!this.enabled || !key) return;
      const ctx = this.init();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (key === "KICK") {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (key === "SNARE") {
        const buf = this.getNoiseBuffer();
        if (buf) {
          const noise = ctx.createBufferSource();
          noise.buffer = buf;
          const filter = ctx.createBiquadFilter();
          filter.type = "highpass";
          filter.frequency.setValueAtTime(1200, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(0.18, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.12);
        }
        this.playTone(190, "triangle", 0.09, 0.14);
      } else if (key === "HAT") {
        const buf = this.getNoiseBuffer();
        if (buf) {
          const noise = ctx.createBufferSource();
          noise.buffer = buf;
          const filter = ctx.createBiquadFilter();
          filter.type = "highpass";
          filter.frequency.setValueAtTime(7000, now);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          noise.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          noise.start(now);
          noise.stop(now + 0.05);
        }
      } else if (key === "BASS") {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(98, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(120, now + 0.22);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (key === "LEAD") {
        this.playTone(523.25, "triangle", 0.18, 0.12);
        this.playTone(526.0, "sine", 0.18, 0.07);
      }
    }

    playStep(step) {
      const instruments = parseStepInstruments(step);
      instruments.forEach((inst) => this.playInstrument(inst));
    }

    playPlace() {
      this.playTone(440, "sine", 0.06, 0.09);
    }

    playSwap() {
      this.playTone(320, "triangle", 0.08, 0.08);
    }

    playSuccess() {
      this.playTone(523.25, "triangle", 0.1, 0.1);
      setTimeout(() => this.playTone(659.25, "triangle", 0.14, 0.11), 60);
    }

    playInvalid() {
      this.playTone(140, "sawtooth", 0.15, 0.08);
    }

    playLocked() {
      this.playTone(110, "square", 0.07, 0.08);
      setTimeout(() => this.playTone(95, "square", 0.09, 0.08), 55);
    }

    playObstacle() {
      this.playTone(165, "sawtooth", 0.12, 0.09);
    }

    playMatch(combo = 1) {
      const baseFreq = 261.63 * Math.pow(1.12246, Math.min(combo, 8));
      this.playTone(baseFreq, "sine", 0.18, 0.14);
      setTimeout(() => this.playTone(baseFreq * 1.5, "triangle", 0.16, 0.1), 45);
    }

    playLevelUp() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, "triangle", 0.2, 0.12), idx * 75);
      });
    }

    playGameOver() {
      const notes = [330, 293.66, 246.94, 196];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, "sawtooth", 0.22, 0.09), idx * 100);
      });
    }
  }

  // ============================================================================
  // 3. PARTICLE & FLOATING TEXT EFFECTS
  // ============================================================================
  class Particle {
    constructor(x, y, color) {
      this.x = x;
      this.y = y;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.radius = 2 + Math.random() * 3.5;
      this.color = color;
      this.alpha = 1;
      this.decay = 0.02 + Math.random() * 0.02;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += 0.08;
      this.alpha -= this.decay;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class FloatingText {
    constructor(x, y, text, color) {
      this.x = x;
      this.y = y;
      this.text = text;
      this.color = color;
      this.alpha = 1;
      this.vy = -1.2;
    }

    update() {
      this.y += this.vy;
      this.alpha -= 0.018;
    }

    draw(ctx) {
      if (this.alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.font = "bold 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = this.color;
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 6;
      ctx.fillText(this.text, this.x, this.y);
      ctx.restore();
    }
  }

  // ============================================================================
  // 4. MAIN GAME CONTROLLER
  // ============================================================================
  class DJPuzzleGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.audio = new AudioEngine();

      this.grid = [];
      this.particles = [];
      this.floatingTexts = [];
      this.hazards = [];

      this.score = STARTING_SCORE;
      this.level = 1;
      const savedUnlocked = Number(localStorage.getItem(STORAGE_KEY_UNLOCKED) || "1");
      this.unlockedLevel = Math.min(LEVELS.length || 4, Math.max(1, savedUnlocked));
      this.bpm = 110;
      this.movesLeft = INITIAL_MOVES;
      this.attemptsLeft = MAX_ATTEMPTS;
      this.timeLeft = 90;
      this.lastBonus = 0;
      this.targetScore = BASE_TARGET_SCORE;
      this.combo = 0;

      this.selected = null; // { r, c }
      this.selectedTrayIndex = null; // index in this.trayTiles
      this.trayTiles = [0, 1, 2, 3, 4];
      this.hoverCell = null; // { r, c }
      this.cursor = { r: 3, c: 3 };
      this.isBusy = false;
      this.state = "START"; // START | LEVEL_SELECT | HOW_TO_PLAY | PLAYING | LEVEL_COMPLETE | GAME_OVER
      this.menuHover = null; // "PLAY" | "HOW_TO_PLAY" | "BACK" | "LVL_1".."LVL_4" | null
      this.menuAlpha = 1;

      this.vinylAngle = 0;
      this.eqBars = new Array(16).fill(0.2);
      this.dragStart = null;
      this.dragState = null;

      this.bindEvents();
      this.initGrid();
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    // --------------------------------------------------------------------------
    // Grid Initialization & Match-3 Logic
    // --------------------------------------------------------------------------
    isSlotLocked(r, c) {
      const locked = (this.currentLevel && this.currentLevel.lockedSlots) || [];
      return locked.some((slot) => slot.r === r && slot.c === c);
    }

    initGrid() {
      this.grid = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        const row = [];
        for (let c = 0; c < GRID_COLS; c++) {
          const locked = this.isSlotLocked(r, c);
          let type;
          if (locked) {
            type = (r + c) % TILE_TYPES.length;
          } else {
            do {
              type = Math.floor(Math.random() * TILE_TYPES.length);
            } while (
              (c >= 2 && row[c - 1].type === type && row[c - 2].type === type) ||
              (r >= 2 && this.grid[r - 1][c].type === type && this.grid[r - 2][c].type === type)
            );
          }
          const tile = this.createTile(r, c, type);
          tile.locked = locked;
          tile.lockedShake = 0;
          row.push(tile);
        }
        this.grid.push(row);
      }
    }

    createTile(r, c, type) {
      const targetPos = this.getTilePixelPos(r, c);
      const primaryInst = TILE_TYPES[type]?.key || "KICK";
      const pool = (this.currentLevel && this.currentLevel.additionalTiles) || ["KICK", "SNARE", "HAT", "BASS", "LEAD"];
      const validPool = pool.filter((k) => INSTRUMENTS[k]);
      const secondInst = validPool.length > 0
        ? validPool[Math.floor(Math.random() * validPool.length)]
        : primaryInst;

      return {
        type,
        steps: [primaryInst, Math.random() < 0.35 ? "" : secondInst],
        x: targetPos.x,
        y: targetPos.y,
        targetX: targetPos.x,
        targetY: targetPos.y,
        scale: 1,
        matched: false
      };
    }

    getTilePixelPos(r, c) {
      return {
        x: GRID_ORIGIN_X + c * (TILE_SIZE + TILE_GAP),
        y: GRID_ORIGIN_Y + r * (TILE_SIZE + TILE_GAP)
      };
    }

    startLevel(levelId = 1) {
      const cfg = LEVELS[levelId - 1] || LEVELS[0];
      this.currentLevel = cfg;
      this.audio.init();
      this.score = STARTING_SCORE;
      this.level = cfg.id;
      this.bpm = cfg.bpm;
      this.movesLeft = cfg.moves;
      this.attemptsLeft = MAX_ATTEMPTS;
      this.timeLeft = cfg.timeLimit || 90;
      this.lastBonus = 0;
      this.targetScore = cfg.target;
      this.combo = 0;
      this.selected = null;
      this.isBusy = false;
      this.state = "PLAYING";
      this.initGrid();
      this.initHazards(cfg.hazardType);
    }

    initHazards(hazardType) {
      this.hazards = [];
      const boardW = GRID_COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
      const boardH = GRID_ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP;

      if (hazardType === "NONE") return;

      // Type 1: Horizontal moving hazard
      this.hazards.push({
        kind: "HORIZONTAL",
        x: GRID_ORIGIN_X + 20,
        y: GRID_ORIGIN_Y + 2 * (TILE_SIZE + TILE_GAP) + TILE_SIZE / 2,
        vx: 115,
        vy: 0,
        radius: 12,
        cooldown: 0
      });

      if (hazardType === "STATIC_INTERFERENCE" || hazardType === "TEMPO_SURGE") {
        // Type 2: Bouncing hazard within board boundaries
        this.hazards.push({
          kind: "BOUNCING",
          x: GRID_ORIGIN_X + boardW * 0.7,
          y: GRID_ORIGIN_Y + boardH * 0.3,
          vx: 125,
          vy: 95,
          radius: 12,
          cooldown: 0
        });
      }

      if (hazardType === "TEMPO_SURGE") {
        this.hazards.push({
          kind: "BOUNCING",
          x: GRID_ORIGIN_X + boardW * 0.3,
          y: GRID_ORIGIN_Y + boardH * 0.75,
          vx: -110,
          vy: 120,
          radius: 12,
          cooldown: 0
        });
      }
    }

    startNewGame() {
      this.startLevel(1);
    }

    nextLevel() {
      const nextId = Math.min(LEVELS.length, this.level + 1);
      this.startLevel(nextId);
    }

    isAdjacent(a, b) {
      return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
    }

    triggerLockedFeedback(cell) {
      const tile = this.grid[cell.r]?.[cell.c];
      if (!tile) return;
      tile.lockedShake = 1;
      this.audio.playLocked();
      this.floatingTexts.push(
        new FloatingText(tile.x + TILE_SIZE / 2, tile.y + 10, "LOCKED", "#ff2a85")
      );
    }

    async attemptSwap(a, b) {
      if (this.isBusy || this.state !== "PLAYING") return;
      if (this.grid[a.r]?.[a.c]?.locked) {
        this.selected = null;
        this.triggerLockedFeedback(a);
        return;
      }
      if (this.grid[b.r]?.[b.c]?.locked) {
        this.selected = null;
        this.triggerLockedFeedback(b);
        return;
      }
      if (!this.isAdjacent(a, b)) {
        this.selected = b;
        return;
      }

      this.isBusy = true;
      this.selected = null;
      this.swapTilesInGrid(a, b);
      this.audio.playSwap();

      await this.wait(180);

      const matches = this.findMatches();
      if (matches.length === 0) {
        // Incorrect mix/swap: deduct 100 points (never negative) & 1 attempt
        this.audio.playInvalid();
        this.score = Math.max(0, this.score - 100);
        this.attemptsLeft = Math.max(0, this.attemptsLeft - 1);
        this.floatingTexts.push(new FloatingText(GRID_ORIGIN_X + 180, GRID_ORIGIN_Y + 40, "-100 (WRONG MIX)", "#ff2a85"));
        this.swapTilesInGrid(a, b);
        await this.wait(180);
        if (this.attemptsLeft <= 0) {
          this.state = "GAME_OVER";
          this.audio.playGameOver();
        }
        this.isBusy = false;
        return;
      }

      this.movesLeft -= 1;
      this.combo = 0;
      await this.resolveMatches(matches);

      // Check win / lose conditions
      if (this.score >= this.targetScore) {
        const timeBonus = Math.floor(this.timeLeft * 10);
        const attemptBonus = this.attemptsLeft * 100;
        this.lastBonus = timeBonus + attemptBonus;
        this.score += this.lastBonus;
        if (this.level >= this.unlockedLevel && this.unlockedLevel < LEVELS.length) {
          this.unlockedLevel = this.level + 1;
          localStorage.setItem(STORAGE_KEY_UNLOCKED, String(this.unlockedLevel));
        }
        this.state = this.level >= LEVELS.length ? "FINAL_COMPLETE" : "LEVEL_COMPLETE";
        this.audio.playLevelUp();
      } else if (this.movesLeft <= 0 || this.attemptsLeft <= 0) {
        this.state = "GAME_OVER";
        this.audio.playGameOver();
      }

      this.isBusy = false;
    }

    swapTilesInGrid(a, b) {
      const tileA = this.grid[a.r][a.c];
      const tileB = this.grid[b.r][b.c];

      this.grid[a.r][a.c] = tileB;
      this.grid[b.r][b.c] = tileA;

      const posA = this.getTilePixelPos(a.r, a.c);
      const posB = this.getTilePixelPos(b.r, b.c);

      tileB.targetX = posA.x;
      tileB.targetY = posA.y;
      tileA.targetX = posB.x;
      tileA.targetY = posB.y;
    }

    findMatches() {
      const matchedSet = new Set();

      // Horizontal
      for (let r = 0; r < GRID_ROWS; r++) {
        let count = 1;
        for (let c = 1; c < GRID_COLS; c++) {
          if (this.grid[r][c].type === this.grid[r][c - 1].type) {
            count++;
          } else {
            if (count >= 3) {
              for (let k = 0; k < count; k++) matchedSet.add(`${r},${c - 1 - k}`);
            }
            count = 1;
          }
        }
        if (count >= 3) {
          for (let k = 0; k < count; k++) matchedSet.add(`${r},${GRID_COLS - 1 - k}`);
        }
      }

      // Vertical
      for (let c = 0; c < GRID_COLS; c++) {
        let count = 1;
        for (let r = 1; r < GRID_ROWS; r++) {
          if (this.grid[r][c].type === this.grid[r - 1][c].type) {
            count++;
          } else {
            if (count >= 3) {
              for (let k = 0; k < count; k++) matchedSet.add(`${r - 1 - k},${c}`);
            }
            count = 1;
          }
        }
        if (count >= 3) {
          for (let k = 0; k < count; k++) matchedSet.add(`${GRID_ROWS - 1 - k},${c}`);
        }
      }

      return Array.from(matchedSet).map((key) => {
        const [r, c] = key.split(",").map(Number);
        return { r, c };
      });
    }

    async resolveMatches(initialMatches) {
      let matches = initialMatches;

      while (matches.length > 0) {
        this.combo += 1;
        this.audio.playMatch(this.combo);

        const points = matches.length * 40 * this.combo;
        this.score += points;

        // Boost EQ bars on beat drop
        for (let i = 0; i < this.eqBars.length; i++) {
          this.eqBars[i] = 0.6 + Math.random() * 0.4;
        }

        // Spawn particles & floating score
        let sumX = 0;
        let sumY = 0;
        for (const { r, c } of matches) {
          const tile = this.grid[r][c];
          if (!tile || tile.locked) continue;
          const info = TILE_TYPES[tile.type];
          const cx = tile.x + TILE_SIZE / 2;
          const cy = tile.y + TILE_SIZE / 2;
          sumX += cx;
          sumY += cy;

          for (let p = 0; p < 8; p++) {
            this.particles.push(new Particle(cx, cy, info.color));
          }
          this.grid[r][c] = null;
        }

        const avgX = sumX / matches.length;
        const avgY = sumY / matches.length;
        const label = this.combo > 1 ? `+${points} (${this.combo}x DROP!)` : `+${points}`;
        this.floatingTexts.push(new FloatingText(avgX, avgY, label, "#00f0ff"));

        await this.wait(160);
        this.collapseAndRefill();
        await this.wait(220);

        matches = this.findMatches();
      }
    }

    collapseAndRefill() {
      for (let c = 0; c < GRID_COLS; c++) {
        let writeRow = GRID_ROWS - 1;
        for (let r = GRID_ROWS - 1; r >= 0; r--) {
          if (this.grid[r][c] !== null) {
            if (writeRow !== r) {
              this.grid[writeRow][c] = this.grid[r][c];
              this.grid[r][c] = null;
              const pos = this.getTilePixelPos(writeRow, c);
              this.grid[writeRow][c].targetX = pos.x;
              this.grid[writeRow][c].targetY = pos.y;
            }
            writeRow--;
          }
        }

        // Fill empty top slots
        let spawnOffset = 1;
        for (let r = writeRow; r >= 0; r--) {
          const type = Math.floor(Math.random() * TILE_TYPES.length);
          const tile = this.createTile(r, c, type);
          const startPos = this.getTilePixelPos(-spawnOffset, c);
          tile.y = startPos.y;
          this.grid[r][c] = tile;
          spawnOffset++;
        }
      }
    }

    evaluateRhythm() {
      const cfg = this.currentLevel || LEVELS[0];
      const rhythm = cfg.targetRhythm || [];
      let matchedSteps = 0;
      let totalSteps = 0;
      const trackResults = [];

      for (let t = 0; t < rhythm.length; t++) {
        const targetRow = rhythm[t] || [];
        const rowResults = [];
        for (let s = 0; s < targetRow.length; s++) {
          totalSteps++;
          const targetVal = targetRow[s];
          const targetStep = targetVal ? (cfg.tracks?.[t] || "KICK") : "";
          const tile = this.grid[t]?.[s];
          const playerStep = tile ? (tile.steps?.[0] || TILE_TYPES[tile.type]?.key || "") : "";
          const isMatch = stepsMatch(playerStep, targetStep);
          if (isMatch) matchedSteps++;
          rowResults.push(isMatch);
        }
        trackResults.push(rowResults);
      }

      return { matchedSteps, totalSteps, trackResults };
    }

    wait(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    // --------------------------------------------------------------------------
    // Input Handling (Mouse, Touch, Keyboard)
    // --------------------------------------------------------------------------
    bindEvents() {
      const unlockAudio = () => {
        this.audio.init();
      };
      window.addEventListener("pointerdown", unlockAudio, { once: true });
      window.addEventListener("keydown", unlockAudio, { once: true });

      const getCanvasCoords = (clientX, clientY) => {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = CANVAS_W / rect.width;
        const scaleY = CANVAS_H / rect.height;
        return {
          x: (clientX - rect.left) * scaleX,
          y: (clientY - rect.top) * scaleY
        };
      };

      const getCellAt = (x, y) => {
        const c = Math.floor((x - GRID_ORIGIN_X) / (TILE_SIZE + TILE_GAP));
        const r = Math.floor((y - GRID_ORIGIN_Y) / (TILE_SIZE + TILE_GAP));
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          return { r, c };
        }
        return null;
      };

      const getButtonAt = (x, y) => {
        if (this.state === "START") {
          // Play button
          if (x >= 360 && x <= 600 && y >= 315 && y <= 371) return "PLAY";
          // How to Play button
          if (x >= 360 && x <= 600 && y >= 390 && y <= 442) return "HOW_TO_PLAY";
        } else if (this.state === "LEVEL_SELECT") {
          // 2x2 grid of level cards
          for (let i = 0; i < LEVELS.length; i++) {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const cx = 200 + col * 290;
            const cy = 155 + row * 145;
            if (x >= cx && x <= cx + 270 && y >= cy && y <= cy + 125) {
              return `LVL_${i + 1}`;
            }
          }
          if (x >= 380 && x <= 580 && y >= 475 && y <= 527) return "BACK";
        } else if (this.state === "PAUSED") {
          if (x >= 360 && x <= 600 && y >= 250 && y <= 300) return "RESUME";
          if (x >= 360 && x <= 600 && y >= 316 && y <= 366) return "RESTART";
          if (x >= 360 && x <= 600 && y >= 382 && y <= 432) return "MENU";
        } else if (this.state === "LEVEL_COMPLETE") {
          if (x >= 360 && x <= 600 && y >= 315 && y <= 365) return "NEXT_LEVEL";
          if (x >= 360 && x <= 600 && y >= 380 && y <= 430) return "REPLAY";
          if (x >= 360 && x <= 600 && y >= 445 && y <= 495) return "MENU";
        } else if (this.state === "FINAL_COMPLETE") {
          if (x >= 360 && x <= 600 && y >= 325 && y <= 375) return "REPLAY";
          if (x >= 360 && x <= 600 && y >= 390 && y <= 440) return "LEVEL_SELECT";
          if (x >= 360 && x <= 600 && y >= 455 && y <= 505) return "MENU";
        } else if (this.state === "GAME_OVER") {
          if (x >= 360 && x <= 600 && y >= 320 && y <= 370) return "RETRY";
          if (x >= 360 && x <= 600 && y >= 388 && y <= 438) return "MENU";
        } else if (this.state === "HOW_TO_PLAY") {
          // Back button
          if (x >= 380 && x <= 580 && y >= 470 && y <= 522) return "BACK";
        }
        return null;
      };

      const getTrayIndexAt = (x, y) => {
        const trayX = GRID_ORIGIN_X;
        const trayY = 542;
        const traySize = 44;
        const trayGap = 10;
        for (let i = 0; i < this.trayTiles.length; i++) {
          const tx = trayX + i * (traySize + trayGap);
          if (x >= tx && x <= tx + traySize && y >= trayY && y <= trayY + traySize) {
            return i;
          }
        }
        return -1;
      };

      this.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (this.state !== "PLAYING" || this.isBusy) return;
        const { x, y } = getCanvasCoords(e.clientX, e.clientY);
        const cell = getCellAt(x, y);
        if (!cell) return;
        const tile = this.grid[cell.r][cell.c];
        if (!tile) return;
        if (tile.locked) {
          this.triggerLockedFeedback(cell);
        } else {
          this.grid[cell.r][cell.c] = null;
          if (this.selected && this.selected.r === cell.r && this.selected.c === cell.c) {
            this.selected = null;
          }
          this.audio.playSwap();
        }
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        const { x, y } = getCanvasCoords(e.clientX, e.clientY);

        if (this.state === "START") {
          const btn = getButtonAt(x, y);
          if (btn === "PLAY") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "LEVEL_SELECT";
          } else if (btn === "HOW_TO_PLAY") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "HOW_TO_PLAY";
          }
          return;
        }

        if (this.state === "LEVEL_SELECT") {
          const btn = getButtonAt(x, y);
          if (btn === "BACK") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          } else if (btn && btn.startsWith("LVL_")) {
            const lvlId = Number(btn.split("_")[1]);
            if (lvlId <= this.unlockedLevel) {
              this.audio.playSwap();
              this.startLevel(lvlId);
            } else {
              this.audio.playInvalid();
            }
          }
          return;
        }

        if (this.state === "HOW_TO_PLAY") {
          const btn = getButtonAt(x, y);
          if (btn === "BACK") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          }
          return;
        }

        if (this.state === "PAUSED") {
          const btn = getButtonAt(x, y);
          if (btn === "RESUME") {
            this.audio.playSwap();
            this.state = "PLAYING";
          } else if (btn === "RESTART") {
            this.audio.playSwap();
            this.startLevel(this.level);
          } else if (btn === "MENU") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          }
          return;
        }

        if (this.state === "GAME_OVER") {
          const btn = getButtonAt(x, y);
          if (btn === "RETRY") {
            this.audio.playSwap();
            this.startLevel(this.level);
          } else if (btn === "MENU") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          }
          return;
        }
        if (this.state === "LEVEL_COMPLETE") {
          const btn = getButtonAt(x, y);
          if (btn === "NEXT_LEVEL") {
            this.audio.playSwap();
            this.nextLevel();
          } else if (btn === "REPLAY") {
            this.audio.playSwap();
            this.startLevel(this.level);
          } else if (btn === "MENU") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          }
          return;
        }
        if (this.state === "FINAL_COMPLETE") {
          const btn = getButtonAt(x, y);
          if (btn === "REPLAY") {
            this.audio.playSwap();
            this.startLevel(this.level);
          } else if (btn === "LEVEL_SELECT") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "LEVEL_SELECT";
          } else if (btn === "MENU") {
            this.audio.playSwap();
            this.menuAlpha = 0;
            this.state = "START";
          }
          return;
        }

        const trayIdx = getTrayIndexAt(x, y);
        if (trayIdx !== -1) {
          this.selected = null;
          this.selectedTrayIndex = this.selectedTrayIndex === trayIdx ? null : trayIdx;
          this.dragState = {
            source: "TRAY",
            trayIndex: trayIdx,
            type: this.trayTiles[trayIdx],
            x,
            y,
            startX: x,
            startY: y,
            active: false
          };
          this.audio.playSwap();
          return;
        }

        const cell = getCellAt(x, y);
        if (!cell) {
          // Clicking outside cancels selection
          this.selected = null;
          this.selectedTrayIndex = null;
          return;
        }

        // Place selected tray tile into an empty board slot
        if (this.selectedTrayIndex !== null) {
          if (this.grid[cell.r][cell.c] === null) {
            const type = this.trayTiles[this.selectedTrayIndex];
            this.grid[cell.r][cell.c] = this.createTile(cell.r, cell.c, type);
            this.selectedTrayIndex = null;
            this.audio.playPlace();
            return;
          }
          // Clicking a non-empty slot cancels tray selection
          this.selectedTrayIndex = null;
        }

        this.cursor = { ...cell };
        const clickedTile = this.grid[cell.r][cell.c];
        if (clickedTile && !clickedTile.locked) {
          this.dragState = {
            source: "GRID",
            cell,
            type: clickedTile.type,
            x,
            y,
            startX: x,
            startY: y,
            active: false
          };
        }

        if (!this.selected) {
          if (this.grid[cell.r]?.[cell.c]?.locked) {
            this.triggerLockedFeedback(cell);
            return;
          }
          this.selected = cell;
        } else if (this.selected.r === cell.r && this.selected.c === cell.c) {
          this.selected = null;
        } else {
          this.attemptSwap(this.selected, cell);
        }
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const { x, y } = getCanvasCoords(e.clientX, e.clientY);

        if (
          this.state === "START" ||
          this.state === "LEVEL_SELECT" ||
          this.state === "HOW_TO_PLAY" ||
          this.state === "PAUSED" ||
          this.state === "LEVEL_COMPLETE" ||
          this.state === "FINAL_COMPLETE" ||
          this.state === "GAME_OVER"
        ) {
          this.menuHover = getButtonAt(x, y);
          this.canvas.style.cursor = this.menuHover ? "pointer" : "default";
          return;
        }
        this.hoverCell = getCellAt(x, y);
        this.canvas.style.cursor = this.hoverCell ? "pointer" : "default";

        if (this.dragState && this.state === "PLAYING") {
          this.dragState.x = x;
          this.dragState.y = y;
          if (!this.dragState.active) {
            const dist = Math.hypot(x - this.dragState.startX, y - this.dragState.startY);
            if (dist > 8) {
              this.dragState.active = true;
              this.canvas.style.cursor = "grabbing";
            }
          } else {
            this.canvas.style.cursor = "grabbing";
          }
          return;
        }
      });

      window.addEventListener("pointerup", (e) => {
        if (this.dragState && this.dragState.active && this.state === "PLAYING") {
          const { x, y } = getCanvasCoords(e.clientX, e.clientY);
          const targetCell = getCellAt(x, y);

          if (this.dragState.source === "TRAY") {
            if (targetCell) {
              const targetTile = this.grid[targetCell.r][targetCell.c];
              if (targetTile && targetTile.locked) {
                this.triggerLockedFeedback(targetCell);
              } else {
                this.grid[targetCell.r][targetCell.c] = this.createTile(targetCell.r, targetCell.c, this.dragState.type);
                this.selectedTrayIndex = null;
                this.audio.playSwap();
              }
            }
          } else if (this.dragState.source === "GRID") {
            const src = this.dragState.cell;
            if (!targetCell) {
              // Dragged outside the board -> remove placed tile
              this.grid[src.r][src.c] = null;
              this.selected = null;
              this.audio.playSwap();
            } else if (targetCell.r !== src.r || targetCell.c !== src.c) {
              const targetTile = this.grid[targetCell.r][targetCell.c];
              if (targetTile && targetTile.locked) {
                this.triggerLockedFeedback(targetCell);
              } else if (targetTile === null) {
                // Move to empty slot
                const moving = this.grid[src.r][src.c];
                this.grid[src.r][src.c] = null;
                this.grid[targetCell.r][targetCell.c] = moving;
                const pos = this.getTilePixelPos(targetCell.r, targetCell.c);
                moving.targetX = pos.x;
                moving.targetY = pos.y;
                this.audio.playSwap();
              } else {
                // Swap with another unlocked tile
                this.attemptSwap(src, targetCell);
              }
            }
          }
        }
        this.dragState = null;
        this.dragStart = null;
      });

      window.addEventListener("keydown", (e) => {
        if (this.state === "PAUSED") {
          if (e.key === "p" || e.key === "P" || e.key === "Escape") {
            e.preventDefault();
            this.state = "PLAYING";
          } else if (e.key === "r" || e.key === "R") {
            e.preventDefault();
            this.startLevel(this.level);
          }
          return;
        }

        if (this.state === "START" || this.state === "GAME_OVER") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startNewGame();
          }
          return;
        }
        if (this.state === "LEVEL_COMPLETE") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.nextLevel();
          }
          return;
        }

        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Backspace", "Delete"].includes(e.key)) {
          e.preventDefault();
        }

        if (e.key === "p" || e.key === "P" || e.key === "Escape") {
          if (this.selected !== null || this.selectedTrayIndex !== null) {
            this.selected = null;
            this.selectedTrayIndex = null;
          } else {
            this.state = "PAUSED";
          }
          return;
        }

        if (e.key === "r" || e.key === "R") {
          this.startLevel(this.level);
          return;
        }

        if (e.key === "t" || e.key === "T") {
          // Test the mix: play a quick sequence of the current cursor row
          const row = this.grid[this.cursor.r] || [];
          row.forEach((tile, idx) => {
            if (tile) {
              setTimeout(() => {
                this.audio.playStep(tile.steps || TILE_TYPES[tile.type].key);
                this.eqBars[idx % this.eqBars.length] = 0.85;
              }, idx * 90);
            }
          });
          return;
        }

        if (e.key === "Backspace" || e.key === "Delete") {
          const tile = this.grid[this.cursor.r]?.[this.cursor.c];
          if (tile) {
            if (tile.locked) {
              this.triggerLockedFeedback(this.cursor);
            } else {
              this.grid[this.cursor.r][this.cursor.c] = null;
              this.selected = null;
              this.audio.playSwap();
            }
          }
          return;
        }

        if (e.key === "ArrowUp") this.cursor.r = Math.max(0, this.cursor.r - 1);
        if (e.key === "ArrowDown") this.cursor.r = Math.min(GRID_ROWS - 1, this.cursor.r + 1);
        if (e.key === "ArrowLeft") this.cursor.c = Math.max(0, this.cursor.c - 1);
        if (e.key === "ArrowRight") this.cursor.c = Math.min(GRID_COLS - 1, this.cursor.c + 1);

        if (e.key === " " || e.key === "Enter") {
          const cell = { ...this.cursor };
          if (this.selectedTrayIndex !== null) {
            const existing = this.grid[cell.r][cell.c];
            if (existing && existing.locked) {
              this.triggerLockedFeedback(cell);
            } else {
              this.grid[cell.r][cell.c] = this.createTile(cell.r, cell.c, this.trayTiles[this.selectedTrayIndex]);
              this.selectedTrayIndex = null;
              this.audio.playSwap();
            }
            return;
          }
          if (!this.selected) {
            if (this.grid[cell.r]?.[cell.c]?.locked) {
              this.triggerLockedFeedback(cell);
            } else {
              this.selected = cell;
            }
          } else if (this.selected.r === cell.r && this.selected.c === cell.c) {
            this.selected = null;
          } else {
            this.attemptSwap(this.selected, cell);
          }
        }
      });
    }

    // --------------------------------------------------------------------------
    // Update & Render Loop
    // --------------------------------------------------------------------------
    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      this.update(dt);
      this.render();

      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      // Smooth menu fade-in
      if (this.menuAlpha < 1) {
        this.menuAlpha = Math.min(1, this.menuAlpha + dt * 4.5);
      }

      // Countdown timer & moving hazards during active gameplay
      if (this.state === "PLAYING") {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (this.timeLeft <= 0) {
          this.state = "GAME_OVER";
          this.audio.playGameOver();
        }
        this.updateHazards(dt);
      }

      // Spin turntable proportionally to BPM
      const rps = this.bpm / 120;
      this.vinylAngle += rps * Math.PI * 2 * dt;

      // Decay EQ bars smoothly
      for (let i = 0; i < this.eqBars.length; i++) {
        const target = 0.15 + 0.15 * Math.sin(performance.now() * 0.006 + i * 0.7);
        this.eqBars[i] += (target - this.eqBars[i]) * 0.08;
      }

      // Smoothly interpolate tile positions
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (!tile) continue;
          tile.x += (tile.targetX - tile.x) * 0.28;
          tile.y += (tile.targetY - tile.y) * 0.28;
          if (tile.lockedShake > 0) {
            tile.lockedShake = Math.max(0, tile.lockedShake - dt * 4);
          }
        }
      }

      // Update particles & floating text
      this.particles.forEach((p) => p.update());
      this.particles = this.particles.filter((p) => p.alpha > 0);

      this.floatingTexts.forEach((ft) => ft.update());
      this.floatingTexts = this.floatingTexts.filter((ft) => ft.alpha > 0);
    }

    updateHazards(dt) {
      const minX = GRID_ORIGIN_X;
      const maxX = GRID_ORIGIN_X + GRID_COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP;
      const minY = GRID_ORIGIN_Y;
      const maxY = GRID_ORIGIN_Y + GRID_ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP;

      for (const h of this.hazards) {
        if (h.cooldown > 0) h.cooldown = Math.max(0, h.cooldown - dt);

        h.x += h.vx * dt;
        h.y += h.vy * dt;

        if (h.kind === "HORIZONTAL") {
          if (h.x > maxX) h.x = minX;
          if (h.x < minX) h.x = maxX;
        } else {
          // Bouncing within board boundaries
          if (h.x - h.radius < minX) { h.x = minX + h.radius; h.vx = Math.abs(h.vx); }
          if (h.x + h.radius > maxX) { h.x = maxX - h.radius; h.vx = -Math.abs(h.vx); }
          if (h.y - h.radius < minY) { h.y = minY + h.radius; h.vy = Math.abs(h.vy); }
          if (h.y + h.radius > maxY) { h.y = maxY - h.radius; h.vy = -Math.abs(h.vy); }
        }

        // Collision detection with unlocked occupied slots
        const c = Math.floor((h.x - GRID_ORIGIN_X) / (TILE_SIZE + TILE_GAP));
        const r = Math.floor((h.y - GRID_ORIGIN_Y) / (TILE_SIZE + TILE_GAP));
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS && h.cooldown <= 0) {
          const tile = this.grid[r][c];
          if (tile && !tile.locked) {
            this.grid[r][c] = null;
            this.score = Math.max(0, this.score - 50);
            h.cooldown = 0.65;
            this.audio.playObstacle();

            const cx = tile.x + TILE_SIZE / 2;
            const cy = tile.y + TILE_SIZE / 2;
            for (let p = 0; p < 8; p++) {
              this.particles.push(new Particle(cx, cy, "#ff2a85"));
            }
            this.floatingTexts.push(new FloatingText(cx, cy, "-50 HAZARD!", "#ff2a85"));
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      // Background (Dark Purple with subtle neon radial glow)
      const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
      bgGrad.addColorStop(0, "#1a0a2e");
      bgGrad.addColorStop(0.5, "#130722");
      bgGrad.addColorStop(1, "#0b0316");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle neon border frame
      ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, CANVAS_W - 2, CANVAS_H - 2);

      this.renderLeftDeck(ctx);
      this.renderGrid(ctx);
      this.renderEffects(ctx);

      if (this.state !== "PLAYING") {
        this.renderOverlay(ctx);
      }
    }

    renderLeftDeck(ctx) {
      const panelX = 24;
      const panelY = 28;
      const panelW = 250;
      const panelH = 544;

      // Deck Panel
      ctx.fillStyle = "#1b0c2e";
      ctx.strokeStyle = "rgba(255, 42, 133, 0.35)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, panelX, panelY, panelW, panelH, 14, true, true);

      // Turntable Vinyl
      const cx = panelX + panelW / 2;
      const cy = 150;
      const radius = 84;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.vinylAngle);

      // Outer vinyl disc
      ctx.fillStyle = "#090b12";
      ctx.strokeStyle = "#2b355c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Grooves
      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let r = 34; r < radius - 6; r += 10) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Center label
      ctx.fillStyle = "#ff2a85";
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();

      // Marker line to show rotation
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -24);
      ctx.stroke();

      // Spindle
      ctx.fillStyle = "#e6ecff";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Stats
      ctx.textAlign = "left";
      this.drawStatBox(ctx, panelX + 18, 260, panelW - 36, 56, "SCORE", `${this.score}`, "#00f0ff");
      this.drawStatBox(ctx, panelX + 18, 328, panelW - 36, 56, "TARGET", `${this.targetScore}`, "#ffe600");
      this.drawStatBox(ctx, panelX + 18, 396, 102, 56, "ATTEMPTS", `${this.attemptsLeft}/${MAX_ATTEMPTS}`, this.attemptsLeft <= 2 ? "#ff2a85" : "#38ef7d");
      this.drawStatBox(ctx, panelX + 130, 396, 102, 56, "TIME", `${Math.ceil(this.timeLeft)}s`, this.timeLeft <= 15 ? "#ff2a85" : "#9d4edd");

      // Equalizer Visualizer
      const eqX = panelX + 20;
      const eqY = 542;
      const barW = 10;
      const barGap = 3.5;
      for (let i = 0; i < this.eqBars.length; i++) {
        const h = this.eqBars[i] * 62;
        ctx.fillStyle = i % 2 === 0 ? "#00f0ff" : "#ff2a85";
        ctx.fillRect(eqX + i * (barW + barGap), eqY - h, barW, h);
      }

      ctx.fillStyle = "#93a0c2";
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${this.bpm} BPM • LIVE MIX`, cx, 560);
    }

    drawStatBox(ctx, x, y, w, h, label, value, color) {
      ctx.fillStyle = "#0a0e1d";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      this.roundRect(ctx, x, y, w, h, 8, true, true);

      ctx.fillStyle = "#93a0c2";
      ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.fillText(label, x + 12, y + 18);

      ctx.fillStyle = color;
      ctx.font = "bold 20px 'Segoe UI', sans-serif";
      ctx.fillText(value, x + 12, y + 44);
    }

    renderGrid(ctx) {
      const boardW = GRID_COLS * (TILE_SIZE + TILE_GAP) - TILE_GAP + 24;
      const boardH = GRID_ROWS * (TILE_SIZE + TILE_GAP) - TILE_GAP + 24;

      // Target Rhythm Display above Player's Arrangement Area
      this.renderTargetRhythm(ctx, GRID_ORIGIN_X - 12, 24, boardW);

      // Board container
      ctx.fillStyle = "#11162b";
      ctx.strokeStyle = "rgba(255, 42, 133, 0.25)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, GRID_ORIGIN_X - 12, GRID_ORIGIN_Y - 12, boardW, boardH, 14, true, true);

      // Header above grid
      ctx.fillStyle = "#f3f6ff";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("PLAYER ARRANGEMENT AREA — MATCH 3+ TO DROP", GRID_ORIGIN_X, GRID_ORIGIN_Y - 18);

      // Draw tiles
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          if (!tile) continue;

          const info = TILE_TYPES[tile.type];
          const isSelected = this.selected && this.selected.r === r && this.selected.c === c;
          const isHovered = this.hoverCell && this.hoverCell.r === r && this.hoverCell.c === c && this.state === "PLAYING";
          const isCursor = this.cursor.r === r && this.cursor.c === c && this.state === "PLAYING";
          const shakeOffset = tile.lockedShake > 0 ? Math.sin(tile.lockedShake * Math.PI * 6) * 4 : 0;
          const drawX = tile.x + shakeOffset;
          const drawY = tile.y;

          ctx.save();
          ctx.fillStyle = tile.locked ? "#120c24" : (isHovered ? "#222b52" : "#171e3a");
          ctx.strokeStyle = tile.lockedShake > 0
            ? "#ff2a85"
            : (tile.locked ? "#8b7aa8" : (isSelected ? "#ffffff" : (isHovered ? "#00f0ff" : info.color)));
          ctx.lineWidth = isSelected ? 3 : (isHovered ? 2.4 : 1.8);
          if (isSelected) {
            ctx.shadowColor = "#ffffff";
            ctx.shadowBlur = 16;
          } else if (isHovered && !tile.locked) {
            ctx.shadowColor = "#00f0ff";
            ctx.shadowBlur = 12;
          } else {
            ctx.shadowColor = info.glow;
            ctx.shadowBlur = tile.locked ? 2 : 6;
          }

          this.roundRect(ctx, drawX, drawY, TILE_SIZE, TILE_SIZE, 10, true, true);

          // Subtle divider between the two consecutive rhythm steps
          ctx.shadowBlur = 0;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(drawX + TILE_SIZE / 2, drawY + 8);
          ctx.lineTo(drawX + TILE_SIZE / 2, drawY + TILE_SIZE - 8);
          ctx.stroke();

          // Render two consecutive rhythm steps as colored circular symbols
          const steps = tile.steps || [info.key, ""];
          const stepCenters = [drawX + TILE_SIZE * 0.27, drawX + TILE_SIZE * 0.73];
          const centerY = drawY + TILE_SIZE / 2;

          for (let s = 0; s < 2; s++) {
            const instKeys = parseStepInstruments(steps[s]);
            if (instKeys.length === 0) {
              // Silence indicator
              ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
              ctx.beginPath();
              ctx.arc(stepCenters[s], centerY, 4, 0, Math.PI * 2);
              ctx.fill();
            } else {
              instKeys.forEach((key, idx) => {
                const inst = INSTRUMENTS[key];
                const offsetY = instKeys.length > 1 ? (idx - (instKeys.length - 1) / 2) * 14 : 0;
                ctx.fillStyle = inst.color;
                ctx.beginPath();
                ctx.arc(stepCenters[s], centerY + offsetY, 9, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = "#11071f";
                ctx.font = "bold 10px 'Segoe UI', sans-serif";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(inst.symbol, stepCenters[s], centerY + offsetY + 0.5);
              });
            }
          }

          // Lock symbol badge for locked slots
          if (tile.locked) {
            ctx.fillStyle = "#ffe600";
            ctx.font = "11px 'Segoe UI', sans-serif";
            ctx.textAlign = "right";
            ctx.textBaseline = "top";
            ctx.fillText("🔒", drawX + TILE_SIZE - 4, drawY + 3);
          }

          // Keyboard cursor indicator
          if (isCursor && !isSelected) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
            ctx.lineWidth = 1.5;
            this.roundRect(ctx, tile.x + 3, tile.y + 3, TILE_SIZE - 6, TILE_SIZE - 6, 8, false, true);
          }

          ctx.restore();
        }
      }

      this.renderTileTray(ctx);
    }

    renderTileTray(ctx) {
      const trayX = GRID_ORIGIN_X;
      const trayY = 542;
      const traySize = 44;
      const trayGap = 10;

      ctx.save();
      ctx.fillStyle = "#b5a3d4";
      ctx.font = "bold 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("TILE TRAY (Click to select, click empty slot to place):", trayX, trayY - 8);

      for (let i = 0; i < this.trayTiles.length; i++) {
        const type = this.trayTiles[i];
        const info = TILE_TYPES[type];
        const tx = trayX + i * (traySize + trayGap);
        const isSelected = this.selectedTrayIndex === i;

        ctx.fillStyle = isSelected ? "#26315e" : "#171e3a";
        ctx.strokeStyle = isSelected ? "#ffffff" : info.color;
        ctx.lineWidth = isSelected ? 3 : 1.8;
        if (isSelected) {
          ctx.shadowColor = "#ffffff";
          ctx.shadowBlur = 14;
        } else {
          ctx.shadowBlur = 0;
        }
        this.roundRect(ctx, tx, trayY, traySize, traySize, 8, true, true);

        ctx.shadowBlur = 0;
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.arc(tx + traySize / 2, trayY + traySize / 2, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#11071f";
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.symbol, tx + traySize / 2, trayY + traySize / 2 + 0.5);
      }
      ctx.restore();
    }

    renderTargetRhythm(ctx, x, y, width) {
      const cfg = this.currentLevel || LEVELS[0];
      const tracks = cfg.tracks || ["KICK", "SNARE", "HAT", "SYNTH"];
      const rhythm = cfg.targetRhythm || [];
      const evalResult = this.evaluateRhythm();
      const panelH = 120;

      ctx.save();
      ctx.fillStyle = "#160b29";
      ctx.strokeStyle = "rgba(0, 240, 255, 0.3)";
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, x, y, width, panelH, 12, true, true);

      ctx.fillStyle = "#00f0ff";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`TARGET RHYTHM — ${cfg.name.toUpperCase()}`, x + 14, y + 20);

      ctx.fillStyle = evalResult.matchedSteps === evalResult.totalSteps ? "#38ef7d" : "#ffe600";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`MATCHED: ${evalResult.matchedSteps} / ${evalResult.totalSteps} STEPS`, x + width - 14, y + 20);

      const rowStartY = y + 34;
      const rowH = 20;

      for (let t = 0; t < tracks.length; t++) {
        const rowY = rowStartY + t * rowH;
        const steps = rhythm[t] || [];

        ctx.fillStyle = "#b5a3d4";
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(tracks[t], x + 14, rowY + 11);

        const slotStartX = x + 84;
        const slotW = 24;
        const slotGap = 8;

        for (let s = 0; s < steps.length; s++) {
          const sx = slotStartX + s * (slotW + slotGap);
          const isMatch = evalResult.trackResults[t]?.[s];
          const color = isMatch ? "#38ef7d" : "#ff2a85";

          ctx.fillStyle = isMatch ? "rgba(56, 239, 125, 0.28)" : "rgba(255, 42, 133, 0.22)";
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          this.roundRect(ctx, sx, rowY, slotW, 14, 4, true, true);
        }
      }
      ctx.restore();
    }

    renderEffects(ctx) {
      // Render moving hazards
      for (const h of this.hazards) {
        ctx.save();
        const color = h.kind === "HORIZONTAL" ? "#ff2a85" : "#ffe600";
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#11071f";
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(h.kind === "HORIZONTAL" ? "⚡" : "✦", h.x, h.y + 0.5);
        ctx.restore();
      }

      this.particles.forEach((p) => p.draw(ctx));
      this.floatingTexts.forEach((ft) => ft.draw(ctx));

      // Render dragged tile ghost following pointer
      if (this.dragState && this.dragState.active && this.state === "PLAYING") {
        const info = TILE_TYPES[this.dragState.type];
        const gx = this.dragState.x - TILE_SIZE / 2;
        const gy = this.dragState.y - TILE_SIZE / 2;

        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = "#222b52";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = info.color;
        ctx.shadowBlur = 16;
        this.roundRect(ctx, gx, gy, TILE_SIZE, TILE_SIZE, 10, true, true);

        ctx.shadowBlur = 0;
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.arc(this.dragState.x, this.dragState.y, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#11071f";
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.symbol, this.dragState.x, this.dragState.y + 0.5);
        ctx.restore();
      }
    }

    renderOverlay(ctx) {
      ctx.save();
      ctx.fillStyle = "rgba(13, 5, 24, 0.86)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.globalAlpha = this.menuAlpha;

      ctx.textAlign = "center";
      if (this.state === "START") {
        // Card container
        ctx.fillStyle = "rgba(27, 12, 46, 0.94)";
        ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 210, 110, 540, 380, 20, true, true);

        // Live badge
        ctx.fillStyle = "#ff2a85";
        this.roundRect(ctx, 435, 138, 90, 24, 12, true, false);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px 'Segoe UI', sans-serif";
        ctx.fillText("LIVE MIX", CANVAS_W / 2, 154);

        // Title
        ctx.shadowColor = "rgba(0, 240, 255, 0.65)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#00f0ff";
        ctx.font = "900 52px 'Segoe UI', sans-serif";
        ctx.fillText("DJ PUZZLE", CANVAS_W / 2, 215);
        ctx.shadowBlur = 0;

        // Short description
        ctx.fillStyle = "#d9ccf2";
        ctx.font = "17px 'Segoe UI', sans-serif";
        ctx.fillText("Match beat tiles, drop the bass, and keep the crowd moving.", CANVAS_W / 2, 260);

        // Play Button
        this.drawMenuButton(ctx, 360, 315, 240, 56, "PLAY", "#00f0ff", "#11071f", this.menuHover === "PLAY");

        // How to Play Button
        this.drawMenuButton(ctx, 360, 390, 240, 52, "HOW TO PLAY", "#ff2a85", "#ffffff", this.menuHover === "HOW_TO_PLAY", true);
      } else if (this.state === "LEVEL_SELECT") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.96)";
        ctx.strokeStyle = "rgba(0, 240, 255, 0.4)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 150, 65, 660, 485, 20, true, true);

        ctx.fillStyle = "#00f0ff";
        ctx.font = "bold 32px 'Segoe UI', sans-serif";
        ctx.fillText("SELECT TRACK", CANVAS_W / 2, 118);

        for (let i = 0; i < LEVELS.length; i++) {
          const lvl = LEVELS[i];
          const col = i % 2;
          const row = Math.floor(i / 2);
          const cx = 200 + col * 290;
          const cy = 155 + row * 145;
          const isUnlocked = lvl.id <= this.unlockedLevel;
          const isHovered = this.menuHover === `LVL_${lvl.id}`;

          ctx.save();
          if (isUnlocked && isHovered) {
            ctx.shadowColor = "#00f0ff";
            ctx.shadowBlur = 16;
          }
          ctx.fillStyle = isUnlocked ? "#23113d" : "rgba(17, 8, 30, 0.8)";
          ctx.strokeStyle = isUnlocked ? (isHovered ? "#00f0ff" : "#ff2a85") : "rgba(255, 255, 255, 0.14)";
          ctx.lineWidth = isUnlocked ? 2 : 1.5;
          this.roundRect(ctx, cx, cy, 270, 125, 14, true, true);
          ctx.shadowBlur = 0;

          ctx.textAlign = "left";
          ctx.fillStyle = isUnlocked ? "#ffe600" : "#6f5d8f";
          ctx.font = "bold 12px 'Segoe UI', sans-serif";
          ctx.fillText(`TRACK 0${lvl.id}`, cx + 18, cy + 28);

          ctx.fillStyle = isUnlocked ? "#ffffff" : "#8b7aa8";
          ctx.font = "bold 22px 'Segoe UI', sans-serif";
          ctx.fillText(lvl.name, cx + 18, cy + 60);

          if (isUnlocked) {
            ctx.fillStyle = "#00f0ff";
            ctx.font = "14px 'Segoe UI', sans-serif";
            ctx.fillText(`${lvl.bpm} BPM  •  Target: ${lvl.target}`, cx + 18, cy + 94);
          } else {
            ctx.fillStyle = "#ff2a85";
            ctx.font = "bold 14px 'Segoe UI', sans-serif";
            ctx.fillText("🔒 LOCKED", cx + 18, cy + 94);
          }
          ctx.restore();
        }

        ctx.textAlign = "center";
        this.drawMenuButton(ctx, 380, 475, 200, 52, "BACK", "#ff2a85", "#ffffff", this.menuHover === "BACK", true);
      } else if (this.state === "HOW_TO_PLAY") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.96)";
        ctx.strokeStyle = "rgba(255, 42, 133, 0.45)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 80, 45, 800, 510, 20, true, true);

        ctx.fillStyle = "#ffe600";
        ctx.font = "bold 30px 'Segoe UI', sans-serif";
        ctx.fillText("HOW TO PLAY", CANVAS_W / 2, 92);

        ctx.textAlign = "left";
        const leftCol = [
          { title: "1. MUSICAL TILES", desc: "5 instruments: Kick, Snare, Hat, Bass & Lead (empty = silence)." },
          { title: "2. TARGET RHYTHMS", desc: "Align 3+ matching tiles to drop beats & hit the target." },
          { title: "3. SLOT PLACEMENT", desc: "Click or drag adjacent tiles to swap them into place." },
          { title: "4. LOCKED SLOTS & OBSTACLES", desc: "Locked slots stay fixed—plan swaps around obstacles." }
        ];
        const rightCol = [
          { title: "5. TESTING YOUR MIX", desc: "Watch the turntable & EQ react live as you drop beats." },
          { title: "6. SCORING & COMBOS", desc: "Chain drops for combo multipliers & unlock new tracks." },
          { title: "7. KEYBOARD CONTROLS", desc: "Arrow Keys: Move cursor  •  Space/Enter: Select & Swap." }
        ];

        const drawCol = (items, startX) => {
          let y = 142;
          for (const item of items) {
            ctx.fillStyle = "#00f0ff";
            ctx.font = "bold 14px 'Segoe UI', sans-serif";
            ctx.fillText(item.title, startX, y);

            ctx.fillStyle = "#d9ccf2";
            ctx.font = "14px 'Segoe UI', sans-serif";
            ctx.fillText(item.desc, startX, y + 20);
            y += 76;
          }
        };

        drawCol(leftCol, 115);
        drawCol(rightCol, 505);

        ctx.textAlign = "center";
        this.drawMenuButton(ctx, 380, 470, 200, 52, "BACK", "#00f0ff", "#11071f", this.menuHover === "BACK");
      } else if (this.state === "PAUSED") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.95)";
        ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 290, 140, 380, 330, 18, true, true);

        ctx.fillStyle = "#00f0ff";
        ctx.font = "bold 36px 'Segoe UI', sans-serif";
        ctx.fillText("PAUSED", CANVAS_W / 2, 200);

        this.drawMenuButton(ctx, 360, 250, 240, 50, "RESUME", "#00f0ff", "#11071f", this.menuHover === "RESUME");
        this.drawMenuButton(ctx, 360, 316, 240, 50, "RESTART LEVEL", "#ffe600", "#11071f", this.menuHover === "RESTART");
        this.drawMenuButton(ctx, 360, 382, 240, 50, "MAIN MENU", "#ff2a85", "#ffffff", this.menuHover === "MENU", true);
      } else if (this.state === "LEVEL_COMPLETE") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.95)";
        ctx.strokeStyle = "rgba(56, 239, 125, 0.5)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 250, 120, 460, 400, 18, true, true);

        ctx.fillStyle = "#38ef7d";
        ctx.font = "bold 34px 'Segoe UI', sans-serif";
        ctx.fillText(`TRACK ${this.level} COMPLETE!`, CANVAS_W / 2, 185);

        ctx.fillStyle = "#f3f6ff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText(`Score: ${this.score}  •  Bonus: +${this.lastBonus}`, CANVAS_W / 2, 235);

        ctx.fillStyle = "#ffe600";
        ctx.font = "bold 15px 'Segoe UI', sans-serif";
        ctx.fillText("NEXT TRACK UNLOCKED!", CANVAS_W / 2, 275);

        this.drawMenuButton(ctx, 360, 315, 240, 50, "NEXT LEVEL", "#38ef7d", "#11071f", this.menuHover === "NEXT_LEVEL");
        this.drawMenuButton(ctx, 360, 380, 240, 50, "REPLAY", "#00f0ff", "#11071f", this.menuHover === "REPLAY");
        this.drawMenuButton(ctx, 360, 445, 240, 50, "MAIN MENU", "#ff2a85", "#ffffff", this.menuHover === "MENU", true);
      } else if (this.state === "FINAL_COMPLETE") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.96)";
        ctx.strokeStyle = "rgba(255, 230, 0, 0.65)";
        ctx.lineWidth = 2.5;
        this.roundRect(ctx, 220, 105, 520, 430, 20, true, true);

        ctx.fillStyle = "#ffe600";
        ctx.font = "900 36px 'Segoe UI', sans-serif";
        ctx.fillText("HEADLINER SET COMPLETE!", CANVAS_W / 2, 175);

        ctx.fillStyle = "#00f0ff";
        ctx.font = "bold 18px 'Segoe UI', sans-serif";
        ctx.fillText("You mastered all 4 tracks!", CANVAS_W / 2, 220);

        ctx.fillStyle = "#f3f6ff";
        ctx.font = "20px 'Segoe UI', sans-serif";
        ctx.fillText(`Final Score: ${this.score}  •  Bonus: +${this.lastBonus}`, CANVAS_W / 2, 270);

        this.drawMenuButton(ctx, 360, 325, 240, 50, "REPLAY", "#00f0ff", "#11071f", this.menuHover === "REPLAY");
        this.drawMenuButton(ctx, 360, 390, 240, 50, "LEVEL SELECT", "#ffe600", "#11071f", this.menuHover === "LEVEL_SELECT");
        this.drawMenuButton(ctx, 360, 455, 240, 50, "MAIN MENU", "#ff2a85", "#ffffff", this.menuHover === "MENU", true);
      } else if (this.state === "GAME_OVER") {
        ctx.fillStyle = "rgba(27, 12, 46, 0.95)";
        ctx.strokeStyle = "rgba(255, 42, 133, 0.55)";
        ctx.lineWidth = 2;
        this.roundRect(ctx, 250, 135, 460, 340, 18, true, true);

        ctx.fillStyle = "#ff2a85";
        ctx.font = "bold 38px 'Segoe UI', sans-serif";
        ctx.fillText("SET ENDED", CANVAS_W / 2, 205);

        ctx.fillStyle = "#f3f6ff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText(`Final Score: ${this.score}  •  Track ${this.level}`, CANVAS_W / 2, 260);

        this.drawMenuButton(ctx, 360, 320, 240, 50, "RETRY LEVEL", "#00f0ff", "#11071f", this.menuHover === "RETRY");
        this.drawMenuButton(ctx, 360, 388, 240, 50, "MAIN MENU", "#ff2a85", "#ffffff", this.menuHover === "MENU", true);
      }
      ctx.restore();
    }

    drawMenuButton(ctx, x, y, w, h, label, accentColor, textColor, isHovered, outlineOnly = false) {
      ctx.save();
      if (isHovered) {
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = outlineOnly ? (isHovered ? accentColor : "rgba(255, 42, 133, 0.14)") : accentColor;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      this.roundRect(ctx, x, y, w, h, 12, true, true);

      ctx.shadowBlur = 0;
      ctx.fillStyle = outlineOnly && !isHovered ? "#ffffff" : textColor;
      ctx.font = "bold 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r, fill, stroke) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke) ctx.stroke();
    }
  }

  // ============================================================================
  // 5. BOOTSTRAP
  // ============================================================================
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    const btnSound = document.getElementById("btnSound");
    const btnRestart = document.getElementById("btnRestart");

    const game = new DJPuzzleGame(canvas);

    btnSound.addEventListener("click", () => {
      const enabled = game.audio.toggle();
      btnSound.textContent = enabled ? "Sound: ON" : "Sound: OFF";
    });

    btnRestart.addEventListener("click", () => {
      game.startNewGame();
    });
  });
})();
