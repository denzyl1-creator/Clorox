'use strict';
/* =====================================================================
   CLOROX — single-file top-down action RPG / PvP (vs AI bots)
   Sections: CONFIG, Utils, Audio, Input, Maps (data), MapLoader,
   PhysicsWorld, Pathfinder, Fighter (+combat state machine), Weapon,
   Ability, Projectile, Particle, AI, Boss, QuestManager, SkillTree,
   Inventory, World, Modes, Camera, Renderer, HUD, UI menus, Save, Main loop
   ===================================================================== */

// ============================== CONFIG ===============================
const CONFIG = {
  physics: {
    dt: 1 / 60, gridCell: 128, navCell: 40, maxSubIter: 2,
    friction: { grass: 9, road: 10, sand: 7, darksand: 7, mud: 14, water: 13, lava: 11, ice: 0.7, snow: 8, floor: 10, tallgrass: 9, spikes: 9, cave: 10, bridge: 10, glass: 9, void: 9, pit: 8 },
    speedMul: { grass: 1, road: 1.08, sand: 0.86, darksand: 0.86, mud: 0.6, water: 0.55, lava: 0.75, ice: 1, snow: 0.9, floor: 1.04, tallgrass: 0.92, spikes: 0.85, cave: 1, bridge: 1.05, glass: 1.05, void: 1, pit: 0.9 },
    accel: 2400, iceAccel: 520, restitution: 0.45, propRestitution: 0.5,
    wallSlamSpeed: 430, wallSlamDamage: 12, wallSlamStun: 0.9,
    bodyPushDamageSpeed: 380, hazardTick: 0.5, lavaDps: 18, spikeDamage: 8,
  },
  player: { speed: 225, radius: 18, mass: 1, hp: 100, posture: 100, stamina: 100, reiatsu: 100, staminaRegen: 22, reiatsuRegen: 5, postureRegen: 14 },
  combat: {
    styles: {
      fists: { range: 46, arc: 1.4, hits: [[.06, .07, .12, 4], [.06, .07, .12, 4], [.07, .07, .13, 5], [.13, .09, .32, 9]], kb: [140, 140, 160, 560] },
      sword: { range: 64, arc: 1.75, hits: [[.08, .08, .15, 6], [.08, .08, .15, 6], [.09, .08, .16, 7], [.16, .1, .36, 12]], kb: [160, 160, 180, 640] },
      claws: { range: 52, arc: 1.6, hits: [[.07, .08, .14, 5], [.07, .08, .14, 5], [.08, .08, .15, 6], [.15, .1, .34, 11]], kb: [150, 150, 170, 600] },
      hakuda: { range: 54, arc: 1.25, hits: [[.05, .06, .1, 6], [.05, .06, .1, 6], [.05, .06, .11, 7], [.11, .09, .28, 14]], kb: [55, 55, 70, 820], posture: 14 },
      bow:   { range: 0, arc: 0, hits: [[.07, .04, .16, 5], [.07, .04, .16, 5], [.08, .04, .17, 5], [.18, .05, .38, 8]], kb: [120, 120, 120, 380], ranged: true },
      none:  { range: 0, arc: 0, hits: [[1, .01, 1, 0]], kb: [0] },
    },
    comboReset: 0.9, chainWindow: 0.45, whiffRecovery: 0.16, critCharge: 0.55, critMul: 2.1, critPosture: 60,
    blockTake: 0.22, postureMul: 1.3, parryWindow: 0.2, postureBreakStun: 1.5, parryStun: 0.85,
    hitstun: 0.22, heavyHitstun: 0.5, feintCost: 12, feintRecovery: 0.1,
    dashCost: 18, dashImpulse: 560, dashIFrames: 0.18, dashCD: 0.95, longDashCost: 34, longDashImpulse: 1050, longDashCD: 2.2, longDashIFrames: 0.3,
    gripTime: 2, downedTime: 14, downedAiTime: 10, knockbackMul: 1, hitStopFrames: 3,
  },
  progression: {
    xpToLevel: (lvl) => 90 + lvl * 50,
    // tier = major grade used by unlocks/scaling (0 = Grade 5 ... 3 = Grade 2+, 4 = Elite); semi-grades sit between
    grades: [{ name: 'Grade 5', xp: 0, tier: 0 }, { name: 'Semi-Grade 4', xp: 300, tier: 0 }, { name: 'Grade 4', xp: 650, tier: 1 }, { name: 'Semi-Grade 3', xp: 1150, tier: 1 }, { name: 'Grade 3', xp: 1750, tier: 2 }, { name: 'Semi-Grade 2', xp: 2500, tier: 2 },
      { name: 'Grade 2', xp: 3400, tier: 3 }, { name: 'Semi-Grade 1', xp: 4500, tier: 3 }, { name: 'Grade 1', xp: 5800, tier: 3 }, { name: 'Elite Grade', xp: 7500, tier: 4 }],
    spPerLevel: 1, spPerGrade: 2, treeResetCost: 0,
  },
  hollowStages: [
    { name: 'Fishbone', r: 16, mass: 0.9, hp: 0.9, dmg: 0.9, speed: 1.08, need: 0 },
    { name: 'Menos', r: 30, mass: 3.5, hp: 1.6, dmg: 1.15, speed: 0.8, need: 4 },
    { name: 'Adjuchas', r: 20, mass: 1.3, hp: 1.35, dmg: 1.25, speed: 1.15, need: 10 },
    { name: 'Vasto Lorde', r: 21, mass: 1.5, hp: 1.7, dmg: 1.45, speed: 1.2, need: 18 },
  ],
  ai: {
    // single fixed tuning (no difficulty select — the game is online); kept forgiving
    easy: { react: 0.6, parry: 0.03, block: 0.15, aggro: 360, feint: 0.02, skill: 0.15 },
    normal: { react: 0.5, parry: 0.06, block: 0.22, aggro: 400, feint: 0.04, skill: 0.2 },
    hard: { react: 0.38, parry: 0.14, block: 0.32, aggro: 450, feint: 0.08, skill: 0.3 },
  },
  raid: { interval: 420, eventTime: 240, duration: 300, openWindow: 75, tdmKills: 15, kothScore: 100, ctfCaps: 3 },
  ranked: { k: 32, ranks: [['Bronze', 0], ['Silver', 1100], ['Gold', 1250], ['Platinum', 1400], ['Diamond', 1550], ['Master', 1700], ['Champion', 1850]] },
  maxParticles: 420,
};

// =============================== UTILS ================================
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
let _seed = 1;
function srand(s) { _seed = (s >>> 0) || 1; }
function srnd() { _seed ^= _seed << 13; _seed >>>= 0; _seed ^= _seed >>> 17; _seed ^= _seed << 5; _seed >>>= 0; return _seed / 4294967296; }
const SHADE_MEMO = new Map(); function shade(hex, f) { const k = hex + f; let v = SHADE_MEMO.get(k); if (v === undefined) { v = shade0(hex, f); if (SHADE_MEMO.size < 5000) SHADE_MEMO.set(k, v); } return v; }
function shade0(hex, f) { // f<1 darken, >1 lighten
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 1) { r *= f; g *= f; b *= f; } else { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return ((s / 60) | 0) + ':' + String(s % 60).padStart(2, '0'); }
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = clamp(t, 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

// ============================== SETTINGS ==============================
const SETTINGS = Object.assign({ petals: true, showControls: true, shake: true, dmgNumbers: true, minimap: true, perf: false, clouds: true, lights: true, cinematics: true, vignettes: true, nameTags: true, fpsCounter: false, moveBar: false, blocky: true, pixel: false, pixelFx: true, serverPublic: true, bossDmgList: true, hideGuide: false, view3d: false, true3d: false }, (() => { try { return JSON.parse(localStorage.getItem('srr_settings')) || {}; } catch (e) { return {}; } })());
if (!localStorage.getItem('srr_pfx_v24')) { SETTINGS.pixelFx = true; localStorage.setItem('srr_pfx_v24', '1'); try { localStorage.setItem('srr_settings', JSON.stringify(SETTINGS)); } catch (e) { } } // v24: pixel-art VFX on by default
if (!localStorage.getItem('srr_pub_v21')) { SETTINGS.serverPublic = true; localStorage.setItem('srr_pub_v21', '1'); try { localStorage.setItem('srr_settings', JSON.stringify(SETTINGS)); } catch (e) { } } // v21: servers are public until you make them private
try { if (!localStorage.getItem('srr_px_off')) { SETTINGS.pixel = false; localStorage.setItem('srr_px_off', '1'); } } catch (e) { }
function saveSettings() { localStorage.setItem('srr_settings', JSON.stringify(SETTINGS)); }

// =============================== AUDIO ================================
const SFX = {
  ctx: null, master: null, muted: localStorage.getItem('srr_mute') === '1', nb: null, lastStep: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.32; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate; this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // ambient bed: filtered noise wind + slow pad
      const src = this.ctx.createBufferSource(); src.buffer = this.nb; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
      const g = this.ctx.createGain(); g.gain.value = 0.05; src.connect(f); f.connect(g); g.connect(this.master); src.start();
      const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = this.ctx.createGain(); lg.gain.value = 200; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
    } catch (e) { this.ctx = null; }
  },
  toggleMute() { this.muted = !this.muted; localStorage.setItem('srr_mute', this.muted ? '1' : '0'); if (this.master) this.master.gain.value = this.muted ? 0 : 0.32; },
  tone(f, d, type = 'sine', v = 0.25, f2 = null, delay = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay; const vary = 1 + (Math.random() - 0.5) * 0.1;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f * vary, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * vary), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02);
  },
  noise(d, v = 0.25, fq = 2000, fq2 = null, type = 'lowpass', delay = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.nb; const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(fq, t);
    if (fq2) f.frequency.exponentialRampToValueAtTime(fq2, t + d);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  },
  play(n, x, y) {
    if (!this.ctx) return;
    if (x !== undefined && G.player) { const dd = dist(x, y, G.player.x, G.player.y); if (dd > 900) return; }
    switch (n) {
      case 'swing': this.noise(0.09, 0.12, 3000, 800, 'bandpass'); break;
      case 'hit': this.noise(0.06, 0.35, 1800, 200); this.tone(160, 0.06, 'square', 0.08, 80); break;
      case 'heavy': this.noise(0.16, 0.5, 1200, 90); this.tone(90, 0.2, 'sawtooth', 0.2, 40); break;
      case 'block': this.tone(700, 0.07, 'square', 0.1, 500); this.noise(0.05, 0.15, 4000); break;
      case 'parry': this.tone(1400, 0.18, 'triangle', 0.25, 2200); this.tone(2100, 0.2, 'sine', 0.15, 2800, 0.03); break;
      case 'break': this.tone(300, 0.3, 'sawtooth', 0.2, 80); this.noise(0.25, 0.3, 900, 100); break;
      case 'dash': this.noise(0.18, 0.2, 600, 3000, 'bandpass'); break;
      case 'arrow': this.tone(900, 0.12, 'triangle', 0.12, 300); break;
      case 'cero': this.tone(120, 0.6, 'sawtooth', 0.22, 600); this.noise(0.6, 0.25, 500, 3000, 'bandpass'); break;
      case 'kido': this.tone(500, 0.25, 'square', 0.12, 1600); break;
      case 'crate': this.noise(0.2, 0.4, 900, 150); this.tone(140, 0.12, 'square', 0.1, 70); break;
      case 'explode': this.noise(0.7, 0.7, 700, 40); this.tone(60, 0.6, 'sawtooth', 0.35, 25); break;
      case 'grip': this.tone(200, 0.5, 'sawtooth', 0.15, 60); this.tone(400, 0.4, 'sine', 0.15, 900, 0.1); break;
      case 'down': this.tone(330, 0.35, 'triangle', 0.2, 110); break;
      case 'collect': [523, 659, 784].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.15, null, i * 0.05)); break;
      case 'combo': [660, 880, 1175].forEach((f, i) => this.tone(f, 0.08, 'square', 0.08, null, i * 0.04)); break;
      case 'level': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'square', 0.1, null, i * 0.09)); break;
      case 'fail': this.tone(300, 0.4, 'sawtooth', 0.15, 90); this.noise(0.3, 0.2, 600, 100); break;
      case 'ui': this.tone(880, 0.04, 'square', 0.06); break;
      case 'transform': this.tone(110, 1.2, 'sawtooth', 0.2, 880); this.noise(1.0, 0.3, 300, 5000, 'bandpass'); break;
      case 'splash': this.noise(0.25, 0.25, 1500, 300, 'bandpass'); break;
      case 'slam': this.noise(0.25, 0.5, 500, 60); this.tone(70, 0.25, 'square', 0.25, 35); break;
    }
  },
  step(surface) {
    if (!this.ctx) return; const t = performance.now(); if (t - this.lastStep < 260) return; this.lastStep = t;
    const m = { grass: [900, 'lowpass', .06], tallgrass: [1400, 'bandpass', .08], road: [2500, 'highpass', .05], floor: [2600, 'highpass', .05], bridge: [700, 'bandpass', .09],
      sand: [1800, 'bandpass', .07], darksand: [1600, 'bandpass', .07], mud: [300, 'lowpass', .12], water: [1300, 'bandpass', .14], snow: [2200, 'bandpass', .07], ice: [4200, 'highpass', .05], cave: [600, 'lowpass', .07], glass: [5000, 'highpass', .04] }[surface] || [1000, 'lowpass', .06];
    this.noise(0.07, m[2], m[0], null, m[1]);
  },
};

// =============================== INPUT ================================
const Input = { keys: new Set(), pressed: new Set(), mx: 0, my: 0, m1: false, m1p: false, m1r: false, m2p: false, kHold: 0 };
function typingTarget(e) { return e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'); }
addEventListener('keydown', (e) => {
  if (typingTarget(e)) return;
  SFX.init();
  if (e.ctrlKey && e.code === 'KeyK') { e.preventDefault(); Input.pressed.add('CtrlK'); return; }
  if (e.ctrlKey && e.code === 'KeyX') { e.preventDefault(); Input.pressed.add('CtrlX'); return; }
  if (e.ctrlKey && e.code === 'KeyV') { e.preventDefault(); Input.pressed.add('CtrlV'); return; }
  if (['F3', 'Tab', 'Space', 'ArrowUp', 'ArrowDown', 'KeyF'].includes(e.code) || (e.code.startsWith('Digit') && !e.ctrlKey)) e.preventDefault();
  if (!e.repeat) Input.pressed.add(e.code);
  Input.keys.add(e.code);
});
addEventListener('keyup', (e) => { Input.keys.delete(e.code); });
addEventListener('blur', () => { Input.keys.clear(); Input.m1 = false; });
const down = (c) => Input.keys.has(c);
const press = (c) => Input.pressed.has(c);
