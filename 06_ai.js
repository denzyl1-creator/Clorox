// NPCs of the player's own race don't start fights with them — unless provoked, rogue, a Hollow, or a boss
function racePeace(f, o) { return !!(o && o.isPlayer && G.mode && (G.mode.freeRoam || G.mode.name === 'lostsoul' || G.mode.name === 'tutorial') && !f.isBoss && !f.provoked && !f.rogue && f.race !== 'hollow' && !f.arrancar && f.race && f.race === o.race); }

// ================================ AI ==================================
// Bots use the SAME Fighter rules as the player: they only write intents.
class AI {
  constructor(f, o = {}) {
    this.f = f; this.target = null; this.think = Math.random() * 0.3; this.path = null; this.pi = 0; this.repath = 0; this.strafe = Math.random() < 0.5 ? 1 : -1; this.leash = o.leash || 800;
    this.D = CONFIG.ai[f.diff] || CONFIG.ai.normal; if (f.elite || f.lvl >= 6) this.D = { ...this.D, parry: this.D.parry + 0.08, block: this.D.block + 0.08 };
    f.dmgMul *= 0.7; f.maxHp = Math.round(f.maxHp * 0.85); f.hp = f.maxHp; // AI hits softer and dies faster
    this.atkCd = rand(0.3, 1); this.blockHold = 0; this.reactT = -1; this.reactFor = null; this.wander = 0; this.goal = null; this.chargeHold = 0; this.feintNext = false; this.gripGoal = null; this.stuckT = 0; this.lx = f.x; this.ly = f.y;
    this.ranged = f.styleName === 'bow'; this.objective = null;
    // v8.9 enemy play styles: each non-boss enemy fights in its own way
    if (!f.isPlayer && !f.isBoss && !f.ally && f.team !== 'player') { const beast = f.K && f.K.beast; const P8 = beast ? ['brute', 'brute', 'stalker', 'swarmer', 'berserker'] : ['duelist', 'guardian', 'skirmisher', 'trickster', 'berserker', 'brute']; f.aiStyle = o.aiStyle || pick(P8);
      const S8 = { brute: { block: -0.15, parry: -0.05, atk: 0.8 }, duelist: { parry: 0.12, block: 0.05, atk: 1.1 }, guardian: { block: 0.25, parry: 0.1, atk: 1.4 }, skirmisher: { block: -0.05, atk: 1.0 }, trickster: { feint: 0.2, atk: 1.0 }, berserker: { block: -0.2, parry: -0.1, atk: 0.7 }, stalker: { atk: 0.9 }, swarmer: { atk: 0.7, block: -0.1 } }[f.aiStyle];
      this.D = { ...this.D, block: clamp((this.D.block || 0) + (S8.block || 0), 0, 0.9), parry: clamp((this.D.parry || 0) + (S8.parry || 0), 0, 0.8), feint: (this.D.feint || 0) + (S8.feint || 0) }; this.atkMul = S8.atk; if (f.aiStyle === 'guardian') { f.maxPosture += 40; f.posture = f.maxPosture; } } this.hurtBy = null; this.lastPathGoal = null;
  }
  onHit(src) { if (src && src !== this.target && this.f.hostile(src) && Math.random() < 0.6) this.target = src; this.hurtBy = src; }
  pickTarget() {
    const f = this.f, W = f.W; let best = null, bs = 1e9; const free = G.mode.freeRoam; const ag = this.D.aggro * (f.isBoss ? 1.4 : 1) * (f.ally ? 1.2 : 1);
    for (const o of W.fighters) {
      if (!f.hostile(o) || !o.alive || o.dummy || o.isRemote || o.team === 'dummy' || racePeace(f, o)) continue; let d = dist(f.x, f.y, o.x, o.y);
      if (free && W.inSafe(o.x, o.y)) continue;
      const range = W.hidden(o) && d > 170 ? ag * 0.35 : ag; if (d > range) continue;
      if (o.invis > 0 && !o.decoy) d *= 3; if (o.decoy) d *= 0.4; if (o === this.hurtBy) d *= 0.6;
      if (o.isPlayer && !f.ally) { const pw = (q) => (q.maxHp || 100) * (q.dmgMul || 1) * Math.max(0.15, q.hp / (q.maxHp || 1)); let top = 1; for (const q of W.fighters) if (q.isPlayer && q.alive && f.hostile(q) && dist(f.x, f.y, q.x, q.y) < range) top = Math.max(top, pw(q)); d *= 0.45 + 0.75 * (pw(o) / top); } // v27.2: packs single out the weaker player
      // out of combat only: other NPC factions are low priority, any player in range wins
      const hunger = f.race === 'hollow' && !f.arrancar && o.race === 'hollow' && !o.arrancar && f.pack !== undefined && o.pack !== undefined && f.pack !== o.pack; // starving Hollows prey on rival packs
      if (!o.isPlayer && !o.ally && o !== this.hurtBy && !hunger) { if (W.fighters.some((q) => q.isPlayer && q.alive && f.hostile(q) && dist(f.x, f.y, q.x, q.y) < range && !(free && W.inSafe(q.x, q.y)))) continue; d *= 1.8; if (d > range * 0.7) continue; }
      if (d < bs) { bs = d; best = o; }
    }
    this.target = best;
    // downed enemies are gripped when no live threat is close (AI confirms kills like players)
    this.gripGoal = null;
    for (const o of W.fighters) { if (racePeace(f, o)) continue; if (!(f.hostile(o) && o.state === 'downed' && !o.dead && (!o.gripBy || o.gripBy === f) && !o.dummy && !o.isRemote && dist(f.x, f.y, o.x, o.y) < (o.isPlayer ? 600 : 450) && !(free && W.inSafe(o.x, o.y)))) continue;
      if (o.isPlayer || !best || bs > 260) { this.gripGoal = o; if (o.isPlayer) { this.target = null; break; } } }
  }
  moveTo(gx, gy, dt) {
    const f = this.f, W = f.W, it = f.intent;
    let tx = gx, ty = gy;
    if (!W.phys.lineOfSight(f.x, f.y, gx, gy)) {
      this.repath -= dt; const moved = this.lastPathGoal ? dist(gx, gy, this.lastPathGoal[0], this.lastPathGoal[1]) : 1e9;
      if ((!this.path || this.repath <= 0 || moved > 120) && G.pathBudget > 0) { G.pathBudget--; this.path = W.nav.find(f.x, f.y, gx, gy); this.pi = 0; this.repath = 0.9 + Math.random() * 0.5; this.lastPathGoal = [gx, gy]; }
      if (this.path && this.path.length) { while (this.pi < this.path.length - 1 && dist(f.x, f.y, this.path[this.pi][0], this.path[this.pi][1]) < 26) this.pi++; const p = this.path[this.pi]; if (p) { tx = p[0]; ty = p[1]; } }
    } else this.path = null;
    const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy); if (d > 4) { it.mx = dx / d; it.my = dy / d; } else { it.mx = it.my = 0; }
  }
  // v27.2 pack tactics: everyone hunting the same target forms a ring around it; only the strongest of the pack engages
  ringInfo(t) { const f = this.f, W = f.W; if (!t || f.ally || f.isBoss && !f.fieldBoss) return null; if (t._ringT !== W.time) { t._ringT = W.time; const pack = W.fighters.filter((q) => q.ai && q.ai.target === t && q.alive && !q.dead && q.state !== 'downed' && !q.ally && dist(q.x, q.y, t.x, t.y) < 520);
      const pow = (q) => (q.lvl || 1) * 10 + (q.maxHp || 100) * (q.dmgMul || 1) * 0.1 + (q.isBoss ? 1e4 : 0) + (q.miniBoss || q.elite ? 500 : 0); pack.sort((a, b) => pow(b) - pow(a)); const lead = pack[0] || null;
      const rest = pack.slice(1).sort((a, b) => Math.atan2(a.y - t.y, a.x - t.x) - Math.atan2(b.y - t.y, b.x - t.x)); const la = lead ? Math.atan2(lead.y - t.y, lead.x - t.x) : 0;
      t._ring = { lead, n: pack.length, slot: new Map(rest.map((q, i) => [q, la + (i + 1) / (rest.length + 1) * TAU])) }; }
    const R = t._ring; if (!R || R.n < 2) return null; return R.lead === f ? { leader: true } : { leader: false, ang: R.slot.get(f) }; }
  update(dt) {
    const f = this.f, W = f.W, it = f.intent; it.m1p = false; it.dash = false; it.longDash = false; it.ab = -1; it.feint = false; it.transform = false; it.mx = 0; it.my = 0;
    if (f.state === 'downed' || f.dead) { it.block = false; it.grip = false; it.m1 = false; return; }
    // Hollows are scared off by overwhelming spiritual pressure (Urahara, James, captains)
    if (f.race === 'hollow' && !f.arrancar && !f.isBoss && W.pressure) { const src = W.pressure.find((q) => q.scares && (!q.weakerThan || (f.lvl || 1) < q.weakerThan) && dist(q.x, q.y, f.x, f.y) < q.r * 1.15); if (src) { const d = dist(f.x, f.y, src.x, src.y) || 1; it.mx = (f.x - src.x) / d; it.my = (f.y - src.y) / d; it.aim = Math.atan2(it.my, it.mx); it.block = false; it.m1 = false; this.target = null; this.gripGoal = null; f.eating = null; if (!f.scaredT || f.scaredT < W.time) { f.scaredT = W.time + 4; FX.text(W, f.x, f.y - 36, '!!', '#ffeb3b', 18); } return; } }
    // a Hollow that just killed another Hollow stops to devour it (unless a player gets close)
    if (f.eating) { const c = f.eating; if (!W.corpses.includes(c) || f.lastHitT > W.time - 1 || W.fighters.some((q) => q.isPlayer && q.alive && f.hostile(q) && dist(q.x, q.y, f.x, f.y) < 120)) f.eating = null; else { const d = dist(f.x, f.y, c.x, c.y); if (d > 40) { it.mx = (c.x - f.x) / d; it.my = (c.y - f.y) / d; } it.aim = Math.atan2(c.y - f.y, c.x - f.x); it.block = false; it.m1 = false; it.grip = false; return; } }
    this.think -= dt; if (this.think <= 0) { this.think = 0.18 + Math.random() * 0.12; this.pickTarget(); if (G.mode.objectiveFor) this.objective = G.mode.objectiveFor(f); }
    // stuck detection -> sidestep
    this.stuckT += dt; if (this.stuckT > 1) { if (dist(f.x, f.y, this.lx, this.ly) < 10 && (this.target || this.objective)) { this.strafe *= -1; this.path = null; this.repath = 0; } this.lx = f.x; this.ly = f.y; this.stuckT = 0; }
    const free = G.mode.freeRoam; const homeD = dist(f.x, f.y, f.home.x, f.home.y);
    if (free && homeD > this.leash + 250 && !f.ally) { this.target = null; this.gripGoal = null; }
    if (this.blockHold > 0) { this.blockHold -= dt; it.block = this.blockHold > 0; } else it.block = false;
    // ----- grip downed enemy -----
    if (this.gripGoal && !this.target) {
      const g = this.gripGoal; if (g.dead || g.state !== 'downed') { this.gripGoal = null; it.grip = false; return; }
      const d = dist(f.x, f.y, g.x, g.y); it.aim = Math.atan2(g.y - f.y, g.x - f.x);
      if (d > f.r + g.r + 24) { this.moveTo(g.x, g.y, dt); it.grip = false; } else it.grip = true; return;
    }
    it.grip = false;
    const t = this.target;
    if (!t) {
      if (this.objective) { this.moveTo(this.objective[0], this.objective[1], dt); it.aim = Math.atan2(it.my, it.mx) || it.aim; return; }
      if (f.ally && G.player) { const d = dist(f.x, f.y, G.player.x, G.player.y); if (d > 90) this.moveTo(G.player.x, G.player.y, dt); it.aim = Math.atan2(it.my, it.mx) || it.aim; return; }
      this.wander -= dt; if (this.wander <= 0 || !this.goal) { this.wander = rand(2, 5); const a = Math.random() * TAU, r = Math.random() * 160; this.goal = [f.home.x + Math.cos(a) * r, f.home.y + Math.sin(a) * r]; if (W.phys.pointBlocked(this.goal[0], this.goal[1], f.r)) this.goal = [f.home.x, f.home.y]; }
      if (dist(f.x, f.y, this.goal[0], this.goal[1]) > 20) { this.moveTo(this.goal[0], this.goal[1], dt); it.mx *= 0.45; it.my *= 0.45; it.aim = Math.atan2(it.my, it.mx) || it.aim; }
      return;
    }
    const d = dist(f.x, f.y, t.x, t.y), ang = Math.atan2(t.y - f.y, t.x - f.x), los = W.phys.lineOfSight(f.x, f.y, t.x, t.y);
    it.aim = ang + (this.ranged ? rand(-0.04, 0.04) : 0);
    const st = f.style(); const reach = f.r + t.r + (this.ranged ? 210 : st.range * 0.75); const D = this.D;
    // ----- movement -----
    if (!los) this.moveTo(t.x, t.y, dt);
    else {
      let mx = 0, my = 0; const px = -Math.sin(ang) * this.strafe, py = Math.cos(ang) * this.strafe;
      const sty = f.aiStyle, enraged = sty === 'berserker' && f.hp < f.maxHp * 0.5; if (enraged && !f._rage) { f._rage = true; f.speedMul *= 1.25; f.dmgMul *= 1.2; FX.text(W, f.x, f.y - 40, 'ENRAGED', '#ff3d00', 13); }
      if (sty === 'skirmisher' && !this.ranged && d < reach + 40 && this.atkCd > 0.25) { mx = -Math.cos(ang) + px * 0.8; my = -Math.sin(ang) + py * 0.8; if (Math.random() < 0.02 && f.stamina > 30) it.dash = true; } // hit-and-run: back off between swings
      else if (sty === 'stalker' && d > reach + 15 && d < 380) { mx = Math.cos(ang) * 0.6 + px * 0.9; my = Math.sin(ang) * 0.6 + py * 0.9; if (d < 220 && Math.random() < 0.03) it.dash = true; } // circles in from the side
      else if (sty === 'trickster' && d < reach + 60 && Math.random() < 0.015 && f.stamina > 30) { it.dash = true; this.strafe *= -1; mx = px; my = py; } // sidesteps and feints
      else if (d > reach + 15) { mx = Math.cos(ang); my = Math.sin(ang); if (d > 280 && !this.ranged && Math.random() < (sty === 'brute' || enraged ? 0.025 : 0.012) && f.stamina > 40) it.dash = true; }
      else if (this.ranged && d < reach - 90) { mx = -Math.cos(ang) + px * 0.5; my = -Math.sin(ang) + py * 0.5; }
      else { mx = px * 0.75 + Math.cos(ang) * 0.15; my = py * 0.75 + Math.sin(ang) * 0.15; if (Math.random() < 0.01) this.strafe *= -1; }
      // try to set up a wall slam: circle so the target stands between us and a nearby wall/hazard
      if (!this.ranged && d < reach + 40) {
        const near = W.phys.queryStatics(t.x, t.y, 150); if (near.length) { const s = near[0]; const wx = (s.circle ? s.cx : s.cx) - t.x, wy = s.cy - t.y, wl = Math.hypot(wx, wy) || 1; const ideal = [t.x - (wx / wl) * (reach - 5), t.y - (wy / wl) * (reach - 5)]; const ix = ideal[0] - f.x, iy = ideal[1] - f.y, il = Math.hypot(ix, iy); if (il > 12) { mx = mx * 0.4 + (ix / il) * 0.6; my = my * 0.4 + (iy / il) * 0.6; } }
      }
      // low HP vs ranged attacker: break line of sight behind cover
      if (f.hp < f.maxHp * 0.3 && (t.styleName === 'bow') && !this.ranged) { const cov = W.phys.queryStatics(f.x, f.y, 260).find((s) => !s.circle || s.r > 14); if (cov) { const cx = cov.cx + (cov.cx - t.x) / (dist(cov.cx, cov.cy, t.x, t.y) || 1) * ((cov.hw || cov.r || 20) + 34), cy = cov.cy + (cov.cy - t.y) / (dist(cov.cx, cov.cy, t.x, t.y) || 1) * ((cov.hh || cov.r || 20) + 34); this.moveTo(cx, cy, dt); mx = it.mx; my = it.my; } }
      const l = Math.hypot(mx, my) || 1; it.mx = mx / l; it.my = my / l;
    }
    // ----- pack ring: non-leaders hold a circle around the target and wait their turn -----
    let holdBack = false; { const ri = this.ringInfo(t); if (ri && !ri.leader && ri.ang != null) { holdBack = true; const R2 = reach + 75, gx = t.x + Math.cos(ri.ang) * R2, gy = t.y + Math.sin(ri.ang) * R2, gd = dist(f.x, f.y, gx, gy);
        if (gd > 14) { if (los) { const l2 = gd || 1; it.mx = (gx - f.x) / l2; it.my = (gy - f.y) / l2; } else this.moveTo(gx, gy, dt); } else { it.mx = it.my = 0; } it.dash = false; it.aim = ang; if (d < f.r + t.r + 18) { it.mx = -Math.cos(ang); it.my = -Math.sin(ang); } } }
    // ----- defence: react to telegraphed attacks -----
    if (t.state === 'attack' && t.atk && (t.atk.phase === 'startup' || t.atk.phase === 'charge') && d < t.r + f.r + (t.atk.ranged ? 500 : t.atk.range + 40) && this.reactFor !== t.atk) {
      this.reactFor = t.atk; this.reactT = D.react * rand(0.7, 1.3);
    }
    if (this.reactT > 0) { this.reactT -= dt; if (this.reactT <= 0) { const r = Math.random(); if (r < D.parry) { it.block = true; this.blockHold = 0.22; } else if (r < D.parry + D.block * 0.6) { it.block = true; this.blockHold = 0.5; } else if (r < D.parry + D.block * 0.6 + 0.12 && f.stamina > 30) { it.dash = true; it.mx = -Math.sin(ang) * this.strafe; it.my = Math.cos(ang) * this.strafe; } } }
    // incoming projectiles
    if (!this.blockHold && Math.random() < D.block * 0.1) for (const p of W.projectiles) { if (p.team === f.team) continue; const pd = dist(p.x, p.y, f.x, f.y); if (pd < 160 && ((f.x - p.x) * p.vx + (f.y - p.y) * p.vy) > 0) { if (Math.random() < 0.5) { it.block = true; this.blockHold = 0.35; } else if (f.stamina > 25) { it.dash = true; it.mx = -p.vy / Math.hypot(p.vx, p.vy); it.my = p.vx / Math.hypot(p.vx, p.vy); } break; } }
    // ----- offence -----
    if (this.feintNext && f.state === 'attack' && f.atk && f.atk.phase === 'startup') { it.feint = true; this.feintNext = false; }
    this.atkCd -= dt;
    if (f.race === 'quincy' && los && f.state === 'idle' && f.arrows > 0 && d > 200 && d < 520) { this.arrowCd = (this.arrowCd || 0) - dt; if (this.arrowCd <= 0) { this.arrowCd = rand(2, 3.5); it.feint = true; } }
    if (f.K && f.K.noMelee) { const si = f.skills.indexOf('m_stomp'), ci = f.skills.indexOf('cero'); if (los && f.state === 'idle') { if (d < 170 && si >= 0 && !(f.cds.m_stomp > 0)) it.ab = si; else if (d < 620 && ci >= 0 && !(f.cds.cero > 0) && f.reiatsu >= 30) it.ab = ci; } } // Menos: only stomp and Cero
    else if (los && !it.block && this.atkCd <= 0 && d < reach + (this.ranged ? 120 : 20)) {
      it.m1p = true; const fin = f.combo >= 3; this.atkCd = (fin ? rand(1.1, 1.9) : rand(0.25, 0.6)) * (this.atkMul || 1) * (f._rage ? 0.7 : 1); if (f.aiStyle === 'trickster' && Math.random() < 0.25) { it.m1p = false; it.feint = true; }
      if (Math.random() < D.feint) this.feintNext = true;
      if (f.combo === 0 && Math.random() < 0.15) this.chargeHold = f.critCharge + 0.05;
    }
    if (this.chargeHold > 0) { this.chargeHold -= dt; it.m1 = true; } else it.m1 = false;
    if (f.skills.length && los && f.state === 'idle' && Math.random() < D.skill * dt * 1.3 && d < 520) { const i = (Math.random() * f.skills.length) | 0; const A = ABIL[f.skills[i]]; if (A && !(f.cds[f.skills[i]] > 0) && f.reiatsu >= A.cost) it.ab = i; }
    if (holdBack && !(f.lastHitBy === t && W.time - (f.lastHitT || 0) < 1.2)) { it.m1p = false; it.m1 = false; it.ab = -1; it.feint = false; this.chargeHold = 0; } // circling pack members only strike back if hit
    if (f.aiForm && !f.form && f.hp < f.maxHp * 0.6 && f.reiatsu >= 50 && !(f.cds.form > 0)) it.transform = true;
    // transformed NPCs with an element use the elemental form kit too
    if (f.form && f.element && EKIT[f.element] && los && f.state === 'idle' && d < 480 && Math.random() < dt * 0.7) { const ult = ULT_FORMS.includes(f.form); const ids = ult ? EK_IDS : EK_IDS.slice(0, 3); f.reiatsu = Math.max(f.reiatsu, 40); f.tryFormAbility(pick(ids)); }
  }
}

// ============================== BOSS AI ===============================
// Bawa / Ball of Snake — segmented giant snake with telegraphed patterns.
class BossAI {
  constructor(f) { this.f = f; this.state = 'move'; this.t = 1.5; this.phase = 1; this.target = null; f.segs = []; this.drag = f.kind === 'dragon'; for (let i = 0; i < (this.drag ? 11 : 16); i++) f.segs.push([f.x - i * 30, f.y]); f.noRecover = false; this.wig = 0; this.hitT = 0; this.lungeHit = null; this.summoned = false; }
  onHit(src) { if (src && !this.target) this.target = src; }
  update(dt) {
    const f = this.f, W = f.W, it = f.intent; it.mx = it.my = 0; it.m1p = false; it.ab = -1; it.dash = false; it.grip = false; it.block = false;
    // body segments follow the head
    let px = f.x, py = f.y; const sg = this.drag ? 30 : 24; for (const s of f.segs) { const dx = s[0] - px, dy = s[1] - py, d = Math.hypot(dx, dy) || 1; if (d > sg) { s[0] = px + dx / d * sg; s[1] = py + dy / d * sg; } px = s[0]; py = s[1]; }
    if (f.state === 'downed' || f.dead) return;
    if (!this.target || !this.target.alive || dist(f.x, f.y, this.target.x, this.target.y) > 900) { this.target = W.nearestHostile(f, 650); }
    const t = this.target; this.hitT -= dt;
    if (this.drag && this.phase === 1 && f.hp < f.maxHp * 0.5) { this.phase = 2; f.speedMul = 1.25; FX.text(W, f.x, f.y - 90, 'BLIZZARD! THE ICE DRAGON TAKES FLIGHT!', '#80d8ff', 28); SFX.play('transform'); FX.shake(14); FX.ring(W, f.x, f.y, '#e1f5fe', 320, 0.7, 14); FX.burst(W, f.x, f.y, '#e1f5fe', 60, 420, 5, 1); radialHit(f, W, f.x, f.y, 300, 16, 1300, { heavy: true, status: 'slow' }); }
    if (!this.drag && this.phase === 1 && f.hp < f.maxHp * 0.5) { this.phase = 2; f.speedMul = 1.35; FX.text(W, f.x, f.y - 80, 'BAWA ENRAGES!', '#76ff03', 28); SFX.play('transform'); FX.shake(12); for (let i = 0; i < 3; i++) { const m = W.addFighter({ kind: 'snakeling', x: f.x + rand(-80, 80), y: f.y + rand(-80, 80), team: 'enemy', lvl: f.lvl }); m.home = { ...f.home }; } this.state = 'shock'; this.t = 0.9; }
    // tail contact damage (phase 2)
    if (this.phase === 2 && this.hitT <= 0) for (const o of W.fighters) { if (!f.hostile(o) || !o.alive) continue; for (let i = 4; i < f.segs.length; i += 3) { const s = f.segs[i]; if (dist(s[0], s[1], o.x, o.y) < 22 + o.r) { W.applyHit(f, o, { dmg: 6 * f.dmgMul, kb: 400, ang: Math.atan2(o.y - s[1], o.x - s[0]) }); this.hitT = 0.6; break; } } }
    if (!t) { const d = dist(f.x, f.y, f.home.x, f.home.y); if (d > 40) { it.mx = (f.home.x - f.x) / d * 0.5; it.my = (f.home.y - f.y) / d * 0.5; } this.wig += dt; it.aim = Math.atan2(it.my, it.mx) + Math.sin(this.wig * 4) * 0.4; return; }
    const ang = Math.atan2(t.y - f.y, t.x - f.x), d = dist(f.x, f.y, t.x, t.y); this.t -= dt; this.wig += dt;
    switch (this.state) {
      case 'move': {
        const w = Math.sin(this.wig * 5) * 0.6; it.mx = Math.cos(ang + w); it.my = Math.sin(ang + w); it.aim = ang;
        if (this.t <= 0) { const r = Math.random(); this.state = d < 200 ? (r < 0.5 ? 'sweepT' : 'lungeT') : (r < 0.45 ? 'lungeT' : r < 0.8 ? 'spit' : 'sweepT'); this.t = this.state === 'lungeT' ? 0.75 : this.state === 'sweepT' ? 0.9 : 0.6; this.aimLock = ang; if (this.state === 'sweepT') W.delayed(0.9, () => {}, { x: f.x, y: f.y, r: 175, color: '#76ff03', follow: null }); }
        break; }
      case 'lungeT': it.aim = this.aimLock; f.flash = 0.05; if (this.t <= 0) { this.state = 'lunge'; this.t = 0.45; f.body.vx = Math.cos(this.aimLock) * 1000; f.body.vy = Math.sin(this.aimLock) * 1000; f.body.kbT = 0.45; this.lungeHit = new Set(); SFX.play('dash'); } break;
      case 'lunge': it.aim = this.aimLock; for (const o of W.fighters) { if (!f.hostile(o) || !o.alive || this.lungeHit.has(o)) continue; if (dist(o.x, o.y, f.x, f.y) < f.r + o.r + 6) { this.lungeHit.add(o); W.applyHit(f, o, { dmg: 22 * f.dmgMul, kb: 1100, ang: this.aimLock, heavy: true, posture: 40 }); } } if (this.t <= 0) { this.state = 'move'; this.t = this.phase === 2 ? 1.0 : 1.6; } break;
      case 'spit': it.aim = ang; if (this.t <= 0 && this.drag) { const n = this.phase === 2 ? 11 : 8, col = '#80d8ff'; for (let i = 0; i < n; i++) W.spawnProj(f, 'spit', ang + (i - (n - 1) / 2) * 0.09 + rand(-0.03, 0.03), 480 + rand(0, 160), 11 * f.dmgMul, 260, { r: 14, color: col, status: 'slow', life: 1.3 }); FX.burst(W, f.x + Math.cos(ang) * 60, f.y + Math.sin(ang) * 60, col, 20, 320, 7, 0.5); SFX.play('explode', f.x, f.y); FX.shake(5); this.state = 'move'; this.t = 1.4; break; }
      case 'spit': it.aim = ang; if (this.t <= 0) { const n = this.phase === 2 ? 7 : 5; for (let i = 0; i < n; i++) W.spawnProj(f, 'spit', ang + (i - (n - 1) / 2) * 0.16, 520, 9 * f.dmgMul, 200, { r: 10, color: '#aeea00', status: 'bleed', life: 1.6 }); SFX.play('cero', f.x, f.y); this.state = 'move'; this.t = 1.4; } break;
      case 'sweepT': it.aim = ang; if (this.t <= 0) { radialHit(f, W, f.x, f.y, 175, 18, 900, { heavy: true }); for (const s of f.segs) FX.burst(W, s[0], s[1], '#8bc34a', 1, 160, 6, 0.4); FX.ring(W, f.x, f.y, '#ccff90', 175, 0.4, 10); SFX.play('heavy', f.x, f.y); FX.shake(8); W.decals.push({ x: f.x, y: f.y, r: 60, type: 'crack', t: 20, a: 1 }); this.state = 'move'; this.t = 1.4; } break;
      case 'shock': if (this.t <= 0) { radialHit(f, W, f.x, f.y, 260, 14, 1200, { heavy: true }); FX.ring(W, f.x, f.y, '#76ff03', 260, 0.5, 12); SFX.play('explode', f.x, f.y); this.state = 'move'; this.t = 1; } break;
    }
  }
}

// ============================ GATEKEEPER AI ============================
// A giant gate guardian: slow, huge reach, every attack telegraphed on the ground.
// slam (long line), sweep (wide cone), stomp (ring), charge (rush). Enrages at 50% HP.
class GateAI {
  constructor(f) { this.f = f; this.state = 'move'; this.t = 1.2; this.phase = 1; this.target = null; this.hitSet = null; this.combo = 0; }
  onHit(src) { if (src && !this.target) this.target = src; }
  update(dt) {
    const f = this.f, W = f.W, it = f.intent; it.mx = it.my = 0; it.m1p = false; it.ab = -1; it.dash = false; it.grip = false; it.block = false;
    if (f.state === 'downed' || f.dead) return;
    if (!this.target || !this.target.alive || dist(f.x, f.y, this.target.x, this.target.y) > 900 || dist(f.home.x, f.home.y, this.target.x, this.target.y) > 1100) this.target = W.nearestHostile(f, 650);
    const t = this.target; this.t -= dt;
    if (this.phase === 1 && f.hp < f.maxHp * 0.5) { this.phase = 2; f.speedMul = 0.95; FX.text(W, f.x, f.y - 100, 'THE GATEKEEPER IS FURIOUS!', '#ff7043', 28); SFX.play('transform'); FX.shake(14); radialHit(f, W, f.x, f.y, 260, 10, 1300, { heavy: true }); FX.ring(W, f.x, f.y, '#ffab91', 260, 0.6, 14); this.state = 'move'; this.t = 1; }
    if (!t) { const d = dist(f.x, f.y, f.home.x, f.home.y); if (d > 40) { it.mx = (f.home.x - f.x) / d * 0.6; it.my = (f.home.y - f.y) / d * 0.6; it.aim = Math.atan2(it.my, it.mx); } return; }
    const ang = Math.atan2(t.y - f.y, t.x - f.x), d = dist(f.x, f.y, t.x, t.y); const fast = this.phase === 2 ? 0.75 : 1;
    switch (this.state) {
      case 'move': it.aim = ang; if (d > 150) { it.mx = Math.cos(ang); it.my = Math.sin(ang); }
        if (this.t <= 0) { const r = Math.random(); this.aimLock = ang; if (d < 190) { this.state = r < 0.5 ? 'sweepT' : 'stompT'; } else if (d < 430) this.state = r < 0.7 ? 'slamT' : 'sweepT'; else this.state = 'chargeT'; this.t = ({ sweepT: 0.85, stompT: 0.95, slamT: 0.9, chargeT: 0.7 })[this.state] * fast; this.tmax = this.t; }
        break;
      case 'slamT': it.aim = this.aimLock; if (this.t <= 0) { this.slam(); if (this.phase === 2 && this.combo < 1) { this.combo++; this.aimLock = Math.atan2(t.y - f.y, t.x - f.x); this.t = 0.5; this.tmax = 0.5; } else { this.combo = 0; this.state = 'move'; this.t = 1.3 * fast; } } break;
      case 'sweepT': it.aim = this.aimLock; if (this.t <= 0) { f.aim = this.aimLock; arcHit(f, W, 160, 3.4, 22, 950, { heavy: true, posture: 30 }); W.particles.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 160 + f.r, color: '#ffe0b2', type: 'slash', ang: this.aimLock, arc: 3.4, owner: f }); SFX.play('heavy', f.x, f.y); FX.shake(6); this.state = 'move'; this.t = 1.2 * fast; } break;
      case 'stompT': if (this.t <= 0) { radialHit(f, W, f.x, f.y, 250, 16, 1150, { heavy: true, status: 'slow' }); FX.ring(W, f.x, f.y, '#d7ccc8', 250, 0.5, 12); FX.debris(W, f.x, f.y, '#8d6e63', 14); W.decals.push({ x: f.x, y: f.y, r: 70, type: 'crack', t: 20, a: Math.random() * 6 }); SFX.play('slam', f.x, f.y); FX.shake(10); FX.hitstop(3); this.state = 'move'; this.t = 1.3 * fast; } break;
      case 'chargeT': it.aim = this.aimLock; if (this.t <= 0) { this.state = 'charge'; this.t = 0.6; f.body.vx = Math.cos(this.aimLock) * 950; f.body.vy = Math.sin(this.aimLock) * 950; f.body.kbT = 0.6; this.hitSet = new Set(); SFX.play('dash', f.x, f.y); } break;
      case 'charge': it.aim = this.aimLock; if (Math.random() < 0.5) FX.burst(W, f.x, f.y, '#bcaaa4', 2, 120, 7, 0.5, 'dust');
        for (const o of W.fighters) { if (!f.hostile(o) || !o.alive || this.hitSet.has(o)) continue; if (dist(o.x, o.y, f.x, f.y) < f.r + o.r + 8) { this.hitSet.add(o); W.applyHit(f, o, { dmg: 20 * f.dmgMul, kb: 1250, ang: this.aimLock, heavy: true, posture: 40 }); } }
        if (this.t <= 0) { this.state = 'move'; this.t = 1.2 * fast; } break;
    }
  }
  slam() { // giant axe crashes down along a line in front of the Gatekeeper
    const f = this.f, W = f.W, a = this.aimLock, ca = Math.cos(a), sa = Math.sin(a), L = 330, Wd = 55;
    for (const o of W.fighters) { if (!f.hostile(o) || !o.alive) continue; const dx = o.x - f.x, dy = o.y - f.y, along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca); if (along > 0 && along < L + o.r && perp < Wd + o.r) W.applyHit(f, o, { dmg: 30 * f.dmgMul, kb: 1000, ang: a, heavy: true, crit: true, posture: 50 }); }
    for (const p of W.props) { if (p.dead) continue; const dx = p.body.x - f.x, dy = p.body.y - f.y, along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca); if (along > 0 && along < L && perp < Wd + p.body.r) W.damageProp(p, 40, f, a, 900); }
    for (let i = 1; i <= 4; i++) W.damageStaticsArea(f.x + ca * i * 80, f.y + sa * i * 80, 60, 200);
    for (let i = 1; i <= 4; i++) { const x = f.x + ca * i * 80, y = f.y + sa * i * 80; W.decals.push({ x, y, r: 30, type: 'crack', t: 18, a: Math.random() * 6 }); FX.debris(W, x, y, '#8d6e63', 4); }
    FX.ring(W, f.x + ca * L, f.y + sa * L, '#ffccbc', 80, 0.4, 8); SFX.play('slam', f.x, f.y); FX.shake(12); FX.hitstop(3);
  }
}
