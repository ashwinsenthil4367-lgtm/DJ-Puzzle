
// DJ Puzzle (G0368) – HTML5 Canvas rhythm puzzle. No dependencies.
(() => {
'use strict';

const W = 960, H = 600, CW = 72, SW = 144, SH = 64, X0 = 130, SD = 0.24, MAX_TRIES = 5;
const COL = { K: '#ff3d8b', S: '#35e0e8', H: '#ffc233', B: '#9d7bff', L: '#5ef28a' };
const NAME = { K: 'Kick', S: 'Snare', H: 'Hat', B: 'Bass', L: 'Lead' };

// LEVEL CONFIGURATION
// Each tile contains two rhythm steps.
// Each step uses instrument letters: K = Kick, S = Snare,
// H = Hat, B = Bass, L = Lead.
// An empty string ('') represents a silent step.
//
// Hazard types:
// 0 = No hazard
// 1 = Horizontal moving hazard
// 2 = Bouncing hazard
//
// The lock array contains indexes of slots
// that players cannot change.

const LV = [
 { name: 'First Groove', time: 90, hz: 0, tracks: [{ n: 'Drums', sol: [['K','H'],['S','H'],['KH','S']], lock: [1] }], extra: [['K','S'],['H','H'],['S','K']] },
 { name: 'Two Decks', time: 100, hz: 1, tracks: [
   { n: 'Drums', sol: [['K','H'],['S','H'],['KS','H']], lock: [] },
   { n: 'Bass', sol: [['B',''],['','B'],['B','B']], lock: [] }], extra: [['H','H'],['S','']] },
 { name: 'Loop Lab', time: 120, hz: 0, tracks: [{ n: 'Beat', sol: [['K','H'],['S','L'],['KH','B'],['L','S'],['KS','H']], lock: [1, 3] }], extra: [['K','K'],['H','S'],['B','L']] },
 { name: 'Headliner', time: 130, hz: 2, tracks: [
   { n: 'Drums', sol: [['K','H'],['S','H'],['KH','S'],['K','S']], lock: [2] },
   { n: 'Lead', sol: [['L',''],['B','L'],['','B'],['L','L']], lock: [1] }], extra: [['H','H'],['S','']] }
];

const cv = document.getElementById('c'), ctx = cv.getContext('2d'), ov = document.getElementById('ov'), bar = document.getElementById('bar');

// ---------- audio ----------
let ac;
let soundEnabled = true;

function A() {
 if (!ac) {
   try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
 }
 if (ac && ac.state === 'suspended') ac.resume();
 return ac;
}

function tone(f, d, type, v, f2) {
 if (!soundEnabled) return;
 const a = A();
 if (!a) return;
 const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
 o.type = type;
 o.frequency.setValueAtTime(f, t);
 if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
 g.gain.setValueAtTime(v, t);
 g.gain.exponentialRampToValueAtTime(0.001, t + d);
 o.connect(g);
 g.connect(a.destination);
 o.start(t);
 o.stop(t + d + 0.02);
}

function noise(d, hp, v) {
 if (!soundEnabled) return;
 const a = A();
 if (!a) return;
 const n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0);
 for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
 const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
 s.buffer = b;
 f.type = 'highpass';
 f.frequency.value = hp;
 g.gain.setValueAtTime(v, a.currentTime);
 g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + d);
 s.connect(f);
 f.connect(g);
 g.connect(a.destination);
 s.start();
}

function hit(c) {
 if (c === 'K') tone(150, .18, 'sine', .9, 45);
 else if (c === 'S') { noise(.14, 1200, .5); tone(220, .08, 'triangle', .3); }
 else if (c === 'H') noise(.04, 6000, .25);
 else if (c === 'B') tone(55, .28, 'sawtooth', .35);
 else if (c === 'L') tone(660, .16, 'square', .12);
}

const sfx = {
 good() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .25, 'triangle', .3), i * 110)); },
 bad() { tone(200, .35, 'sawtooth', .3, 70); },
 zap() { noise(.2, 500, .5); tone(120, .2, 'square', .2, 40); },
 nope() { tone(110, .12, 'square', .25); },
 pop() { tone(500, .06, 'triangle', .25); }
};

// ---------- state ----------
let state = 'menu', level = 0, score = 0, scoreStart = 0, timeLeft = 0, tries = 0, tracks = [], tiles = [], hz = null;
let sel = null, drag = null, cur = { t: 0, s: 0 }, msg = '', msgT = 0, flash = 0, cd = 0, shake = {}, result = null;
let testT = 0, lastStep = -1, maxSteps = 0, unlocked = 1, clock = 0, last = 0;

try { unlocked = Math.max(1, +localStorage.getItem('g0368_unlocked') || 1); } catch (e) {}

const key = t => t.join('|');
const trackY = i => 90 + i * 140;
const slotRect = (t, s) => ({ x: X0 + s * SW, y: trackY(t) + 54, w: SW, h: SH });
const trayRect = i => ({ x: 40 + (i % 7) * 130, y: 392 + Math.floor(i / 7) * 68, w: 120, h: 56 });
const testBtn = { x: W - 200, y: 538, w: 170, h: 44 };
const inR = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const sorted = s => s.split('').sort().join('');

function initLevel(i) {
 level = i;
 const L = LV[i];
 scoreStart = score;
 timeLeft = L.time;
 tries = MAX_TRIES;
 result = null;
 sel = null;
 drag = null;
 msg = '';
 flash = 0;
 cd = 0;
 shake = {};

 tracks = L.tracks.map(t => ({
   n: t.n,
   lock: t.lock,
   sol: t.sol,
   slots: t.sol.map((x, k) => (t.lock.includes(k) ? x : null)),
   target: t.sol.flat()
 }));

 maxSteps = Math.max(...tracks.map(t => t.target.length));
 const seen = {};
 tiles = [];

 L.tracks.forEach(t => t.sol.forEach((x, k) => {
   if (!t.lock.includes(k) && !seen[key(x)]) {
     seen[key(x)] = 1;
     tiles.push(x);
   }
 }));

 L.extra.forEach(x => {
   if (!seen[key(x)]) {
     seen[key(x)] = 1;
     tiles.push(x);
   }
 });

 tiles.sort((a, b) => key(a).localeCompare(key(b)));

 const w = tracks[0].slots.length * SW, r = slotRect(0, 0);

 if (L.hz === 1) hz = { x: X0 + 20, y: r.y + SH / 2, vx: 120, vy: 0, r: 16, x1: X0 + w, y1: 0 };
 else if (L.hz === 2) hz = { x: X0 + 60, y: 120, vx: 140, vy: 95, r: 16, x1: X0 + w, y1: slotRect(tracks.length - 1, 0).y + SH };
 else hz = null;

 state = 'play';
 bar.hidden = false;
 ov.hidden = true;
 cur = { t: 0, s: 0 };
}

// ---------- screens ----------
function show(html) {
 ov.innerHTML = '<div class="card">' + html + '</div>';
 ov.hidden = false;
}

function menu() {
 state = 'menu';
 bar.hidden = true;
 show('<h1>DJ Puzzle</h1><p>Arrange the loops so your mix plays the target rhythm.</p><div class="row"><button data-act="levels">Play</button><button data-act="help">How to play</button></div>');
}

function levels() {
 state = 'menu';
 bar.hidden = true;
 show('<h2>Choose a level</h2><div class="row">' + LV.map((l, i) =>
   `<button data-act="go" data-i="${i}" ${i < unlocked ? '' : 'disabled'}>${i + 1}. ${l.name}</button>`).join('') + '</div><div class="row"><button data-act="menu">Back</button></div>');
}

function help() {
 show(`<h2>How to play</h2><ul>
 <li>Each loop tile holds two steps. Fill every slot so the steps you hear match the target row above it.</li>
 <li>Drag tiles into slots, or click a tile and then a slot. Drag a placed tile out to remove it.</li>
 <li>Locked slots (🔒) are fixed. The glitch orb knocks loose tiles out of their slots: work quickly.</li>
 <li>Press Test mix to hear it. A wrong mix costs an attempt and 100 points. You get ${MAX_TRIES} attempts.</li>
 <li>Keys: 1–7 pick a tile, arrows move, Enter places, Backspace removes, T tests, P pauses, R restarts.</li></ul>
 <div class="row"><button data-act="menu">Back</button></div>`);
}

function win() {
 state = 'won';

 // Bonus rewards players for finishing quickly
 // and preserving their attempts.
 const bonus = 500 + Math.ceil(timeLeft) * 10 - (MAX_TRIES - tries) * 50;

 score += bonus;
 sfx.good();

 if (level + 1 < LV.length) {
   unlocked = Math.max(unlocked, level + 2);
   try { localStorage.setItem('g0368_unlocked', unlocked); } catch (e) {}
   show(`<h2>Level ${level + 1} complete!</h2><p>Bonus ${bonus}. Total score: ${score}</p><div class="row"><button data-act="next">Next level</button><button data-act="restart">Replay</button><button data-act="menu">Menu</button></div>`);
 } else {
   try { localStorage.setItem('g0368_unlocked', LV.length); } catch (e) {}
   show(`<h1>You headline!</h1><p>All four levels cleared. Final score: ${score}</p><div class="row"><button data-act="again">Play again</button><button data-act="menu">Menu</button></div>`);
 }
}

function lose(why) {
 state = 'lost';
 sfx.bad();
 show(`<h2>Game over</h2><p>${why}</p><div class="row"><button data-act="restart">Try again</button><button data-act="menu">Menu</button></div>`);
}

function pause() {
 if (state === 'play') {
   state = 'paused';
   show('<h2>Paused</h2><div class="row"><button data-act="resume">Resume</button></div>');
 } else if (state === 'paused') {
   state = 'play';
   ov.hidden = true;
 }
}

function toggleSound(button) {
 soundEnabled = !soundEnabled;
 if (button) {
   button.textContent = soundEnabled ? 'Sound: On' : 'Sound: Off';
   button.setAttribute('aria-pressed', String(soundEnabled));
 }
}

const acts = {
 levels, help, menu, pause, resume: pause,
 sound: toggleSound,
 go: b => { A(); score = 0; initLevel(+b.dataset.i); },
 next: () => initLevel(level + 1),
 restart: () => { if (state === 'menu') return; score = scoreStart; initLevel(level); },
 again: () => { score = 0; initLevel(0); }
};

// Pause an active level when the player switches tabs or minimizes the browser.
document.addEventListener('visibilitychange', () => {
 if (document.hidden && state === 'play') pause();
});

document.addEventListener('click', e => {
 const b = e.target.closest('[data-act]');
 if (b) {
   A();
   acts[b.dataset.act](b);
 }
});

// ---------- gameplay ----------
function clearSlot(t, s) {
 const track = tracks[t];
 if (!track || track.lock.includes(s) || !track.slots[s]) return false;
 track.slots[s] = null;
 result = null;
 sfx.pop();
 return true;
}

function place(t, s, tile) {
 if (tracks[t].lock.includes(s)) {
   shake[t + ',' + s] = .3;
   sfx.nope();
   msg = 'That slot is locked.';
   msgT = 1.5;
   return false;
 }

 tracks[t].slots[s] = tile;
 sfx.pop();
 result = null;
 hit(tile[0][0] || 'H');
 return true;
}

function startTest() {
 if (state !== 'play') return;

 if (tracks.some(t => t.slots.includes(null))) {
   msg = 'Fill every slot before testing.';
   msgT = 2;
   sfx.nope();
   return;
 }

 state = 'testing';
 testT = 0;
 lastStep = -1;
 result = null;
 drag = null;
}

function evaluate() {
 result = tracks.map(t => t.target.map((c, i) => sorted(c) === sorted(t.slots[i >> 1][i & 1])));
 const ok = result.every(r => r.every(Boolean));

 if (ok) {
   win();
   return;
 }

 tries--;
 score = Math.max(0, score - 100);
 const n = result.flat().filter(Boolean).length, tot = result.flat().length;
 sfx.bad();
 msg = `${n} of ${tot} steps match. Red steps are wrong.`;
 msgT = 4;

 if (tries <= 0) lose('You ran out of attempts.');
 else state = 'play';
}

function update(dt) {
 clock += dt;
 msgT -= dt;
 flash -= dt;
 cd -= dt;

 for (const k in shake) {
   if ((shake[k] -= dt) <= 0) delete shake[k];
 }

 if (state === 'play') {
   timeLeft -= dt;
   if (timeLeft <= 0) {
     timeLeft = 0;
     lose('Time is up!');
     return;
   }

   if (hz) {
     hz.x += hz.vx * dt;
     hz.y += hz.vy * dt;

     const y0 = LV[level].hz === 1 ? hz.y : 80;

     if (hz.x < X0 + hz.r || hz.x > hz.x1 - hz.r) {
       hz.vx *= -1;
       hz.x = Math.min(Math.max(hz.x, X0 + hz.r), hz.x1 - hz.r);
     }

     if (hz.vy && (hz.y < y0 + hz.r || hz.y > hz.y1 - hz.r)) {
       hz.vy *= -1;
       hz.y = Math.min(Math.max(hz.y, y0 + hz.r), hz.y1 - hz.r);
     }

     if (cd <= 0) tracks.forEach((t, ti) => t.slots.forEach((tile, s) => {
       if (!tile || t.lock.includes(s)) return;
       const r = slotRect(ti, s);

       // Calculate the nearest point on the slot rectangle
       // to detect whether the moving hazard touches it.
       const dx = hz.x - Math.max(r.x, Math.min(hz.x, r.x + r.w));
       const dy = hz.y - Math.max(r.y, Math.min(hz.y, r.y + r.h));

       if (dx * dx + dy * dy < hz.r * hz.r && cd <= 0) {
         t.slots[s] = null;
         cd = 1.5;
         flash = .3;
         score = Math.max(0, score - 50);
         sfx.zap();
         msg = 'Glitch! A loop was knocked out.';
         msgT = 2;
       }
     }));
   }
 } else if (state === 'testing') {
   testT += dt;
   const st = Math.floor(testT / SD);

   if (st !== lastStep && st < maxSteps) {
     lastStep = st;
     tracks.forEach(t => {
       const c = t.slots[st >> 1] && t.slots[st >> 1][st & 1];
       if (c) c.split('').forEach(hit);
     });
   }

   if (testT > (maxSteps + 1) * SD) evaluate();
 }
}

// ---------- input ----------
function pt(e) {
 const r = cv.getBoundingClientRect();
 return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}

function slotAt(x, y) {
 for (let t = 0; t < tracks.length; t++)
   for (let s = 0; s < tracks[t].slots.length; s++)
     if (inR(x, y, slotRect(t, s))) return { t, s };
 return null;
}

cv.addEventListener('pointerdown', e => {
 A();
 if (state !== 'play') return;
 const p = pt(e);
 cv.setPointerCapture(e.pointerId);

 if (inR(p.x, p.y, testBtn)) {
   startTest();
   return;
 }

 for (let i = 0; i < tiles.length; i++) {
   if (inR(p.x, p.y, trayRect(i))) {
     drag = { tile: tiles[i], from: null, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false };
     return;
   }
 }

 const sl = slotAt(p.x, p.y);
 if (!sl) return;

 if (sel && !tracks[sl.t].lock.includes(sl.s)) {
   place(sl.t, sl.s, sel);
   sel = null;
   return;
 }

 const tile = tracks[sl.t].slots[sl.s];

 if (tracks[sl.t].lock.includes(sl.s)) {
   shake[sl.t + ',' + sl.s] = .3;
   sfx.nope();
 } else if (tile) {
   clearSlot(sl.t, sl.s);
   drag = { tile, from: sl, sx: p.x, sy: p.y, x: p.x, y: p.y, moved: true };
 }
});

cv.addEventListener('pointermove', e => {
 if (!drag) return;
 const p = pt(e);
 drag.x = p.x;
 drag.y = p.y;
 if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
});

cv.addEventListener('pointercancel', () => {
 if (!drag) return;
 if (drag.from) {
   const { t, s } = drag.from;
   if (!tracks[t].slots[s]) tracks[t].slots[s] = drag.tile;
 }
 drag = null;
});

cv.addEventListener('pointerup', e => {
 if (!drag) return;
 const p = pt(e), d = drag;
 drag = null;
 if (state !== 'play') return;

 if (!d.moved && !d.from) {
   sel = sel === d.tile ? null : d.tile;
   return;
 }

 const sl = slotAt(p.x, p.y);
 if (sl) {
   if (!place(sl.t, sl.s, d.tile) && d.from)
     tracks[d.from.t].slots[d.from.s] = d.tile;
 } else if (d.from) {
   result = null;
   sfx.pop();
 }
});

cv.addEventListener('contextmenu', e => {
 e.preventDefault();
 const p = pt(e), sl = state === 'play' && slotAt(p.x, p.y);
 if (sl) clearSlot(sl.t, sl.s);
});

// Handle keyboard shortcuts and grid navigation
// for players who prefer keyboard controls.
document.addEventListener('keydown', e => {
 const k = e.key.toLowerCase();

 if (k === 'p' || k === 'escape') {
   pause();
   return;
 }

 if (k === 'r' && state !== 'menu') {
   acts.restart();
   return;
 }

 if (state !== 'play') return;

 if (/^[1-7]$/.test(k) && tiles[+k - 1]) sel = tiles[+k - 1];
 else if (k === 'arrowright') {
   e.preventDefault();
   cur.s = Math.min(cur.s + 1, tracks[cur.t].slots.length - 1);
 }
 else if (k === 'arrowleft') {
   e.preventDefault();
   cur.s = Math.max(cur.s - 1, 0);
 }
 else if (k === 'arrowdown') {
   e.preventDefault();
   cur.t = Math.min(cur.t + 1, tracks.length - 1);
   cur.s = Math.min(cur.s, tracks[cur.t].slots.length - 1);
 }
 else if (k === 'arrowup') {
   e.preventDefault();
   cur.t = Math.max(cur.t - 1, 0);
   cur.s = Math.min(cur.s, tracks[cur.t].slots.length - 1);
 }
 else if (k === 'enter' || k === ' ') {
   if (sel) place(cur.t, cur.s, sel);
   e.preventDefault();
 }
 else if (k === 'backspace' || k === 'delete') {
   e.preventDefault();
   clearSlot(cur.t, cur.s);
 }
 else if (k === 't') startTest();
});

// ---------- rendering ----------
function rr(x, y, w, h, r) {
 ctx.beginPath();
 ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
}

function dots(x, y, w, h, s, r) {
 const n = s.length;
 s.split('').forEach((c, i) => {
   const cx = x + w / 2 + (i - (n - 1) / 2) * (r * 2 + 3), cy = y + h / 2;
   ctx.fillStyle = COL[c];
   ctx.beginPath();
   ctx.arc(cx, cy, r, 0, 7);
   ctx.fill();
   ctx.fillStyle = '#120d26';
   ctx.font = `bold ${r + 3}px sans-serif`;
   ctx.textAlign = 'center';
   ctx.textBaseline = 'middle';
   ctx.fillText(c, cx, cy + 1);
 });
}

function drawTile(x, y, w, h, tile, hi) {
 rr(x, y, w, h, 10);
 ctx.fillStyle = '#2f2566';
 ctx.fill();
 ctx.lineWidth = hi ? 4 : 2;
 ctx.strokeStyle = hi ? '#ffc233' : '#6f5bd0';
 ctx.stroke();

 ctx.strokeStyle = '#4a3b99';
 ctx.lineWidth = 1;
 ctx.beginPath();
 ctx.moveTo(x + w / 2, y + 8);
 ctx.lineTo(x + w / 2, y + h - 8);
 ctx.stroke();

 tile.forEach((s, i) => {
   if (s) dots(x + i * w / 2, y, w / 2, h, s, 11);
 });
}

function draw() {
 ctx.clearRect(0, 0, W, H);
 ctx.fillStyle = '#120d26';
 ctx.fillRect(0, 0, W, H);

 if (state === 'menu' && !tracks.length) return;

 // HUD
 ctx.fillStyle = '#1e1741';
 ctx.fillRect(0, 0, W, 56);
 ctx.textBaseline = 'middle';
 ctx.textAlign = 'left';
 ctx.fillStyle = '#ff3d8b';
 ctx.font = '900 22px "Arial Black",sans-serif';
 ctx.fillText(`${level + 1}. ${LV[level].name}`, 20, 28);

 ctx.fillStyle = '#f4efff';
 ctx.font = 'bold 18px sans-serif';
 ctx.fillText(`Score ${score}`, 290, 28);

 ctx.fillStyle = timeLeft < 15 ? '#ff5a5a' : '#35e0e8';
 ctx.fillText(`Time ${Math.ceil(timeLeft)}s`, 420, 28);

 ctx.fillStyle = '#ffc233';
 ctx.fillText(`Attempts ${tries}`, 540, 28);

 const beat = state === 'testing' ? Math.floor(testT / SD / 2) % 4 : Math.floor(clock * 2) % 4;

 for (let i = 0; i < 4; i++) {
   ctx.fillStyle = i === beat ? '#ff3d8b' : '#3b2d78';
   ctx.beginPath();
   ctx.arc(720 + i * 30, 28, 9, 0, 7);
   ctx.fill();
 }

 // tracks
 tracks.forEach((t, ti) => {
   const y = trackY(ti);
   ctx.fillStyle = '#35e0e8';
   ctx.font = 'bold 15px sans-serif';
   ctx.textAlign = 'right';
   ctx.fillText(t.n, X0 - 12, y + 27);

   ctx.fillStyle = '#9d92d6';
   ctx.font = '12px sans-serif';
   ctx.fillText('target', X0 - 12, y + 12);
   ctx.fillText('your mix', X0 - 12, y + 86);

   t.target.forEach((c, i) => {
     const x = X0 + i * CW, on = state === 'testing' && lastStep === i;
     rr(x + 2, y + 10, CW - 4, 34, 6);
     ctx.fillStyle = on ? '#4b3ba0' : '#241c4f';
     ctx.fill();
     ctx.lineWidth = 2;
     ctx.strokeStyle = result ? (result[ti][i] ? '#5ef28a' : '#ff5a5a') : '#3b2d78';
     ctx.stroke();
     if (c) dots(x, y + 10, CW, 34, c, 8);
   });

   t.slots.forEach((tile, s) => {
     const r = slotRect(ti, s), lk = t.lock.includes(s), sh = shake[ti + ',' + s] ? Math.sin(clock * 90) * 4 : 0, x = r.x + sh;
     rr(x + 3, r.y, r.w - 6, r.h, 10);
     ctx.fillStyle = '#17112f';
     ctx.fill();
     ctx.setLineDash(tile ? [] : [6, 5]);
     ctx.lineWidth = 2;
     ctx.strokeStyle = (cur.t === ti && cur.s === s) ? '#ffc233' : '#4a3b99';
     ctx.stroke();
     ctx.setLineDash([]);

     if (tile) drawTile(x + 3, r.y + 4, r.w - 6, r.h - 8, tile, false);

     if (lk) {
       ctx.fillStyle = '#ff3d8b';
       ctx.font = '14px sans-serif';
       ctx.textAlign = 'left';
       ctx.fillText('🔒', x + 8, r.y + 12);
     }
   });
 });

 if (state === 'testing') {
   const px = X0 + (testT / SD) * CW;
   ctx.fillStyle = '#ffffff55';
   ctx.fillRect(Math.min(px, X0 + maxSteps * CW), 76, 3, tracks.length * 140 - 20);
 }

 if (hz) {
   const g = ctx.createRadialGradient(hz.x, hz.y, 2, hz.x, hz.y, hz.r + 8);
   g.addColorStop(0, '#fff');
   g.addColorStop(.5, cd > 0 ? '#777' : '#ff3d8b');
   g.addColorStop(1, '#ff3d8b00');
   ctx.fillStyle = g;
   ctx.beginPath();
   ctx.arc(hz.x, hz.y, hz.r + 8, 0, 7);
   ctx.fill();
 }

 // tray + legend
 ctx.textAlign = 'left';
 ctx.font = '13px sans-serif';
 let lx = 40;

 ['K','S','H','B','L'].forEach(c => {
   ctx.fillStyle = COL[c];
   ctx.beginPath();
   ctx.arc(lx, 372, 7, 0, 7);
   ctx.fill();
   ctx.fillStyle = '#f4efff';
   ctx.fillText(NAME[c], lx + 12, 373);
   lx += 100;
 });

 tiles.forEach((tile, i) => {
   const r = trayRect(i);
   drawTile(r.x, r.y, r.w, r.h, tile, sel === tile);
   ctx.fillStyle = '#9d92d6';
   ctx.font = '11px sans-serif';
   ctx.textAlign = 'left';
   ctx.fillText(i + 1, r.x + 4, r.y + 10);
 });

 // test button + message
 rr(testBtn.x, testBtn.y, testBtn.w, testBtn.h, 10);
 ctx.fillStyle = state === 'testing' ? '#555' : '#ff3d8b';
 ctx.fill();
 ctx.fillStyle = '#fff';
 ctx.font = '900 17px sans-serif';
 ctx.textAlign = 'center';
 ctx.fillText(state === 'testing' ? 'Playing…' : 'Test mix', testBtn.x + testBtn.w / 2, testBtn.y + 23);

 if (msgT > 0) {
   ctx.fillStyle = '#ffc233';
   ctx.font = 'bold 16px sans-serif';
   ctx.textAlign = 'left';
   ctx.fillText(msg, 40, 560);
 }

 if (drag) drawTile(drag.x - 60, drag.y - 28, 120, 56, drag.tile, true);

 if (flash > 0) {
   ctx.fillStyle = `rgba(255,61,139,${flash})`;
   ctx.fillRect(0, 0, W, H);
 }
}

// Main animation loop updates game state and redraws
// the canvas continuously using animation frames.
function loop(ts) {
 const dt = Math.min(0.05, (ts - last) / 1000 || 0);
 last = ts;
 update(dt);
 draw();
 requestAnimationFrame(loop);
}

menu();
requestAnimationFrame(loop);
})();
