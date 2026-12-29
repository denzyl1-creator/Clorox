
// =============================== PROPS ================================
// per-world look for breakable props (crate / barrel / boulder)
function propTheme(mapId, type) { const T = { soulsociety: 'ss', tutorial: 'ss', training: 'ss', basement: 'ss', hueco: 'hm', menosforest: 'hm', wandenreich: 'wr', karakura: 'kk' }[mapId] || 'def';
  const C = { ss: { crate: '#c62828', barrel: '#a1887f', boulder: '#6d8f5e' }, hm: { crate: '#efebe9', barrel: '#b2ebf2', boulder: '#f5f5f5' }, wr: { crate: '#90a4ae', barrel: '#82b1ff', boulder: '#e1f5fe' }, kk: { crate: '#c8a26a', barrel: '#1565c0', boulder: '#9e9e9e' }, def: { crate: '#e08e3c', barrel: '#b23a2e', boulder: '#8d8d8d' } };
  return { theme: T, chip: (C[T] || C.def)[type] || '#aaa' }; }
class Prop {
  constructor(W, type, x, y) {
    const D = { crate: [20, 3, 30], barrel: [16, 2, 18], boulder: [30, 14, 0] }[type];
    this.type = type; this.W = W; this.body = W.phys.addBody(new Body(x, y, D[0], D[1], type, this)); this.hp = D[2]; this.maxHp = D[2]; this.dead = false; this.flash = 0; this.rot = (x * 7 + y * 3) % 0.6 - 0.3;
  }
}

// =============================== WORLD ================================
// Owns one loaded map: physics, entities, effects, spawners. Game modes
// hook in through G.mode (see Modes section).
class World {
  constructor(mapId, modeName) {
    this.map = MAPS[mapId]; this.mapId = mapId; this.modeName = modeName; this.time = 0;
    this.phys = new PhysicsWorld(this, this.map.w, this.map.h);
    this.fighters = []; this.props = []; this.projectiles = []; this.particles = []; this.texts = []; this.decals = []; this.npcs = [];
    this.pickups = []; this.fields = []; this.timers = []; this.trees = []; this.bushes = []; this.rocks = []; this.lanterns = []; this.crystals = []; this.roofs = []; this.landmarks = [];
    this.camps = []; this.boss = null; this.bossRespawn = 0; this.leaves = []; this.platforms = []; this.spikes = [];
    this.buildTerrain(); MapLoader.load(this); this.placeExtras(); this.buildShops(); this.nav = new Pathfinder(this);
    this.corpses = []; this.huntT = 12; this.hazards = []; this.pluses = []; this.plusT = 1; this.plusInit = true;     { const L = this.map.lair, B2 = this.map.boss2, F = this.FIELD_BOSSES && this.FIELD_BOSSES[this.mapId] ? 1 : 0; this.npcs = this.npcs.filter((n) => !((L && dist(n.x, n.y, L.x, L.y) < L.r + 450) || (B2 && dist(n.x, n.y, B2[0], B2[1]) < 600))); } // no NPCs camp next to bosses
this.walkers = []; if ((modeName === 'free' || modeName === 'tutorial' || modeName === 'lostsoul') && mapId !== 'hueco') this.spawnWalkers();
    for (let i = 0; i < 40; i++) this.leaves.push({ x: Math.random(), y: Math.random(), s: Math.random() * 1 + 0.5, p: Math.random() * TAU });
  }
  // Alpha v15.1: every shop NPC stands in front of its own storefront, styled for the map
  buildShops() { this.shopBlds = []; const SHOP = { jeweler: 'Jeweller', apothecary: 'Apothecary', market: 'Market', shop: 'Shop', raidshop: 'Raid Exchange', trader: 'Weaponsmith', stylist: 'Stylist', bank: 'Bank', stylemaster: 'Dojo' };
    for (const n of this.npcs) { if (!SHOP[n.type] || n.roam) continue; const w = 150, h = 96, cx = n.x, cy = n.y - 40 - h / 2; let ok = true;
      for (const [fx, fy] of [[0, 0], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45], [0, -0.45], [0, 0.45]]) if (this.phys.pointBlocked(cx + fx * w, cy + fy * h, 4)) { ok = false; break; }
      if (!ok || this.shopBlds.some((b) => Math.abs(b.cx - cx) < w + 20 && Math.abs(b.cy - cy) < h + 20)) continue;
      this.phys.addStatic({ cx, cy, hw: w / 2, hh: h / 2, ang: 0, style: 'shopbld', kind: 'building' }); this.shopBlds.push({ cx, cy, w, h, label: n.shopName || SHOP[n.type], type: n.type }); } }
  // ---- terrain raster (for physics surface lookup; rendering is vector) ----
  buildTerrain() { // painted per shape bounding box (fast even on very large open-world maps)
    const M = this.map, c = 25; this.tc = c; this.tcols = Math.ceil(M.w / c); this.trows = Math.ceil(M.h / c); const C = this.tcols, R = this.trows; this.terr = new Array(C * R).fill(M.base);
    const box = (x0, y0, x1, y1, fn) => { const a = Math.max(0, Math.floor(x0 / c)), b = Math.min(C - 1, Math.floor(x1 / c)), e = Math.max(0, Math.floor(y0 / c)), f = Math.min(R - 1, Math.floor(y1 / c)); for (let y = e; y <= f; y++) for (let x = a; x <= b; x++) fn(x, y, x * c + c / 2, y * c + c / 2); };
    for (const z of M.zones || []) { if (z.r) box(z.r[0], z.r[1], z.r[0] + z.r[2], z.r[1] + z.r[3], (x, y, wx, wy) => { if (wx >= z.r[0] && wx <= z.r[0] + z.r[2] && wy >= z.r[1] && wy <= z.r[1] + z.r[3]) this.terr[y * C + x] = z.t; });
      else if (z.c) box(z.c[0] - z.c[2], z.c[1] - z.c[2], z.c[0] + z.c[2], z.c[1] + z.c[2], (x, y, wx, wy) => { if (dist(wx, wy, z.c[0], z.c[1]) <= z.c[2]) this.terr[y * C + x] = z.t; }); }
    for (const p of M.paths || []) for (let i = 0; i < p.p.length - 1; i++) { const A = p.p[i], B = p.p[i + 1], h = p.w / 2; box(Math.min(A[0], B[0]) - h, Math.min(A[1], B[1]) - h, Math.max(A[0], B[0]) + h, Math.max(A[1], B[1]) + h, (x, y, wx, wy) => { if (segDist(wx, wy, A[0], A[1], B[0], B[1]) <= h) this.terr[y * C + x] = p.t; }); }
  }
  terrainAt(x, y) {
    if (this.map.obby) return this.obbySurface(x, y) ? 'floor' : 'void';
    const ix = (x / this.tc) | 0, iy = (y / this.tc) | 0; if (ix < 0 || iy < 0 || ix >= this.tcols || iy >= this.trows) return this.map.base; return this.terr[iy * this.tcols + ix];
  }
  // Alpha v20.0: NPCs can be killed (melee / moves) and respawn after 45s
  hitNpcs(src, x, y, r, dmg) { if (!src || !src.isPlayer) return; for (const w of this.walkers || []) { if (w.deadT > this.time || dist(x, y, w.x, w.y) > r + 14) continue; w.deadT = this.time + 40; FX.burst(this, w.x, w.y, '#7f0000', 14, 220, 4, 0.6); FX.text(this, w.x, w.y - 30, pick(['Aaah!', 'Why?!']), '#fff', 11); } for (const n of this.npcs) { if (n.deadT > this.time || n.fighting) continue; if (n.type === 'aizen' && !n.fighting) { if (dist(x, y, n.x, n.y) > r + 18) continue; this.startAizenFight(n, src); continue; } if (dist(x, y, n.x, n.y) > r + 18) continue; if ((n._hitT || 0) > this.time) continue; n._hitT = this.time + 0.18;
      n.hp = (n.hp == null ? 60 : n.hp) - dmg; FX.text(this, n.x, n.y - 34, Math.round(dmg) + '', '#ffccbc', 12); if (n.roam || n.wander) n.fleeT = 3; FX.burst(this, n.x, n.y, '#b71c1c', 6, 160, 3, 0.3); n.say = pick(['Ow!', 'Hey!', 'Stop that!', 'Guards!']); n.sayT = 1.2;
      if (n.hp <= 0) { n.deadT = this.time + 45; n.hp = null; FX.burst(this, n.x, n.y, '#7f0000', 24, 260, 5, 0.8); FX.text(this, n.x, n.y - 50, n.name + ' was slain', '#ff5252', 14); SFX.play('grip', n.x, n.y); for (const st of this.phys.statics) if (st.kind === 'npc' && st.circle && Math.abs(st.cx - n.x) < 2 && Math.abs(st.cy - n.y) < 2) { st.dead = true; n._st = st; }
        this.delayed(45, () => { n.deadT = 0; if (n._st) n._st.dead = false; FX.pillar(this, n.x, n.y + 16, '#e1bee7', 26, 0.9, 160); FX.text(this, n.x, n.y - 40, n.name + ' is back', '#b9f6ca', 12); }); } } }
  // Alpha v21.0: hit Aizen and he fights back — inside Kyōka Suigetsu's sealed art
  startAizenFight(n, src) { if (n.fighting) return; n.fighting = true; n.deadT = this.time + 9999; for (const st of this.phys.statics) if (st.kind === 'npc' && st.circle && Math.abs(st.cx - n.x) < 2 && Math.abs(st.cy - n.y) < 2) { st.dead = true; n._st = st; }
    const gi = G.gradeIdx ? G.gradeIdx() : 0; const b = this.addFighter({ kind: 'rival', x: n.x, y: n.y, team: 'enemy', lvl: 20 + gi * 4, diff: 'hard', name: 'Sōsuke Aizen', hp: 3200 + gi * 900, element: 'Kyoka Suigetsu', color: '#f1c27d', outfit: '#fafafa', hair: 'Long', hairColor: '#3e2723', cape: 'Haori', capeColor: '#fafafa', leash: 9999 });
    b.isBoss = true; b.aizenBoss = true; b.marker = true; b.dmgMul *= 1.3; b.maxPosture = b.posture = 400; b.aiForm = 'shikai'; b.home = { x: n.x, y: n.y }; if (b.ai) { b.ai.D = { react: 0.2, parry: 0.3, block: 0.45, aggro: 3000, feint: 0.15, skill: 0.55 }; b.ai.target = src; } b.npcRef = n;
    G.showBanner('SŌSUKE AIZEN', '"Since when were you under the impression that you could strike me?"', '#b388ff', 3.5); SFX.play('transform'); FX.pillar(this, n.x, n.y + 20, '#7c4dff', 120, 1.6, 480);
    this.delayed(1.2, () => { if (!b.dead) castDomain(b, this, 'Kyoka Suigetsu'); });
    b.onDeath = () => { G.showBanner('AIZEN DEFEATED', 'The illusion breaks… he will return in 2 minutes', '#b388ff', 3.5); this.domains = (this.domains || []).filter((d) => d.owner !== b); G.addXp(2500); G.addKan(1500); const P = G.profile; P.hogyoku = (P.hogyoku || 0) + 2; G.aizenDrops(b); this.delayed(120, () => { n.fighting = false; n.deadT = 0; if (n._st) n._st.dead = false; FX.pillar(this, n.x, n.y + 16, '#b388ff', 30, 1, 200); }); };
    b.onLeave = () => { n.fighting = false; n.deadT = 0; if (n._st) n._st.dead = false; }; }
  inSafe(x, y) { for (const s of this.map.safe || []) if (dist(x, y, s[0], s[1]) < s[2]) return true; for (const n of this.npcs || []) if (!n.roam && !(n.deadT > this.time) && Math.abs(n.x - x) < 170 && Math.abs(n.y - y) < 170 && dist(n.x, n.y, x, y) < 170) return true; return false; } // v12.0: a small safe zone around every NPC
  inStorm(x, y) { for (const s of this.map.storms || []) if (dist(x, y, s[0], s[1]) < s[2]) return true; return false; }
  hidden(f) { return (HIDING[this.terrainAt(f.x, f.y)] || this.inStorm(f.x, f.y)) && !(f.state === 'attack'); }
  // ---- obby platforms ----
  obbySurface(x, y) {
    for (const p of this.platforms) { if (p.gone) continue; const r = p.cur; if (x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) return p; }
    return null;
  }
  // ---- spawning ----
  addFighter(o) { const f = new Fighter(this, o); this.fighters.push(f); if (!o.isPlayer && !o.noAI) f.ai = o.boss ? (o.kind === 'gatekeeper' ? new GateAI(f) : new BossAI(f)) : new AI(f, o); return f; }
  spawnProj(owner, type, ang, speed, dmg, kb, o = {}) { if (type === 'arrow' && owner && owner.race === 'quincy' && !o.bullet) { const gb = owner.element === 'X-Axis' ? 'sniper' : owner.wshape === 'gun' ? 'glock' : null; if (gb) { o = { ...o, bullet: gb, color: gb === 'sniper' ? '#4fc3f7' : '#ffe082' }; speed *= gb === 'sniper' ? 1.6 : 1.25; if (gb === 'sniper') o.pierce = Math.max(o.pierce || 0, 2); } } if (owner && owner._tier && owner._tierUntil > this.time && !o._ht) { const t = owner._tier; o = { ...o, _ht: true, r: (o.r || 10) * HOLLOW_TIER.size[t] }; if (t >= 3 && (type === 'cero' || type === 'bala')) o.color = '#1a1a1a'; if (t >= 3 && type === 'cero') o.pierce = (o.pierce || 6) + 6; } if (o.ox || o.oy) { const p0 = this.spawnProj(owner, type, ang, speed, dmg, kb, { ...o, ox: 0, oy: 0 }); const pr = this.projectiles[this.projectiles.length - 1]; if (pr) { pr.x += o.ox; pr.y += o.oy; } return p0; } if (owner && owner.isPlayer) { const sm = G.subMode(owner); if (sm) { const b = sm.replace(/^t(?=v|l)/, ''); if (b === 'vasto' && type === 'cero') { dmg *= 1.5; o = { ...o, r: (o.r || 20) * 1.4, color: '#1a1a1a', pierce: (o.pierce || 6) + 4 }; } else if (b === 'vizard') o = { ...o, color: '#b71c1c' }; else if (b === 'letzt') o = { ...o, color: '#ffffff' }; if (sm[0] === 't') o = { ...o, gold: true }; } } if (type === 'arrow' && owner && owner.race === 'quincy') owner.bowT = Math.max(owner.bowT || 0, 0.5);
    const off = owner.r + 6; this.projectiles.push({ x0: owner.x, y0: owner.y, owner, team: owner.team, type, x: owner.x + Math.cos(ang) * off, y: owner.y + Math.sin(ang) * off, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, ang, r: o.r || 5, dmg, kb, life: o.life || 1.5, max: o.life || 1.5, pierce: o.pierce || 0, hitSet: new Set(), color: o.color || owner.element && ELEMENTS[owner.element] && ELEMENTS[owner.element].color || null, status: o.status, crit: o.crit, heavy: o.heavy, gold: o.gold, homing: o.homing, bullet: o.bullet }); return this.projectiles[this.projectiles.length - 1];
    if (owner.isPlayer && Net.on()) Net.send({ t: 'p', map: this.mapId, ty: type, ang, sp: speed, r: o.r || 5, c: o.color || null });
  }
  delayed(t, fn, tele) { this.timers.push({ t, max: t, fn, tele }); }
  addBarrier(x, y, ang, t) { const s = this.phys.addStatic({ cx: x, cy: y, hw: 60, hh: 9, ang: ang + Math.PI / 2, style: 'barrier', kind: 'barrier', hp: 80, maxHp: 80 }); this.delayed(t, () => { s.dead = true; FX.burst(this, x, y, '#ffe082', 12, 160, 4, 0.5); }); }
  spawnDecoy(f) { const d = this.addFighter({ kind: f.kind, x: f.x, y: f.y, team: f.team, name: f.name, color: f.color, noAI: true, hp: 1, style: 'none', race: f.race }); d.decoy = true; d.ghost = 2; this.delayed(2, () => { if (!d.dead) { d.dead = true; this.phys.removeBody(d.body); } }); }
  nearestHostile(f, range) { let best = null, bd = range; for (const o of this.fighters) { if (!f.hostile(o) || !o.alive || o.dummy) continue; const d = dist(f.x, f.y, o.x, o.y); if (d < bd) { bd = d; best = o; } } return best; }
  // ---- combat resolution ----
  elementHitFx(E, x, y) { if (!E || E === 'None' || Math.random() < 0.35) return; const c = (ELEMENTS[E] && ELEMENTS[E].color) || '#fff';
    if (/Fire|Magma|Phoenix/.test(E)) { FX.burst(this, x, y, '#ffab40', 10, 220, 5, 0.45); FX.burst(this, x, y, '#fff59d', 5, 120, 3, 0.3); for (let i = 0; i < 4; i++) this.particles.push({ x: x + rand(-10, 10), y, vx: rand(-20, 20), vy: -rand(80, 160), life: 0.6, max: 0.6, size: 4, color: c, type: 'circle' }); }
    else if (/Ice|Snow|Frost/.test(E)) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.particles.push({ x, y, x2: x + Math.cos(a) * 26, y2: y + Math.sin(a) * 26, vx: 0, vy: 0, life: 0.35, max: 0.35, size: 3, color: '#e0f7fa', type: 'line' }); } FX.ring(this, x, y, c, 30, 0.3, 3); }
    else if (/Lightning|Thunder|Volt/.test(E)) { for (let i = 0; i < 3; i++) { const a = Math.random() * TAU; this.particles.push({ x, y, x2: x + Math.cos(a) * 45, y2: y + Math.sin(a) * 45, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 2, color: '#fffde7', type: 'line' }); } FX.burst(this, x, y, c, 8, 260, 2, 0.2, 'spark'); }
    else if (/Wind|Storm|Air/.test(E)) { FX.ring(this, x, y, '#e0f7fa', 40, 0.3, 2); FX.ring(this, x, y, '#b2ebf2', 24, 0.25, 2); }
    else if (/Water|Tide/.test(E)) FX.burst(this, x, y, c, 12, 180, 4, 0.5);
    else if (/Earth|Stone|Gravity|Weight/.test(E)) FX.burst(this, x, y, E === 'Gravity' ? '#7e57c2' : '#8d6e63', 8, 160, 6, 0.6, 'spark');
    else if (/Poison|Acid/.test(E)) for (let i = 0; i < 5; i++) this.particles.push({ x: x + rand(-14, 14), y: y + rand(-14, 14), vx: rand(-10, 10), vy: -rand(10, 40), life: 0.9, max: 0.9, size: 7, color: c, type: 'ghost' });
    else if (/Shadow|Dark|Ash/.test(E)) for (let i = 0; i < 4; i++) this.particles.push({ x: x + rand(-12, 12), y: y + rand(-12, 12), vx: 0, vy: -20, life: 0.8, max: 0.8, size: 12, color: E === 'Ash' ? '#9e9e9e' : '#1a1026', type: 'ghost' });
    else if (/Blood/.test(E)) FX.burst(this, x, y, '#b71c1c', 14, 200, 3, 0.5);
    else if (/Sound/.test(E)) { FX.ring(this, x, y, c, 34, 0.25, 2); FX.ring(this, x, y, c, 54, 0.35, 2); }
    else FX.burst(this, x, y, c, 8, 200, 3, 0.4, 'spark'); }
  applyHit(src, tgt, h) {
    if (src && src.shatterT > this.time && src.shatterAcc && tgt && tgt !== src && h && h.dmg && !h._shatRel) { src.shatterAcc.set(tgt, (src.shatterAcc.get(tgt) || 0) + h.dmg); FX.text(this, tgt.x, tgt.y - 30, '…', '#ce93d8', 12); h = { ...h, dmg: 0.01, kb: 0, _shatRel: true }; } // Kyōka Suigetsu Shatter stores damage
    if (tgt && tgt.absorbT > this.time && src && src !== tgt && h && h.dmg && !h._abs) { tgt.absorbPts = Math.min(tgt.absorbCap || 50, (tgt.absorbPts || 0) + 15); FX.text(this, tgt.x, tgt.y - 50, 'ABSORB ' + tgt.absorbPts, '#00bfa5', 12); h = { ...h, dmg: h.dmg * 0.5, _abs: true }; } // Assimilation Absorb
    if (tgt && (tgt.isBoss || tgt.fieldBoss || tgt.miniBoss) && src && src !== tgt && h && h.dmg && !h._dl) { const hp0 = tgt.hp; this.delayed(0, () => {}); h = { ...h, _dl: true }; const r0 = this.applyHit(src, tgt, h); const dealt = Math.max(0, hp0 - Math.max(0, tgt.hp)); if (dealt > 0) { tgt.dmgList = tgt.dmgList || {}; const nm = src.isPlayer ? (src.name || 'You') : src.summonBy && src.summonBy.isPlayer ? (src.summonBy.name || 'You') : (src.name || 'Unknown'); tgt.dmgList[nm] = (tgt.dmgList[nm] || 0) + dealt; } return r0; } // track damage per attacker on bosses
    if (h && h.dmg && tgt && tgt.isPlayer && src && !src.isPlayer && !src.isRemote && !h._newb && (G.profile.level || 1) < 15) h = { ...h, dmg: h.dmg * (0.7 + (G.profile.level || 1) * 0.02), _newb: true }; // new players take less damage from NPCs while learning
    if (h && h.dmg && !h._dom) { let m = 1; if (src && src.executionerT > this.time && tgt === src.executionerOf) m *= tgt.isBoss ? 1.6 : 3; if (src && src.domainBuff === 'empower') m *= 1.35; if (m !== 1) h = { ...h, dmg: h.dmg * m, _dom: true, unblockable: h.unblockable || src.executionerT > this.time }; }
    if (tgt && tgt.mirrorDomain > this.time && src && src !== tgt && h && h.dmg && !h._mir) { const back = h.dmg * 0.5; h = { ...h, dmg: h.dmg * 0.5 }; this.applyHit(tgt, src, { dmg: back, kb: 200, ang: Math.atan2(src.y - tgt.y, src.x - tgt.x), _mir: true }); FX.text(this, tgt.x, tgt.y - 50, 'REFLECTED', '#e0e0e0', 12); }
    if (tgt && tgt.counterT > this.time && src && src !== tgt && h && h.dmg && !h._ctr) { tgt.counterT = 0; FX.ring(this, tgt.x, tgt.y, tgt.counterCol || '#fff', 120, 0.4, 10); FX.text(this, tgt.x, tgt.y - 54, 'COUNTER!', tgt.counterCol || '#fff', 16); FX.shake(6); SFX.play('parry', tgt.x, tgt.y); this.applyHit(tgt, src, { dmg: tgt.counterDmg || 20, kb: 700, ang: Math.atan2(src.y - tgt.y, src.x - tgt.x), heavy: true, unblockable: true, _ctr: true }); if (src.stunFor && !src.isBoss) { src.state = 'stun'; src.stateT = Math.max(src.stateT || 0, 0.8); } return 'parry'; } // counter stances (Objection!, Cero Doble, Brilliance Counter)
    if (h && h.dmg && src && !h._kit) { let m = 1; if (src.crests > 0) m *= 1 + src.crests * 0.1; if (src.inkedT > this.time) m *= 0.8; if (m !== 1) h = { ...h, dmg: h.dmg * m, _kit: true }; } // Royal crests add power; Inked foes hit weaker
    if (tgt && tgt.swiftT > this.time && tgt.swiftN > 0 && src && src !== tgt && h && h.dmg) { tgt.swiftN--; const a = Math.random() * TAU; this.particles.push({ x: tgt.x, y: tgt.y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: tgt.r, color: 'rgba(105,240,174,.7)', type: 'ghost' }); tgt.body.x += Math.cos(a) * 90; tgt.body.y += Math.sin(a) * 90; tgt.body.px = tgt.body.x; tgt.body.py = tgt.body.y; FX.text(this, tgt.x, tgt.y - 50, tgt.swiftN + ' Swift Dodge' + (tgt.swiftN === 1 ? '' : 's') + ' Left', '#69f0ae', 12); tgt.speedTier = Math.min(45, (tgt.speedTier || 0) + 9); tgt.speedTierT = this.time + 6; return 'dodge'; } // Nimble: Swift Movements
    if (tgt && tgt.mirrorT > this.time && src && src !== tgt && h && h.dmg && Math.abs(angDiff(Math.atan2(src.y - tgt.y, src.x - tgt.x), tgt.mirrorAng || tgt.aim)) < 1.4) { tgt.mirrorT = 0; FX.shards(this, tgt.x + Math.cos(tgt.aim) * 40, tgt.y + Math.sin(tgt.aim) * 40, '#e1f5fe', 60, 0.6, 9); FX.text(this, tgt.x, tgt.y - 50, 'REFLECT', '#e1f5fe', 15); if (src.alive && !src.dead) { this.applyHit(tgt, src, { dmg: 10 * (tgt.dmgMul || 1) + h.dmg, kb: 500, ang: Math.atan2(src.y - tgt.y, src.x - tgt.x), unblockable: true }); src.stunFor && src.stunFor(1.2, 'STUNNED'); } return 'parry'; } // Ice Mirror
    if (src && src.isPlayer && src.element === 'Blood' && h && h.dmg && tgt !== src) src.bloodMeter = Math.min(100, (src.bloodMeter || 0) + 3); // Blood Meter fills on hits
    if (tgt && tgt.hyperT > this.time && h) { const st0 = tgt.state, r0 = (() => { const ht = tgt.hyperT; tgt.hyperT = 0; const r1 = this.applyHit(src, tgt, { ...h, kb: 0 }); tgt.hyperT = ht; return r1; })(); if (tgt.state === 'stun' && st0 !== 'stun') { tgt.state = st0; tgt.stateT = 0; } return r0; }
    if (src && tgt && h && h.dmg && src.element && !h._efx) { h = { ...h, _efx: true }; this.elementHitFx(src.element, tgt.x, tgt.y); }
    if (tgt && tgt.returnShield > 0) { if (Math.random() < 0.3) FX.text(this, tgt.x, tgt.y - 40, 'SHIELDED', '#80d8ff', 12); return 'none'; } // returning-player shield
    if (h && h.dmg && !h._nerf) { h = { ...h, dmg: h.dmg * 0.8 * (src && src.pressureBuff || 1) * (tgt && tgt.exposedT > this.time ? 1.5 : 1), _nerf: true }; // global damage nerf: everyone deals 20% less, same playstyles
      if (tgt && tgt.isPlayer && src && src !== tgt) { const now = this.time; tgt._atk = tgt._atk || new Map(); tgt._atk.set(src, now); for (const [k, v] of tgt._atk) if (now - v > 2.5 || k.dead) tgt._atk.delete(k); const n = tgt._atk.size;
        if (n >= 3) { h.dmg *= Math.max(0.35, 1.6 / n); if (h.kb) h.kb *= 0.6; if (!(tgt._teamT > now)) { tgt._teamT = now + 1.5; FX.text(this, tgt.x, tgt.y - 54, 'ANTI-TEAM ×' + n, '#80d8ff', 13); } } // anti-gank: 3+ attackers deal much less
        tgt._burst = (tgt._burst || []).filter((q) => now - q[0] < 2); tgt._burst.push([now, h.dmg]); const bd = tgt._burst.reduce((a, q) => a + q[1], 0);
        if (n >= 3 && bd > tgt.maxHp * 0.35 && !(tgt._breakCd > now)) { tgt._breakCd = now + 12; tgt.iframes = Math.max(tgt.iframes, 1.3); if (tgt.stun) tgt.stun = 0; tgt.state = tgt.state === 'stun' ? 'idle' : tgt.state; FX.ring(this, tgt.x, tgt.y, '#80d8ff', 120, 0.5, 6); FX.text(this, tgt.x, tgt.y - 70, 'BREAKAWAY!', '#80d8ff', 16); } } }
    if (src && src.isPlayer && h && h.dmg && !h._cb) { const cb = G.combo.bonus() * ((src._comboBoostT || 0) > this.time ? src._comboBoost || 1 : 1); if (cb > 1) h = { ...h, dmg: h.dmg * cb, _cb: true }; } // combo damage bonus
    if (src && src._tier && src._tierUntil > this.time && h && h.dmg && !h._ht) { h = { ...h, dmg: h.dmg * HOLLOW_TIER.dmg[src._tier], _ht: true }; } // evolved Hollow skills hit harder
    if (tgt.isRemote) return Net.hitRemote(this, src, tgt, h);
    const C = CONFIG.combat; if (!tgt.alive || tgt.decoy && tgt.dead) return 'none';
    if (tgt.decoy) { tgt.dead = true; this.phys.removeBody(tgt.body); FX.burst(this, tgt.x, tgt.y, '#fff', 14, 200, 5, 0.4); return 'decoy'; }
    if (tgt.iframes > 0) { FX.text(this, tgt.x, tgt.y - 30, 'Dodge', '#e0f7fa', 13); return 'dodge'; }
    // AIR COMBAT (Hakuda only): airborne targets can only be struck by Hakuda fighters (explosions still hit)
    const hakuda = src && src.styleName === 'hakuda' && !(h.proj && h.proj.type !== 'bala');
    if (tgt.airT > 0 && src && !hakuda) { if (Math.random() < 0.5) FX.text(this, tgt.x, tgt.y - 50, 'Miss (airborne)', '#b0bec5', 12); return 'miss'; }
    if (hakuda && tgt.airT > 0 && !tgt.isBoss) { // juggle: keep them up, slam them down with the finisher
      src.airHits = (src.airHits || 0) + 1; tgt.airCombo = (tgt.airCombo || 0) + 1;
      if (h.launch || h.heavy) { tgt.airT = 0; tgt.z = 0; h = { ...h, dmg: h.dmg * 1.6, kb: 300, heavy: true, unblockable: true }; FX.text(this, tgt.x, tgt.y - 60, 'AIR SLAM!', '#ffab40', 22); FX.ring(this, tgt.x, tgt.y, '#ffe0b2', 90, 0.4, 8); this.decals.push({ x: tgt.x, y: tgt.y, r: 40, type: 'crack', t: 15, a: Math.random() * 6 }); FX.shake(9); SFX.play('slam', tgt.x, tgt.y); }
      else { tgt.airT = Math.min(1.6, tgt.airT + 0.4); h = { ...h, dmg: h.dmg * 1.2, kb: h.kb * 0.15, unblockable: true }; FX.text(this, tgt.x, tgt.y - 70, 'AIR x' + tgt.airCombo, '#ffe082', 15); }
    }
    const launchNow = hakuda && h.launch && !(tgt.airT > 0) && !tgt.isBoss && !tgt.dummy;
    if (src && src.state === 'downed') return 'none';
    const fromAng = src ? Math.atan2(src.y - tgt.y, src.x - tgt.x) : h.ang + Math.PI; const facing = Math.abs(angDiff(tgt.aim, h.proj ? Math.atan2(-h.proj.vy, -h.proj.vx) : fromAng)) < 1.45;
    tgt.lastHitT = this.time; if (src) { tgt.lastHitBy = src; src.lastDealtT = this.time; }
    if (src && src.isPlayer && !tgt.isPlayer && !tgt.provoked) { tgt.provoked = true; for (const q of this.fighters) if (!q.isPlayer && q.team === tgt.team && q.race === tgt.race && dist(q.x, q.y, tgt.x, tgt.y) < 320) q.provoked = true; } // you started it
    if (tgt.ai) tgt.ai.onHit(src);
    // counter stance (Kendo) — auto parry + riposte
    if (tgt.counterT > 0 && src && !h.proj) { tgt.counterT = 0; SFX.play('parry'); FX.ring(this, tgt.x, tgt.y, '#b3e5fc', 60, 0.3, 5); FX.text(this, tgt.x, tgt.y - 40, 'COUNTER', '#b3e5fc', 20); src.stunFor(0.6); tgt.aim = fromAng; this.applyHit(tgt, src, { dmg: 16 * tgt.dmgMul * tgt.formMul('dmg'), kb: 700, ang: fromAng + Math.PI, heavy: true, crit: true, posture: 40 }); FX.hitstop(4); return 'parry'; }
    let dmg = h.dmg, blocked = false;
    if (tgt.blocking && facing && !h.unblockable) {
      if (this.time - tgt.blockStart <= C.parryWindow * (tgt.isPlayer ? ((G.profile.level || 1) < 25 ? 2.1 : 1.5) : 1)) { // PERFECT PARRY (wider window for players)
        tgt.posture = Math.min(tgt.maxPosture, tgt.posture + 35); tgt.reiatsu = Math.min(tgt.maxReiatsu, tgt.reiatsu + 12); tgt.stamina = Math.min(tgt.maxStamina || 100, (tgt.stamina || 0) + 15);
        if (tgt.isPlayer) { tgt.parryStacks = Math.min(3, (tgt.parryStacks || 0) + 1); tgt.parryChainT = this.time; FX.text(this, tgt.x, tgt.y - 62, 'NEXT HIT +' + tgt.parryStacks * 12 + '%', '#ffe082', 12);
          if (src && !h.proj && !src.isBoss) { src.posture -= src.maxPosture * 0.35; if (src.posture <= 0) { src.posture = src.maxPosture * 0.4; src.stunFor(1.8, 'EXPOSED'); src.exposedT = this.time + 2.2; FX.text(this, src.x, src.y - 50, 'EXPOSED', '#ff5252', 16); FX.shake(5); } }
          if (src && src.isBoss) src.posture -= 30;
          if (h.proj && src && h.proj.type !== 'beam') { const back = Math.atan2(src.y - tgt.y, src.x - tgt.x); this.spawnProj(tgt, h.proj.type === 'arrow' ? 'arrow' : 'bolt', back, 1100, (h.dmg || 8) * 1.2, 400, { r: 9, color: '#fffde7', life: 0.7 }); FX.text(this, tgt.x, tgt.y - 76, 'DEFLECT', '#fffde7', 13); } }
        if (src && !h.proj) src.stunFor(C.parryStun, 'Parried!'); SFX.play('parry', tgt.x, tgt.y); FX.ring(this, tgt.x + Math.cos(tgt.aim) * 20, tgt.y + Math.sin(tgt.aim) * 20, '#ffffff', 40, 0.25, 5); FX.burst(this, tgt.x + Math.cos(tgt.aim) * 22, tgt.y + Math.sin(tgt.aim) * 22, '#fffde7', 14, 300, 3, 0.3, 'spark');
        FX.text(this, tgt.x, tgt.y - 42, 'PARRY', '#fffde7', 22); FX.hitstop(3); if (tgt.isPlayer) { G.questEvent('parry'); G.combo.act('parry'); } return 'parry';
      }
      blocked = true; const pd = (h.dmg * C.postureMul + (h.posture || 0)) * (h.crit ? 2.5 : 1) * (tgt.isPlayer ? 1.35 : 1); tgt.posture -= pd; dmg *= C.blockTake; tgt.stamina -= 4; // plain blocking wears posture down — parry instead
      if (tgt.posture <= 0) { tgt.posture = 0; tgt.stunFor(C.postureBreakStun, 'GUARD BREAK'); SFX.play('break', tgt.x, tgt.y); FX.burst(this, tgt.x, tgt.y, '#ffd54f', 18, 260, 5, 0.5, 'spark'); FX.shake(5); blocked = false; tgt.posture = tgt.maxPosture * 0.4; }
      else { SFX.play('block', tgt.x, tgt.y); FX.burst(this, tgt.x + Math.cos(tgt.aim) * 20, tgt.y + Math.sin(tgt.aim) * 20, '#e3f2fd', 6, 160, 3, 0.25, 'spark'); }
    }
    { const el0 = h.element && ELEMENTS[h.element]; if (el0 && el0.dmg) dmg *= el0.dmg; if (el0 && el0.posture && !blocked) tgt.posture -= el0.posture; if (el0 && el0.posture && blocked) tgt.posture -= el0.posture * 1.5; }
    // bloodline defences
    if (tgt.clanPerk === 'senbon' && this.time - (tgt.senbonT || -99) > 15) { tgt.senbonT = this.time; dmg *= 0.5; FX.burst(this, tgt.x, tgt.y, '#f8bbd0', 12, 160, 4, 0.5); FX.text(this, tgt.x, tgt.y - 44, 'SENBONZAKURA', '#f8bbd0', 12); }
    if (tgt.clanPerk === 'balance' && Math.random() < 0.15) { dmg = 0; FX.text(this, tgt.x, tgt.y - 44, 'THE BALANCE', '#82b1ff', 13); }
    dmg *= tgt.defMul * tgt.formMul('def') * (tgt.buffs.ironskin > 0 ? 0.75 : 1) * (tgt.buffs.berserk > 0 ? 1.1 : 1) * (src && src.buffs && src.buffs.berserk > 0 ? 1.2 : 1);
    if (src && src.lifesteal && !blocked) src.hp = Math.min(src.maxHp, src.hp + dmg * src.lifesteal);
    if (src && src.isPlayer && h.crit) dmg *= 1 + (G.pstats.critBonus || 0);
    if (tgt.isPlayer && src && (src.isBoss || src.fieldBoss || src.miniBoss) && dmg > 0) { // v12.1 anti one-shot: bosses can't delete you in one go
      const cap = tgt.maxHp * (src.miniBoss ? 0.18 : 0.22); if (dmg > cap) dmg = cap;
      tgt._bw = (tgt._bw || []).filter((q) => this.time - q[0] < 1.5); const recent = tgt._bw.reduce((a2, q) => a2 + q[1], 0), win = tgt.maxHp * 0.4; if (recent + dmg > win) dmg = Math.max(0, win - recent) + Math.max(0, recent + dmg - win) * 0.15; tgt._bw.push([this.time, dmg]);
      if (tgt.hp > tgt.maxHp * 0.25 && tgt.hp - dmg <= 0) { dmg = tgt.hp - 1; tgt.iframes = Math.max(tgt.iframes, 1.2); FX.text(this, tgt.x, tgt.y - 70, 'ENDURED!', '#ffd54f', 16); } } // from above 25% HP a boss hit leaves you at 1 HP with brief i-frames
    if (src && src !== tgt && dmg > 0 && !tgt.isBoss) { tgt._cc = (tgt._cc || []).filter((q) => this.time - q < 2.6); tgt._cc.push(this.time); // v12.7 anti infinite combo
      if (tgt._cc.length >= 9 && !(tgt._ccBreakT > this.time)) { tgt._cc = []; tgt._ccBreakT = this.time + 6; tgt.iframes = Math.max(tgt.iframes, 1.2); if (tgt.state === 'stun') { tgt.state = 'idle'; tgt.stateT = 0; } tgt.airT = 0; tgt.posture = tgt.maxPosture; FX.ring(this, tgt.x, tgt.y, '#80d8ff', 140, 0.5, 8); FX.text(this, tgt.x, tgt.y - 60, 'COMBO BREAK!', '#80d8ff', 16); for (const o of this.fighters) if (o !== tgt && o.alive && !o.dead && dist(o.x, o.y, tgt.x, tgt.y) < 140) { const a3 = Math.atan2(o.y - tgt.y, o.x - tgt.x); o.body.vx += Math.cos(a3) * 700; o.body.vy += Math.sin(a3) * 700; o.body.kbT = 0.25; } } }
    tgt.hp -= dmg; tgt.flash = 0.12; if (!blocked) { tgt.posture -= dmg * 0.4 + (h.posture || 0) * 0.5; if (tgt.posture <= 0 && tgt.hp > 0 && !tgt.dummy) { tgt.posture = tgt.maxPosture * 0.5; tgt.stunFor(tgt.isBoss ? 2.2 : 1.2, 'POSTURE BROKEN'); SFX.play('break', tgt.x, tgt.y); FX.ring(this, tgt.x, tgt.y, '#ffd54f', tgt.r + 40, 0.4, 6); if (tgt.isBoss) { FX.shake(8); if (tgt.ai) { tgt.ai.state = 'move'; tgt.ai.t = 2.2; } } } }
    // mode bars fill only from DEALING a lot of damage (about 900+ at Grade 5, more as you climb); taking hits barely helps
    { const need = 900 + G.gradeIdx() * 300;
      if (src && src.isPlayer && src.race === 'hollow' && src.arrancar && src.form !== 'full' && src.form !== 'segunda') src.fullMeter = Math.min(100, (src.fullMeter || 0) + dmg / need * 140); // Full Resurrección bar
      if (tgt.isPlayer && tgt.race === 'hollow' && tgt.arrancar && tgt.form !== 'full' && tgt.form !== 'segunda') tgt.fullMeter = Math.min(100, (tgt.fullMeter || 0) + dmg / need * 15);
      if (src && src.isPlayer && !src.subOn) src.subMeter = Math.min(100, (src.subMeter || 0) + dmg / need * 70); if (tgt.isPlayer && !tgt.subOn) tgt.subMeter = Math.min(100, (tgt.subMeter || 0) + dmg / need * 10); // sub-mode gauge charges in combat
      if (src && src.isPlayer && G.profile.ultra) src.ultraMeter = Math.min(100, (src.ultraMeter || 0) + dmg / need * 45); if (tgt.isPlayer && G.profile.ultra) tgt.ultraMeter = Math.min(100, (tgt.ultraMeter || 0) + dmg / need * 8); // Ultra charge
      if (src && src.isPlayer && G.formFor('ult') && !(src.form && ULT_FORMS.includes(src.form))) src.bankaiMeter = Math.min(100, (src.bankaiMeter || 0) + dmg / need * 100);
      if (tgt.isPlayer && G.formFor('ult') && !(tgt.form && ULT_FORMS.includes(tgt.form))) tgt.bankaiMeter = Math.min(100, (tgt.bankaiMeter || 0) + dmg / need * 12);
      // Segunda has its own bar: it only fills while you are in Full Resurrección
      if (src && src.isPlayer && src.form && ULT_FORMS.includes(src.form)) { G.profile.ultDmg = (G.profile.ultDmg || 0) + dmg; if (G.HELL_ARC && ((src.form === 'full' && G.profile.unlocks.segunda) || (src.form === 'bankai' && G.profile.unlocks.truebankai))) src.segMeter = Math.min(100, (src.segMeter || 0) + dmg / (need * 1.6) * 100); } }
    if (src) { src.reiatsu = Math.min(src.maxReiatsu, src.reiatsu + dmg * 0.35); } tgt.reiatsu = Math.min(tgt.maxReiatsu, tgt.reiatsu + dmg * 0.2);
    const col = h.crit ? '#ffeb3b' : blocked ? '#90caf9' : (src && src.isPlayer) ? '#ffffff' : '#ff8a80';
    FX.text(this, tgt.x, tgt.y - tgt.r - 12, Math.max(1, Math.round(dmg)) + (h.crit ? '!' : ''), col, h.crit ? 24 : 17);
    FX.burst(this, tgt.x, tgt.y, tgt.beastBlood ? '#7e57c2' : (tgt.race === 'hollow' ? '#9575cd' : '#e53935'), h.heavy ? 12 : 6, h.heavy ? 320 : 200, 4, 0.45);
    { const cx = tgt.x + Math.cos(fromAng) * tgt.r * 0.7, cy = tgt.y + Math.sin(fromAng) * tgt.r * 0.7; const ec = h.element && ELEMENTS[h.element] ? ELEMENTS[h.element].color : null;
      FX.flash(this, cx, cy, blocked ? '#90caf9' : h.crit ? '#ffeb3b' : ec || '#ffffff', h.crit ? 54 : h.heavy ? 40 : 26, h.heavy ? 0.2 : 0.14);
      FX.burst(this, cx, cy, h.crit ? '#fff59d' : '#ffffff', h.heavy ? 10 : 5, h.heavy ? 380 : 220, 3, 0.22, 'spark');
      if (ec && !blocked) FX.burst(this, cx, cy, ec, 6, 160, 4, 0.4);
      if (h.heavy && !blocked) { FX.ring(this, tgt.x, tgt.y, h.crit ? '#ffeb3b' : '#ffffff', 60, 0.25, 4); if (this.decals.length < 140) this.decals.push({ x: tgt.x + rand(-10, 10), y: tgt.y + rand(-10, 10), r: rand(8, 16), type: 'blood', t: 10, a: Math.random() * 6, c: tgt.race === 'hollow' ? '74,20,140' : '140,10,10' }); }
      if (h.crit && src && src.isPlayer) { G.screenFlash = 0.1; G.flashColor = '#fff8e1'; } }
    if (!blocked) {
      const el = h.element ? ELEMENTS[h.element] : null; const ang = h.ang; let kb = h.kb * CONFIG.combat.knockbackMul * (el && el.kb || 1);
      if (h.proj && h.proj.type === 'sai') { const a2 = Math.atan2((src ? src.y : tgt.y) - tgt.y, (src ? src.x : tgt.x) - tgt.x); tgt.body.vx += Math.cos(a2) * 600 / tgt.body.mass; tgt.body.vy += Math.sin(a2) * 600 / tgt.body.mass; tgt.body.kbT = 0.3; tgt.stunFor(1.1, 'Bound'); }
      else { tgt.body.vx += Math.cos(ang) * kb / tgt.body.mass; tgt.body.vy += Math.sin(ang) * kb / tgt.body.mass; tgt.body.kbT = h.heavy ? 0.5 : 0.15; }
      if (tgt.state !== 'downed' && tgt.state !== 'stun' && !tgt.isBoss) { tgt.state = 'stun'; tgt.stateT = h.heavy ? C.heavyHitstun : C.hitstun; tgt.atk = null; tgt.cancelGrip(); }
      if (tgt.state === 'grip') tgt.cancelGrip();
      if (el && el.steal && src) { const heal = dmg * el.steal; src.hp = Math.min(src.maxHp, src.hp + heal); FX.burst(this, src.x, src.y, '#d32f2f', 4, 80, 3, 0.4); }
      if (el && el.drain && src) { tgt.reiatsu = Math.max(0, tgt.reiatsu - el.drain); src.reiatsu = Math.min(src.maxReiatsu, src.reiatsu + el.drain); }
      if (el && el.pull && src && !h.heavy) { const a3 = Math.atan2(src.y - tgt.y, src.x - tgt.x); tgt.body.vx = Math.cos(a3) * 180; tgt.body.vy = Math.sin(a3) * 180; }
      if (el) FX.burst(this, tgt.x, tgt.y, el.color, 5, 160, 4, 0.35);
      // elemental reactions with statuses already on the target
      if (el && h.element) { const E = eBase(h.element), sx = tgt.status; let tag = null;
        if ((E === 'Fire' || E === 'Magma') && sx.slow > 0) { tgt.hp -= dmg * 0.4; sx.slow = 0; tag = ['STEAM', '#eceff1']; FX.burst(this, tgt.x, tgt.y, '#eceff1', 14, 120, 8, 0.8); }
        else if ((E === 'Ice' || E === 'Water') && sx.burn > 0) { tgt.posture -= 30; sx.burn = 0; tag = [E === 'Ice' ? 'SHATTER' : 'QUENCH', '#80deea']; FX.burst(this, tgt.x, tgt.y, '#e1f5fe', 14, 260, 4, 0.5, 'spark'); }
        else if (E === 'Lightning' && sx.slow > 0) { tgt.stunFor(0.8, 'CONDUCT'); tag = ['CONDUCT', '#fff176']; for (const o of this.fighters) if (o !== tgt && src && src.hostile(o) && o.alive && dist(o.x, o.y, tgt.x, tgt.y) < 160) { o.hp -= dmg * 0.35; o.flash = 0.1; this.particles.push({ x: tgt.x, y: tgt.y, x2: o.x, y2: o.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 4, color: '#fff176', type: 'line' }); } }
        else if (E === 'Wind' && sx.burn > 0) { tag = ['FIRESTORM', '#ff7043']; for (const o of this.fighters) if (src && src.hostile(o) && o.alive && dist(o.x, o.y, tgt.x, tgt.y) < 170) o.status.burn = 3; FX.ring(this, tgt.x, tgt.y, '#ff7043', 170, 0.4, 5); }
        else if (E === 'Earth' && sx.slow > 0) { tgt.stunFor(0.7, 'PETRIFY'); tag = ['PETRIFY', '#a1887f']; }
        else if (E === 'Poison' && sx.burn > 0) { sx.bleed = 5; tgt.hp -= dmg * 0.25; tag = ['TOXIC FUMES', '#ba68c8']; }
        if (tag) { FX.text(this, tgt.x, tgt.y - 54, tag[0] + '!', tag[1], 17); SFX.play('break', tgt.x, tgt.y); } }
      if (el && el.status) { if (el.status === 'stun') { if (Math.random() < el.chance && !tgt.isBoss) tgt.stunFor(el.stunT || 0.6, el.word || 'Shock'); } else tgt.status[el.status] = 3; }
      if (h.ekWord && h.stun) FX.text(this, tgt.x, tgt.y - 40, h.ekWord, el ? el.color : '#fff', 13);
      if (h.status === 'burn') tgt.status.burn = 3; if (h.status === 'bleed') tgt.status.bleed = 3; if (h.status === 'slow') tgt.status.slow = 2.5;
      if (h.stun) tgt.stunFor(h.stun, 'Stunned');
      if (src && src.styleAnim === 'lightning' && Math.random() < 0.18 && !tgt.isBoss) { tgt.stunFor(0.4, 'SHUNKŌ'); FX.burst(this, tgt.x, tgt.y, '#fff59d', 10, 240, 3, 0.3, 'spark'); }
      if (src && src.styleAnim === 'heavy' && h.heavy) FX.shake(6);
      // bloodline perks on hit
      if (src && src.clanPerk) { const cp = src.clanPerk;
        if (cp === 'venom' && Math.random() < 0.2) tgt.status.bleed = Math.max(tgt.status.bleed, 3);
        if (cp === 'ryujin') { tgt.status.burn = Math.max(tgt.status.burn, 2); if (h.crit) { FX.ring(this, tgt.x, tgt.y, '#ff6d00', 90, 0.4, 7); for (const o of this.fighters) if (o !== tgt && src.hostile(o) && o.alive && dist(o.x, o.y, tgt.x, tgt.y) < 90) o.status.burn = 3; } }
        if (cp === 'fireworks' && h.crit) { tgt.status.burn = 3; FX.burst(this, tgt.x, tgt.y, '#ff7043', 14, 220, 5, 0.5); }
        if (cp === 'senescence') tgt.status.slow = Math.max(tgt.status.slow, 1.5);
        if (cp === 'ferocity' && h.crit && !tgt.isBoss) { const a2 = Math.atan2(tgt.y - src.y, tgt.x - src.x); tgt.body.vx += Math.cos(a2) * 900 / tgt.body.mass; tgt.body.vy += Math.sin(a2) * 900 / tgt.body.mass; tgt.body.kbT = 0.4; }
        if (cp === 'jail' && h.crit && !tgt.isBoss) { tgt.stunFor(1.2, 'QUINCY: VOLLSTÄNDIG JAIL'); FX.ring(this, tgt.x, tgt.y, '#bbdefb', 40, 0.8, 4); }
        if (cp === 'getsuga' && h.crit && !h.proj) this.spawnProj(src, 'getsuga', src.aim, 760, dmg * 0.8, 500, { pierce: 3, r: 18, color: '#4fc3f7' }); }
      if (h.crit && src && src.race === 'quincy') src.critRefill();
      if (src && src.buffs.shunko > 0 && Math.random() < 0.2) tgt.stunFor(0.5, 'Shock');
    }
    if (h.heavy || h.crit) { FX.hitstop(h.crit ? 4 : 3); FX.shake(h.crit ? 9 : 6); SFX.play('heavy', tgt.x, tgt.y); } else SFX.play('hit', tgt.x, tgt.y);
    if (tgt.isPlayer) { G.dmgFlash = 0.25; FX.shake(3); }
    if (src && src.isPlayer) { G.combo.hit(); G.stats.hits = (G.stats.hits || 0) + 1; if (tgt.dummy) G.stats.dummyHits = (G.stats.dummyHits || 0) + 1; if (h.crit && h.posture) G.stats.crit = (G.stats.crit || 0) + 1; }
    if (blocked && tgt.isPlayer) G.stats.block = (G.stats.block || 0) + 1;
    if (launchNow && !blocked && tgt.hp > 0 && tgt.state !== 'downed') { tgt.airT = 1.0; tgt.airCombo = 0; tgt.body.vx *= 0.15; tgt.body.vy *= 0.15; tgt.body.kbT = 0; tgt.atk = null; tgt.blocking = false; FX.text(this, tgt.x, tgt.y - 60, 'LAUNCHED!', '#ffe0b2', 20); FX.burst(this, tgt.x, tgt.y, '#ffffff', 10, 200, 4, 0.4, 'dust'); SFX.play('heavy', tgt.x, tgt.y); }
    if (tgt.hp <= 0) this.down(tgt, src);
    return blocked ? 'block' : 'hit';
  }
  down(f, by) {
    if (f.dead || f.state === 'downed') return;
    // James never kills: he sends you back to spawn
    if (f.isPlayer && by && by.isJames) { const sp = this.map.townSpawn || this.map.spawn; f.hp = f.maxHp; f.posture = f.maxPosture; f.status.bleed = f.status.burn = f.status.slow = 0; f.atk = null; f.state = 'idle'; f.iframes = 2; FX.burst(this, f.x, f.y, '#82b1ff', 30, 300, 6, 0.8);
      f.body.x = f.body.px = sp[0]; f.body.y = f.body.py = sp[1]; f.body.vx = f.body.vy = 0; G.cam.x = sp[0]; G.cam.y = sp[1]; G.showBanner('"NOT YET."', 'James the Quincy sends you back to spawn', '#82b1ff', 3); SFX.play('transform'); if (by.ai) by.ai.target = null; by.hp = Math.min(by.maxHp, by.hp + by.maxHp * 0.15); return; }
    if (f.dummy) { f.hp = f.maxHp; FX.text(this, f.x, f.y - 36, 'Dummy reset', '#ffe082', 14); if (by && by.isPlayer) G.questEvent('dummy'); return; }
    if (f.decoy) { f.dead = true; this.phys.removeBody(f.body); return; }
    f.hp = 0; f.state = 'downed'; f.downT = f.isPlayer ? CONFIG.combat.downedTime : (f.isBoss ? 20 : CONFIG.combat.downedAiTime); f.atk = null; f.blocking = false; f.cancelGrip(); f.endForm(); f.channel = null;
    f.baseR = f.body.r; f.body.r = Math.max(10, f.body.r * 0.65); f.status.bleed = f.status.burn = 0;
    // Hollows never need gripping (purified on defeat), and a Hollow that defeats something devours it.
    const open = G.mode.freeRoam || G.mode.name === 'tutorial'; const isHollow = (x) => x && !x.isRemote && (x.race === 'hollow' || (x.K && x.K.beast)) && !x.dummy && !x.isBoss;
    const eater = open && isHollow(by) && by.alive ? by : null, purify = open && !eater && isHollow(f) && !f.isPlayer;
    if (eater || purify) {
      G.onDowned(f, by);
      if (eater && f.isPlayer) G.lastDeathKind = 'devoured';
      if (eater) { FX.text(this, f.x, f.y - 46, 'DEVOURED', '#b388ff', 24); FX.burst(this, f.x, f.y, '#4a148c', 26, 260, 7, 0.8); eater.hp = Math.min(eater.maxHp, eater.hp + eater.maxHp * 0.25); eater.reiatsu = Math.min(eater.maxReiatsu, eater.reiatsu + 25); FX.text(this, eater.x, eater.y - 40, '+HP', '#b388ff', 16); }
      else { FX.text(this, f.x, f.y - 46, 'PURIFIED', '#e1f5fe', 22); FX.burst(this, f.x, f.y, '#e1f5fe', 22, 240, 6, 0.7); }
      this.kill(f, by); return;
    }
    SFX.play('down', f.x, f.y); FX.text(this, f.x, f.y - 40, 'DOWNED', '#ff5252', 20); FX.burst(this, f.x, f.y, '#b71c1c', 16, 220, 5, 0.6);
    G.onDowned(f, by);
  }
  kill(f, by) {
    if (f.dead) return; if (f.isRemote) Net.send({ t: 'grip', to: f.netId }); f.dead = true; f.state = 'dead'; this.phys.removeBody(f.body); SFX.play('grip', f.x, f.y); FX.burst(this, f.x, f.y, '#7f0000', 30, 300, 6, 0.9); FX.ring(this, f.x, f.y, '#ff1744', 80, 0.5, 6);
    FX.text(this, f.x, f.y - 50, by && by.isPlayer ? 'GRIPPED' : 'Gripped', '#ff1744', 24); FX.shake(5);
    if (!f.isPlayer && f.K && !f.dummy) this.dropLoot(f);
    if (f.onDeath) { try { f.onDeath(); } catch (e) { } }
    if (f.dmgList && (f.isBoss || f.fieldBoss || f.miniBoss)) { this._lastBossList = { name: f.name, dmgList: f.dmgList, t: this.time + 8 }; const top = Object.entries(f.dmgList).sort((a, b) => b[1] - a[1])[0]; if (f.aizenBoss) { /* Aizen has his own guaranteed drops */ } else if (top && G.player && (top[0] === G.player.name || top[0] === 'You')) { G.toastMsg('TOP DAMAGE on ' + f.name + ' — bonus loot!', '#e040fb'); G.uniqueDrop(f, true); } else if (G.player && f.dmgList[G.player.name]) G.uniqueDrop(f, false); }
    G.onKill(f, by);
  }
  dropLoot(f) {
    if (f.isBoss && f.lastHitBy && f.lastHitBy.isPlayer) { for (let i = 0; i < 8; i++) this.pickups.push({ x: f.x + rand(-40, 40), y: f.y + rand(-40, 40), type: 'kan', val: 12, t: 30 }); return; } // rewards granted directly (BOSS_LOOT)
    const ub = f.lastHitBy && f.lastHitBy.isPlayer && G.profile && G.profile.missions && G.profile.missions.some((m) => m.boost) ? 2.5 : 1; // Urahara missions boost drops
    const n = Math.round((f.isBoss ? 10 : f.elite ? 5 : 1 + (Math.random() < 0.4 ? 1 : 0)) * (ub > 1 ? 2 : 1));
    for (let i = 0; i < n; i++) this.pickups.push({ x: f.x + rand(-30, 30), y: f.y + rand(-30, 30), type: 'kan', val: Math.round(5 + f.lvl * 4 * (f.isBoss ? 3 : 1)), t: 30 });
    if (Math.random() < (f.isBoss ? 1 : f.elite ? 0.5 : 0.08) * ub) this.pickups.push({ x: f.x, y: f.y + 20, type: 'acc', t: 40, boss: f.isBoss });
    if (!f.isBoss && Math.random() < (f.elite || f.miniBoss ? 0.35 : 0.06)) this.pickups.push({ x: f.x + 15, y: f.y - 10, type: 'item', item: pick(CONSUMABLES).at(0), t: 40 }); // more drops: consumables
    if ((f.miniBoss || f.fieldBoss) && Math.random() < 0.3) this.pickups.push({ x: f.x - 15, y: f.y + 15, type: 'token', t: 60 });
    if (ub > 1 && Math.random() < 0.15) this.pickups.push({ x: f.x - 20, y: f.y + 10, type: 'item', item: pick(['reipill', 'soulcandy']), t: 40 });
    if (Math.random() < (f.isBoss ? 0.5 : f.elite ? 0.04 : 0.008) * ub) this.pickups.push({ x: f.x + 20, y: f.y, type: 'token', t: 40 });
    if (f.isBoss && Math.random() < 0.2) this.pickups.push({ x: f.x - 20, y: f.y, type: 'frag', t: 40 });
    if (Math.random() < 0.2) this.pickups.push({ x: f.x - 10, y: f.y - 15, type: 'heal', t: 25 });
  }
  damageProp(p, dmg, src, ang, kb) {
    const b = p.body; b.vx += Math.cos(ang) * kb / b.mass * 0.9; b.vy += Math.sin(ang) * kb / b.mass * 0.9; p.flash = 0.1;
    if (!p.maxHp) { FX.burst(this, b.x, b.y, '#9e9e9e', 3, 120, 4, 0.3); return; }
    p.hp -= dmg; FX.burst(this, b.x, b.y, propTheme(this.mapId, p.type).chip, 3, 120, 4, 0.3); SFX.play('hit', b.x, b.y);
    if (p.hp <= 0) this.breakProp(p, src);
  }
  breakProp(p, src) {
    if (p.dead) return; p.dead = true; this.phys.removeBody(p.body); const b = p.body; SFX.play('crate', b.x, b.y);
    FX.debris(this, b.x, b.y, propTheme(this.mapId, p.type).chip, 10);
    if (p.type === 'crate') { this.pickups.push({ x: b.x, y: b.y, type: 'kan', val: 8 + ((Math.random() * 10) | 0), t: 30 }); if (Math.random() < 0.25) this.pickups.push({ x: b.x + 12, y: b.y, type: 'heal', t: 30 }); if (Math.random() < 0.01) this.pickups.push({ x: b.x - 12, y: b.y, type: 'token', t: 30 }); if (Math.random() < 0.05) this.pickups.push({ x: b.x, y: b.y + 12, type: 'acc', t: 30 }); if (src && src.isPlayer) G.questEvent('crate'); }
    if (p.type === 'barrel') this.explode(b.x, b.y, src);
    // crates respawn after a while so the map stays alive
    this.delayed(45, () => { const np = new Prop(this, p.type, b.x, b.y); this.props.push(np); });
  }
  explode(x, y, src, r = 140, dmg = 34) {
    SFX.play('explode', x, y); FX.shake(12); FX.hitstop(3); FX.burst(this, x, y, '#ff9800', 30, 420, 9, 0.7); FX.burst(this, x, y, '#ffeb3b', 16, 260, 6, 0.5); FX.burst(this, x, y, '#555', 14, 160, 10, 1.1); FX.ring(this, x, y, '#fff3e0', r, 0.4, 10);
    this.decals.push({ x, y, r: r * 0.55, type: 'scorch', t: 30 });
    for (const f of this.fighters) { if (!f.alive) continue; const d = dist(x, y, f.x, f.y); if (d > r + f.r) continue; const fall = 1 - 0.6 * (d / r); const ang = Math.atan2(f.y - y, f.x - x); this.applyHit(null, f, { dmg: dmg * fall, kb: 1000 * fall, ang, heavy: true, unblockable: true, status: 'burn' }); if (src && src.isPlayer && f !== src) G.questEvent('barrelHit'); }
    for (const p of this.props) { if (p.dead) continue; const d = dist(x, y, p.body.x, p.body.y); if (d > r + p.body.r) continue; const ang = Math.atan2(p.body.y - y, p.body.x - x); if (p.type === 'barrel') this.delayed(0.15, () => { if (!p.dead) this.breakProp(p, src); }); else this.damageProp(p, dmg * (1 - d / r), src, ang, 900); }
    for (const s of this.phys.queryStatics(x, y, r)) if (s.hp && this.phys.circleVs(x, y, r * 0.6, s)) this.damageStatic(s, dmg * 2, true);
  }
  damageStaticsArea(x, y, r, dmg) { for (const s of this.phys.queryStatics(x, y, r)) if (s.hp && !s.bossOnly && this.phys.circleVs(x, y, r, s)) this.damageStatic(s, dmg, true); }
  damageStatic(s, dmg, big) {
    if (!s.hp || s.dead) return; if (s.tough && !big) { FX.burst(this, s.cx, s.cy, '#e0e0e0', 3, 100, 2, 0.2, 'spark'); return; } // sturdy scenery ignores light hits
    s.hp -= dmg; s.flash = 0.1; FX.burst(this, s.cx, s.cy, '#bfa27a', 4, 140, 4, 0.4);
    if (s.hp <= 0) { s.dead = true; if (s.link) s.link.dead = true; SFX.play(s.kind === 'tree' || s.kind === 'rock' ? 'slam' : 'crate', s.cx, s.cy);
      const col = { trunk: '#6d4c41', rock: '#9e9e9e', crystal: '#80deea', lantern: '#ffcc80', pillar: '#bdbdbd', furn: '#8d6e63', bwall: '#d7ccc8', fence: '#8d6e63' }[s.style] || '#90a4ae';
      FX.debris(this, s.cx, s.cy, col, s.kind === 'tree' ? 16 : 12); if (s.kind === 'tree') FX.burst(this, s.cx, s.cy - 20, '#43a047', 22, 220, 6, 0.9); FX.shake(3);
      if (s.tough) { const back = () => { if (this.fighters.some((f) => !f.dead && dist(f.x, f.y, s.cx, s.cy) < (s.r || Math.max(s.hw, s.hh)) + f.r + 10)) { this.delayed(5, back); return; } s.dead = false; s.hp = s.maxHp; if (s.link) s.link.dead = false; }; this.delayed(90, back); } } }
  onWallSlam(b, speed, st) {
    const f = b.owner; if (!f || !f.alive) return; if (!f.lastHitBy || f.lastHitBy === f || !f.lastHitBy.hostile || !f.lastHitBy.hostile(f) || this.time - (f.lastHitT || -9) > 0.7) return; // v11.9: only when an enemy knocked you into the wall
    const C = CONFIG.physics; const dmg = C.wallSlamDamage * (speed / C.wallSlamSpeed);
    f.hp -= dmg; f.lastHitT = this.time; FX.text(this, f.x, f.y - 46, 'WALL SLAM ' + Math.round(dmg), '#ffab40', 20); f.stunFor(C.wallSlamStun); SFX.play('slam', f.x, f.y); FX.shake(9); FX.hitstop(3);
    FX.debris(this, f.x, f.y, '#a1887f', 8); this.decals.push({ x: f.x, y: f.y, r: 26, type: 'crack', t: 20, a: Math.random() * 6 });
    if (st.hp) this.damageStatic(st, dmg * 3, true); if (f.lastHitBy && f.lastHitBy.isPlayer) G.questEvent('wallslam');
    if (f.hp <= 0) this.down(f, f.lastHitBy);
  }
  onPropImpact(b, speed) { const p = b.owner; if (p && p.maxHp && !p.dead) { p.hp -= speed * 0.04; if (p.hp <= 0) this.breakProp(p, null); } }
  onBodyImpact(a, b, speed) {
    for (const [x, y] of [[a, b], [b, a]]) {
      if (x.kbT <= 0 && x.kind === 'char') continue; const tgt = y.owner;
      if (y.kind === 'char' && tgt && tgt.alive && tgt !== x.owner && (x.kind !== 'char' || x.owner.team !== tgt.team || true)) { if (x.kind === 'char' && x.owner.team === tgt.team && !x.owner.isPlayer) continue; tgt.hurtRaw(speed * 0.015 * (x.mass), '#ffcc80'); if (Math.random() < 0.5) FX.text(this, tgt.x, tgt.y - 50, 'Collide!', '#ffcc80', 13); }
      else if (y.kind !== 'char' && tgt && tgt.maxHp && !tgt.dead) { tgt.hp -= speed * 0.03; if (tgt.hp <= 0) this.breakProp(tgt, x.owner && x.owner.lastHitBy); }
    }
  }
  // ---- ambient pedestrians walking the sidewalks (Karakura humans can't see or talk to you) ----
  spawnWalkers() {
    const roads = (this.map.paths || []).filter((p) => p.t === 'road' && p.p.length > 1); if (!roads.length) return; const id = this.mapId;
    const n = { karakura: 70, soulsociety: 18, wandenreich: 12, tutorial: 4 }[id] || 8; const skins = ['#ffdbac', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'];
    for (let i = 0; i < n; i++) { const p = pick(roads); const seg = (Math.random() * (p.p.length - 1)) | 0;
      let look;
      if (id === 'karakura') look = { race: 'lost', color: pick(skins), outfit: pick(['#1565c0', '#c62828', '#2e7d32', '#6a1b9a', '#424242', '#ef6c00', '#fafafa', '#00838f']), hair: pick(['Short', 'Long', 'Ponytail', 'Bun', 'Spiky', 'Twin Tails']), hairColor: pick(['#212121', '#3e2723', '#6d4c41', '#fdd835']), hat: Math.random() < 0.15 ? 'Bandana' : 'none' };
      else if (id === 'wandenreich') look = { race: 'quincy', color: pick(skins), cape: 'Cape', capeColor: '#fafafa', hair: pick(['Short', 'Long']), hairColor: pick(['#212121', '#90a4ae', '#fdd835']) };
      else look = Math.random() < 0.5 ? { race: 'shinigami', color: pick(skins), outfit: '#1b1b24', hair: pick(['Short', 'Bun', 'Spiky']), hairColor: '#212121' } : { race: 'lost', color: pick(skins), outfit: pick(['#8d6e63', '#a1887f', '#6d4c41']), hair: pick(['Short', 'Bun', 'None']), hairColor: '#3e2723', hat: Math.random() < 0.3 ? 'Straw Hat' : 'none' };
      this.walkers.push({ path: p, seg, t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, side: Math.random() < 0.5 ? 1 : -1, speed: rand(45, 70), look, x: 0, y: 0, aim: 0, say: null, sayT: 0, pause: 0, talks: id !== 'karakura' });
    }
  }
  // ---- townsfolk routines: stroll the sidewalks, glance around, stop to chat, go home and come back out ----
  updateWalkers(dt) {
    const p = G.player, turn = (w, ang, k) => { const d = Math.atan2(Math.sin(ang - w.aim), Math.cos(ang - w.aim)); w.aim += d * Math.min(1, dt * k); };
    const sidewalk = (w) => { const pts = w.path.p, a2 = pts[w.seg], b2 = pts[w.seg + 1], L2 = dist(a2[0], a2[1], b2[0], b2[1]) || 1, nx = -(b2[1] - a2[1]) / L2, ny = (b2[0] - a2[0]) / L2, off = w.path.w / 2 + 16; return [a2[0] + (b2[0] - a2[0]) * w.t + nx * off * w.side, a2[1] + (b2[1] - a2[1]) * w.t + ny * off * w.side]; };
    const goTo = (w, tx, ty, spd) => { const d = dist(w.x, w.y, tx, ty); if (d < 4) { w.x = tx; w.y = ty; w.moving = false; return true; } const st = Math.min(d, spd * dt); w.x += (tx - w.x) / d * st; w.y += (ty - w.y) / d * st; turn(w, Math.atan2(ty - w.y, tx - w.x), 10); w.moving = true; return false; };
    for (const w of this.walkers) { if (w.deadT > this.time) continue; w.moving = false; w.mode = w.mode || 'road'; if (p && Math.abs(p.x - w.x) > 2200 && Math.abs(p.y - w.y) > 0 && w.mode === 'road' && (w.skipT = (w.skipT || 0) + dt) < 0.25) continue; const dt0 = dt; w.skipT = 0;
      if (w.sayT > 0) { w.sayT -= dt; if (w.sayT <= 0) w.say = null; }
      // react to the player first (look at you / flee from fights)
      if (!(w.flee > 0) && p && w.mode !== 'inside' && dist(p.x, p.y, w.x, w.y) < 70) { turn(w, Math.atan2(p.y - w.y, p.x - w.x), 8); continue; }
      if (w.mode === 'chat') { w.chatT -= dt; if (w.buddy) turn(w, Math.atan2(w.buddy.y - w.y, w.buddy.x - w.x), 6); if (w.chatT <= 0 || w.flee > 0) { w.mode = 'road'; w.buddy = null; } continue; }
      // going home: walk to the door, step inside, potter about, then come back out to the same spot
      if (w.mode === 'route') { const tg = w.route[0]; if (goTo(w, tg[0], tg[1], w.flee > 0 ? 150 : w.speed * 0.9)) { w.route.shift(); if (!w.route.length) { if (w.after === 'inside') { w.mode = 'inside'; w.inT = rand(7, 16); w.wT = 0; } else { w.mode = 'road'; } } } continue; }
      if (w.mode === 'inside') { const r = w.home; w.inT -= dt; w.wT -= dt;
        if (w.flee > 0 || w.inT <= 0) { w.mode = 'route'; w.after = 'road'; w.route = [[r.cx, r.y + r.h - 34], [r.cx, r.y + r.h + 34], sidewalk(w)]; continue; }
        if (w.wT <= 0) { w.wT = rand(1.5, 3.5); for (let i = 0; i < 6; i++) { const x = rand(r.x + 30, r.x + r.w - 30), y = rand(r.y + 30, r.y + r.h - 40); if (!this.phys.pointBlocked(x, y, 12)) { w.goal = [x, y]; break; } } }
        if (w.goal && goTo(w, w.goal[0], w.goal[1], 40)) { w.goal = null; w.look = w.look; } if (!w.moving) { w.glT = (w.glT || 0) - dt; if (w.glT <= 0) { w.glT = rand(0.8, 2); w.glA = w.aim + rand(-1.2, 1.2); } turn(w, w.glA || w.aim, 3); } continue; }
      // idle pause: glance around
      if (w.pause > 0 && !(w.flee > 0)) { w.pause -= dt; w.glT = (w.glT || 0) - dt; if (w.glT <= 0) { w.glT = rand(0.6, 1.4); w.glA = w.aim + rand(-1.4, 1.4); } turn(w, w.glA, 4); continue; }
      if (!(w.flee > 0)) {
        if (Math.random() < dt * 0.04) { w.pause = rand(1.5, 3.5); w.glT = 0; continue; }
        // stop to chat with a passer-by
        if (Math.random() < dt * 0.5) for (const o of this.walkers) { if (o === w || o.mode !== 'road' || o.flee > 0 || (o.chatCd || 0) > this.time || (w.chatCd || 0) > this.time || dist(o.x, o.y, w.x, w.y) > 46) continue;
          const lines = this.mapId === 'karakura' ? [['Did you finish the homework?', 'Ugh, not yet…'], ['Weird weather lately.', 'I keep hearing strange noises at night.'], ['Want to grab ramen?', 'Sure, after work!']] : this.mapId === 'wandenreich' ? [['Report to the barracks.', 'Yes, sir.'], ['Cold today.', 'It is always cold here.']] : [['Heard about the Hollow attack?', 'Terrible business…'], ['The 11th are brawling again.', 'When are they not?'], ['Fine weather.', 'Good day for training.']];
          const L = pick(lines); { const dd = dist(o.x, o.y, w.x, w.y) || 1, ux = (w.x - o.x) / dd || 1, uy = (w.y - o.y) / dd; const mx = (w.x + o.x) / 2, my = (w.y + o.y) / 2; w.x = mx + ux * 19; w.y = my + uy * 19; o.x = mx - ux * 19; o.y = my - uy * 19; } w.mode = o.mode = 'chat'; w.buddy = o; o.buddy = w; w.chatT = o.chatT = rand(4, 7); w.chatCd = o.chatCd = this.time + 30; w.say = L[0]; w.sayT = 2.4; this.delayed(1.8, () => { if (o.mode === 'chat') { o.say = L[1]; o.sayT = 2.4; } }); break; }
        if (w.mode === 'chat') continue;
        // head home for a while (enterable houses near the sidewalk, reachable in a straight line)
        if (Math.random() < dt * 0.025 && this.interiors.length) { const homes = this.interiors.filter((r) => dist(w.x, w.y, r.cx, r.y + r.h) < 520 && this.phys.lineOfSight(w.x, w.y, r.cx, r.y + r.h + 34)); if (homes.length) { const r = pick(homes); w.home = r; w.mode = 'route'; w.after = 'inside'; w.route = [[r.cx, r.y + r.h + 34], [r.cx, r.y + r.h - 34]]; continue; } }
      }
      // stroll along the sidewalk, facing the way they walk
      const pts = w.path.p, a = pts[w.seg], b = pts[w.seg + 1], L = dist(a[0], a[1], b[0], b[1]) || 1; w.t += (w.dir * w.speed * dt) / L;
      if (w.t > 1) { if (w.seg < pts.length - 2) { w.seg++; w.t = 0; } else { w.t = 1; w.dir = -1; } } if (w.t < 0) { if (w.seg > 0) { w.seg--; w.t = 1; } else { w.t = 0; w.dir = 1; } }
      const [nx2, ny2] = sidewalk(w); if (dist(nx2, ny2, w.x, w.y) > 1) turn(w, Math.atan2(ny2 - w.y, nx2 - w.x), 9); w.moving = true; w.x = nx2; w.y = ny2;
    }
  }
  // ---- Hollow ecology: hunting parties raid rival packs; killers devour the fallen ----
  addCorpse(f, by) { this.corpses.push({ x: f.x, y: f.y, r: f.body.r, kind: f.kind, color: f.color, redeye: !!f.redeye, isBoss: f.isBoss, t: 25, eater: by && !by.isPlayer ? by : null, eatT: 0, forPlayer: !!(by && by.isPlayer) }); if (by && !by.isPlayer) by.eating = this.corpses[this.corpses.length - 1]; }
  // ---- Pluses: wandering lost souls with a Chain of Fate. Hollows eat them, Quincies destroy them, Shinigami send them on (Konsō) ----
  plusCap() { return { karakura: 5, soulsociety: 3, hueco: 2, wandenreich: 2 }[this.mapId] || 0; }
  spawnPlus(near) { const M = this.map, [cx, cy, R] = M.ring; let x, y; for (let k = 0; k < 20; k++) { const a = Math.random() * TAU, d = near ? rand(300, 1200) : Math.sqrt(Math.random()) * R * 0.9; x = (near ? near.x : cx) + Math.cos(a) * d; y = (near ? near.y : cy) + Math.sin(a) * d; if (dist(x, y, cx, cy) < R - 200 && !this.phys.pointBlocked(x, y, 14) && !['water', 'lava', 'void', 'pit'].includes(this.terrainAt(x, y))) break; }
    this.pluses.push({ x, y, a: Math.random() * TAU, t: rand(1, 4), skin: pick(['#ffdbac', '#f1c27d', '#e0ac69', '#c68642']), hair: pick(['Short', 'Long', 'Bun', 'Ponytail']), hairColor: pick(['#212121', '#3e2723', '#6d4c41', '#9e9e9e']), fear: 0, chain: rand(0.3, 1) }); }
  updatePluses(dt) { const cap = this.plusCap(); if (!cap || !(G.mode && G.mode.freeRoam)) return; if (this.plusInit) { this.plusInit = false; this.plusT = 300; for (let k = 0; k < Math.min(2, cap); k++) this.spawnPlus(k < 3 && G.player ? G.player : null); } this.plusT -= dt; if (this.plusT <= 0) { this.plusT = 300; if (this.pluses.length < cap && Math.random() < 0.6) { const n = 1 + (Math.random() < 0.4 ? 1 : 0); for (let k = 0; k < n; k++) this.spawnPlus(G.player && Math.random() < 0.6 ? G.player : null); } } // v12.9: a chance of lost souls every 5 minutes
    const pp = G.player; for (let i = this.pluses.length - 1; i >= 0; i--) { const s = this.pluses[i]; if (pp && dist(pp.x, pp.y, s.x, s.y) > 2600) continue; // perf: far souls idle
      s.scan = (s.scan || 0) - dt; if (s.scan <= 0) { s.scan = 0.25; s.hunter = null; let bd = 260; for (const f of this.fighters) { if (!f.alive || f.dead || f.isPlayer || f.race !== 'hollow' || f.arrancar || f.state === 'downed' || f.isBoss || Math.abs(f.x - s.x) > 260 || Math.abs(f.y - s.y) > 260) continue; const d = dist(f.x, f.y, s.x, s.y); if (d < bd) { bd = d; s.hunter = f; } } }
      let hunter = s.hunter && s.hunter.alive && !s.hunter.dead ? s.hunter : null, hd = hunter ? dist(hunter.x, hunter.y, s.x, s.y) : 260; if (hd > 300) hunter = null;
      if (!hunter) { const bz = (this._threats || []).find((q) => q.boss && dist(q.x, q.y, s.x, s.y) < q.r); if (bz) { s.fear = 1; const d2 = dist(bz.x, bz.y, s.x, s.y) || 1, nx = s.x + (s.x - bz.x) / d2 * 110 * dt, ny = s.y + (s.y - bz.y) / d2 * 110 * dt; if (!this.phys.pointBlocked(nx, ny, 12)) { s.x = nx; s.y = ny; } s.a = Math.atan2(s.y - bz.y, s.x - bz.x); if (Math.random() < dt * 0.5) FX.text(this, s.x, s.y - 34, pick(['Run!', 'It\'s huge!']), '#fff', 11); continue; } }
      if (hunter) { s.fear = 1; const d = hd || 1; if (hd < hunter.r + 16) { this.pluses.splice(i, 1); FX.burst(this, s.x, s.y, '#b0bec5', 14, 200, 5, 0.5); FX.text(this, s.x, s.y - 30, 'devoured', '#b388ff', 12); hunter.hp = Math.min(hunter.maxHp, hunter.hp + hunter.maxHp * 0.2);  continue; }
        if (!(hunter.ai && hunter.ai.target && hunter.ai.target.isPlayer)) { hunter.body.vx = (s.x - hunter.x) / d * 170; hunter.body.vy = (s.y - hunter.y) / d * 170; hunter.aim = Math.atan2(s.y - hunter.y, s.x - hunter.x); } const fx = (s.x - hunter.x) / d, fy = (s.y - hunter.y) / d; const nx = s.x + fx * 95 * dt, ny = s.y + fy * 95 * dt; if (!this.phys.pointBlocked(nx, ny, 12)) { s.x = nx; s.y = ny; } s.a = Math.atan2(fy, fx); if (Math.random() < dt * 0.6) FX.text(this, s.x, s.y - 34, pick(['Help!', 'No!', 'Get away!']), '#fff', 11); continue; }
      s.fear = Math.max(0, s.fear - dt); s.t -= dt; if (s.t <= 0) { s.t = rand(1.5, 4); s.a = Math.random() * TAU; s.still = Math.random() < 0.35; } if (s.still) continue; const nx = s.x + Math.cos(s.a) * 32 * dt, ny = s.y + Math.sin(s.a) * 32 * dt; if (this.phys.pointBlocked(nx, ny, 12) || dist(nx, ny, this.map.ring[0], this.map.ring[1]) > this.map.ring[2] - 150) s.a += Math.PI; else { s.x = nx; s.y = ny; } } }
  // v10.3: field bosses (giants that guard far regions) and mini-bosses (elite champions at camps); both respawn
  // v12.0 boss move sets: every boss telegraphs (red rings/lines) and then strikes with its own signature attacks
  bossMoves(bs) { const n = (bs.name || '').toLowerCase(), k = bs.kind || '';
    if (k === 'gatekeeper' || /jidanbo/.test(n)) return ['axeSweep', 'groundPound', 'shockLine'];
    if (bs.segs || /bawa/.test(n)) return ['burrow', 'tailSweep', 'acidSpit'];
    if (bs.isJames || /james|sternritter|kaiser/.test(n)) return ['heiligRain', 'blutDash', 'arrowFan'];
    if (/dragon|ry[uū]jin|hueso/.test(n)) return ['breath', 'wingGust', 'meteor'];
    if (/fisher/.test(n)) return ['lureClones', 'tendrilWhip', 'ceroBurst'];
    if (/aaroniero|echo/.test(n)) return ['ceroBurst', 'devour', 'tendrilWhip'];
    if (/kenpachi/.test(n)) return ['berserkSpin', 'shockLine', 'blutDash'];
    if (/gargoyle|frost/.test(n)) return ['iceSpikes', 'groundPound', 'wingGust'];
    if (/shrieker/.test(n)) return ['sonicScream', 'wingGust', 'ceroBurst'];
    if (/oni/.test(n)) return ['groundPound', 'axeSweep', 'berserkSpin'];
    return ['groundPound', 'ceroBurst', 'acidSpit']; }
  bossAct(bs, mv) { const P = G.player, W = this; if (!P) return; const tx = P.x, ty = P.y, a = Math.atan2(ty - bs.y, tx - bs.x), R = (r) => FX.ring(W, ...r);
    const hitC = (x, y, r, dmg, o = {}) => { for (const f of W.fighters) if (f !== bs && f.alive && !f.dead && bs.hostile(f) && dist(f.x, f.y, x, y) < r + f.r) W.applyHit(bs, f, { dmg: dmg * bs.dmgMul, kb: o.kb || 600, ang: Math.atan2(f.y - y, f.x - x), heavy: o.heavy, status: o.status, unblockable: o.ub }); };
    const warn = (x, y, r, t, c = '#ff1744') => { FX.ring(W, x, y, c, r, t, 2); W.particles.push({ x, y, vx: 0, vy: 0, life: t, max: t, size: r, color: 'rgba(255,23,68,.35)', type: 'ghost' }); };
    const line = (ang, len, t, dmg, c = '#ff1744') => { for (let i = 1; i <= 8; i++) warn(bs.x + Math.cos(ang) * i * len / 8, bs.y + Math.sin(ang) * i * len / 8, 34, t, c); W.delayed(t, () => { for (let i = 1; i <= 8; i++) { const x = bs.x + Math.cos(ang) * i * len / 8, y = bs.y + Math.sin(ang) * i * len / 8; FX.shards(W, x, y, c, 40, 0.5, 6); hitC(x, y, 40, dmg / 3, { heavy: true }); } FX.shake(8); }); };
    switch (mv) {
      case 'axeSweep': for (let i = -2; i <= 2; i++) warn(bs.x + Math.cos(a + i * 0.35) * 170, bs.y + Math.sin(a + i * 0.35) * 170, 60, 0.8); W.delayed(0.8, () => { for (const f of W.fighters) if (f !== bs && bs.hostile(f) && f.alive && dist(f.x, f.y, bs.x, bs.y) < 260 && Math.abs(angDiff(Math.atan2(f.y - bs.y, f.x - bs.x), a)) < 0.9) W.applyHit(bs, f, { dmg: 26 * bs.dmgMul, kb: 1100, ang: a, heavy: true }); FX.shake(10); SFX.play('heavy', bs.x, bs.y); }); break;
      case 'groundPound': warn(bs.x, bs.y, 230, 1.0); W.delayed(1.0, () => { FX.pillar(W, bs.x, bs.y + bs.r, '#ff5252', 120, 1, 260); FX.ring(W, bs.x, bs.y, '#ffffff', 240, 0.5, 12); FX.shake(14); hitC(bs.x, bs.y, 230, 24, { heavy: true, kb: 900 }); }); break;
      case 'shockLine': line(a, 520, 0.85, 36); break;
      case 'burrow': bs.invis = 1.6; bs.iframes = Math.max(bs.iframes, 1.6); warn(tx, ty, 120, 1.4, '#8d6e63'); W.delayed(1.4, () => { if (bs.dead) return; bs.body.x = bs.body.px = tx; bs.body.y = bs.body.py = ty; if (bs.segs) for (const sg of bs.segs) { sg.x = tx; sg.y = ty; } FX.burst(W, tx, ty, '#d7ccc8', 40, 400, 7, 0.8); FX.shake(14); hitC(tx, ty, 130, 30, { heavy: true, kb: 1000 }); }); break;
      case 'tailSweep': warn(bs.x, bs.y, 300, 0.9, '#76ff03'); W.delayed(0.9, () => { FX.ring(W, bs.x, bs.y, '#76ff03', 300, 0.4, 14); hitC(bs.x, bs.y, 300, 18, { kb: 1200 }); }); break;
      case 'acidSpit': for (let i = 0; i < 4; i++) { const x = tx + rand(-120, 120), y = ty + rand(-120, 120); warn(x, y, 70, 0.9, '#76ff03'); W.delayed(0.9, () => { FX.burst(W, x, y, '#76ff03', 18, 220, 5, 0.6); hitC(x, y, 70, 12, { status: 'poison', kb: 200 }); W.addHazard && W.addHazard(x, y, 60, 'Poison', 3, bs); }); } break;
      case 'heiligRain': for (let i = 0; i < 7; i++) { const x = tx + rand(-200, 200), y = ty + rand(-200, 200); W.delayed(i * 0.12, () => { warn(x, y, 60, 0.7, '#82b1ff'); W.delayed(0.7, () => { FX.pillar(W, x, y, '#82b1ff', 40, 0.6, 260); hitC(x, y, 60, 14, { ub: true, kb: 300 }); }); }); } break;
      case 'blutDash': line(a, 420, 0.6, 30, '#ff8a80'); W.delayed(0.6, () => { if (bs.dead) return; bs.body.vx = Math.cos(a) * 1600; bs.body.vy = Math.sin(a) * 1600; bs.body.kbT = 0.25; }); break;
      case 'arrowFan': W.delayed(0.5, () => { for (let i = -5; i <= 5; i++) W.spawnProj(bs, 'arrow', a + i * 0.09, 1000, 9 * bs.dmgMul, 260, { color: '#82b1ff' }); SFX.play('arrow', bs.x, bs.y); }); FX.ring(W, bs.x, bs.y, '#82b1ff', 70, 0.5, 4); break;
      case 'breath': for (let i = 1; i <= 6; i++) warn(bs.x + Math.cos(a) * i * 80, bs.y + Math.sin(a) * i * 80, 30 + i * 10, 0.8, '#ff9100'); W.delayed(0.8, () => { for (let k = 0; k < 14; k++) W.delayed(k * 0.06, () => { for (let i = 1; i <= 6; i++) { const x = bs.x + Math.cos(a) * i * 80, y = bs.y + Math.sin(a) * i * 80; if (k % 3 === 0) FX.burst(W, x, y, /ice|frost/.test((bs.name || '').toLowerCase()) ? '#b3e5fc' : '#ff7043', 4, 160, 6, 0.5); hitC(x, y, 30 + i * 10, 2, { kb: 120, status: 'burn' }); } }); }); break;
      case 'wingGust': warn(bs.x, bs.y, 360, 0.7, '#e0f7fa'); W.delayed(0.7, () => { for (const f of W.fighters) if (f !== bs && bs.hostile(f) && f.alive && dist(f.x, f.y, bs.x, bs.y) < 360) { const aa = Math.atan2(f.y - bs.y, f.x - bs.x); f.body.vx += Math.cos(aa) * 1400; f.body.vy += Math.sin(aa) * 1400; f.body.kbT = 0.4; f.lastHitBy = bs; f.lastHitT = W.time; } FX.ring(W, bs.x, bs.y, '#e0f7fa', 360, 0.5, 6); }); break;
      case 'meteor': for (let i = 0; i < 3; i++) { const x = tx + rand(-140, 140), y = ty + rand(-140, 140); warn(x, y, 110, 1.3); W.delayed(1.3, () => { FX.pillar(W, x, y, '#ff6d00', 90, 1, 320); FX.shake(12); hitC(x, y, 110, 26, { heavy: true }); }); } break;
      case 'lureClones': for (let i = 0; i < 3; i++) { const ang = i * TAU / 3, c = W.addFighter({ kind: 'h_tendril', x: tx + Math.cos(ang) * 240, y: ty + Math.sin(ang) * 240, team: bs.team, lvl: bs.lvl || 5, name: 'Lure', hp: 60 }); c.lifeT = 12; FX.burst(W, c.x, c.y, '#3e2723', 14, 200, 5, 0.5); } break;
      case 'tendrilWhip': for (let i = -1; i <= 1; i++) line(a + i * 0.35, 340, 0.7, 18, '#536dfe'); break;
      case 'ceroBurst': FX.ring(W, bs.x, bs.y, '#ff1744', 50, 0.6, 3); W.delayed(0.6, () => { for (let i = 0; i < 8; i++) W.spawnProj(bs, 'cero', i * TAU / 8 + W.time, 700, 14 * bs.dmgMul, 400, { r: 18, pierce: 3, color: '#ff1744' }); SFX.play('cero', bs.x, bs.y); }); break;
      case 'devour': warn(bs.x, bs.y, 200, 0.9, '#4a148c'); W.delayed(0.9, () => { for (const f of W.fighters) if (f !== bs && bs.hostile(f) && f.alive && dist(f.x, f.y, bs.x, bs.y) < 200) { W.applyHit(bs, f, { dmg: 16 * bs.dmgMul, kb: -600, ang: Math.atan2(f.y - bs.y, f.x - bs.x) }); bs.hp = Math.min(bs.maxHp, bs.hp + bs.maxHp * 0.03); } FX.ring(W, bs.x, bs.y, '#7c4dff', 200, 0.5, 10); }); break;
      case 'berserkSpin': warn(bs.x, bs.y, 180, 0.6); W.delayed(0.6, () => { for (let k = 0; k < 6; k++) W.delayed(k * 0.15, () => { FX.ring(W, bs.x, bs.y, '#ffd600', 180, 0.25, 8); hitC(bs.x, bs.y, 180, 7, { kb: 400 }); }); }); break;
      case 'iceSpikes': for (let i = 0; i < 6; i++) { const x = tx + Math.cos(i) * rand(0, 160), y = ty + Math.sin(i) * rand(0, 160); warn(x, y, 55, 0.9, '#b3e5fc'); W.delayed(0.9, () => { FX.shards(W, x, y, '#e1f5fe', 55, 0.8, 9); hitC(x, y, 55, 14, { kb: 200 }); for (const f of W.fighters) if (f !== bs && bs.hostile(f) && dist(f.x, f.y, x, y) < 55 && f.stunFor) f.stunFor(0.8, 'FROZEN'); }); } break;
      case 'sonicScream': warn(bs.x, bs.y, 320, 0.8, '#ce93d8'); W.delayed(0.8, () => { for (let k = 0; k < 3; k++) FX.ring(W, bs.x, bs.y, '#ce93d8', 160 + k * 80, 0.4 + k * 0.1, 6); hitC(bs.x, bs.y, 320, 12, { ub: true, kb: 500 }); if (P && dist(P.x, P.y, bs.x, bs.y) < 320) G.shake = 14; }); break; } }
  updateBossMoves(dt) { const L = [this.boss, this.boss2, ...((this.fieldBosses || []).map((e) => e.f))].filter((b) => b && !b.dead && b.alive && b.state !== 'downed'); const P = G.player; if (!P) return;
    for (const bs of L) { if (dist(bs.x, bs.y, P.x, P.y) > 720) continue; bs._bmT = (bs._bmT == null ? 2 : bs._bmT) - dt; if (bs._bmT > 0) continue; const mv = bs.bossMoves || (bs.bossMoves = this.bossMoves(bs)); bs._bmI = ((bs._bmI || 0) + 1) % mv.length; bs._bmT = (bs.phase2 ? 2.6 : 3.8) + Math.random(); FX.text(this, bs.x, bs.y - bs.r - 30, mv[bs._bmI].replace(/([A-Z])/g, ' $1').toUpperCase(), '#ff8a80', 13); this.bossAct(bs, mv[bs._bmI]); }
    for (const f of this.fighters) if (f.lifeT > 0) { f.lifeT -= dt; if (f.lifeT <= 0) this.expireSummon(f); } }
  expireSummon(f) { if (f.boomOnDeath) { FX.burst(this, f.x, f.y, f.color || '#fff', 20, 320, 6, 0.5); for (const t of this.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, f.x, f.y) < 110) this.applyHit(f, t, { dmg: 18 * (f.summonBy ? f.summonBy.dmgMul : 1), kb: 600, ang: Math.atan2(t.y - f.y, t.x - f.x) }); } f.hp = 0; f.dead = true; }
  get FIELD_BOSSES() { return { soulsociety: [['Kenpachi\'s Shadow', 'elite', '#424242', 'Berserk', 'shinigami'], ['Rukon Oni', 'h_brute', '#5d4037', null]], hueco: [['Grand Fisher', 'h_tendril', '#3e2723', null], ['Aaroniero\'s Echo', 'h_watcher', '#311b92', null]], wandenreich: [['Sternritter Kaiser', 'elite', '#eceff1', 'Lightning', 'quincy'], ['Frost Gargoyle', 'h_gargoyle', '#90a4ae', null]], karakura: [['Shrieker', 'h_winged', '#4a148c', null], ['Acidwire', 'h_spitter', '#33691e', null]] }; }
  get MINI() { return ['Fanged Champion', 'Bone Warden', 'Ravager', 'Blood Hunter', 'Pack Alpha', 'Masked Stalker', 'Hollow Knight', 'Iron Maw']; }
  spawnBigFoes() { const L = this.FIELD_BOSSES[this.mapId]; if (!L || !(G.mode && G.mode.freeRoam)) return; this.fieldBosses = []; this.minis = []; const [C, , R] = this.map.ring, gi = G.gradeIdx ? G.gradeIdx() : 0;
    L.forEach((d, i) => { const a = i * Math.PI + 0.8, x = C + Math.cos(a) * R * 0.72, y = C + Math.sin(a) * R * 0.72, sp = this.freeSpot(x, y, 0, 1200, 60); if (!sp) return; this.fieldBosses.push({ d, x: sp[0], y: sp[1], f: null, t: 0 }); });
    for (let i = 0; i < 4; i++) { const c = this.camps[(i * 7 + 3) % Math.max(1, this.camps.length)]; if (c) this.minis.push({ c, f: null, t: 2 + i * 3, n: this.MINI[(i + this.mapId.length) % this.MINI.length] }); } }
  makeFieldBoss(e) { const [nm, kind, col, el, race] = e.d, gi = G.gradeIdx ? G.gradeIdx() : 0; const f = this.addFighter({ kind, x: e.x, y: e.y, team: 'enemy', lvl: 8 + gi * 3, diff: 'hard', name: nm, hp: 1400 + gi * 400, element: el || undefined, color: col, race: race || undefined, leash: 800 });
    f.isBoss = true; f.fieldBoss = true; f.lvl = 70; f.marker = true; f.vscale = 1.7; f.body.r *= 1.5; f.body.mass *= 3; f.dmgMul *= 1.3; f.maxPosture = f.posture = 280; f.home = { x: e.x, y: e.y }; if (f.ai) f.ai.D = { ...CONFIG.ai.hard, aggro: 520 }; e.f = f; }
  miniDead(f) { const m = (this.minis || []).find((q) => q.f === f); if (m) { m.f = null; m.t = 90; } }
  updateBigFoes(dt) { if (!this.fieldBosses) { this.spawnBigFoes(); if (!this.fieldBosses) return; }
    for (const e of this.fieldBosses) { if (e.f && !e.f.dead) continue; if (e.f && e.f.dead) { e.f = null; e.t = 150; } e.t -= dt; if (e.t <= 0) this.makeFieldBoss(e); }
    for (const m of this.minis) { if (m.f && !m.f.dead) continue; if (m.f && m.f.dead) { m.f = null; m.t = 90; } m.t -= dt; if (m.t > 0) continue; const gi = G.gradeIdx ? G.gradeIdx() : 0, k = m.c.kind === 'rival' || m.c.kind === 'bandit' || m.c.kind === 'ronin' ? m.c.kind : 'h_' + pick(Object.keys(HOLLOW_TYPES));
      const f = this.addFighter({ kind: k, x: m.c.x + 40, y: m.c.y, team: 'wild', lvl: (m.c.lvl || 3) + 3 + gi * 2, name: m.n, hp: 420 + gi * 140 }); f.miniBoss = true; f.marker = true; f.vscale = 1.35; f.body.r *= 1.25; f.dmgMul *= 1.2; f.home = { x: m.c.x, y: m.c.y }; f.leash = m.c.r + 500; m.f = f; } }
  updateHollowEcology(dt) { this.updatePluses(dt); if (G.mode && G.mode.freeRoam && this.map.coreR) this.updateBigFoes(dt);
    for (let i = this.corpses.length - 1; i >= 0; i--) { const c = this.corpses[i]; c.t -= dt; const e = c.eater;
      if (e && !e.dead && e.alive && e.state !== 'downed' && dist(e.x, e.y, c.x, c.y) < 140) { c.eatT += dt; if (Math.random() < dt * 10) FX.burst(this, c.x, c.y, '#7f0000', 3, 90, 4, 0.4);
        if (c.eatT >= 1.6) { e.meals = (e.meals || 0) + 1; if (e.meals === 3 && !e.isBoss) { e.lvl += 2; e.dmgMul *= 1.25; e.maxHp = Math.round(e.maxHp * 1.25); e.name = 'Gorged ' + e.name; e.vscale = 1.45; FX.ring(this, e.x, e.y, '#b388ff', 90, 0.6, 7); FX.text(this, e.x, e.y - 60, 'EVOLVES!', '#b388ff', 18); SFX.play('transform', e.x, e.y); } e.maxHp = Math.round(e.maxHp * 1.12); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.35); e.vscale = 1; FX.text(this, e.x, e.y - 44, 'DEVOURED', '#b388ff', 14); SFX.play('grip', c.x, c.y); this.corpses.splice(i, 1); continue; } }
      if (c.t <= 0) this.corpses.splice(i, 1); }
    this.huntT -= dt; if (this.huntT <= 0) { this.huntT = rand(7, 13); const pl = G.player; const hc = this.camps.filter((c) => c.members.some((m) => !m.dead && m.pack !== undefined) && (!pl || dist(c.x, c.y, pl.x, pl.y) < 4200));
      if (hc.length >= 2) { const from = pick(hc), to = pick(hc.filter((c) => c !== from)); const party = from.members.filter((m) => !m.dead && m.alive && m.state !== 'downed').slice(0, 2);
        for (const m of party) { m.home = { x: to.x + rand(-60, 60), y: to.y + rand(-60, 60) }; m.leash = 9999; if (m.ai) m.ai.target = null; } } }
  }
  // ---- SPIRITUAL PRESSURE (reiatsu): bosses and high-power people weigh on everyone nearby ----
  updatePressure(dt) { const L = []; const pl = G.player;
    if (pl && !pl.dead && G.profile.race === 'hollow' && G.profile.trueVasto) { if (!pl.subOn) { pl.subOn = true; G.applyStats(pl); } } // True Vastocar: always on, no bar
    else if (pl && !pl.dead) { if (pl.subMeter == null) pl.subMeter = 0; if (pl.subOn) { pl.subMeter -= dt * 100 / ((G.subMode && (G.profile.trueVizard || G.profile.trueLetzt || G.profile.trueVasto) ? 60 : 45) + (G.profile.race === 'shinigami' ? (G.profile.vizMastery || 0) * 8 : 0)); if (pl.subMeter <= 0) { pl.subMeter = 0; pl.subOn = false; pl.buffs.vizard = 0; G.applyStats(pl); FX.text(this, pl.x, pl.y - 50, 'Sub-mode exhausted', '#ff8a80', 14); } } }
    for (const f of this.fighters) { if (!f.isBoss || f.dead || !f.alive) continue; L.push({ x: f.x, y: f.y, r: 640 + f.r, power: 1, hostile: true, scares: !!f.isJames, color: f.isJames ? '#82b1ff' : f.kind === 'gatekeeper' ? '#ffb74d' : '#d500f9', name: f.name }); }
    for (const n of this.npcs) { if (n.type === 'urahara') L.push({ x: n.x, y: n.y, r: 560, power: 0.85, hostile: false, scares: true, color: '#69f0ae', name: 'Kisuke Urahara' }); if (n.type === 'james') L.push({ x: n.x, y: n.y, r: 430, power: 0.6, hostile: false, scares: true, color: '#82b1ff', name: 'James the Quincy' }); }
    if (G.mode && G.mode.name === 'basement' && G.mode.opp && !G.mode.opp.dead) { const o = G.mode.opp; L.push({ x: o.x, y: o.y, r: 520, power: Math.min(1, 0.4 + o.lvl * 0.05), hostile: true, scares: true, color: '#fff59d', name: o.name }); }
    // ---- SPIRITUAL PRESSURE (v7.9): Released (tier 1) or Overwhelming (tier 2) ----
    if (pl && !pl.dead && G.profile.race === 'hollow' && !G.profile.arrancar && G.profile.stage >= 3) { pl.pressureOn = true; pl.pressureTier = Math.max(1, pl.pressureTier || 1); pl.reiatsu = Math.max(1, pl.reiatsu); pl.clashCd = 0; } // v12.9: a Vasto Lorde's pressure is always released
    if (pl && pl.pressureOn && !pl.dead) { const tier = pl.pressureTier || 1; if (pl.reiatsu <= 0 || !G.hasPressure()) { pl.pressureOn = false; pl.pressureTier = 0; G.toastMsg('Your pressure fades — out of Reiatsu', '#aaa'); } else {
      pl.reiatsu = Math.max(0, pl.reiatsu - (tier === 2 ? 7 : 3) * dt); const lv = G.profile.level || 1, gi = G.gradeIdx(), R = (360 + gi * 45 + lv * 2) * (tier === 2 ? 1.45 : 1), col = { shinigami: '#ffd54f', hollow: '#d500f9', quincy: '#82b1ff' }[G.profile.race] || '#ffffff';
      L.push({ x: pl.x, y: pl.y, r: R, power: tier === 2 ? 1 : 0.7, hostile: false, scares: true, weakerThan: lv + (tier === 2 ? 5 : 0), self: true, tier, color: col, name: 'you' }); pl.pressureBuff = tier === 2 ? 1.1 : 1.04;
      for (const f of this.fighters) { if (!f.alive || f === pl || !pl.hostile(f) || f.isBoss) continue; const d = dist(f.x, f.y, pl.x, pl.y); if (d > R) continue; const gap = lv - (f.lvl || 1);
        if (gap > -5 * (tier - 1)) { const k = clamp(0.35 + gap * 0.02, 0.3, 0.75) * (tier === 2 ? 1.3 : 1); f.pressureMul = Math.max(0.35, 1 - k * 0.6); f.stamina = Math.max(0, (f.stamina || 0) - 12 * k * dt); f.pressT = 0.3;
          if (f.state === 'idle' && Math.random() < dt * (tier === 2 ? 0.7 : 0.3) * k) { f.stunFor(tier === 2 ? 1.0 : 0.6, tier === 2 ? 'KNEEL' : 'CRUSHED'); if (Math.random() < 0.5) FX.text(this, f.x, f.y - 30, tier === 2 ? 'KNEEL' : 'crushed', col, 11); }
          if (tier === 2 && gap >= 15 && f.hp < f.maxHp * 0.25 && Math.random() < dt * 0.2) { f.hp = 0; FX.burst(this, f.x, f.y, col, 14, 200, 4, 0.5); FX.text(this, f.x, f.y - 36, 'CRUSHED BY PRESSURE', col, 12); } } } } } else if (pl) pl.pressureBuff = 1;
    for (const f of this.fighters) if (f.pressT > 0) { f.pressT -= dt; if (f.pressT <= 0) f.pressureMul = 1; }
    // ---- PRESSURE CLASH (v7.9): when your released pressure meets a strong foe's, the two fields grind against each other.
    // A pulse sweeps the clash bar: press SPACE inside the gold zone to surge (+), miss and you are pushed back (−); raw power decides the drift.
    if (pl && pl.pressureOn && !pl.dead && !(pl.clashCd > this.time)) { this.clashedOnce = this.clashedOnce || new Set(); const used = (nm, s0) => (s0 && s0._clashedOnce) || this.clashedOnce.has(nm); let foe = L.find((q) => q.hostile && !q.self && dist(q.x, q.y, pl.x, pl.y) < q.r + 420 && (this.clash && this.clash.name === q.name || !used(q.name, q.src)));
      if (!foe) { const lv = G.profile.level || 1; for (const f of this.fighters) if (f.alive && !f.dead && pl.hostile(f) && !f.isPlayer && (f.form || f.elite || f.isRival) && (f.lvl || 1) >= lv - 3 && dist(f.x, f.y, pl.x, pl.y) < 420 && (this.clash && this.clash.src === f || !used(f.name, f)) && !f._clashedOnce) { foe = { x: f.x, y: f.y, r: 380, hostile: true, color: f.form && FORMS[f.form] ? FORMS[f.form].color : '#ff5252', name: f.name, src: f }; break; } }
      if (foe) { const src = foe.src || this.fighters.find((f) => f.name === foe.name && !f.dead); if (!this.clash || this.clash.name !== foe.name) { this.clash = { name: foe.name, v: 50, t: 0, pulse: 0, zone: rand(0.35, 0.65), hits: 0, color: foe.color, src }; this.clashedOnce.add(foe.name); if (src) src._clashedOnce = true; const mx = (pl.x + foe.x) / 2, my = (pl.y + foe.y) / 2, myCol = G.profile.race === 'hollow' ? '#d500f9' : G.profile.race === 'quincy' ? '#82b1ff' : '#ffd54f'; FX.pillar(this, pl.x, pl.y + pl.r, myCol, 90, 1.6, 340); FX.pillar(this, foe.x, foe.y + 20, foe.color, 90, 1.6, 340); FX.ring(this, mx, my, '#ffffff', 220, 0.6, 12); FX.flash(this, mx, my, '#ffffff', 140, 0.35); FX.shake(12); SFX.play('transform'); G.hitstop = 6; G.showBanner('PRESSURE CLASH', 'One chance only — press SPACE in the gold zone!', '#ffd54f', 1.8); } // v13.4: each foe can only be clashed once
        const c = this.clash; c.x = foe.x; c.y = foe.y; c.src = src; c.t += dt; const tier = pl.pressureTier || 1; c.pulse = (c.pulse + dt * (0.8 + Math.min(0.8, c.t * 0.05))) % 1;
        const mine = (G.profile.level || 1) + G.gradeIdx() * 10 + (pl.form ? 15 : 0) + (pl.subOn ? 10 : 0) + (tier === 2 ? 12 : 0), theirs = src ? (src.lvl || 1) * 1.6 + (src.isBoss ? 18 : 0) + (src.form ? 12 : 0) : 30; c.drift = (mine - theirs) * 0.12; c.v += c.drift * dt;
        pl.reiatsu = Math.max(0, pl.reiatsu - 2.5 * dt); if (pl.reiatsu <= 0) c.v -= 30 * dt; c.sx = pl.x + (foe.x - pl.x) * clamp(c.v / 100, 0.15, 0.85); c.sy = pl.y + (foe.y - pl.y) * clamp(c.v / 100, 0.15, 0.85);
        if (Math.random() < dt * 14) this.particles.push({ x: c.sx + rand(-30, 30), y: c.sy + rand(-30, 30), vx: rand(-260, 260), vy: rand(-260, 260), life: 0.25, max: 0.25, size: 3, color: Math.random() < 0.5 ? foe.color : '#ffffff', type: 'spark' });
        if (Math.random() < dt * 5) { FX.ring(this, c.sx, c.sy, Math.random() < 0.5 ? foe.color : '#ffffff', 60, 0.3, 3); FX.shake(1.2); } if (Math.random() < dt * 1.6) FX.shards(this, c.sx, c.sy, Math.random() < 0.5 ? foe.color : '#ffffff', 50, 0.5, 7); // grinding crystal shards at the seam
        if (dist(pl.x, pl.y, foe.x, foe.y) > 620) { c.v -= 25 * dt; } // backing off loses ground
        if (c.v >= 100) { this.clash = null; pl.clashCd = this.time + 6; // won: +40 Reiatsu and +30% damage for 8s
          FX.ring(this, pl.x, pl.y, '#ffffff', 340, 0.8, 14); FX.flash(this, foe.x, foe.y, '#ffffff', 120, 0.4); FX.shake(16); SFX.play('transform'); G.showBanner('PRESSURE CLASH WON', foe.name + ' is forced to kneel', '#ffd54f', 3); FX.pillar(this, foe.x, foe.y + 20, '#ffffff', 130, 1.6, 420); FX.shards(this, foe.x, foe.y + 20, '#ffd54f', 90, 0.9, 14); pl.reiatsu = Math.min(pl.maxReiatsu, pl.reiatsu + 40); pl.buffs.edge = Math.max(pl.buffs.edge || 0, 8); if (src) { src.stunFor(2.5, 'KNEEL'); src.posture = 0; src.hp -= src.maxHp * 0.08; src.defMul = (src.defMul || 1) * 1.15; this.delayed(5, () => { src.defMul = (src.defMul || 1) / 1.15; }); } G.addXp(80 + (src ? src.lvl * 4 : 0)); }
        else if (c.v <= 0) { this.clash = null; pl.clashCd = this.time + 20; FX.shake(14); SFX.play('fail'); G.showBanner('PRESSURE CLASH LOST', 'Overwhelmed by ' + foe.name + ' — your pressure is sealed for 20s', '#ff5252', 3); FX.pillar(this, pl.x, pl.y + pl.r, foe.color, 130, 1.6, 420); pl.pressureOn = false; pl.pressureTier = 0; pl.reiatsu = Math.max(0, pl.reiatsu - 40); pl.stunFor(1.8, 'OVERWHELMED'); } }
      else this.clash = null; } else this.clash = null;
    this.pressure = L; if (!pl || pl.dead) return;
    let best = null, eff = 0; for (const q of L) { if (q.self) continue; const d = dist(q.x, q.y, pl.x, pl.y); if (d > q.r) continue; const k = q.power * Math.sqrt(1 - d / q.r) * (1 - 0.12 * G.gradeIdx()); if (k > eff) { eff = k; best = q; } }
    this.pEff = eff; this.pSrc = best; pl.pressureMul = best ? 1 - (best.hostile ? 0.35 : 0.15) * eff : 1;
    if (best) { if (best.hostile) { pl.stamina = Math.max(0, pl.stamina - 7 * eff * dt); if (eff > 0.55 && pl.state === 'idle' && Math.random() < dt * 0.2) { pl.stunFor(0.6, 'CRUSHED BY PRESSURE'); FX.shake(4); } }
      if (this.pLast !== best.name) { this.pLast = best.name; G.toastMsg((best.hostile ? 'The spiritual pressure of ' : 'You feel the immense spiritual pressure of ') + best.name + (best.hostile ? ' weighs you down!' : '… Hollows will not come near.'), best.hostile ? '#ff8a80' : '#b9f6ca'); } }
    else this.pLast = null; }
  // ---- elemental ground hazards left by element moves ----
  addHazard(x, y, r, el, t, owner, shape) { if (this.hazards.length > 70) this.hazards.shift(); this.hazards.push({ x, y, r, el, t, max: t, owner, shape, tick: 0, seed: Math.random() * 99 }); }
  updateHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) { const h = this.hazards[i]; h.t -= dt; if (h.t <= 0) { this.hazards.splice(i, 1); continue; } h.tick -= dt; if (h.tick > 0) continue; h.tick = 0.4;
      const o2 = h.owner, E = eBase(h.el); if (Math.random() < 0.6) elemBurst(this, h.x + rand(-h.r, h.r) * 0.6, h.y + rand(-h.r, h.r) * 0.6, h.el, 2);
      for (const f of this.fighters) { if (!f.alive || f.dead || !o2 || !o2.hostile(f) || dist(f.x, f.y, h.x, h.y) > h.r + f.r) continue; let dmg = 0;
        if (E === 'Fire' || E === 'Magma') { dmg = 3; f.status.burn = Math.max(f.status.burn, 2); }
        else if (E === 'Ice') { f.status.slow = Math.max(f.status.slow, 1.2); if (!f.isBoss && Math.random() < 0.18 && f.state !== 'stun') { f.stunFor(0.5, 'FROZEN'); FX.burst(this, f.x, f.y, '#e1f5fe', 8, 120, 3, 0.4, 'spark'); } }
        else if (E === 'Water') { f.status.slow = Math.max(f.status.slow, 1); const a = Math.atan2(f.y - h.y, f.x - h.x); f.body.vx += Math.cos(a) * 90; f.body.vy += Math.sin(a) * 90; }
        else if (E === 'Lightning') { if (Math.random() < 0.45) { dmg = 6; this.particles.push({ x: f.x + rand(-30, 30), y: f.y - 380, x2: f.x, y2: f.y, vx: 0, vy: 0, life: 0.22, max: 0.22, size: 5, color: '#fffde7', type: 'line' }); if (!f.isBoss) f.stunFor(0.25, 'SHOCK'); } }
        else if (E === 'Poison') { dmg = 2; f.status.bleed = Math.max(f.status.bleed, 2); }
        else if (E === 'Earth') { dmg = 3; f.posture -= 8; }
        else if (E === 'Sound') { f.posture -= 7; }
        else if (E === 'Wind' || E === 'Gravity') { if (!f.isBoss) { const a = Math.atan2(h.y - f.y, h.x - f.x), sw = E === 'Wind' ? 1.4 : 0; f.body.vx += Math.cos(a + sw) * 220 / f.body.mass; f.body.vy += Math.sin(a + sw) * 220 / f.body.mass; } dmg = 1.5; }
        else if (E === 'Blood') { dmg = 3; if (o2.alive) o2.hp = Math.min(o2.maxHp, o2.hp + 1.5); }
        else if (E === 'Shadow') { f.reiatsu = Math.max(0, f.reiatsu - 3); if (o2.alive) o2.reiatsu = Math.min(o2.maxReiatsu, o2.reiatsu + 2); dmg = 1.5; }
        else dmg = 4;
        if (dmg) { if (f.isRemote) continue; f.hp -= dmg * (o2.dmgMul || 1); f.flash = 0.06; f.lastHitT = this.time; if (f.hp <= 0) this.down(f, o2); } } }
  }
  // ---- bosses smash through buildings, walls and trees ----
  updateBossSmash(dt) { this.smashT = (this.smashT || 0) - dt; if (this.smashT > 0) return; this.smashT = 0.2;
    for (const f of this.fighters) { if (!f.isBoss || !f.alive || f.dead || f.asleep) continue; const R = f.r + 55;
      for (const s of this.phys.queryStatics(f.x, f.y, R)) { if (s.dead || s.raidCore || !['building', 'wall', 'tree', 'rock', 'pillar', 'furn', 'lantern', 'crystal', 'tomb'].includes(s.kind) || s.style === 'river' || !this.phys.circleVs(f.x, f.y, R, s)) continue;
        if (!s.hp) { s.hp = s.maxHp = s.kind === 'building' ? 900 : 400; s.bossOnly = true; } this.damageStatic(s, 150, true);
        if (s.dead && s.kind === 'building') { FX.debris(this, s.cx, s.cy, s.roof || '#8d6e63', 30); FX.burst(this, s.cx, s.cy, '#bcaaa4', 30, 300, 9, 1); FX.shake(10); SFX.play('explode', s.cx, s.cy); if (this.mini) Render.buildMini && Render.buildMini(this); } } } }
  // ---- NPCs notice you: hub NPCs greet, townsfolk stop to look and scatter from fights ----
  updateRoamers(dt) { for (const n of this.npcs) { if (!n.roam) continue; const p = G.player; if (p && dist(p.x, p.y, n.x, n.y) < 160) { n.walking = false; continue; } // stop to talk when you approach
      if (n.wait > 0) { n.wait -= dt; n.walking = false; if (n.wait <= 0) { n.si = (n.si + 1 + Math.floor(Math.random() * 2)) % n.stops.length; n.goal = n.stops[n.si]; } continue; }
      const g = n.goal || n.stops[n.si], d = dist(n.x, n.y, g[0], g[1]); if (d < 40) { n.wait = rand(35, 70); n.goal = null; n.walking = false; if (p && dist(p.x, p.y, n.x, n.y) < 2500) G.toastMsg(n.name + ' has arrived nearby', '#ffcc80'); continue; }
      const sp = 150, nx = n.x + (g[0] - n.x) / d * sp * dt, ny = n.y + (g[1] - n.y) / d * sp * dt; if (this.phys.pointBlocked(nx, ny, 14)) { n.x += -(g[1] - n.y) / d * sp * dt; n.y += (g[0] - n.x) / d * sp * dt; } else { n.x = nx; n.y = ny; } n.aim = Math.atan2(g[1] - n.y, g[0] - n.x); n.walking = true; } }
  updateNpcLife(dt) { this.updateRoamers(dt); const p = G.player; if (!p) return; const hot = p.state === 'attack' || p.state === 'cast' || this.time - (p.lastDealtT || -9) < 1.5;
    const GREET = { board: ['New postings are up!', 'Looking for work?'], shop: ['Best prices in town!', 'Come, have a look~'], trainer: ['Show me your form.', 'Train hard, recruit.'], quest: ['I have a task for you.', 'Got a moment?'], divhouse: ['Our Division welcomes the strong.', 'Enlist with us!'], urahara: ['Ah~ a customer!', 'Welcome, welcome~'], james: ['Keep your bow steady.', 'A Quincy never runs.'], lab: ['Volunteer needed!', 'Science awaits!'], guide: ['Ready to go? Talk to me.', 'Your world is waiting.'], wquest: ['Excuse me! Could you help?', 'Please, I need a hand!', 'Traveller! Over here!'] };
    for (const n of this.npcs) { n.sayT = (n.sayT || 0) - dt; n.cool = (n.cool || 0) - dt; const d = dist(p.x, p.y, n.x, n.y);
      if (d < 170 && n.cool <= 0 && GREET[n.type]) { n.say = pick(GREET[n.type]); n.sayT = 2.6; n.cool = 25; } }
    // threats: bosses (big radius), hostile Hollows (small radius) and any fight
    if (!this._thrT || this.time > this._thrT) { this._thrT = this.time + 0.4; this._threats = this.fighters.filter((f) => f.alive && !f.dead && !f.isPlayer && (f.isBoss || f.fieldBoss || f.miniBoss || (f.race === 'hollow' && !f.arrancar && f.team !== 'player') || (f.state === 'attack' && f.team !== 'player'))).map((f) => ({ x: f.x, y: f.y, r: f.isBoss || f.fieldBoss ? 650 : f.miniBoss ? 420 : 240, boss: f.isBoss || f.fieldBoss || f.miniBoss, name: f.name })); }
    const P2 = G.profile, rank = G.gradeName ? G.gradeName() : '', you = P2.name || 'you';
    const GOSSIP = [() => this.raidEv ? 'A raid! Stay indoors!' : 'Next raid soon, they say…', () => this.boss && !this.boss.dead ? 'They say ' + this.boss.name + ' is awake again.' : 'The boss was beaten! Who did it?', () => (P2.bossKills || 0) > 0 ? 'Is that ' + you + '? The boss slayer!' : 'Haven\'t seen you around, ' + (P2.race === 'lost' ? 'friend' : rank) + '.', () => p.form ? 'Whoa, that pressure… is that a ' + (FORMS[p.form] ? FORMS[p.form].name : 'release') + '?' : 'Quiet day today.', () => 'Did you hear the Hollows howling last night?', () => (P2.konso || 0) > 2 ? 'You helped the lost souls. Thank you, ' + you + '.' : 'Poor lost souls wander everywhere…'];
    for (const w of this.walkers || []) { const d = dist(p.x, p.y, w.x, w.y);
      { let th = null; for (const q of this._threats || []) if (Math.abs(q.x - w.x) < q.r && Math.abs(q.y - w.y) < q.r && dist(q.x, q.y, w.x, w.y) < q.r) { th = q; break; }
        if (th && w.mode !== 'inside') { if (!(w.flee > 0) || !w.fromBoss) { w.say = th.boss ? pick(['RUN! It\'s ' + th.name + '!', 'A monster! Everyone run!', 'Get away from it!']) : pick(['A Hollow! Run!', 'Don\'t look at it!', 'Help!']); w.sayT = 2; } w.flee = th.boss ? 4 : 2.5; w.fromBoss = th.boss; w.speed = th.boss ? 190 : 160; if (w.mode === 'route' || w.mode === 'chat') w.mode = 'road'; const A = w.path.p[w.seg], B = w.path.p[w.seg + 1] || A; w.dir = ((B[0] - A[0]) * (w.x - th.x) + (B[1] - A[1]) * (w.y - th.y)) >= 0 ? 1 : -1; if (w.home && th.boss && Math.random() < 0.02) { w.mode = 'route'; w.after = 'inside'; const r = w.home; w.route = [[r.cx, r.y + r.h + 34], [r.cx, r.y + r.h - 34], [r.cx + rand(-r.w / 4, r.w / 4), r.y + r.h / 2]]; } continue; } }
      if (!(w.flee > 0) && d > 90 && d < 260 && w.talks && !(w.sayT > 0) && Math.random() < dt * 0.04) { w.say = pick(GOSSIP)(); w.sayT = 3; } // gossip about the world
      if (!(w.flee > 0) && !w.moving && Math.random() < dt * 0.3) w.aim += rand(-0.8, 0.8); // glance around while idle
      if (hot && d < 170) { if (!(w.flee > 0)) { w.say = this.mapId === 'karakura' ? pick(['Huh? A gust of wind?', 'Something feels wrong…']) : pick(['Eek!', 'Not here!', 'Run!']); w.sayT = 1.4; } w.flee = 2.2; { const A = w.path.p[w.seg], B = w.path.p[w.seg + 1] || A; w.dir = ((B[0] - A[0]) * (w.x - p.x) + (B[1] - A[1]) * (w.y - p.y)) >= 0 ? 1 : -1; } w.speed = 160; }
      else if (w.flee > 0) { w.flee -= dt; if (w.flee <= 0) w.speed = rand(45, 70); }
      else if (d < 70 && w.talks && !(w.sayT > 0) && !(w.waved > 0)) { w.say = (P2.bossKills || 0) > 0 || (P2.konso || 0) > 2 ? pick(['It\'s ' + you + '! Thank you for keeping us safe.', 'Good to see you, ' + you + '!']) : pick(['Oh, hello!', 'Nice day, isn\'t it?', 'Stay safe out there.']); w.sayT = 2.2; w.waved = 20; }
      if (w.waved > 0) w.waved -= dt; } }
  // ---- extra hubs placed on free ground: Quest Keeper (all world maps), Division Houses (Soul Society) ----
  freeSpot(x0, y0, r0, r1, clear, ok) { const [rx, ry, rr2] = this.map.ring; for (let r = r0; r <= r1; r += 60) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + r * 0.01, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
      if (dist(x, y, rx, ry) > rr2 - 200 || this.phys.queryStatics(x, y, clear).some((s) => this.phys.circleVs(x, y, clear, s)) || ['water', 'lava', 'pit', 'void'].includes(this.terrainAt(x, y)) || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].some(([u, v]) => ['road', 'bridge'].includes(this.terrainAt(x + u * (clear + 20), y + v * (clear + 20)))) || this.npcs.some((n) => dist(n.x, n.y, x, y) < clear + 60) || (ok && !ok(x, y))) continue; return [x, y]; } return null; }
  placeExtras() { const M = this.map; if (!['soulsociety', 'hueco', 'wandenreich', 'karakura'].includes(this.mapId)) return; const sp = M.townSpawn || M.spawn;
    if (this.mapId === 'soulsociety' && M.city) { const c = M.city, [rcx, rcy] = M.ring; let i = 0; // everything from the old town moves into the Seireitei plaza
      for (const n of this.npcs) { if (n.roam || n.type === 'wquest' || dist(n.x, n.y, rcx, rcy) > (M.coreR || 4000) + 200) continue; const old = this.phys.queryStatics(n.x, n.y, 6).find((s2) => s2.kind === 'npc'); const a = i * 2.39996, r = c.R1 * (0.22 + 0.06 * (i % 5)); const fs = this.freeSpot(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, 0, c.R1 * 0.5, 34); if (!fs) continue; if (old) old.dead = true; n.x = fs[0]; n.y = fs[1]; this.phys.addStatic({ circle: true, cx: n.x, cy: n.y, r: 18, style: 'npc', kind: 'npc' }); i++; }
      this.phys.statics = this.phys.statics.filter((s2) => !s2.dead); if (this.phys.rebuild) this.phys.rebuild(); }
    { const stops2 = [[sp[0], sp[1]], ...(M.labels || []).filter((l) => l[3] === 0).map((l) => [l[1], l[2] + 300])].filter((q) => dist(q[0], q[1], M.ring[0], M.ring[1]) < M.ring[2] - 300); const st = this.freeSpot(sp[0] + 340, sp[1] + 60, 0, 900, 30) || sp; this.npcs.push({ type: 'aizen', x: st[0], y: st[1], name: 'Sōsuke Aizen', far: true, roam: true, stops: stops2, si: 0, wait: rand(25, 45) }); }
    if (this.mapId === 'hueco') { const bk = this.freeSpot(sp[0] + 620, sp[1] + 420, 0, 1500, 60); if (bk) { this.npcs.push({ type: 'bonekeeper', x: bk[0], y: bk[1], name: 'The Bonekeeper', far: true }); this.phys.addStatic({ circle: true, cx: bk[0], cy: bk[1], r: 20, style: 'npc', kind: 'npc' }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.landmarks.push({ type: 'skull', x: bk[0] + Math.cos(a) * 95, y: bk[1] + Math.sin(a) * 95, r: 14, v: 'tiny' }); } } }
    if (this.mapId === 'karakura') { const dg = this.freeSpot(sp[0] - 260, sp[1] + 300, 0, 900, 50); if (dg) { this.npcs.push({ type: 'dgate', x: dg[0], y: dg[1], name: 'Dimensional Gate', far: true }); this.phys.addStatic({ circle: true, cx: dg[0], cy: dg[1], r: 22, style: 'npc', kind: 'npc' }); } }
    if (this.mapId === 'karakura') { const bk = this.freeSpot(sp[0] + 650, sp[1] - 450, 0, 2000, 170); if (bk) { this.roofs.push(this.phys.addStatic({ cx: bk[0], cy: bk[1] - 40, hw: 120, hh: 80, ang: 0, style: 'building', kind: 'building', roof: '#cfd8dc', banner: '#2e7d32', label: 'Karakura Bank' })); this.npcs.push({ type: 'bank', x: bk[0], y: bk[1] + 75, name: 'Bank Teller', far: true }); this.phys.addStatic({ circle: true, cx: bk[0], cy: bk[1] + 75, r: 18, style: 'npc', kind: 'npc' }); } }
    if (['karakura', 'soulsociety', 'hueco', 'wandenreich'].includes(this.mapId)) { const tr = this.freeSpot(sp[0] + 220, sp[1] + 260, 0, 900, 30); if (tr) { this.npcs.push({ type: 'trader', x: tr[0], y: tr[1], name: 'Trader Kon', far: true }); this.phys.addStatic({ circle: true, cx: tr[0], cy: tr[1], r: 18, style: 'npc', kind: 'npc' }); } }
    if (this.mapId === 'karakura') { const wh = this.freeSpot(sp[0] - 700, sp[1] - 500, 0, 2000, 190); if (wh) { // an enterable warehouse: walls with a door on the south side, Shinji outside, the Gatekeeper of Worlds inside
        const bx = wh[0] - 140, by = wh[1] - 130, bw = 280, bh = 180, cx = wh[0]; for (const w of wallBox(bx, by, bw, bh, 14, 'bwall', { s: [[cx, 84]] })) this.phys.addStatic({ cx: w[0] + w[2] / 2, cy: w[1] + w[3] / 2, hw: w[2] / 2, hh: w[3] / 2, ang: 0, style: 'bwall', kind: 'wall', hp: 9999, maxHp: 9999, tough: true });
        const room = { x: bx, y: by, w: bw, h: bh, cx, cy: by + bh / 2, hw: bw / 2, hh: bh / 2, roof: '#6d6d6d', banner: '#ffd54f', label: 'Warehouse', enter: true, seed: Math.floor(bx + by), furn: [] }; this.roofs.push(room); this.interiors.push(room);
        for (const [fx, fy] of [[bx + 40, by + 40], [bx + bw - 40, by + 40], [bx + 40, by + bh - 50]]) this.props.push(new Prop(this, 'crate', fx, fy));
        this.npcs.push({ type: 'worldgate', x: cx, y: by + 60, name: 'Tessai, Keeper of the Gates', far: true }); this.phys.addStatic({ circle: true, cx, cy: by + 60, r: 18, style: 'npc', kind: 'npc' });
        this.npcs.push({ type: 'shinji', x: wh[0] + 90, y: by + bh + 40, name: 'Shinji Hirako', far: true }); this.phys.addStatic({ circle: true, cx: wh[0] + 90, cy: by + bh + 40, r: 18, style: 'npc', kind: 'npc' }); } }
    // style masters roam: each travels between sections of the world (regions, settlements, the town) and is always shown on the map
    { const stops = [[sp[0], sp[1]], ...(M.labels || []).filter((l) => l[3] === 0 || l[3] === 1).map((l) => [l[1], l[2] + 260])].filter((q) => dist(q[0], q[1], M.ring[0], M.ring[1]) < M.ring[2] - 300); let k = 0;
      for (const [sid, cs] of Object.entries(COMBAT_STYLES)) if (cs.map === this.mapId) { const st0 = stops[(k * 3) % stops.length] || sp; const st = this.freeSpot(st0[0], st0[1], 0, 700, 30) || st0; this.npcs.push({ type: 'stylemaster', style: sid, x: st[0], y: st[1], name: cs.master, far: true, roam: true, stops, si: (k * 3) % stops.length, wait: rand(20, 40) }); k++; } }
    if (this.mapId === 'karakura') { const rq = this.freeSpot(sp[0] + 220, sp[1] - 120, 0, 900, 40); if (rq) { this.npcs.push({ type: 'raidshop', x: rq[0], y: rq[1], name: 'Raid Quartermaster' }); this.phys.addStatic({ circle: true, cx: rq[0], cy: rq[1], r: 18, style: 'npc', kind: 'npc' }); } }
    { const spots = [sp]; if (this.map.castleSpawn) spots.push(this.map.castleSpawn); for (const s0 of spots) { const sy = this.freeSpot(s0[0] - 160, s0[1] + 90, 0, 900, 40); if (sy) { this.npcs.push({ type: 'stylist', x: sy[0], y: sy[1], name: 'Stylist' }); this.phys.addStatic({ circle: true, cx: sy[0], cy: sy[1], r: 18, style: 'npc', kind: 'npc' }); } } }
    if (['karakura', 'soulsociety', 'hueco', 'wandenreich'].includes(this.mapId)) { const NM = { soulsociety: ['Kotetsu Jewellery', 'Fourth Division Apothecary', 'Kidō Supply'], hueco: ['Bone Jeweller', 'Hollow Apothecary', 'Garganta Black Market'], wandenreich: ['Sternritter Jeweller', 'Wandenreich Pharmacy', 'Gintō Armoury'], karakura: ['Urahara Jewels', 'Karakura Pharmacy', 'Kon\'s Corner Store'] }[this.mapId];
      [['jeweler', -420, 220], ['apothecary', 420, 220], ['market', 0, 460]].forEach(([ty, ox, oy], k) => { const q = this.freeSpot(sp[0] + ox, sp[1] + oy, 0, 1100, 110); if (!q) return; this.npcs.push({ type: ty, x: q[0], y: q[1] + 40, name: NM[k], shopName: NM[k], far: true }); this.phys.addStatic({ circle: true, cx: q[0], cy: q[1] + 40, r: 18, style: 'npc', kind: 'npc' }); }); }
    // v12.0: the Quest Keeper's book is spread among quest-givers across the world (each holds a share of the quests)
    if (G.questBook && G.questBook(this.mapId) && this.map.coreR) { const M = this.map, regs = (M.labels || []).filter((l) => l[4] === 'region' || l[3] === 1).slice(0, 12), names = ['Wandering Monk', 'Retired Officer', 'Village Elder', 'Scout', 'Merchant', 'Old Hunter', 'Field Medic', 'Lookout', 'Courier', 'Pilgrim', 'Researcher', 'Ronin']; let k = 0;
      for (const l of regs) { if (k >= 6) break; const s0 = this.freeSpot(l[1], l[2] + 200, 0, 700, 40); if (!s0) continue; if (this.map.lair && dist(s0[0], s0[1], this.map.lair.x, this.map.lair.y) < this.map.lair.r + 700) continue; this.npcs.push({ type: 'qgiver', share: k, x: s0[0], y: s0[1], name: names[k % names.length], far: true }); this.phys.addStatic({ circle: true, cx: s0[0], cy: s0[1], r: 18, style: 'npc', kind: 'npc' }); k++; }
      this.qGivers = k; }
    if (this.mapId === 'soulsociety' || this.mapId === 'karakura') { const hz = this.freeSpot(sp[0] + 240, sp[1] + 160, 0, 900, 40); if (hz) { this.npcs.push({ type: 'hirako', x: hz[0], y: hz[1], name: 'Shinji Hirako (Vizard training)' }); this.phys.addStatic({ circle: true, cx: hz[0], cy: hz[1], r: 18, style: 'npc', kind: 'npc' }); } }
    const q = this.freeSpot(sp[0], sp[1], 160, 900, 40); if (q) { this.npcs.push({ type: 'quest', x: q[0], y: q[1], name: 'Quest Keeper' }); this.phys.addStatic({ circle: true, cx: q[0], cy: q[1], r: 18, style: 'npc', kind: 'npc' }); }
    // race trials sit far out in the wilderness, a real journey from spawn
    const [rcx, rcy, rR] = M.ring; for (const n of this.npcs.filter((q) => ['trial', 'portal', 'meditate'].includes(q.type))) {
      const old = this.phys.queryStatics(n.x, n.y, 6).find((s2) => s2.kind === 'npc'); const a = (this.mapId.length * 1.7 + n.type.length) % TAU; const fs = this.freeSpot(rcx + Math.cos(a) * rR * 0.58, rcy + Math.sin(a) * rR * 0.58, 0, 1400, 60);
      if (!fs) continue; if (old) old.dead = true; n.x = fs[0]; n.y = fs[1]; n.far = true; this.phys.addStatic({ circle: true, cx: n.x, cy: n.y, r: 18, style: 'npc', kind: 'npc' });
      for (let i = 0; i < 6; i++) { const la = i / 6 * TAU, lx = n.x + Math.cos(la) * 130, ly = n.y + Math.sin(la) * 130; if (this.phys.pointBlocked(lx, ly, 12)) continue; const ln = { x: lx, y: ly, p: Math.random() * 6 }; this.phys.addStatic({ circle: true, cx: lx, cy: ly, r: 7, style: 'lantern', kind: 'lantern', blocksProj: false, hp: 15, maxHp: 15, tough: true, link: ln }); this.lanterns.push(ln); } }
    // villagers with local requests, scattered across settlements and points of interest
    { const spots = [...(M.labels || []).filter((l) => l[3] === 1).map((l) => [l[1], l[2] + 300]), ...(M.pois || []).map((p) => [p[0] + 150, p[1] + 150])]; const T = LOCAL_QUESTS[this.mapId] || LOCAL_QUESTS.soulsociety; let qi = 0;
      for (let i = 0; i < spots.length && qi < 18; i += 2) { const fs = this.freeSpot(spots[i][0], spots[i][1], 0, 400, 30); if (!fs) continue; const tpl = T[qi % T.length];
        this.npcs.push({ type: 'wquest', x: fs[0], y: fs[1], name: tpl[0], qi, far: true }); this.phys.addStatic({ circle: true, cx: fs[0], cy: fs[1], r: 18, style: 'npc', kind: 'npc' }); qi++; } }
    if (this.mapId !== 'soulsociety') return; const hub = this.npcs.find((n) => n.type === 'trainer') || { x: sp[0], y: sp[1] }, CT = M.city;
    DIVISIONS.forEach((d, i) => { const sec = CT && CT.sectors.find((q) => q[0].startsWith(d[0] + ' ')), a = sec ? sec[1] : i / DIVISIONS.length * TAU, rr0 = CT ? (d[0] === '1st' ? CT.R1 * 0.62 + 160 : (CT.R2 + CT.R3) / 2) : 900, ox = CT ? CT.x : hub.x, oy = CT ? CT.y : hub.y; const p = this.freeSpot(ox + Math.cos(a) * rr0, oy + Math.sin(a) * rr0, 0, CT ? 700 : 1600, 150, (x, y) => !this.npcs.some((n) => n.type === 'divhouse' && dist(n.x, n.y, x, y) < 520)); if (!p) return;
      const s = this.phys.addStatic({ cx: p[0], cy: p[1] - 40, hw: 110, hh: 75, ang: 0, style: 'building', kind: 'building', roof: d[1], banner: d[1], label: d[0] + ' Division' }); this.roofs.push(s);
      this.npcs.push({ type: 'divhouse', div: d[0], x: p[0], y: p[1] + 75, name: d[0] + ' Division House' }); this.phys.addStatic({ circle: true, cx: p[0], cy: p[1] + 75, r: 18, style: 'npc', kind: 'npc' }); });
  }
  // ---- per-tick update ----
  update(dt) {
    this.time += dt;
    // NPCs far from every player sleep (huge open worlds stay cheap)
    const anc = this.fighters.filter((q) => (q.isPlayer || q.isRemote) && !q.dead); const awake = (f) => f.isPlayer || f.isRemote || f.isBoss || !anc.length || anc.some((q) => Math.abs(q.x - f.x) < 2600 && Math.abs(q.y - f.y) < 2600);
    for (const f of this.fighters) { f.asleep = !awake(f); if (f.ai && !f.asleep) f.ai.update(dt); }
    for (const f of this.fighters) if (!f.asleep) f.update(dt);
    if (!(G.mode && G.mode.freeRoam)) for (const f of this.fighters) if (f.lifeT > 0) { f.lifeT -= dt; if (f.lifeT <= 0) this.expireSummon(f); }
    { const pl = G.player; if (pl && !pl.dead) { if (pl.speedTier && this.time > (pl.speedTierT || 0)) pl.speedTier = 0; pl.speedTierMul = 1 + (pl.speedTier || 0) / 100;
      if (pl.orbT > this.time) { pl._orbCd = (pl._orbCd || 0) - dt; if (pl._orbCd <= 0) { const t = this.nearestHostile(pl, 380); if (t) { pl._orbCd = 1.6; const ox = pl.x + Math.cos(this.time * 3) * 40, oy = pl.y + Math.sin(this.time * 3) * 40 - 20; this.particles.push({ x: ox, y: oy, x2: t.x, y2: t.y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: 3, color: '#ff9100', type: 'line' }); this.applyHit(pl, t, { dmg: 6 * pl.dmgMul, kb: 100, ang: Math.atan2(t.y - oy, t.x - ox) }); } } if (Math.random() < dt * 20) this.particles.push({ x: pl.x + Math.cos(this.time * 3) * 40, y: pl.y + Math.sin(this.time * 3) * 40 - 20, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 5, color: '#ff9100', type: 'circle' }); } } }
    if (G.mode && G.mode.freeRoam) this.updateBossMoves(dt);
    { const pl = G.player; if (pl && pl.bloodMeter > 0 && !pl.dead) { pl.hp = Math.min(pl.maxHp, pl.hp + pl.maxHp * 0.012 * (pl.bloodMeter / 100) * dt * 2); pl.bloodMeter = Math.max(0, pl.bloodMeter - dt * 4); } if (this.knives) for (let i = this.knives.length - 1; i >= 0; i--) if ((this.knives[i].t -= dt) <= 0) this.knives.splice(i, 1); }
    { const bs = this.boss; if (bs && !bs.dead && bs.alive) { if (!bs.phase2 && bs.hp < bs.maxHp * 0.5) { bs.phase2 = true; bs.dmgMul *= 1.25; if (bs.body) bs.body.mass *= 1.2; bs.speedMul = (bs.speedMul || 1) * 1.15; FX.pillar(this, bs.x, bs.y + bs.r, '#ff1744', bs.r * 2.4, 1.8, 360); FX.shake(14); SFX.play('transform'); G.showBanner((bs.name || 'BOSS').toUpperCase() + ' ENRAGES', 'Phase 2 — watch for the red slam rings', '#ff1744', 3); bs.slamT = 4; }
      if (bs.phase2 && G.player && dist(bs.x, bs.y, G.player.x, G.player.y) < 700) { bs.slamT -= dt; if (bs.slamT <= 0) { bs.slamT = 6; const sx = bs.x, sy = bs.y; FX.ring(this, sx, sy, '#ff1744', 200, 1.0, 3); this.delayed(1.0, () => { FX.ring(this, sx, sy, '#ff5252', 220, 0.5, 12); FX.pillar(this, sx, sy, '#ff1744', 90, 0.8, 200); FX.shake(10); for (const f of this.fighters) if (f !== bs && f.alive && !f.dead && bs.hostile(f) && dist(f.x, f.y, sx, sy) < 220) this.applyHit(bs, f, { dmg: 22 * bs.dmgMul, kb: 900, ang: Math.atan2(f.y - sy, f.x - sx), heavy: true }); }); } }
      if (bs.phase2 && Math.random() < dt * 6) this.particles.push({ x: bs.x + rand(-bs.r, bs.r), y: bs.y + bs.r, vx: 0, vy: -rand(60, 140), life: 0.8, max: 0.8, size: 3, color: '#ff1744', type: 'spark' }); } }
    { const Lr = this.map.lair, bs = this.boss; if (Lr && bs && !bs.dead) { const d = dist(bs.x, bs.y, Lr.x, Lr.y), lim = Lr.r - bs.r - 30; if (d > lim) { bs.body.x = Lr.x + (bs.x - Lr.x) / d * lim; bs.body.y = Lr.y + (bs.y - Lr.y) / d * lim; bs.body.vx *= 0.3; bs.body.vy *= 0.3; } } } // bosses never leave their lair
    for (const f of this.fighters) if (f.expire !== undefined && f.expire < this.time && !f.dead) { f.dead = true; f.hp = 0; this.phys.removeBody(f.body); FX.burst(this, f.x, f.y, '#26a69a', 12, 160, 4, 0.5); } // created things crumble
    if (this.map.obby) G.mode.preStep && G.mode.preStep(dt);
    this.phys.step(dt);
    if (this.map.obby && G.mode.postStep) G.mode.postStep(dt);
    // bosses render segments
    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) { const p = this.projectiles[i]; if (p.owner && p.owner.isPlayer && !p.visual) this.hitNpcs(p.owner, p.x, p.y, p.r, p.dmg * 0.6); if (this.stepProj(p, dt)) this.projectiles.splice(i, 1); }
    // fields (gravity wells / heal auras)
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const fl = this.fields[i]; fl.t -= dt; if (fl.follow) { fl.x = fl.follow.x; fl.y = fl.follow.y; } fl.tick = (fl.tick || 0) + dt; const tick = fl.tick >= 0.5; if (tick) fl.tick = 0;
      for (const f of this.fighters) { if (!f.alive) continue; const d = dist(fl.x, fl.y, f.x, f.y); if (d > fl.r) continue;
        if (fl.pull && fl.owner.hostile(f)) { const a = Math.atan2(fl.y - f.y, fl.x - f.x); f.body.vx += Math.cos(a) * fl.pull * dt / f.body.mass; f.body.vy += Math.sin(a) * fl.pull * dt / f.body.mass; f.body.kbT = Math.max(f.body.kbT, 0.1); if (tick) f.hurtRaw(fl.dmg * fl.owner.kidoMul, '#ce93d8'); }
        if (fl.heal && !fl.owner.hostile(f) && tick) { f.hp = Math.min(f.maxHp, f.hp + fl.heal); } }
      if (fl.pull) for (const p of this.props) { if (p.dead) continue; const d = dist(fl.x, fl.y, p.body.x, p.body.y); if (d < fl.r) { const a = Math.atan2(fl.y - p.body.y, fl.x - p.body.x); p.body.vx += Math.cos(a) * fl.pull * 0.8 * dt / p.body.mass; p.body.vy += Math.sin(a) * fl.pull * 0.8 * dt / p.body.mass; } }
      if (fl.t <= 0) this.fields.splice(i, 1);
    }
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.tele && t.tele.follow) { t.tele.x = t.tele.follow.x + Math.cos(t.tele.follow.aim) * 30; t.tele.y = t.tele.follow.y + Math.sin(t.tele.follow.aim) * 30; } if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    for (const p of this.props) p.flash = Math.max(0, p.flash - dt);
    for (let i = this.props.length - 1; i >= 0; i--) if (this.props[i].dead) this.props.splice(i, 1);
    // pickups
    const pl = G.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) { const k = this.pickups[i]; k.t -= dt; if (pl && pl.alive) { const d = dist(k.x, k.y, pl.x, pl.y); if (d < 110) { k.x += (pl.x - k.x) * 6 * dt; k.y += (pl.y - k.y) * 6 * dt; } if (d < pl.r + 12) { G.collect(k); this.pickups.splice(i, 1); continue; } } if (k.t <= 0) this.pickups.splice(i, 1); }
    // camps respawn
    if (G.mode.freeRoam) for (const c of this.camps) { c.members = c.members.filter((m) => !m.dead); if (c.members.length) c.had = true; c.t -= dt;
      // rotating spawns: a cleared camp moves to a new spot nearby and may bring a different kind of enemy
      if (c.had && !c.members.length && (!pl || dist(pl.x, pl.y, c.x, c.y) > 900)) { c.had = false; this.rotateCamp(c); c.t = 20; continue; }
      if (c.members.length < c.count && c.t <= 0) { c.t = 12; if (!pl || dist(pl.x, pl.y, c.x, c.y) > 650) this.spawnCampMember(c); } }
    if (false && this.map.boss2 && G.mode.freeRoam && (!this.boss2 || this.boss2.dead) && (this.boss2Respawn = (this.boss2Respawn == null ? 0 : this.boss2Respawn) - dt) <= 0) this.spawnDragon();
    if (this.map.boss && G.mode.freeRoam) { if (this.boss && this.boss.dead && !this.boss._timed) { this.boss._timed = true; this.bossRespawn = 180; G.profile.bossTimers = G.profile.bossTimers || {}; G.profile.bossTimers[this.mapId] = Date.now() + 180000; } if ((!this.boss || this.boss.dead) && (this.bossRespawn -= dt) <= 0) { this.spawnBoss(); } } // 3-minute respawn timer, remembered across visits
    // particles & text
    for (let i = this.particles.length - 1; i >= 0; i--) { const p = this.particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.type === 'debris' ? 0.9 : 0.94; p.vx *= k; p.vy *= k; if (p.rot !== undefined) p.rot += p.vr * dt; if (p.life <= 0) this.particles.splice(i, 1); }
    for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.life -= dt; t.y -= 40 * dt; if (t.life <= 0) this.texts.splice(i, 1); }
    for (let i = this.decals.length - 1; i >= 0; i--) { const d = this.decals[i]; d.t -= dt; if (d.t <= 0) this.decals.splice(i, 1); }
    for (let i = this.fighters.length - 1; i >= 0; i--) { const f = this.fighters[i]; if (f.dead && !f.isPlayer && f.deadT > 1.2) this.fighters.splice(i, 1); }
    if (this.walkers.length) this.updateWalkers(dt);
    this.updatePressure(dt); this.updateHollowEcology(dt); this.updateHazards(dt); updateDomains(this, dt); updateScenes(this, dt); this.updateBossSmash(dt); this.updateNpcLife(dt);
    for (const b of this.bushes) { b.sway *= 0.92; if (pl && Math.hypot(pl.body.vx, pl.body.vy) > 50 && dist(pl.x, pl.y, b.x, b.y) < 40) b.sway = Math.min(1, b.sway + 0.2); }
  }
  stepProj(p, dt) {
    p.life -= dt; if (p.life <= 0) return true; if (p.homing && p.homing.alive && !p.homing.dead) { const sp0 = Math.hypot(p.vx, p.vy), ta = Math.atan2(p.homing.y - p.y, p.homing.x - p.x), ca = Math.atan2(p.vy, p.vx), na = ca + clamp(angDiff(ta, ca), -4 * dt, 4 * dt); p.vx = Math.cos(na) * sp0; p.vy = Math.sin(na) * sp0; } (p.trail || (p.trail = [])).push(p.x, p.y); if (p.trail.length > 20) p.trail.splice(0, 2); const sp = Math.hypot(p.vx, p.vy); const n = Math.max(1, Math.ceil(sp * dt / 12));
    for (let s = 0; s < n; s++) {
      p.x += p.vx * dt / n; p.y += p.vy * dt / n;
      const st = this.phys.pointBlocked(p.x, p.y, Math.min(p.r, 8));
      if (st) {
        if (st.hp) this.damageStatic(st, p.dmg * (p.heavy || ['cero', 'getsuga', 'wave'].includes(p.type) ? 2.5 : 1), !!(p.heavy || p.r >= 14 || ['cero', 'getsuga', 'wave'].includes(p.type)));
        if (p.type === 'arrow') { this.decals.push({ x: p.x, y: p.y, type: 'arrow', a: Math.atan2(p.vy, p.vx), t: 1.6 }); FX.burst(this, p.x, p.y, '#ffffff', 3, 120, 2, 0.15, 'spark'); } else { FX.burst(this, p.x, p.y, p.color || '#fff', 10, 200, 4, 0.35); FX.flash(this, p.x, p.y, p.color || '#ffffff', p.r * 2.2 + 10, 0.18); FX.ring(this, p.x, p.y, p.color || '#ffffff', p.r * 2 + 20, 0.25, 3); }
        return true;
      }
      for (const f of this.fighters) {
        if (p.visual) break;
        if (!f.alive || f.team === p.team || p.hitSet.has(f)) continue; if (dist(p.x, p.y, f.x, f.y) > p.r + f.r) continue;
        p.hitSet.add(f); if (p.onHit) p.onHit(f); const res = this.applyHit(p.owner && !p.owner.dead ? p.owner : null, f, { dmg: p.type === 'arrow' ? p.dmg * clamp(1 - (dist(p.x0, p.y0, p.x, p.y) - 220) / 480, 0.35, 1) : p.dmg, kb: Math.abs(p.kb), ang: Math.atan2(p.vy, p.vx), proj: p, crit: p.crit, heavy: p.heavy || p.type === 'cero' || p.type === 'getsuga', status: p.status === 'bind' ? null : p.status, element: p.owner && p.owner.element });
        if (res === 'parry') { p.team = f.team; p.owner = f; p.vx *= -1.2; p.vy *= -1.2; p.life = p.max; p.hitSet.clear(); FX.text(this, f.x, f.y - 56, 'DEFLECT', '#b3e5fc', 16); if (f.isPlayer) G.questEvent('deflect'); return false; }
        if (res === 'block' && p.type !== 'cero' && p.type !== 'getsuga') return true;
        if (p.type === 'arrow' && res === 'hit') { this.decals.push({ x: f.x, y: f.y, type: 'arrowBody', a: Math.atan2(p.vy, p.vx), t: 0.8, follow: f }); }
        if (p.pierce-- <= 0) return true;
      }
      for (const pr of this.props) { if (p.visual || pr.dead || p.hitSet.has(pr)) continue; if (dist(p.x, p.y, pr.body.x, pr.body.y) > p.r + pr.body.r) continue; p.hitSet.add(pr); this.damageProp(pr, p.dmg, p.owner, Math.atan2(p.vy, p.vx), Math.abs(p.kb) + 200); if (p.pierce-- <= 0) return true; }
    }
    if (p.type === 'cero' || p.type === 'getsuga' || p.type === 'wave') { if (Math.random() < 0.7) this.particles.push({ x: p.x, y: p.y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.3, max: 0.3, size: p.r * 0.6, color: p.color || '#4fc3f7', type: 'circle' }); }
    return false;
  }
  rotateCamp(c) { c.ax = c.ax ?? c.x; c.ay = c.ay ?? c.y; c.kind0 = c.kind0 || c.kind;
    const POOL = { soulsociety: ['hollow', 'bandit', 'ronin', 'rival', 'hollow'], hueco: ['hollow', 'fishbone', 'adjuchas', 'numeros', 'sandworm', 'menos'], wandenreich: ['hollow', 'jagd', 'rival', 'adjuchas'], karakura: ['hollow', 'bount', 'rival', 'fishbone'] }[this.mapId];
    for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, d = rand(250, 650), x = c.ax + Math.cos(a) * d, y = c.ay + Math.sin(a) * d; if (dist(x, y, this.map.ring[0], this.map.ring[1]) > this.map.ring[2] - 300 || this.phys.pointBlocked(x, y, 30) || this.inSafe(x, y) || (this.map.lair && dist(x, y, this.map.lair.x, this.map.lair.y) < this.map.lair.r + 200) || ['water', 'lava', 'pit', 'void'].includes(this.terrainAt(x, y))) continue; c.x = x; c.y = y; break; }
    if (POOL && ['hollow', 'fishbone', 'adjuchas', 'menos', 'rival', 'bandit', 'ronin', 'numeros', 'sandworm', 'jagd', 'bount'].includes(c.kind0) && Math.random() < 0.5) c.kind = pick(POOL); else c.kind = c.kind0; }
  spawnCampMember(c) {
    const PL = G.profile ? G.profile.level || 1 : 1; let kind = c.kind, o = { team: 'enemy', lvl: Math.round(Math.max(c.lvl, PL * 0.55 + c.lvl * 0.35) + G.gradeIdx() * 0.6) }; // enemies scale with the player
    if (kind === 'hollow') { const r = Math.random(); kind = r < 0.3 ? 'fishbone' : r < 0.45 ? 'hollow' : 'h_' + pick(Object.keys(HOLLOW_TYPES)); } else if (kind === 'fishbone' && Math.random() < 0.3) kind = 'h_' + pick(Object.keys(HOLLOW_TYPES));
    if (kind === 'rival') { Object.assign(o, G.makeRival(this.mapId, o.lvl)); o.rogue = /Rogue|Renegade|Deserter/.test(o.name || ''); }
    o.team = kind === 'rival' ? 'rival' : 'wild'; // factions: Hollows and rogue souls fight each other out of combat
    const a = Math.random() * TAU, r = Math.random() * c.r * 0.7; let x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (this.phys.pointBlocked(x, y, 22)) { x = c.x; y = c.y; }
    const f = this.addFighter({ kind: o.kind || kind, x, y, ...o, leash: c.r + 350 }); f.home = { x: c.x, y: c.y }; c.members.push(f);
    // champions: rare empowered enemies with an affix, double HP and much better rewards
    if (Math.random() < 0.08 && !f.isBoss) { const A = pick([['Swift', 'Jade', () => { f.speedMul *= 1.35; }], ['Armored', 'Frost', () => { f.defMul *= 0.65; f.maxPosture += 60; f.posture = f.maxPosture; }], ['Vampiric', 'Crimson', () => { f.lifesteal = 0.15; }], ['Enraged', 'Gold', () => { f.dmgMul *= 1.35; }], ['Ancient', 'Violet', () => { f.lvl += 3; f.dmgMul *= 1.15; }]]);
      A[2](); f.champion = A[0]; f.aura = A[1]; f.name = A[0] + ' ' + f.name; f.maxHp = Math.round(f.maxHp * 2); f.hp = f.maxHp; f.xpValue = Math.round(f.xpValue * 2.5); f.elite = true; f.vscale = 1; } if (f.race === 'hollow' && o.team === 'wild') f.pack = this.camps.indexOf(c); return f;
  }
  spawnDragon(at) { const [x, y] = at || this.map.boss2, gi = G.gradeIdx(), nm = { soulsociety: 'Hyōryū, the Ice Dragon', hueco: 'Hielo, the Glacial Dragon', wandenreich: 'Eiswurm, the Ice Dragon' }[this.mapId] || 'The Ice Dragon';
    const f = this.addFighter({ kind: 'dragon', x, y, team: 'enemy', lvl: 6 + gi * 2, name: nm, boss: true, hp: 2400 + gi * 650 }); f.home = { x, y }; f.maxPosture = f.posture = 380; f.dragonTone = this.mapId; f.lvl = 70; this.boss2 = f; this.boss2Respawn = 150; }
  spawnBoss() {
    const [x, y] = this.map.boss; const gk = this.map.bossKind === 'gatekeeper';
    if (this.map.bossKind === 'james') { const gi = G.gradeIdx(); const f = this.addFighter({ kind: 'elite', x, y, team: 'enemy', lvl: 7 + gi * 2, diff: 'hard', name: 'James the Quincy', hp: 2200 + gi * 500, element: 'Reishi', aiForm: 'volt', skills: ['heilig', 'hirenkyaku', 'blutvene'], color: '#ffdbac', cape: 'Cape', capeColor: '#fafafa', hair: 'Short', hairColor: '#1a237e', leash: 900 });
      f.isBoss = true; f.isJames = true; Object.assign(f, { cape: 'Cape', capeColor: '#fafafa', hair: 'Short', hairColor: '#1a237e', outfit: '#eceff1' }); f.lootKind = 'james'; f.home = { x, y }; f.maxPosture = f.posture = 300; f.dmgMul *= 0.85; f.wshape = 'reishi'; f.ai.D = { ...CONFIG.ai.hard, aggro: 520 }; this.boss = f; f.lvl = 70; this.bossRespawn = 120; return; }
    this.boss = this.addFighter({ kind: gk ? 'gatekeeper' : 'bawa', x, y, team: 'enemy', lvl: 3 + G.gradeIdx() * 2, name: gk ? 'Jidanbo, the Gatekeeper' : 'Bawa, Ball of Snake', boss: true, hp: (gk ? 1700 : 1400) + G.gradeIdx() * 500 }); this.boss.home = { x, y }; this.boss.maxPosture = this.boss.posture = 320; if (this.boss) this.boss.lvl = 70;
    this.bossRespawn = 180;
  }
}

// Furniture layouts by room purpose. Solid pieces sit against walls or act as central cover; the door lane (bottom centre) stays clear.
function layoutRoom(r, mapId) {
  const x0 = r.x + 14, y0 = r.y + 14, w = r.w - 28, h = r.h - 28, cx = x0 + w / 2, cy = y0 + h / 2, L = (r.label || '').toLowerCase(), out = [];
  const add = (k, x, y, ww, hh, solid) => out.push({ k, x, y, w: ww, h: hh, solid: !!solid });
  if (mapId === 'hueco') { add('rubble', x0 + w * 0.25, y0 + h * 0.3, 40, 30, true); add('rubble', x0 + w * 0.75, y0 + h * 0.45, 46, 34, true); add('pillar', cx, y0 + 40, 30, 30, true); add('loot', x0 + 40, y0 + h - 40); return out; }
  if (/division|barracks|dojo/.test(L)) { add('mat', cx, cy, w * 0.55, h * 0.42); for (let i = 0; i < 4; i++) add('rack', x0 + w * (0.15 + i * 0.235), y0 + 14, w * 0.16, 14, true); add('pillar', x0 + w * 0.15, cy + h * 0.05, 26, 26, true); add('pillar', x0 + w * 0.85, cy + h * 0.05, 26, 26, true); add('banner', cx, y0 + 6, 40, 10); add('loot', x0 + 40, y0 + h - 40); return out; }
  if (/archive/.test(L)) { for (let i = 0; i < 3; i++) { add('shelf', x0 + w * 0.22, y0 + h * (0.2 + i * 0.22), w * 0.3, 16, true); add('shelf', x0 + w * 0.78, y0 + h * (0.2 + i * 0.22), w * 0.3, 16, true); } add('desk', cx, y0 + 30, 60, 24, true); return out; }
  if (/infirmary/.test(L)) { for (let i = 0; i < 3; i++) { add('bed', x0 + 40, y0 + 40 + i * (h - 110) / 2, 60, 30, true); add('bed', x0 + w - 40, y0 + 40 + i * (h - 110) / 2, 60, 30, true); } add('shelf', cx, y0 + 12, 90, 14, true); return out; }
  if (/shrine/.test(L)) { add('altar', cx, y0 + 26, 90, 28, true); add('lantern', cx - 70, y0 + 30, 10, 10); add('lantern', cx + 70, y0 + 30, 10, 10); add('mat', cx, cy + 20, w * 0.4, h * 0.3); return out; }
  if (/armory|smithy/.test(L)) { add('rack', cx, y0 + 12, w * 0.7, 14, true); add('rack', x0 + 12, cy, 14, h * 0.5, true); add('rack', x0 + w - 12, cy, 14, h * 0.5, true); add('anvil', cx, cy - 10, 44, 26, true); add('loot', x0 + w - 50, y0 + h - 40); return out; }
  if (/kido/.test(L)) { add('seal', cx, cy, Math.min(w, h) * 0.5, Math.min(w, h) * 0.5); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add('pillar', cx + a * w * 0.33, cy + b * h * 0.28, 24, 24, true); return out; }
  if (/high|school/.test(L)) { for (let rI = 0; rI < 3; rI++) for (let c = 0; c < 4; c++) add('desk', x0 + w * (0.18 + c * 0.21), y0 + h * (0.18 + rI * 0.2), 34, 20, true); add('board', cx, y0 + 8, w * 0.5, 10); return out; }
  if (/urahara/.test(L)) { add('counter', cx, y0 + h * 0.38, w * 0.6, 20, true); add('shelf', x0 + w * 0.25, y0 + 12, w * 0.4, 14, true); add('shelf', x0 + w * 0.75, y0 + 12, w * 0.4, 14, true); add('loot', x0 + 40, y0 + h - 40); add('loot', x0 + w - 40, y0 + h - 40); return out; }
  // ordinary home: bed + shelf against the back wall, table with cushions in the middle, lantern corners, loot by the side
  add('bed', x0 + 42, y0 + 24, 64, 32, true); add('shelf', x0 + w - 50, y0 + 12, 80, 14, true); add('rug', cx, cy, Math.min(150, w * 0.45), Math.min(100, h * 0.4)); add('table', cx, cy, 64, 36, true);
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) add('cushion', cx + a * 50, cy + b * 36, 18, 18); add('lantern', x0 + 16, y0 + h - 16, 10, 10); add('lantern', x0 + w - 16, y0 + h - 16, 10, 10); if ((r.seed | 0) % 2 === 0) add('loot', x0 + w - 44, cy + 10);
  return out;
}

// ============================== MAP LOADER ==============================
const MapLoader = {
  load(W) {
    const M = W.map, P = W.phys;
    for (const w of M.walls || []) P.addStatic({ cx: w[0] + w[2] / 2, cy: w[1] + w[3] / 2, hw: w[2] / 2, hh: w[3] / 2, ang: 0, style: w[4] || 'stone', kind: 'wall', hp: w[5] || 0, maxHp: w[5] || 0, blocksProj: w[4] === 'river' ? false : undefined });
    for (const o of M.obb || []) P.addStatic({ cx: o[0], cy: o[1], hw: o[2] / 2, hh: o[3] / 2, ang: o[4], style: o[5] || 'bone', kind: 'wall' });
    W.interiors = [];
    for (const b of M.buildings || []) {
      // enterable buildings: labelled halls plus roughly a third of the larger houses get hollow walls with a south door
      const big = b[2] >= 150 && b[3] >= 120, enter = big && (b[6] || ((Math.floor(b[0] * 7 + b[1] * 3) % (b[7] === 'grid' ? 9 : 3)) === 0)) && b[4] !== '#607d8b' && b[4] !== '#546e7a' && b[4] !== '#455a64';
      if (!enter) { const s = P.addStatic({ cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2, hw: b[2] / 2, hh: b[3] / 2, ang: 0, style: 'building', kind: 'building', roof: b[4], banner: b[5], label: b[6] }); W.roofs.push(s); continue; }
      const t = 14, dw = 84, cx = b[0] + b[2] / 2;
      for (const w of wallBox(b[0], b[1], b[2], b[3], t, 'bwall', { s: [[cx, dw]] })) P.addStatic({ cx: w[0] + w[2] / 2, cy: w[1] + w[3] / 2, hw: w[2] / 2, hh: w[3] / 2, ang: 0, style: 'bwall', kind: 'wall', hp: 220, maxHp: 220, tough: true });
      const room = { x: b[0], y: b[1], w: b[2], h: b[3], cx, cy: b[1] + b[3] / 2, hw: b[2] / 2, hh: b[3] / 2, roof: b[4], banner: b[5], label: b[6] || (M.id === 'karakura' ? 'House' : M.id === 'hueco' ? 'Ruin' : 'House'), enter: true, seed: Math.floor(b[0] + b[1]) };
      W.roofs.push(room); W.interiors.push(room);
      room.furn = layoutRoom(room, M.id); for (const it of room.furn) { if (it.solid) P.addStatic({ cx: it.x, cy: it.y, hw: it.w / 2, hh: it.h / 2, ang: 0, style: 'furn', kind: 'furn', hp: 60, maxHp: 60, tough: true, link: it }); if (it.k === 'loot') W.props.push(new Prop(W, 'crate', it.x, it.y)); }
    }
    W.inInterior = (x, y, pad = 0) => W.interiors.some((r) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad);
    for (const p of M.props || []) {
      const [t, x, y, extra] = p;
      if (t === 'crate' || t === 'barrel' || t === 'boulder') { if (!W.inInterior(x, y, 10)) W.props.push(new Prop(W, t, x, y)); }
      else if (t === 'tree' || t === 'pine' || t === 'ctree' || t === 'sakura') { if (P.queryStatics(x, y, 30).some((s) => P.circleVs(x, y, 30, s)) || W.inInterior(x, y, 40)) continue; const tree = {}; P.addStatic({ circle: true, cx: x, cy: y, r: 14, style: 'trunk', kind: 'tree', hp: 70, maxHp: 70, tough: true, link: tree }); W.trees.push(Object.assign(tree, { x, y, t, r: t === 'pine' ? 46 : t === 'ctree' ? 50 : t === 'sakura' ? 54 : 58 + ((x * 13 + y) % 14), seed: (x * 7 + y * 13) % 100 })); }
      else if (t === 'bush') W.bushes.push({ x, y, sway: 0, r: 26 });
      else if (t === 'rock') { const r = extra || 26; if (W.inInterior(x, y, r + 10)) continue; P.addStatic({ circle: true, cx: x, cy: y, r, style: 'rock', kind: 'rock', hp: 60 + r * 2, maxHp: 60 + r * 2, tough: true }); W.rocks.push({ x, y, r }); }
      else if (t === 'pillar') { const s = P.addStatic({ cx: x, cy: y, hw: 22, hh: 22, ang: 0, style: 'pillar', kind: 'pillar', hp: 150, maxHp: 150, tough: true }); W.roofs.push(s); }
      else if (t === 'crystal') { const cr = { x, y }; P.addStatic({ circle: true, cx: x, cy: y, r: 16, style: 'crystal', kind: 'crystal', hp: 50, maxHp: 50, tough: true, link: cr }); W.crystals.push(cr); }
      else if (t === 'lantern') { const ln = { x, y, p: Math.random() * 6 }; P.addStatic({ circle: true, cx: x, cy: y, r: 7, style: 'lantern', kind: 'lantern', blocksProj: false, hp: 15, maxHp: 15, tough: true, link: ln }); W.lanterns.push(ln); }
      else if (t === 'tomb') P.addStatic({ cx: x, cy: y, hw: 14, hh: 9, ang: 0, style: 'tomb', kind: 'tomb', hp: 30, maxHp: 30 });
      else if (t === 'throne') P.addStatic({ cx: x, cy: y, hw: 50, hh: 34, ang: 0, style: 'throne', kind: 'throne' });
      else if (t === 'machine') P.addStatic({ cx: x, cy: y, hw: 38, hh: 28, ang: 0, style: 'machine', kind: 'machine' });
      else if (t === 'skull') { const r = extra === 'small' ? 50 : 90; P.addStatic({ circle: true, cx: x, cy: y, r, style: 'skull', kind: 'skull' }); W.landmarks.push({ type: 'skull', x, y, r }); }
      else if (t === 'dummy') W.addFighter({ kind: 'dummy', x, y, team: 'dummy', noAI: true, name: 'Training Dummy' });
    }
    for (const l of M.landmarks || []) {
      const [t, x, y, v] = l; W.landmarks.push({ type: t, x, y, v });
      if (t === 'tower') P.addStatic({ cx: x, cy: y, hw: 75, hh: 75, ang: 0, style: 'tower', kind: 'landmark' });
      else if (t === 'statue') P.addStatic({ circle: true, cx: x, cy: y, r: v === 'small' ? 24 : 40, style: 'statue', kind: 'landmark' });
      else if (t === 'spire') P.addStatic({ circle: true, cx: x, cy: y, r: 60, style: 'spire', kind: 'landmark' });
      else if (t === 'sokyoku') P.addStatic({ cx: x, cy: y, hw: 40, hh: 40, ang: 0, style: 'pillar', kind: 'landmark' });
      else if (t === 'biggate') { for (const s of [-1, 1]) P.addStatic({ cx: x, cy: y + s * 125, hw: 24, hh: 24, ang: 0, style: 'pillar', kind: 'landmark' }); }
      else if (t === 'banner') P.addStatic({ cx: x, cy: y, hw: 14, hh: 14, ang: 0, style: 'pillar', kind: 'landmark' });
    }
    for (const n of M.npcs || []) { if (n[0] === 'altar') continue; // rerolling lives in the inventory now
      W.npcs.push({ type: n[0], x: n[1], y: n[2], name: n[3] }); P.addStatic({ circle: true, cx: n[1], cy: n[2], r: 18, style: 'npc', kind: 'npc' }); }
    if (M.course) { for (const c of M.course) W.platforms.push({ ...c, cur: c.r.slice(), t: 0, step: 0, gone: false }); W.spikes = M.spikes.map((s) => ({ r: s.slice(0, 4), ph: s[4], on: false })); }
    for (const c of M.camps || []) W.camps.push({ x: c[0], y: c[1], r: c[2], kind: c[3], count: ['hollow', 'fishbone'].includes(c[3]) ? Math.ceil(c[4] * 1.5) : c[4], lvl: c[5], members: [], t: 0 }); // more Hollows per pack
  },
};
