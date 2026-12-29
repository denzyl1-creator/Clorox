
// ============================ SKILL TREE DATA ============================
const TREES = ['kendo', 'hakuda', 'kido', 'speed', 'medic', 'universal', 'race'];
const TREE_NAMES = { kendo: 'Kendo', hakuda: 'Hakuda', kido: 'Kido', speed: 'Speed', medic: 'Medic', universal: 'Universal', race: 'Race' };
// ===== Type Soul skill lists (Kendo / Speed / Hakuda / Medical / Kido) =====
// Each entry: [name, kind, spec, cd, cost, desc]. kind 'pas' = passive (spec = stat mods),
// 'use' = reuse an existing ability id, anything else = an ability template below.
const TPL = {
  sc: (f, o) => f.dmgMul * f.formMul('dmg') * (o.kido ? f.kidoMul : 1),
  fx: (f, W, o) => W.particles.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 0.13, max: 0.13, size: (o.range || 70) + f.r, color: o.color || '#ffffff', type: 'slash', ang: f.aim, arc: o.arc || 1.8, owner: f }),
  proj: (o) => (f, W) => { f.cast(o.ct || 0.22); const n = o.n || 1; for (let i = 0; i < n; i++) W.spawnProj(f, o.p || 'bolt', f.aim + (i - (n - 1) / 2) * (o.sp || 0.12), o.speed || 900, o.dmg * TPL.sc(f, o), o.kb || 200, { r: o.r, pierce: o.pierce, color: o.color, status: o.status }); SFX.play(o.sfx || 'kido', f.x, f.y); },
  arc: (o) => (f, W) => { const hits = o.hits || 1, ev = o.every || 0.1; const hit = (ff, last) => { arcHit(ff, W, o.range || 70, o.arc || 1.8, o.dmg * (o.kido ? ff.kidoMul : 1), last ? o.kb || 400 : 110, { heavy: last && o.heavy, status: o.status, stun: last ? o.stun : 0, posture: o.posture, launch: last && o.launch }); TPL.fx(ff, W, o); SFX.play('swing', ff.x, ff.y); };
    if (hits === 1) { f.cast(o.ct || 0.25); hit(f, true); } else { let n = 0; f.cast(hits * ev + 0.05, ev, (ff) => { n++; hit(ff, n >= hits); }); } },
  aoe: (o) => (f, W) => { f.cast(o.ct || 0.25); const [x, y] = o.cursor ? aimPoint(f, o.reach || 340) : [f.x, f.y]; const go = () => { radialHit(f, W, x, y, o.r || 120, o.dmg * (o.kido ? f.kidoMul : 1), o.kb || 600, { heavy: o.heavy, status: o.status, stun: o.stun, unblockable: o.unblockable }); FX.ring(W, x, y, o.color || '#fff', o.r || 120, 0.4, 8); FX.burst(W, x, y, o.color || '#fff', 18, 300, 6, 0.5); SFX.play(o.sfx || 'heavy', x, y); FX.shake(4); if (o.slow) for (const t of W.fighters) if (f.hostile(t) && dist(t.x, t.y, x, y) < o.r) t.status.slow = 3; };
    if (o.delay) W.delayed(o.delay, go, { x, y, r: o.r || 120, color: o.color || '#ffffff' }); else go(); },
  dash: (o) => (f, W) => { f.body.vx = Math.cos(f.aim) * (o.imp || 950); f.body.vy = Math.sin(f.aim) * (o.imp || 950); f.body.airborne = 0.25; f.iframes = o.iframes || 0.2; f.cast(0.3); SFX.play('dash', f.x, f.y);
    W.delayed(o.delay || 0.16, () => { if (f.state === 'downed' || f.dead) return; if (o.aoe) radialHit(f, W, f.x, f.y, o.aoe, o.dmg, o.kb || 600, { heavy: true, stun: o.stun }); else arcHit(f, W, o.range || 75, o.arc || 2.4, o.dmg, o.kb || 600, { heavy: true, stun: o.stun }); TPL.fx(f, W, o); if (o.drain) { f.reiatsu = Math.min(f.maxReiatsu, f.reiatsu + o.drain); f.hp = Math.min(f.maxHp, f.hp + o.drain * 0.5); } SFX.play('heavy', f.x, f.y); }); },
  blink: (o) => (f, W) => { const n = o.n || 1; f.iframes = n * 0.2 + 0.2; f.cast(n * 0.18 + 0.08, 0.18, (ff) => { const t = W.nearestHostile(ff, o.reach || 380); if (!t) return; const a = Math.atan2(t.y - ff.y, t.x - ff.x), nx = t.x + Math.cos(a) * (t.r + ff.r + 6), ny = t.y + Math.sin(a) * (t.r + ff.r + 6); FX.burst(W, ff.x, ff.y, '#ffffff', 8, 150, 5, 0.3); if (!W.phys.pointBlocked(nx, ny, ff.r)) { ff.body.x = ff.body.px = nx; ff.body.y = ff.body.py = ny; } ff.aim = a + Math.PI; W.applyHit(ff, t, { dmg: o.dmg * TPL.sc(ff, o), kb: o.kb || 300, ang: a + Math.PI, heavy: !!o.heavy, stun: o.stun }); if (o.aoe) radialHit(ff, W, t.x, t.y, o.aoe, o.dmg * 0.6, 500, { heavy: true }); SFX.play('dash', ff.x, ff.y); }); },
  buff: (o) => (f, W) => { if (o.b) f.buffs[o.b] = o.t; if (o.iframes) f.iframes = o.iframes; if (o.purify) { f.status.bleed = f.status.burn = f.status.slow = 0; f.posture = f.maxPosture; } FX.ring(W, f.x, f.y, o.color || '#ffd54f', 60, 0.5, 6); SFX.play('kido', f.x, f.y); },
  heal: (o) => (f, W) => { f.cast(0.2); const amt = f.maxHp * (o.pct || 0); f.hp = Math.min(f.maxHp, f.hp + amt); if (o.over) f.status.regen = o.over; if (o.purify) f.status.bleed = f.status.burn = f.status.slow = 0; if (o.rei) { f.reiatsu = Math.min(f.maxReiatsu, f.reiatsu + o.rei); f.stamina = f.maxStamina; }
    if (o.allies) for (const a of W.fighters) if (a !== f && !f.hostile(a) && a.alive && dist(a.x, a.y, f.x, f.y) < o.allies) { a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.25); a.reiatsu = Math.min(a.maxReiatsu, a.reiatsu + 20); FX.text(W, a.x, a.y - 30, '+HEAL', '#69f0ae', 14); }
    if (o.b) f.buffs[o.b] = o.t; FX.burst(W, f.x, f.y, '#69f0ae', 16, 140, 5, 0.6); FX.ring(W, f.x, f.y, '#b9f6ca', o.allies || 50, 0.4, 4); SFX.play('collect'); if (amt) FX.text(W, f.x, f.y - 40, '+' + Math.round(amt), '#69f0ae', 16); },
  field: (o) => (f, W) => { f.cast(0.25); const [x, y] = o.cursor ? aimPoint(f, 320) : [f.x, f.y]; W.fields.push({ x, y, r: o.r || 150, t: o.t || 4, owner: f, heal: o.heal, pull: o.pull, dmg: o.dmg || 0, follow: o.follow ? f : null }); if (o.b) f.buffs[o.b] = o.bt || 4; SFX.play('collect'); },
  drain: (o) => (f, W) => { f.cast(0.3); let n = 0; for (const t of W.fighters) if (f.hostile(t) && t.alive && dist(t.x, t.y, f.x, f.y) < o.r) { n++; W.applyHit(f, t, { dmg: o.dmg * TPL.sc(f, o), kb: 300, ang: Math.atan2(t.y - f.y, t.x - f.x), status: 'bleed' }); } f.hp = Math.min(f.maxHp, f.hp + n * o.heal); FX.ring(W, f.x, f.y, '#b71c1c', o.r, 0.5, 8); SFX.play('heavy', f.x, f.y); },
  smoke: (o) => (f, W) => { f.invis = o.t || 2; FX.burst(W, f.x, f.y, '#9e9e9e', 40, 260, 14, 1.4, 'dust'); for (const t of W.fighters) if (f.hostile(t) && dist(t.x, t.y, f.x, f.y) < (o.r || 170)) { t.status.slow = 3; if (t.ai) t.ai.target = null; } SFX.play('dash', f.x, f.y); },
  seal: (o) => (f, W) => { f.cast(0.3); const t = W.nearestHostile(f, o.reach || 420); if (!t) { FX.text(W, f.x, f.y - 30, 'No target', '#aaa', 13); return; } t.stunFor(o.t || 1.8, o.label || 'Sealed'); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; FX.burst(W, t.x + Math.cos(a) * 40, t.y + Math.sin(a) * 40, '#fff59d', 3, 60, 4, 0.8, 'spark'); } FX.ring(W, t.x, t.y, '#fff59d', 50, 0.9, 6); SFX.play('kido', t.x, t.y); },
};
const TS_TREES = {
  kendo: [
    ['Kakigarai', 'pas', { dmg: 0.1 }, 0, 0, 'Kendo fundamentals: +10% weapon damage. Locks Hakuda.'],
    ['Bisou', 'dash', { imp: 800, dmg: 12, kb: 350 }, 5, 12, 'A quick lunging draw-cut.'],
    ['Tenshin', 'use', 'counter'],
    ['Aokiyake', 'proj', { p: 'wave', dmg: 14, kb: 400, speed: 720, r: 18, pierce: 2, color: '#80d8ff', sfx: 'swing' }, 5, 16, 'Fling a blue crescent slash.'],
    ['Tensei Senkou', 'pas', { extraHit: 1 }, 0, 0, '+1 M1 hit (5-hit chain).'],
    ['Bloodlust', 'buff', { b: 'edge', t: 6, color: '#ff1744' }, 16, 20, '+30% damage for 6s.'],
    ['Blazing Weather', 'arc', { hits: 4, every: 0.11, dmg: 6, range: 80, arc: 2.2, kb: 550, status: 'burn', heavy: true, color: '#ff9e40' }, 8, 20, 'Four burning sweeps.'],
    ['Vertical Sweep', 'arc', { dmg: 16, range: 80, arc: 1.0, kb: 950, heavy: true, posture: 30 }, 6, 14, 'A narrow launching slash.'],
    ['Split Sky', 'proj', { p: 'getsuga', dmg: 24, kb: 700, speed: 760, r: 28, pierce: 6, color: '#e1f5fe', sfx: 'cero' }, 9, 26, 'A sky-splitting giant wave.'],
    ['Overpowering Assault', 'use', 'thousand'],
    ['Enlightened Swordplay', 'pas', { critCharge: 0.6, critBonus: 0.4 }, 0, 0, 'Crits charge 40% faster, +40% crit damage.'],
    ['Pressure Shift', 'aoe', { r: 140, dmg: 10, kb: 500, slow: true, color: '#b39ddb' }, 9, 18, 'Release spiritual pressure: damage and slow nearby foes.'],
    ['Flowing Passage', 'dash', { imp: 1250, iframes: 0.35, dmg: 15, kb: 500, arc: 6.3, range: 80 }, 7, 18, 'Flow through enemies, cutting all around.'],
    ['Mental Clear', 'buff', { purify: true, b: 'edge', t: 3, color: '#e1f5fe' }, 14, 12, 'Cleanse statuses, refill posture, brief damage boost.'],
    ['Unbound Fury', 'pas', { dmg: 0.15, posture: 10 }, 0, 0, '+15% damage, +10 posture.'],
    ['Wanderer', 'blink', { n: 3, dmg: 11, kb: 260 }, 12, 30, 'Drift between foes striking three times.'],
    ['Crescent Draw', 'arc', { dmg: 18, range: 110, arc: 2.6, kb: 600, heavy: true, color: '#e0e0e0' }, 7, 16, 'A wide crescent draw-cut.'],
    ['Thousand Cuts', 'arc', { hits: 6, every: 0.07, dmg: 4, range: 85, arc: 1.4, kb: 120, status: 'bleed', color: '#ff5252' }, 10, 22, 'Six blinding cuts that make foes bleed.'],
    ['Severing Lunge', 'dash', { imp: 1400, iframes: 0.3, dmg: 20, kb: 700, arc: 1.2, range: 90 }, 8, 18, 'A piercing lunge through your target.'],
    ['Blade Discipline', 'pas', { critBonus: 0.15, posture: 10 }, 0, 0, '+15% critical damage, +10 posture.'],
    ['Final Edge', 'buff', { b: 'edge', t: 10, color: '#ff1744' }, 24, 26, '+30% damage for 10s.'],
  ],
  speed: [
    ['Shunpo', 'pas', { unlockDash: true }, 0, 0, 'Upgrades your dash into Shunpo: farther flash-step with i-frames, plus Shift+Q long Shunpo. (1 SP)'],
    ['Flash Strikes', 'blink', { n: 1, dmg: 12, kb: 300 }, 6, 14, 'Flash behind your target and strike.'],
    ['Flashstep Mastery', 'pas', { dashMul: 1.35 }, 0, 0, '+35% dash distance.'],
    ['Blooming Cut', 'dash', { imp: 900, dmg: 13, kb: 450 }, 6, 14, 'Dash-in cut that blooms outward.'],
    ['Flash Foresight', 'pas', { dashCdMul: 0.75 }, 0, 0, '-25% dash cooldown.'],
    ['Flashstep Master', 'pas', { maxDash: 1 }, 0, 0, '+1 Flashstep charge.'],
    ['Flash Cut', 'dash', { imp: 1300, iframes: 0.3, dmg: 16, kb: 500, arc: 6.3 }, 7, 18, 'Cut through a line of enemies.'],
    ['Phantom Trick', 'use', 'utsusemi'],
    ['Enhanced Step', 'pas', { speed: 0.08 }, 0, 0, '+8% move speed.'],
    ['Perfect Flashstep', 'pas', { dashCdMul: 0.85, dashMul: 1.1 }, 0, 0, 'Faster, longer flashsteps.'],
    ['Dropping Fang', 'blink', { n: 1, dmg: 16, kb: 500, heavy: true, aoe: 90 }, 9, 20, 'Blink above a foe and crash down.'],
    ['Stealing Strike', 'dash', { imp: 900, dmg: 10, kb: 300, drain: 20 }, 8, 6, 'A strike that steals reiatsu.'],
    ['Senka', 'blink', { n: 1, dmg: 10, kb: 120, stun: 0.9 }, 10, 18, 'Strike the Saketsu from behind: stuns.'],
    ['Fast Fang', 'blink', { n: 3, dmg: 7, kb: 150 }, 9, 22, 'Three lightning-fast fangs.'],
    ['Waterfall Dance', 'arc', { hits: 5, every: 0.09, dmg: 5, range: 85, arc: 6.3, kb: 600, heavy: true, color: '#80d8ff' }, 10, 22, 'A spinning cascade of cuts.'],
    ['Specter Step', 'buff', { b: 'haste', t: 4, iframes: 0.5, color: '#e1f5fe' }, 14, 16, '+40% speed for 4s.'],
    ['Utsusemi', 'smoke', { t: 1.2, r: 90 }, 12, 14, 'Leave an afterimage and vanish.'],
    ['Flash Barrage', 'blink', { n: 4, dmg: 8, kb: 200 }, 12, 24, 'Flash between four foes in an instant.'],
    ['Fleet Foot', 'pas', { speed: 0.06, dashCdMul: 0.9 }, 0, 0, '+6% move speed, dashes recharge 10% faster.'],
    ['Senka Strike', 'dash', { imp: 1600, iframes: 0.35, dmg: 18, kb: 500, arc: 6.3, range: 70 }, 9, 18, 'Appear behind your foe and strike their chain.'],
    ['Godspeed', 'pas', { maxDash: 1, dashMul: 1.08 }, 0, 0, '+1 dash charge, longer dashes.'],
  ],
  hakuda: [
    ['Hakuda Style', 'pas', { style: 'hakuda', dmg: 0.1 }, 0, 0, 'Martial-arts stance: rapid jab-jab-hook combo and a launching uppercut finisher. Only Hakuda can fight in the air: juggle launched foes, then finish with an AIR SLAM. Hits crush posture. Locks Kendo.'],
    ["Brawler's Boost", 'buff', { b: 'edge', t: 5, color: '#ff80ab' }, 14, 16, '+30% damage for 5s.'],
    ['Rising Shot', 'arc', { dmg: 13, range: 55, arc: 1.2, kb: 200, launch: true }, 6, 12, 'Uppercut that launches the target into the air (Hakuda air combo starter).'],
    ['Brawl Defense', 'pas', { posture: 20, def: 0.92 }, 0, 0, '+20 posture, -8% damage taken.'],
    ['Absolute Defense', 'buff', { b: 'blut', t: 4, color: '#ffd54f' }, 18, 20, 'Halve incoming damage for 4s.'],
    ['Weakened Step', 'aoe', { r: 110, dmg: 8, kb: 300, slow: true, color: '#ff80ab' }, 8, 12, 'Stomp: damage and slow nearby foes.'],
    ['Pulse', 'use', 'spinkick'],
    ['Catching Dragon', 'use', 'grab'],
    ['Ankle Splitter', 'arc', { dmg: 9, range: 55, arc: 1.6, kb: 150, stun: 0.8 }, 7, 12, 'A low sweep that trips (stun).'],
    ['Triple Strikes', 'arc', { hits: 3, every: 0.1, dmg: 6, range: 52, arc: 1.3, kb: 500, heavy: true }, 6, 14, 'Three quick blows.'],
    ['Dynamic Distortion', 'dash', { imp: 950, dmg: 14, kb: 700, aoe: 100 }, 9, 18, 'Dash in and burst outward.'],
    ['Negation', 'use', 'counter'],
    ['Flying Dragon', 'dash', { imp: 1150, dmg: 18, kb: 1000 }, 9, 20, 'A flying kick that sends foes into walls.'],
    ['Soul Reach', 'proj', { p: 'bala', dmg: 12, kb: 500, speed: 950, r: 12, sfx: 'heavy' }, 5, 12, 'Project a reiatsu fist.'],
    ['Spider Bend', 'use', 'shunko'],
    ['Iron Palm', 'arc', { dmg: 16, range: 70, arc: 1.0, kb: 1100, heavy: true, posture: 45 }, 6, 14, 'A palm strike that crushes posture.'],
    ['Whirlwind Kick', 'arc', { hits: 3, every: 0.1, dmg: 7, range: 85, arc: 6.3, kb: 400, color: '#ff80ab' }, 8, 18, 'Spin and kick everything around you.'],
    ['Shunkō Step', 'blink', { n: 2, dmg: 13, kb: 350 }, 9, 20, 'Blink between two foes with lightning fists.'],
    ['Hardened Knuckles', 'pas', { dmg: 0.08, def: 0.95 }, 0, 0, '+8% damage, -5% damage taken.'],
    ['Hundred Fists', 'arc', { hits: 8, every: 0.05, dmg: 3, range: 70, arc: 1.1, kb: 80 }, 12, 22, 'A blur of eight rapid punches.'],
  ],
  medic: [
    ['Medic', 'pas', { regen: 0.5 }, 0, 0, 'Medical training: +0.5 HP/s regen.'],
    ['Self Heal', 'heal', { pct: 0, over: 3 }, 14, 18, 'Regenerate 30% HP over 3s.'],
    ['Reiatsu Transfer', 'heal', { pct: 0.05, allies: 170 }, 14, 20, 'Heal nearby allies 25% and share reiatsu.'],
    ['Barrier', 'use', 'danku'],
    ['Reanimation', 'use', 'revive'],
    ['Medic 2', 'pas', { regen: 1 }, 0, 0, '+1 HP/s regen.'],
    ['Selfless Heart', 'field', { r: 160, t: 5, heal: 7, follow: true }, 20, 24, 'A healing aura that follows you.'],
    ['Medic 3', 'pas', { regen: 1.5, hp: 0.1 }, 0, 0, '+1.5 HP/s regen, +10% max HP.'],
    ['Self Heal 2', 'heal', { pct: 0.35 }, 18, 24, 'Instantly heal 35% HP.'],
    ['Reiatsu Pack', 'heal', { pct: 0, rei: 50 }, 20, 0, 'Restore 50 reiatsu and full stamina.'],
    ['Healing Circle', 'field', { r: 220, t: 6, heal: 9 }, 22, 28, 'A large stationary healing circle.'],
    ['Self Heal 3', 'heal', { pct: 0.5, purify: true }, 24, 30, 'Heal 50% HP and cleanse statuses.'],
    ['Bloody Canvas', 'drain', { r: 150, dmg: 10, heal: 12 }, 12, 20, 'Make nearby foes bleed; heal per foe hit.'],
    ['Encompass', 'field', { r: 280, t: 6, heal: 10, b: 'blut', bt: 4 }, 30, 35, 'Huge healing dome; you take half damage for 4s.'],
    ['Kaidō Pulse', 'heal', { pct: 0.18, allies: true }, 16, 24, 'Heal 18% HP for you and nearby allies.'],
    ['Restoration Field', 'field', { r: 160, t: 5, heal: 8 }, 22, 28, 'A healing field for 5 seconds.'],
    ['Vital Reserve', 'pas', { regen: 0.6 }, 0, 0, '+0.6 HP regeneration per second.'],
    ['Soul Suture', 'drain', { r: 160, dmg: 10, heal: 14 }, 14, 22, 'Drain nearby foes and heal from it.'],
    ['Hollow Ward', 'pas', { def: 0.93, posture: 15 }, 0, 0, '-7% damage taken, +15 posture.'],
  ],
  kido: [
    ['Byakurai', 'use', 'byakurai'],
    ['Shakkaho', 'proj', { p: 'cero', dmg: 18, kb: 450, speed: 700, r: 14, color: '#ff5722', status: 'burn', kido: 1 }, 5, 16, 'Hado #31: a red fireball.'],
    ['Tsuzuri Raiden', 'aoe', { cursor: true, delay: 0.3, r: 90, dmg: 14, kb: 200, stun: 0.7, color: '#fff176', sfx: 'kido', kido: 1 }, 8, 18, 'Hado #11: lightning at the cursor (stun).'],
    ['Sai', 'use', 'sai'],
    ['Hainawa', 'proj', { p: 'sai', dmg: 4, kb: 100, speed: 700, r: 11, color: '#fff59d', status: 'bind' }, 9, 16, 'Bakudo #4: a rope of light that binds.'],
    ['Zangerin', 'proj', { p: 'bolt', n: 3, sp: 0.15, dmg: 9, kb: 150, speed: 1100, r: 7, pierce: 1, kido: 1 }, 6, 18, 'Three piercing reishi bolts.'],
    ['Raikoho', 'proj', { p: 'cero', dmg: 28, kb: 700, speed: 900, r: 22, pierce: 5, color: '#ffee58', kido: 1, sfx: 'cero' }, 10, 28, 'Hado #63: a thundering lightning blast.'],
    ['Geki', 'aoe', { cursor: true, delay: 0.25, r: 110, dmg: 4, kb: 50, stun: 1.2, color: '#ef5350', sfx: 'kido', kido: 1 }, 12, 20, 'Bakudo #21: paralysing red light.'],
    ['Haien', 'proj', { p: 'wave', dmg: 20, kb: 500, speed: 650, r: 26, pierce: 4, color: '#ff7043', status: 'burn', kido: 1 }, 9, 24, 'Hado #54: an incinerating wave.'],
    ['Sajo Sabaku', 'use', 'gravity'],
    ['Rikujokoro', 'seal', { t: 2, label: 'Rikujokoro' }, 16, 28, 'Bakudo #61: six rods of light seal the nearest foe.'],
    ['Fushibi', 'aoe', { cursor: true, delay: 0.9, r: 150, dmg: 30, kb: 1000, heavy: true, color: '#ff9100', sfx: 'explode', kido: 1 }, 12, 26, 'Bakudo #58 trap: a delayed explosion.'],
    ['Reserved Reiatsu', 'pas', { kidoCost: 0.8 }, 0, 0, '-20% Kido reiatsu cost.'],
    ['Kaen', 'pas', { kido: 0.25 }, 0, 0, '+25% Kido damage.'],
    ['Soren Sokatsui', 'use', 'soren'],
    ['Sekienton', 'smoke', { t: 2.2, r: 180 }, 14, 14, 'Bakudo #26: a smoke screen — vanish and slow foes.'],
    ['Danku', 'use', 'danku'],
    ['Sōkatsui', 'proj', { p: 'cero', dmg: 26, kb: 600, speed: 750, r: 18, color: '#40c4ff', kido: 1, sfx: 'cero' }, 9, 24, 'Hadō #33: a blue fire blast.'],
    ['Byakurai Barrage', 'proj', { p: 'bolt', n: 5, sp: 0.12, dmg: 7, kb: 120, speed: 1300, r: 6, pierce: 2, color: '#e1f5fe', kido: 1 }, 8, 22, 'Five piercing white lightning bolts.'],
    ['Kurohitsugi', 'aoe', { cursor: true, delay: 1.0, r: 130, dmg: 40, kb: 300, stun: 1.0, color: '#4a148c', sfx: 'explode', kido: 1 }, 18, 36, 'Hadō #90: a coffin of black gravity (delayed).'],
    ['Kidō Mastery', 'pas', { kido: 0.15, kidoCost: 0.9 }, 0, 0, '+15% Kidō damage, -10% Kidō cost.'],
    ['Danku Barrier', 'buff', { iframes: 1.2, b: 'edge', t: 2, color: '#b3e5fc' }, 20, 20, 'Bakudō #81: a wall that blocks everything for 1.2s.'],
  ],
};
const TS_NODES = [];
function treeMastery(P) { const o = {}; for (const t of ['kendo', 'hakuda', 'kido', 'speed', 'medic']) o[t] = Math.floor(Object.keys(P.nodes || {}).filter((id) => NODE[id] && NODE[id].tree === t).length / 5); return o; }
const MASTERY_TXT = { kendo: '+2% damage', hakuda: '+6 posture', kido: '+4% Kidō damage', speed: '+2% move speed', medic: '+0.25 HP/s' };
for (const [tree, list] of Object.entries(TS_TREES)) list.forEach((e, i) => {
  const [name, kind, spec, cd, cost, desc] = e; const PFX = { kendo: 'ke', speed: 'sp', hakuda: 'ha', medic: 'me', kido: 'ki' }; const id = PFX[tree] + '_' + i; const depth = Math.floor(Math.log2(i + 1));
  const node = { id, tree, name, cost: depth < 2 ? 1 : depth < 4 ? 2 : 3, req: i ? [PFX[tree] + '_' + Math.floor((i - 1) / 2)] : [] };
  if (i === 0 && tree === 'kendo') node.excl = 'hakuda'; if (i === 0 && tree === 'hakuda') node.excl = 'kendo';
  if (kind === 'pas') { node.pas = spec; node.passive = desc; }
  else if (kind === 'use') { const aid = 'ts_' + id; ABIL[aid] = { ...ABIL[spec], tree, name }; node.abil = aid; }
  else { const aid = 'ts_' + id; ABIL[aid] = { tree: tree === 'medic' ? 'medic' : tree, name, cd, cost, desc, cast: TPL[kind](spec) }; node.abil = aid; }
  TS_NODES.push(node);
});
// Alpha v16.0: the Kido tree is unique to each race. Shinigami keep Kidō; Hollows learn Cero Arts; Quincies learn Gintō Arts.
for (const n of TS_NODES) if (n.tree === 'kido') n.race = 'shinigami';
const RACE_KIDO = {
  hollow: [
    ['Bala', 'proj', { p: 'bolt', n: 1, dmg: 9, kb: 200, speed: 1400, r: 9, color: '#ff5252', kido: 1 }, 2, 8, 'A fast fist of hardened reiatsu.'],
    ['Cero Fragment', 'proj', { p: 'cero', dmg: 16, kb: 400, speed: 900, r: 14, color: '#ff1744', kido: 1, sfx: 'cero' }, 5, 16, 'A small, quick Cero.'],
    ['Garganta Snap', 'aoe', { cursor: true, delay: 0.35, r: 90, dmg: 12, kb: 300, stun: 0.6, color: '#212121', sfx: 'kido', kido: 1 }, 8, 18, 'A Garganta cracks open under the target and snaps shut.'],
    ['Bala Barrage', 'proj', { p: 'bolt', n: 5, sp: 0.1, dmg: 5, kb: 120, speed: 1300, r: 8, color: '#ff8a80', kido: 1 }, 6, 16, 'A spread of Bala.'],
    ['Hierro Skin', 'buff', { iframes: 0.6, b: 'edge', t: 4, color: '#9e9e9e' }, 14, 18, 'Harden your skin — a burst of invulnerability and +damage.'],
    ['Cero Sincrético', 'proj', { p: 'cero', n: 2, sp: 0.2, dmg: 15, kb: 500, speed: 850, r: 20, pierce: 3, color: '#7c4dff', kido: 1, sfx: 'cero' }, 10, 26, 'Twin Ceros that merge.'],
    ['Cero Oscuras', 'proj', { p: 'cero', dmg: 30, kb: 800, speed: 800, r: 26, pierce: 6, color: '#311b92', kido: 1, sfx: 'cero' }, 12, 30, 'A black Cero only Espada can fire.'],
    ['Negación', 'seal', { t: 2, label: 'Negación' }, 16, 28, 'A pillar of Negación light seals the nearest foe.'],
    ['Cero Metralleta', 'proj', { p: 'cero', n: 7, sp: 0.08, dmg: 7, kb: 150, speed: 1100, r: 12, color: '#ff5252', kido: 1, sfx: 'cero' }, 12, 30, 'A machine-gun spray of Ceros.'],
    ['Descorrer', 'smoke', { t: 2, r: 160 }, 14, 14, 'Tear open the dark and slip away.'],
    ['Gran Rey Fragment', 'aoe', { cursor: true, delay: 0.8, r: 140, dmg: 30, kb: 900, heavy: true, color: '#b71c1c', sfx: 'explode', kido: 1 }, 14, 30, 'A blood-laced Cero detonates at the cursor.'],
    ['Pesquisa Lock', 'pas', { critCharge: 0.9 }, 0, 0, 'Pesquisa: crits charge 10% faster.'],
    ['Hollow Hunger', 'pas', { kidoCost: 0.85 }, 0, 0, '-15% Cero reiatsu cost.'],
    ['Espada Pressure', 'pas', { kido: 0.2 }, 0, 0, '+20% Cero damage.'],
    ['Caja Negación', 'seal', { t: 3, label: 'Caja Negación' }, 22, 34, 'Lock the nearest foe in a black cube.'],
    ['Cero Doble', 'proj', { p: 'cero', dmg: 26, kb: 700, speed: 1000, r: 24, pierce: 4, color: '#a5d6a7', kido: 1, sfx: 'cero' }, 12, 28, 'Swallow reiatsu and fire it back.'],
    ['Lanza Fragment', 'proj', { p: 'cero', dmg: 34, kb: 900, speed: 1400, r: 16, pierce: 8, color: '#69f0ae', kido: 1, sfx: 'cero' }, 14, 32, 'A thrown spear of green lightning.'],
    ['Cero Garganta', 'aoe', { cursor: true, delay: 1.0, r: 160, dmg: 40, kb: 1100, heavy: true, color: '#4a148c', sfx: 'explode', kido: 1 }, 18, 36, 'A Cero fired through a Garganta from above.'],
    ['Hollow Mastery', 'pas', { kido: 0.12, kidoCost: 0.92 }, 0, 0, '+12% Cero damage, -8% cost.'],
    ['Sonído Afterimage', 'buff', { iframes: 1.0, b: 'haste', t: 4, color: '#ff8a80' }, 18, 20, 'Leave afterimages: dodge everything for a moment and move faster.'],
    ['Cero Brillante', 'proj', { p: 'wave', dmg: 24, kb: 600, speed: 700, r: 34, pierce: 8, color: '#fff59d', kido: 1, sfx: 'cero' }, 12, 28, 'A shining crescent Cero.'],
    ['Gran Rey Cero', 'aoe', { cursor: true, delay: 1.2, r: 200, dmg: 48, kb: 1300, heavy: true, color: '#d50000', sfx: 'explode', kido: 1 }, 22, 40, 'The true Gran Rey Cero.'],
  ],
  quincy: [
    ['Heilig Pfeil', 'proj', { p: 'arrow', dmg: 10, kb: 200, speed: 1400, r: 7, color: '#82b1ff', kido: 1 }, 2, 8, 'A single holy arrow.'],
    ['Gintō: Wolke', 'aoe', { cursor: true, delay: 0.3, r: 100, dmg: 14, kb: 250, color: '#cfd8dc', sfx: 'kido', kido: 1 }, 6, 16, 'A silver tube bursts into a cloud of reishi.'],
    ['Gintō: Gritz', 'aoe', { cursor: true, delay: 0.35, r: 100, dmg: 10, kb: 100, stun: 1.2, color: '#eceff1', sfx: 'kido', kido: 1 }, 10, 20, 'A silver tube seals the area (stun).'],
    ['Licht Regen', 'proj', { p: 'arrow', n: 7, sp: 0.09, dmg: 6, kb: 150, speed: 1200, r: 7, color: '#bbdefb', kido: 1, sfx: 'arrow' }, 7, 18, 'A rain of reishi arrows.'],
    ['Blut Vene Guard', 'buff', { iframes: 0.8, b: 'edge', t: 3, color: '#1565c0' }, 14, 18, 'Flood your veins with Blut Vene.'],
    ['Gintō: Heizen', 'aoe', { cursor: true, delay: 0.9, r: 150, dmg: 30, kb: 400, stun: 0.6, color: '#e3f2fd', sfx: 'explode', kido: 1 }, 14, 30, 'A pillar of holy light (Heizen).'],
    ['Seele Schneider', 'proj', { p: 'wave', dmg: 18, kb: 400, speed: 900, r: 22, pierce: 5, color: '#82b1ff', kido: 1 }, 8, 20, 'Throw a vibrating reishi blade.'],
    ['Sprenger', 'aoe', { cursor: true, delay: 1.0, r: 170, dmg: 36, kb: 1100, heavy: true, color: '#82b1ff', sfx: 'explode', kido: 1 }, 18, 34, 'Five Seele Schneider form a pentacle — then detonate.'],
    ['Gintō: Gebet', 'seal', { t: 2, label: 'Gebet' }, 16, 26, 'A prayer of light binds the nearest foe.'],
    ['Hirenkyaku Veil', 'smoke', { t: 2, r: 160 }, 14, 14, 'Ride a current of reishi out of sight.'],
    ['Heilig Bogen', 'proj', { p: 'arrow', n: 3, sp: 0.05, dmg: 14, kb: 400, speed: 1600, r: 9, pierce: 3, color: '#e3f2fd', kido: 1, sfx: 'arrow' }, 10, 24, 'Three heavy piercing arrows.'],
    ['Reishi Absorption', 'pas', { kidoCost: 0.85 }, 0, 0, '-15% Gintō reiatsu cost.'],
    ['Sanrei Glove', 'pas', { kido: 0.2 }, 0, 0, '+20% Gintō damage.'],
    ['Blut Arterie Surge', 'pas', { critBonus: 0.1 }, 0, 0, '+10% crit damage.'],
    ['Gintō: Fünf', 'aoe', { cursor: true, delay: 0.6, r: 120, dmg: 22, kb: 500, color: '#b3e5fc', sfx: 'kido', kido: 1 }, 12, 26, 'Five silver tubes explode together.'],
    ['Sankt Zwinger', 'seal', { t: 3, label: 'Sankt Zwinger' }, 22, 34, 'A sacred cage around the nearest foe.'],
    ['Licht Regen Storm', 'proj', { p: 'arrow', n: 13, sp: 0.07, dmg: 5, kb: 120, speed: 1300, r: 7, color: '#82b1ff', kido: 1, sfx: 'arrow' }, 12, 30, 'A storm of arrows.'],
    ['Heilig Pfeil Lance', 'proj', { p: 'cero', dmg: 32, kb: 900, speed: 1500, r: 16, pierce: 8, color: '#e3f2fd', kido: 1, sfx: 'cero' }, 14, 32, 'A lance-sized holy arrow.'],
    ['Quincy Mastery', 'pas', { kido: 0.12, kidoCost: 0.92 }, 0, 0, '+12% Gintō damage, -8% cost.'],
    ['Ransōtengai Will', 'buff', { iframes: 1.0, b: 'haste', t: 4, color: '#e3f2fd' }, 18, 20, 'Puppet yourself with reishi threads — dodge and move faster.'],
    ['Gintō: Sternritter', 'aoe', { cursor: true, delay: 0.8, r: 180, dmg: 34, kb: 900, heavy: true, color: '#90caf9', sfx: 'explode', kido: 1 }, 16, 34, 'A Sternritter-grade silver bomb.'],
    ['Heilig Pfeil: Judgement', 'aoe', { cursor: true, delay: 1.2, r: 210, dmg: 46, kb: 1200, heavy: true, color: '#ffffff', sfx: 'explode', kido: 1 }, 22, 40, 'Holy arrows fall like judgement from the sky.'],
  ],
};
for (const [race, list] of Object.entries(RACE_KIDO)) list.forEach((e, i) => { const [name, kind, spec, cd, cost, desc] = e; const PF = race === 'hollow' ? 'kh' : 'kq', id = PF + '_' + i, depth = Math.floor(Math.log2(i + 1));
  const node = { id, tree: 'kido', race, name, cost: depth < 2 ? 1 : depth < 4 ? 2 : 3, req: i ? [PF + '_' + Math.floor((i - 1) / 2)] : [] };
  if (kind === 'pas') { node.pas = spec; node.passive = desc; } else { const aid = 'ts_' + id; ABIL[aid] = { tree: 'kido', name, cd, cost, desc, cast: TPL[kind](spec) }; node.abil = aid; } TS_NODES.push(node); });
function kidoTreeName(P) { return P.race === 'hollow' ? 'Cero Arts' : P.race === 'quincy' ? 'Gintō Arts' : 'Kidō'; }

// ===== Hollow types: player pick (Hollow race) + enemy variants in the wild =====
const HOLLOW_TYPES = {
  brute: { name: 'Brute', color: '#5d4037', feat: 'spikes', desc: '+35% HP, +15% damage, -10% speed, heavier.', mods: { hp: 0.35, dmg: 0.15, speed: -0.1, mass: 0.6 }, abil: 'ht_slam' },
  stalker: { name: 'Stalker', color: '#263238', feat: 'stripes', desc: '+15% speed, crits charge 30% faster.', mods: { speed: 0.15, crit: 0.7 }, abil: 'ht_ambush' },
  spitter: { name: 'Spitter', color: '#33691e', feat: 'sacs', desc: '+25% reiatsu-move damage, ranged acid.', mods: { kido: 0.25 }, abil: 'ht_acid' },
  winged: { name: 'Winged', color: '#4a148c', feat: 'wings', desc: '+1 dash charge, +30% dash distance.', mods: { dash: 1, dashMul: 1.3 }, abil: 'ht_swoop' },
  serpent: { name: 'Serpent', color: '#1b5e20', feat: 'tail', desc: '+10% damage, attacks make foes bleed.', mods: { dmg: 0.1, element: 'Poison' }, abil: 'ht_coil' },
  shell: { name: 'Shell', color: '#37474f', feat: 'shell', desc: '+30 posture, take 15% less damage.', mods: { posture: 30, def: 0.85 }, abil: 'ht_harden' },
  horned: { name: 'Horned', color: '#6d1b1b', feat: 'horns', desc: '+20% damage, +10 posture; gore charges that launch foes.', mods: { dmg: 0.2, posture: 10 }, abil: 'ht_gore' },
  crawler: { name: 'Crawler', color: '#4e342e', feat: 'legs', desc: '+20% speed, -10% HP, +1 dash charge.', mods: { speed: 0.2, hp: -0.1, dash: 1 }, abil: 'ht_skitter' },
  tendril: { name: 'Tendril', color: '#1a237e', feat: 'tendrils', desc: '+15% reiatsu-move damage, +10 posture; long lashing tendrils.', mods: { kido: 0.15, posture: 10 }, abil: 'ht_lash' },
  mantis: { name: 'Mantis', color: '#558b2f', feat: 'blades', desc: '+15% speed, +10% damage; scythe-arm cleave that bleeds.', mods: { speed: 0.15, dmg: 0.1 }, abil: 'ht_scythe' },
  gargoyle: { name: 'Gargoyle', color: '#546e7a', feat: 'stone', desc: '+30% HP, +15% defense, -8% speed; stone-skin guard.', mods: { hp: 0.3, def: 0.15, speed: -0.08 }, abil: 'ht_stone' },
  watcher: { name: 'Watcher', color: '#37474f', feat: 'eyes', desc: '+5% damage, crits charge 25% faster; piercing gaze beams.', mods: { dmg: 0.05, crit: 0.75 }, abil: 'ht_gaze' },
};
Object.assign(ABIL, {
  ht_slam: { tree: 'race', name: 'Ground Slam', cd: 8, cost: 18, desc: 'Crash down: a cratering shockwave.', cast: TPL.aoe({ r: 140, dmg: 18, kb: 900, heavy: true, color: '#a1887f', sfx: 'slam' }) },
  ht_ambush: { tree: 'race', name: 'Ambush', cd: 8, cost: 16, desc: 'Vanish and strike your prey from behind.', cast(f, W) { f.invis = 0.8; TPL.blink({ n: 1, dmg: 18, kb: 400, heavy: true })(f, W); } },
  ht_acid: { tree: 'race', name: 'Acid Spit', cd: 5, cost: 14, desc: 'Three globs of corrosive acid (bleed).', cast: TPL.proj({ p: 'spit', n: 3, sp: 0.14, dmg: 9, kb: 150, speed: 650, r: 10, color: '#aeea00', status: 'bleed', kido: 1, sfx: 'cero' }) },
  ht_swoop: { tree: 'race', name: 'Swoop', cd: 6, cost: 14, desc: 'A long winged dive that rakes everything you pass.', cast: TPL.dash({ imp: 1350, iframes: 0.3, dmg: 14, kb: 600, arc: 6.3, range: 85 }) },
  ht_coil: { tree: 'race', name: 'Constrict', cd: 8, cost: 16, desc: 'Lash your tail around you: bleed and stun.', cast: TPL.arc({ dmg: 10, range: 75, arc: 6.3, kb: 200, stun: 0.9, status: 'bleed', color: '#69f0ae' }) },
  ht_harden: { tree: 'race', name: 'Harden Shell', cd: 16, cost: 18, desc: 'Halve damage for 4s and refill posture.', cast: TPL.buff({ b: 'blut', t: 4, purify: true, color: '#90a4ae' }) },
  ht_scythe: { tree: 'race', name: 'Scythe Cleave', cd: 7, cost: 15, desc: 'Cross your scythe arms in a wide, fast cleave.', cast: TPL.arc({ dmg: 15, range: 120, arc: 2.4, kb: 350, color: '#c6ff00' }) },
  ht_stone: { tree: 'race', name: 'Stone Skin', cd: 9, cost: 14, desc: 'Turn to stone for a moment: a burst that knocks foes back and stuns.', cast: TPL.arc({ dmg: 10, range: 110, arc: 6.3, kb: 600, stun: 0.8, color: '#90a4ae' }) },
  ht_gore: { tree: 'race', name: 'Gore Charge', cd: 8, cost: 16, desc: 'Lower your horns and charge, launching whatever you hit.', cast: TPL.dash({ imp: 1350, iframes: 0.25, dmg: 18, kb: 1300, arc: 1.4, range: 80 }) },
  ht_skitter: { tree: 'race', name: 'Skitter', cd: 7, cost: 14, desc: 'Scuttle between three nearby foes, biting each.', cast: TPL.blink({ n: 3, dmg: 7, kb: 200 }) },
  ht_lash: { tree: 'race', name: 'Tendril Lash', cd: 7, cost: 15, desc: 'Lash out with long tendrils in a wide arc (stun).', cast: TPL.arc({ dmg: 12, range: 135, arc: 2.2, kb: 300, stun: 0.6, color: '#536dfe' }) },
  ht_gaze: { tree: 'race', name: 'Gaze Beam', cd: 6, cost: 14, desc: 'Fire a piercing beam from your many eyes.', cast: TPL.proj({ p: 'bolt', dmg: 16, kb: 300, speed: 1200, r: 9, pierce: 4, color: '#ff1744', kido: 1, sfx: 'cero' }) },
});
// Alpha v25.0: more Hollow species (they roam every world, not just Hueco Mundo)
Object.assign(HOLLOW_TYPES, {
  deer: { name: 'Deer', color: '#795548', feat: 'antlers', desc: '+15% speed, +1 dash charge; antler rushes.', mods: { speed: 0.15, dash: 1 }, abil: 'ht_antler' },
  tiger: { name: 'Tiger', color: '#ef6c00', feat: 'tiger', desc: '+15% damage, crits charge 20% faster; pouncing claws.', mods: { dmg: 0.15, crit: 0.8 }, abil: 'ht_pounce' },
  boar: { name: 'Boar', color: '#4e342e', feat: 'tusks', desc: '+25% HP, +15 posture; tusk charge.', mods: { hp: 0.25, posture: 15 }, abil: 'ht_tusk' },
  ape: { name: 'Ape', color: '#424242', feat: 'ape', desc: '+20% HP, +10% damage, heavy ground slams.', mods: { hp: 0.2, dmg: 0.1, speed: -0.05 }, abil: 'ht_pound' },
  spider: { name: 'Spider', color: '#1a1a1a', feat: 'spider', desc: '+10% speed; webs that root foes.', mods: { speed: 0.1, kido: 0.1 }, abil: 'ht_web' },
  bat: { name: 'Bat', color: '#311b92', feat: 'bat', desc: '+10% speed, lifesteal shrieks.', mods: { speed: 0.1, lifesteal: 0.03 }, abil: 'ht_shriek' },
});
Object.assign(ABIL, {
  ht_antler: { tree: 'race', name: 'Antler Rush', cd: 7, cost: 14, desc: 'Charge with your antlers, tossing foes aside.', cast: TPL.dash({ imp: 1250, iframes: 0.2, dmg: 15, kb: 1000, arc: 1.3, range: 80 }) },
  ht_pounce: { tree: 'race', name: 'Tiger Pounce', cd: 7, cost: 14, desc: 'Leap onto your prey and rake it (stun).', cast: TPL.blink({ n: 1, dmg: 16, kb: 300 }) },
  ht_tusk: { tree: 'race', name: 'Tusk Charge', cd: 8, cost: 16, desc: 'A heavy goring charge that breaks posture.', cast: TPL.dash({ imp: 1100, iframes: 0.2, dmg: 18, kb: 1200, arc: 1.2, range: 75 }) },
  ht_pound: { tree: 'race', name: 'Ape Pound', cd: 9, cost: 18, desc: 'Pound the ground around you.', cast: TPL.aoe({ delay: 0.3, r: 150, dmg: 20, kb: 800, heavy: true, color: '#9e9e9e', sfx: 'heavy' }) },
  ht_web: { tree: 'race', name: 'Web Shot', cd: 7, cost: 14, desc: 'Spit a web that roots the target.', cast: TPL.proj({ p: 'sai', dmg: 6, kb: 80, speed: 900, r: 12, color: '#eceff1', status: 'bind' }) },
  ht_shriek: { tree: 'race', name: 'Blood Shriek', cd: 8, cost: 15, desc: 'A sonic shriek around you that drains life.', cast: TPL.aoe({ delay: 0.15, r: 160, dmg: 12, kb: 400, color: '#7c4dff', sfx: 'kido', drain: 0.3 }) },
});
for (const [id, T] of Object.entries(HOLLOW_TYPES)) KINDS['h_' + id] = { r: id === 'brute' ? 21 : id === 'shell' ? 20 : 18, mass: id === 'brute' ? 2.4 : id === 'shell' ? 1.8 : 1.1, hp: id === 'brute' ? 130 : id === 'shell' ? 110 : 75, style: 'claws', color: T.color, race: 'hollow', beast: true, xp: 34, speed: id === 'stalker' || id === 'winged' ? 1.12 : id === 'brute' ? 0.85 : 1, skills: [T.abil], htype: id };
// v11.4 Type Soul-style UNIVERSAL skills: unlock by spending points in other trees (e.g. Ghost Walk needs 12 Hakuda + 14 Kido points)
const treePts = (P, t) => Object.keys(P.nodes || {}).reduce((a, id) => a + (NODE[id] && NODE[id].tree === t ? NODE[id].cost || 0 : 0), 0);
const UNI = [
  // Type Soul: Rising Shot (2 Hakuda) — an uppercut that launches the target airborne so you can follow up
  ['uv_rise', 'Rising Shot', { hakuda: 2 }, { tree: 'universal', name: 'Rising Shot', cd: 7, cost: 12, desc: 'Uppercut that launches the opponent into the air (follow up with an attack for an AIR SLAM).', cast: (f, W) => { f.cast(0.3); W.delayed(0.12, () => { const t = W.nearestHostile(f, 95); if (!t) { FX.burst(W, f.x + Math.cos(f.aim) * 40, f.y + Math.sin(f.aim) * 40, '#ff4fd8', 8, 160, 3, 0.3); return; } W.applyHit(f, t, { dmg: 12 * f.dmgMul, kb: 120, ang: f.aim, posture: 25 }); if (!t.isBoss && !t.dummy) { t.airT = 1.1; t.stunFor && t.stunFor(1.1, 'LAUNCHED'); } FX.pillar(W, t.x, t.y + t.r, '#ff4fd8', 30, 0.5, 140); FX.shake(5); }); } }],
  // Type Soul: Grand Entrance (8 Hakuda) — Neutral: drop-kick opponents in front downward and force nearby opponents away; Air (used right after a dash): dive-kick from above
  ['uv_grand', 'Grand Entrance', { hakuda: 8 }, { tree: 'universal', name: 'Grand Entrance', cd: 12, cost: 18, desc: 'Ground: drop-kick the opponents in front of you downward and force nearby opponents away. Air (right after a dash): dive-kick down from above onto your aim point.', cast: (f, W) => { const air = f.state === 'dash' || W.time - (f._dashAt || -9) < 0.45;
      if (air) { const [tx, ty] = aimPoint(f, 260); f.iframes = Math.max(f.iframes, 0.5); f.cast(0.45); f.airT = 0.4; W.delayed(0.35, () => { if (f.dead) return; f.body.x = f.body.px = tx; f.body.y = f.body.py = ty; FX.pillar(W, tx, ty, '#ff4fd8', 70, 0.8, 220); FX.ring(W, tx, ty, '#ffffff', 140, 0.4, 10); FX.shake(10); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, tx, ty) < 130) W.applyHit(f, t, { dmg: 22 * f.dmgMul, kb: 600, ang: Math.atan2(t.y - ty, t.x - tx), heavy: true, unblockable: true }); }); return; }
      f.cast(0.4); f.body.vx = Math.cos(f.aim) * 600; f.body.vy = Math.sin(f.aim) * 600; W.delayed(0.12, () => { if (f.dead) return; for (const t of W.fighters) { if (t === f || !f.hostile(t) || !t.alive || t.dead) continue; const d = dist(t.x, t.y, f.x, f.y), a = Math.atan2(t.y - f.y, t.x - f.x); if (d < 120 + t.r && Math.abs(angDiff(a, f.aim)) < 0.9) { W.applyHit(f, t, { dmg: 20 * f.dmgMul, kb: 60, ang: f.aim, heavy: true, posture: 40 }); if (!t.isBoss) t.stunFor && t.stunFor(0.9, 'SLAMMED DOWN'); } else if (d < 170) W.applyHit(f, t, { dmg: 6 * f.dmgMul, kb: 950, ang: a }); } FX.ring(W, f.x, f.y, '#ff4fd8', 170, 0.4, 8); FX.shards(W, f.x + Math.cos(f.aim) * 50, f.y + Math.sin(f.aim) * 50, '#ff4fd8', 50, 0.6, 8); FX.shake(8); }); } }],
  // Type Soul: Duelist's Dance (1 Hakuda) — passive
  ['uv_duel', 'Duelist\'s Dance', { hakuda: 1 }, null, { posture: 15, critCharge: 0.85 }, 'Passive: +15 posture and crits charge 15% faster.'],
  // Type Soul: Reishi Wave (35 Kido) — reiatsu blasts sent forward in quick pulses that travel along the ground (dash through them to "jump over")
  ['uv_rwave', 'Reishi Wave', { kido: 35 }, { tree: 'universal', name: 'Reishi Wave', cd: 10, cost: 22, desc: 'Send reiatsu blasts forward in quick pulses along the ground. Opponents can dodge over them with a dash.', cast: (f, W) => { f.cast(0.6); for (let i = 0; i < 5; i++) W.delayed(i * 0.11, () => { if (f.dead || f.state === 'downed') return; const a = f.aim; for (let k = 1; k <= 6; k++) W.delayed(k * 0.05, () => { const x = f.x + Math.cos(a) * k * 55, y = f.y + Math.sin(a) * k * 55; FX.shards(W, x, y, '#38e07b', 22, 0.35, 5); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && t.state !== 'dash' && !(t.airT > 0) && dist(t.x, t.y, x, y) < 34 + t.r) W.applyHit(f, t, { dmg: 3.2 * f.dmgMul * (f.kidoMul || 1), kb: 90, ang: a }); }); }); } }],
  // Type Soul: Ghost Walk (30 Hakuda + 35 Kido)
  ['uv_ghost', 'Ghost Walk', { hakuda: 30, kido: 35 }, { tree: 'universal', name: 'Ghost Walk', cd: 16, cost: 24, desc: 'Fade out of sight, then reappear striking up to three opponents in turn.', cast: (f, W) => { f.invis = 1.6; FX.shards(W, f.x, f.y, '#b388ff', 60, 0.6, 8); W.delayed(0.3, () => TPL.blink({ n: 3, dmg: 15, kb: 250 })(f, W)); } }],
  // Type Soul: Heavenly Descent (15 Kendo + 15 Medic)
  ['uv_heaven', 'Heavenly Descent', { kendo: 15, medic: 15 }, { tree: 'universal', name: 'Heavenly Descent', cd: 18, cost: 28, desc: 'Leap up and crash down in a pillar of light: heavy damage around you and heal 15% HP.', cast: (f, W) => { f.cast(0.6); f.iframes = Math.max(f.iframes, 0.7); f.airT = 0.5; W.delayed(0.55, () => { if (f.dead) return; FX.pillar(W, f.x, f.y + f.r, '#fff59d', 90, 1.2, 320); FX.shake(10); f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.15); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, f.x, f.y) < 150) W.applyHit(f, t, { dmg: 26 * f.dmgMul, kb: 800, ang: Math.atan2(t.y - f.y, t.x - f.x), heavy: true }); }); } }],
];
const UNI_NODES = UNI.map(([id, name, pts, abil, pas, ptxt]) => { if (abil) ABIL['ab_' + id] = abil; const n = { id, tree: 'universal', name, cost: 2, req: [], pts, ptsText: 'Requires ' + Object.entries(pts).map(([t, v]) => v + ' ' + TREE_NAMES[t]).join(' + ') + ' points' }; if (abil) n.abil = 'ab_' + id; else { n.pas = pas; n.passive = ptxt; } return n; });
const NODES = [
  ...TS_NODES, ...UNI_NODES,
  // ---- Shinigami: Hohō (speed) · Zanjutsu (sword) · Zanpakutō (release) → Reiatsu Release ----
  { id: 'rs_flash', tree: 'race', race: 'shinigami', name: 'Shunpo', cost: 1, req: [], abil: 'flashstep' },
  { id: 'rs_hoho', tree: 'race', race: 'shinigami', name: 'Hohō Mastery', cost: 1, req: ['rs_flash'], pas: { maxDash: 1, dashCdMul: 0.85 }, passive: '+1 dash charge, dash recharges 15% faster' },
  { id: 'rs_senka', tree: 'race', race: 'shinigami', name: 'Senka', cost: 2, req: ['rs_hoho'], abil: 'rc_senka' },
  { id: 'rs_zan', tree: 'race', race: 'shinigami', name: 'Zanjutsu', cost: 1, req: ['rs_flash'], pas: { posture: 15, dmg: 0.05 }, passive: '+15 posture, +5% damage' },
  { id: 'rs_iai', tree: 'race', race: 'shinigami', name: 'Iaigiri', cost: 2, req: ['rs_zan'], abil: 'rc_iai' },
  { id: 'rs_soul', tree: 'race', race: 'shinigami', name: 'Soul Cleaver', cost: 2, req: ['rs_zan'], pas: { critBonus: 0.15, critCharge: 0.85 }, passive: 'Crits charge 15% faster and deal +15% damage' },
  { id: 'rs_getsuga', tree: 'race', race: 'shinigami', name: 'Getsuga', cost: 2, req: ['rs_flash'], abil: 'getsuga', flag: 'shikai', flagText: 'Requires Shikai' },
  { id: 'rs_juji', tree: 'race', race: 'shinigami', name: 'Getsuga Jūjishō', cost: 3, req: ['rs_getsuga'], abil: 'rc_juji', flag: 'bankai', flagText: 'Requires Bankai' },
  { id: 'rs_reiatsu', tree: 'race', race: 'shinigami', name: 'Reiatsu Release', cost: 3, req: ['rs_soul'], pas: { regen: 0.5 }, passive: 'Unlocks your Spiritual Pressure toggle (Ctrl+X): crush and scare weaker foes. +0.5 HP/s' },
  // ---- Hollow: Sonído · Hierro · Cero → Reiatsu Release ----
  { id: 'rh_bala', tree: 'race', race: 'hollow', name: 'Bala', cost: 1, req: [], abil: 'bala' },
  { id: 'rh_sonido', tree: 'race', race: 'hollow', name: 'Sonído', cost: 1, req: ['rh_bala'], abil: 'sonido' },
  { id: 'rh_gemelos', tree: 'race', race: 'hollow', name: 'Gemelos Sonído', cost: 2, req: ['rh_sonido'], abil: 'rc_gemelos' },
  { id: 'rh_hierro', tree: 'race', race: 'hollow', name: 'Hierro', cost: 1, req: ['rh_bala'], pas: { def: 0.88, posture: 20 }, passive: 'Take 12% less damage, +20 posture' },
  { id: 'rh_hunger', tree: 'race', race: 'hollow', name: 'Endless Hunger', cost: 2, req: ['rh_hierro'], pas: { regen: 1, hp: 0.06 }, passive: '+6% max HP, +1 HP/s' },
  { id: 'rh_pesq', tree: 'race', race: 'hollow', name: 'Pesquisa', cost: 2, req: ['rh_hierro'], pas: { critCharge: 0.85, speed: 0.04 }, passive: 'Crits charge 15% faster, +4% speed' },
  { id: 'rh_cero', tree: 'race', race: 'hollow', name: 'Cero', cost: 2, req: ['rh_bala'], abil: 'cero', stage: 1, flagText: 'Requires Menos stage' },
  { id: 'rh_gran', tree: 'race', race: 'hollow', name: 'Gran Rey Cero', cost: 3, req: ['rh_cero'], abil: 'rc_gran', stage: 2, flagText: 'Requires Adjuchas stage (or an Arrancar from it)' },
  { id: 'rh_reiatsu', tree: 'race', race: 'hollow', name: 'Reiatsu Release', cost: 3, req: ['rh_hunger'], pas: { regen: 0.5 }, passive: 'Unlocks your Spiritual Pressure toggle (Ctrl+X): crush and scare weaker foes. +0.5 HP/s' },
  // ---- Quincy: Hirenkyaku · Blut · Heilig Bogen → Reiatsu Release ----
  { id: 'rq_heilig', tree: 'race', race: 'quincy', name: 'Heilig Pfeil', cost: 1, req: [], abil: 'heilig' },
  { id: 'rq_hiren', tree: 'race', race: 'quincy', name: 'Hirenkyaku', cost: 1, req: ['rq_heilig'], abil: 'hirenkyaku' },
  { id: 'rq_ransou', tree: 'race', race: 'quincy', name: 'Ransōtengai', cost: 2, req: ['rq_hiren'], pas: { speed: 0.06, posture: 15 }, passive: '+6% speed, +15 posture' },
  { id: 'rq_blut', tree: 'race', race: 'quincy', name: 'Blut Vene', cost: 2, req: ['rq_heilig'], abil: 'blutvene' },
  { id: 'rq_arterie', tree: 'race', race: 'quincy', name: 'Blut Arterie', cost: 2, req: ['rq_blut'], pas: { dmg: 0.08 }, passive: '+8% damage' },
  { id: 'rq_ginto', tree: 'race', race: 'quincy', name: 'Gintō: Gritz', cost: 2, req: ['rq_blut'], abil: 'rc_ginto' },
  { id: 'rq_licht', tree: 'race', race: 'quincy', name: 'Licht Regen', cost: 2, req: ['rq_heilig'], abil: 'rc_licht' },
  { id: 'rq_sprenger', tree: 'race', race: 'quincy', name: 'Sprenger', cost: 3, req: ['rq_licht'], abil: 'rc_sprenger' },
  { id: 'rq_reiatsu', tree: 'race', race: 'quincy', name: 'Reiatsu Release', cost: 3, req: ['rq_arterie'], pas: { regen: 0.5 }, passive: 'Unlocks your Spiritual Pressure toggle (Ctrl+X): crush and scare weaker foes. +0.5 HP/s' },
];
Object.assign(ABIL, {
  rc_senka: { tree: 'race', name: 'Senka', cd: 9, cost: 18, desc: 'Flash behind your foe and strike their spine (heavy).', cast: TPL.blink({ n: 1, dmg: 20, kb: 500, heavy: true }) },
  rc_iai: { tree: 'race', name: 'Iaigiri', cd: 6, cost: 14, desc: 'A lightning-fast quick-draw cut in a wide arc.', cast: TPL.arc({ dmg: 16, range: 95, arc: 1.6, kb: 420, color: '#eceff1' }) },
  rc_juji: { tree: 'race', name: 'Getsuga Jūjishō', cd: 12, cost: 30, desc: 'Two crossed Getsuga waves that pierce through foes.', cast: TPL.proj({ p: 'wave', n: 2, sp: 0.35, dmg: 22, kb: 600, speed: 780, r: 30, pierce: 6, color: '#4fc3f7', kido: 1, sfx: 'cero' }) },
  rc_gemelos: { tree: 'race', name: 'Gemelos Sonído', cd: 10, cost: 20, desc: 'Split into two afterimages that both strike.', cast: TPL.blink({ n: 2, dmg: 13, kb: 350 }) },
  rc_gran: { tree: 'race', name: 'Gran Rey Cero', cd: 16, cost: 38, desc: 'A massive cero laced with your own blood.', cast: TPL.proj({ p: 'cero', dmg: 42, kb: 1200, speed: 760, r: 40, pierce: 9, color: '#b71c1c', kido: 1, sfx: 'cero' }) },
  rc_ginto: { tree: 'race', name: 'Gintō: Gritz', cd: 12, cost: 22, desc: 'A silver tube seals the area at your cursor (stun).', cast: TPL.aoe({ cursor: true, delay: 0.35, r: 110, dmg: 10, kb: 100, stun: 1.3, color: '#cfd8dc', sfx: 'kido', kido: 1 }) },
  rc_licht: { tree: 'race', name: 'Licht Regen', cd: 9, cost: 22, desc: 'A rain of 9 reishi arrows in a wide fan.', cast: TPL.proj({ p: 'arrow', n: 9, sp: 0.09, dmg: 7, kb: 180, speed: 1100, r: 8, color: '#82b1ff', kido: 1, sfx: 'arrow' }) },
  rc_sprenger: { tree: 'race', name: 'Sprenger', cd: 16, cost: 34, desc: 'Five Seele Schneider form a pentacle — then detonate.', cast: TPL.aoe({ cursor: true, delay: 1.0, r: 170, dmg: 38, kb: 1100, heavy: true, color: '#82b1ff', sfx: 'explode', kido: 1 }) },
});
applyHollowNames(); // name/desc tiers for the race-tree Hollow skills too
// Senkaimon-style gate: channel 1.4s in front of a gate, then step through to your world's hub (interrupted by stuns)
function gateMove(kind, color) { return function (f, W) {
  if (!f.isPlayer || !(G.mode.freeRoam || G.mode.name === 'tutorial')) { FX.text(W, f.x, f.y - 40, 'The gate will not open here', '#ff8a80', 14); f.cds[this.id] = 2; f.reiatsu += this.cost; return; }
  if (G.inCombat()) { FX.text(W, f.x, f.y - 40, 'Cannot open a gate in combat (' + Math.ceil(G.combatLeft()) + 's)', '#ff8a80', 14); f.cds[this.id] = 1; f.reiatsu += this.cost; SFX.play('fail'); return; }
  const t0 = W.time;
  const gx = f.x + Math.cos(f.aim) * 50, gy = f.y + Math.sin(f.aim) * 50; W.particles.push({ x: gx, y: gy, vx: 0, vy: 0, life: 1.9, max: 1.9, size: 46, color, type: 'gate', kind, ang: f.aim });
  f.cast(1.55); SFX.play('transform', f.x, f.y); FX.text(W, f.x, f.y - 46, kind === 'senkai' ? 'SENKAIMON' : kind === 'garganta' ? 'GARGANTA' : 'SCHATTEN', color, 18);
  W.delayed(1.4, () => { if (f.state !== 'cast' || f.dead || f.lastHitT > t0) { FX.text(W, f.x, f.y - 40, 'Gate collapsed', '#ff8a80', 14); return; }
    // home world -> Karakura Town; Karakura -> home world (online: you land in whatever room players there are in)
    FX.burst(W, f.x, f.y, color, 30, 320, 6, 0.7); G.screenFlash = 0.3; G.flashColor = color; SFX.play('level');
    if (G.mode.freeRoam && W.mapId === RACE_MAP[G.profile.race]) { G.enter('karakura', FreeRoam()); return; }
    if (G.mode.freeRoam && W.mapId === 'karakura') { G.goHome(); G.toastMsg('You return to ' + MAPS[RACE_MAP[G.profile.race]].name, color); return; }
    if (G.mode.freeRoam && ['soulsociety', 'hueco', 'wandenreich'].includes(W.mapId)) { G.enter('karakura', FreeRoam()); G.toastMsg('You return to Karakura Town', color); return; } // abroad: the gate takes you back to Karakura
    const home = W.map.spawn; FX.flash(W, f.x, f.y, color, 90, 0.35); f.body.x = f.body.px = home[0]; f.body.y = f.body.py = home[1]; f.body.vx = f.body.vy = 0; f.iframes = 1.5; f.state = 'idle';
    G.cam.x = home[0]; G.cam.y = home[1]; FX.flash(W, home[0], home[1], color, 110, 0.45); FX.ring(W, home[0], home[1], color, 120, 0.6, 8); G.screenFlash = 0.15; G.flashColor = color; SFX.play('level'); G.toastMsg('You step through the gate to ' + W.map.name + ' hub', color); }, { x: gx, y: gy, r: 40, color });
}; }
Object.assign(ABIL, {
  senkaimon: { id: 'senkaimon', tree: 'race', name: 'Senkaimon', cd: 45, cost: 25, desc: 'Open a Senkaimon (1.4s): travel to Karakura Town, or from Karakura back to your world. Taking a hit collapses it; unusable in combat.', cast: gateMove('senkai', '#fff3c4') },
  garganta: { id: 'garganta', tree: 'race', name: 'Garganta', cd: 45, cost: 25, desc: 'Tear open a Garganta (1.4s): travel to Karakura Town, or from Karakura back to Hueco Mundo. Unusable in combat.', cast: gateMove('garganta', '#b388ff') },
  schatten: { id: 'schatten', tree: 'race', name: 'Schatten', cd: 45, cost: 25, desc: 'Schatten (1.4s): travel through the shadows to Karakura Town, or back to the Wandenreich. Unusable in combat.', cast: gateMove('schatten', '#82b1ff') },
});
for (const k of ['senkaimon', 'garganta', 'schatten']) ABIL[k].cast = ABIL[k].cast.bind(ABIL[k]);
// World boss rewards: guaranteed payout + rolled drop list (shown under the boss health bar)
const BOSS_LOOT = {
  gatekeeper: { xp: 650, kan: 450, drops: [['Captain Haori', 'Boss-only haori (strongest accessory)', 0.08, 'haori'], ['Captain\'s Haori', 'Captain accessory', 0.15, 'cacc'], ['Gatekeeper Axe Charm', 'Legendary accessory', 0.35, 'acc'], ['Reroll Token', '', 0.4, 'token'], ['Hogyoku Fragment', '', 0.15, 'frag'], ['10 Gems', '', 0.1, 'gems'], ['Title: Gatebreaker', '', 1, 'title']] },
  james: { xp: 800, kan: 550, drops: [['Captain Haori', 'Boss-only haori (strongest accessory)', 0.08, 'haori'], ['Quincy Medallion', 'Steal a Bankai for 5 minutes', 0.001, 'medallion'], ['Captain\'s Haori', 'Captain accessory', 0.15, 'cacc'], ['Quincy Cross of James', 'Legendary accessory', 0.35, 'acc'], ['Reroll Token', '', 0.4, 'token'], ['Hogyoku Fragment', '', 0.2, 'frag'], ['10 Gems', '', 0.12, 'gems'], ['Title: Silbern Conqueror', '', 1, 'title']] },
  dragon: { xp: 900, kan: 650, drops: [['Captain Haori', 'Boss-only haori (strongest accessory)', 0.08, 'haori'], ['Ice Dragon Scale', 'Legendary accessory', 0.4, 'acc'], ['Hogyoku Fragment', '', 0.35, 'frag'], ['Reroll Token', '', 0.5, 'token'], ['20 Gems', '', 0.15, 'gems'], ['Title: Dragonslayer', '', 1, 'title']] },
  bawa: { xp: 600, kan: 400, drops: [['Captain Haori', 'Boss-only haori (strongest accessory)', 0.08, 'haori'], ['Captain\'s Haori', 'Captain accessory', 0.15, 'cacc'], ['Bawa Scale', 'Legendary accessory', 0.35, 'acc'], ['Reroll Token', '', 0.4, 'token'], ['Hogyoku Fragment', '', 0.2, 'frag'], ['10 Gems', '', 0.1, 'gems'], ['Title: Serpent Slayer', '', 1, 'title']] },
};
const UTILITY_MOVES = ['senkaimon', 'garganta', 'schatten']; // travel / utility moves live in the N slot
const RACE_GATE = { shinigami: 'senkaimon', hollow: 'garganta', quincy: 'schatten' }; // every race's gateway is a permanent, always-unlocked ability
const NODE = Object.fromEntries(NODES.map((n) => [n.id, n]));

// ============================ RNG / GEAR DATA ============================
const RARITY = [['Common', 55, '#d7dde8'], ['Rare', 30, '#4fb4ff'], ['Epic', 12, '#c27bff'], ['Legendary', 3, '#ffcc33']];
const RCOL = Object.fromEntries(RARITY.map((r) => [r[0], r[2]]));
function rollRarity() { let r = Math.random() * 100; for (const x of RARITY) { if ((r -= x[1]) < 0) return x[0]; } return 'Common'; }
// bloodlines per race: [name, stat bonus, perk id, perk text]. Rerolling a clan now changes HOW you fight.
// Alpha v15.1 — Type Soul families. Roll odds per race: Mythical 1% · Legendary 3% · Common 96%.
// Stored in the game's tiers: Legendary = Mythical, Epic = Legendary, Common = Common (Rare is unused).
const CLANS_BY_RACE = {
  shinigami: {
    Legendary: [['Sozosei', { dmg: 0.16, kido: 0.15 }, 'getsuga', 'Crits release a crescent of reiatsu'], ['Shihouin', { speed: 0.12, dmg: 0.06 }, 'flashgod', 'Flash Goddess: +1 dash charge']],
    Epic: [['Urahara', { kido: 0.2, posture: 15 }, 'balance', 'Inventor\'s guard: 15% chance to negate a hit'], ['Yamamoto', { dmg: 0.14, def: 0.05 }, 'ryujin', 'Every hit burns; crits explode in flame'], ['Hyosube', { def: 0.08, hp: 0.08 }, 'senbon', 'Royal Guard: the first hit every 15s is halved'], ['Zaraki', { dmg: 0.15, hp: 0.06 }, 'ferocity', 'Crits knock foes flying'], ['Shutara', { kido: 0.15, speed: 0.05 }, 'jail', 'Weaver: crits briefly bind the target'], ['Tsunayashiro', { hp: 0.1, posture: 20 }, 'auswahlen', 'Noble greed: 7% lifesteal']],
    Rare: [],
    Common: [['Abarai', { dmg: 0.05 }, 'ferocity', 'Crits knock foes flying'], ['Azashiro', { posture: 12 }, 'venom', 'Hits have a 20% chance to poison'], ['Hirako', { speed: 0.04 }, 'kan', '+25% Kan from everything'], ['Hisagi', { dmg: 0.04, speed: 0.02 }, 'venom', 'Hits have a 20% chance to poison'], ['Hitsugaya', { kido: 0.08 }, 'senbon', 'The first hit every 15s is halved'], ['Kuchiki', { posture: 15, def: 0.03 }, 'senbon', 'The first hit every 15s is halved'], ['Kyoraku', { hp: 0.06 }, 'kan', '+25% Kan from everything'], ['Nishimura', { hp: 0.04, posture: 8 }, 'mender', 'Gripping a foe heals you 15%'], ['Shiba', { kido: 0.1 }, 'fireworks', 'Crits set foes ablaze'], ['Ukitake', { regen: 1.2 }, 'mender', 'Gripping a foe heals you 15%'], ['Unohana', { regen: 1.5, hp: 0.03 }, 'glutton', 'Kills heal you 12%']] },
  hollow: {
    Legendary: [['Ikomikidomoe', { dmg: 0.16, hp: 0.12 }, 'glutton', 'Ravenous: kills heal you 12%']],
    Epic: [['Cifer', { regen: 2.5, def: 0.05 }, 'mender', 'Gripping a foe heals you 15%'], ['Jaegerjaquez', { dmg: 0.13 }, 'ferocity', 'Crits knock foes flying'], ['Louisenbairn', { dmg: 0.12, def: 0.06 }, 'senescence', 'Senescencia: every hit slows the target'], ['Odelschwanck', { hp: 0.1, posture: 20 }, 'balance', '15% chance to negate a hit'], ['Starrk', { speed: 0.1 }, 'flashgod', '+1 dash charge']],
    Rare: [],
    Common: [['Aivirrne', { speed: 0.04 }, 'kan', '+25% Kan from everything'], ['Apacci', { dmg: 0.05 }, 'ferocity', 'Crits knock foes flying'], ['Arruruerie', { hp: 0.06 }, 'glutton', 'Kills heal you 12%'], ['Gingerbuck', { kido: 0.08 }, 'fireworks', 'Crits set foes ablaze'], ['Granz', { kido: 0.06, posture: 6 }, 'venom', 'Hits have a 20% chance to poison'], ['Harribel', { def: 0.04 }, 'mender', 'Gripping a foe heals you 15%'], ['Llargo', { posture: 14 }, 'venom', 'Hits have a 20% chance to poison'], ['Margela', { speed: 0.03, dmg: 0.02 }, 'kan', '+25% Kan from everything'], ['Mila Rose', { dmg: 0.05 }, 'ferocity', 'Crits knock foes flying'], ['Rureaux', { hp: 0.05 }, 'glutton', 'Kills heal you 12%'], ['Vega', { speed: 0.05 }, 'kan', '+25% Kan from everything']] },
  quincy: {
    Legendary: [['Ishida', { dmg: 0.12, kido: 0.12 }, 'ishida', 'Arrows regenerate twice as fast'], ['Kurosaki', { dmg: 0.14, hp: 0.08 }, 'getsuga', 'Crits release a Getsuga crescent']],
    Epic: [['B', { def: 0.08 }, 'balance', 'The Balance: 15% chance to negate a hit'], ['Du', { speed: 0.08, dmg: 0.05 }, 'flashgod', '+1 dash charge'], ['Le Vaar', { posture: 25 }, 'jail', 'Crits briefly imprison the target'], ['Parnkgjas', { hp: 0.12 }, 'glutton', 'Kills heal you 12%'], ['Valkyrie', { dmg: 0.12, def: 0.04 }, 'auswahlen', 'Auswählen: 7% lifesteal']],
    Rare: [],
    Common: [['Bachmann', { hp: 0.05 }, 'kan', '+25% Kan from everything'], ['Dalein', { posture: 10 }, 'venom', 'Hits have a 20% chance to poison'], ['Ehrenfenn', { dmg: 0.04 }, 'fireworks', 'Crits set foes ablaze'], ['Furraire', { speed: 0.04 }, 'kan', '+25% Kan from everything'], ['Gabrielli', { kido: 0.06 }, 'mender', 'Gripping a foe heals you 15%'], ['Guizbatt', { dmg: 0.05 }, 'ferocity', 'Crits knock foes flying'], ['Kinling', { hp: 0.05 }, 'glutton', 'Kills heal you 12%'], ['Kruniel', { posture: 12 }, 'venom', 'Hits have a 20% chance to poison'], ['Lamperd', { def: 0.03 }, 'senbon', 'The first hit every 15s is halved'], ['Landaire', { speed: 0.03, hp: 0.03 }, 'kan', '+25% Kan from everything'], ['Lloyd', { dmg: 0.04 }, 'fireworks', 'Crits set foes ablaze'], ['McAllon', { hp: 0.06 }, 'mender', 'Gripping a foe heals you 15%'], ['Najahkoop', { kido: 0.07 }, 'venom', 'Hits have a 20% chance to poison'], ['Opia', { speed: 0.05 }, 'kan', '+25% Kan from everything'], ['Ouritt', { posture: 10, def: 0.02 }, 'senbon', 'The first hit every 15s is halved'], ['Waccabrada', { dmg: 0.05 }, 'ferocity', 'Crits knock foes flying']] },
};
const FAMILY_TIER = { Legendary: 'Mythical', Epic: 'Legendary', Rare: 'Rare', Common: 'Common' };
function rollFamilyTier() { const r = Math.random() * 100; return r < 1 ? 'Legendary' : r < 4 ? 'Epic' : 'Common'; }
function rollFamily(race) { const T = CLANS_BY_RACE[race] || CLANS_BY_RACE.shinigami, r = rollFamilyTier(); return [pick(T[r]), r]; }
// your second name is always your family name
function firstName(P) { if (P.first) return P.first; const n = String(P.name || 'Soul'); for (const T of Object.values(CLANS_BY_RACE)) for (const L of Object.values(T)) for (const c of L) if (n.endsWith(' ' + c[0])) return n.slice(0, -c[0].length - 1); return n.split(' ')[0]; }
function syncName(P) { const f = String(P.first || firstName(P)).split(' ')[0].slice(0, 14) || 'Soul'; P.first = f; const ln = String(P.last || P.clan || '').replace(/[^\p{L}\p{N} '\-]/gu, '').slice(0, 14); P.name = (f + ' ' + ln).trim(); if (typeof G !== 'undefined' && G.player && G.profile === P) G.player.name = P.name; return P.name; }
CLANS_BY_RACE.lost = CLANS_BY_RACE.shinigami;
function clanInfo(P) { const T = CLANS_BY_RACE[P.race] || CLANS_BY_RACE.shinigami; for (const r of Object.keys(T)) { const c = T[r].find((q) => q[0] === P.clan); if (c) return { name: c[0], r: FAMILY_TIER[r], stats: c[1], perk: c[2], text: c[3] }; } return { name: P.clan || '—', r: 'Common', stats: {}, perk: null, text: 'No family perk — reroll for one' }; }
const CLANS = { Common: [['Rukon', {}], ['Kurotsuchi', { posture: 10 }]], Rare: [['Shiba', { kido: 0.15 }], ['Kotetsu', { regen: 1 }]], Epic: [['Kuchiki', { posture: 25, def: 0.05 }], ['Shihoin', { speed: 0.08 }]], Legendary: [['Yamamoto', { dmg: 0.12, def: 0.05 }]] };
// custom weapons per race (Hollows must rip their mask first). stat mods are small trade-offs, the look is the point
// Alpha v15.0 — Type Soul weapons. [name, shape, stat mods, rarity, crit, description, requirement]
// rarity uses the game's roll tiers: Common / Rare / Epic (= Legendary) / Legendary (= Mythic)
// crit kinds (added on top of the normal Critical): multi, lunge, pull, spin, proj, through, shock, tp, bind, burn, guard
const WEAPON_STYLES = {
  shinigami: [
    ['Rapier', 'rapier', { range: 0.12, arc: -0.25, dmg: 0.1, speed: 0.04 }, 'Legendary', { k: 'multi', n: 4, lunge: true }, 'Empowered Critical deals many hits at once; every M1 lunges forward.'],
    ['Odachi', 'long', { range: 0.3, arc: -0.1, dmg: 0.14, speed: -0.03 }, 'Legendary', { k: 'multi', n: 2, fling: true }, 'Critical hits twice, then flings the target backwards.'],
    ['Shirayuki', 'sode', { range: 0.15, dmg: 0.1, arc: 0.05 }, 'Legendary', { k: 'shock', col: '#e3f2fd', stun: 0.8, word: 'FROZEN' }, 'A pure-white blade. Critical releases a freezing circle. Requires Snow or Ice.', { el: ['Snow', 'Ice'] }],
    ['Long Sword', 'long', { range: 0.22, dmg: 0.08 }, 'Epic', { k: 'pull', n: 2, guard: true }, 'Critical pulls the enemy in while slicing forward and back; both slices can break guard.'],
    ['Dagger', 'short', { range: -0.18, arc: 0.15, dmg: 0.04, speed: 0.08 }, 'Epic', { k: 'multi', n: 3 }, 'Fast slashes; Critical is a rapid three-cut flurry.'],
    ['Scythe', 'scythe', { arc: 0.3, range: 0.08 }, 'Epic', { k: 'spin', r: 150 }, 'Critical lunges forward and spins in an AoE.'],
    ['Branchsword', 'katana', { arc: 0.12, dmg: 0.07 }, 'Epic', { k: 'proj', n: 3, col: '#a5d6a7' }, 'A branching blade; Critical splits into three cutting branches.'],
    ['Paintbrush', 'reishi', { range: 0.05, dmg: 0.05 }, 'Epic', { k: 'lunge', ink: true }, 'Lunge with the brush and Ink the enemy. Requires Ink.', { el: ['Ink'] }],
    ['Petals', 'senbon', { arc: 0.25, range: 0.1 }, 'Epic', { k: 'tp', petals: true }, 'Teleport with your sword, leaving a path of petals. Requires Flower.', { el: ['Flower'] }],
    ['Reishi Talon', 'pantera', { dmg: 0.08, speed: 0.05, arc: 0.1 }, 'Epic', { k: 'bind', word: 'TSUZURI RAIDEN' }, 'Claw combos that knock foes away; Tsuzuri Raiden locks them in place.'],
    ['Shinso', 'shinso', { range: 0.35, arc: -0.25 }, 'Rare', { k: 'multi', n: 3, reach: 1.6 }, 'A short blade that extends on Critical, jabbing more than once. Requires Shinso.', { el: ['Shinso'] }],
    ['Sakanade', 'katana', { dmg: 0.06 }, 'Rare', { k: 'shock', col: '#b39ddb', stun: 0.6, word: 'INVERTED' }, 'A simple sword that turns the world upside down. Requires Confusion.', { el: ['Confusion'] }],
    ['Katana', 'katana', {}, 'Common', { k: 'multi', n: 1 }, 'Exactly what you expect.'],
    ['Greatsword', 'cleaver', { dmg: 0.16, range: 0.04, arc: -0.06, speed: -0.06 }, 'Common', { k: 'shock', col: '#cfd8dc' }, 'A huge blade with a spear-like handle; Critical slams a shockwave.'],
    ['Dual Swords', 'twin', { arc: 0.3, range: -0.08 }, 'Common', { k: 'multi', n: 2 }, 'One white blade, one black.'],
    ['Hammer', 'axe', { dmg: 0.18, range: -0.04, speed: -0.07 }, 'Common', { k: 'shock', col: '#bcaaa4', posture: 40 }, 'A spiked hammer — crushing posture damage.'],
    ['Spear', 'pole', { range: 0.3, arc: -0.25 }, 'Common', { k: 'lunge' }, 'A plain spear with white and green details.'],
    ['Twinblade', 'pole', { range: 0.18, arc: 0.2 }, 'Common', { k: 'spin', r: 120 }, 'A spear with a blade at each end.'],
    ['Hakuda Gauntlets', 'fists', { dmg: 0.06, speed: 0.05, range: -0.2 }, 'Common', { k: 'tp' }, 'Punch the enemy; the Bankai Critical lets you teleport.'],
    ['Wabisuke', 'wabisuke', { dmg: 0.06 }, 'Common', { k: 'bind', word: 'WEIGHTED' }, 'Mark the enemy with a crescent and stun them. Requires Weight.', { el: ['Weight'] }],
    ['Minazuki', 'katana', { dmg: 0.1, arc: 0.15 }, 'Epic', { k: 'pull', cripple: true }, '4th Division Captain only: pull enemies in and strike in an arc, Crippling them.', { div: '4th' }],
    ['Nozarashi', 'nozarashi', { dmg: 0.22, range: 0.08, speed: -0.06 }, 'Epic', { k: 'shock', col: '#ff3d00', r: 190 }, '11th Division Captain only: a cleaver that slams the ground into an explosion.', { div: '11th' }],
    ['Taekwondo', 'fists', { speed: 0.08, range: -0.15 }, 'Rare', { k: 'multi', n: 3, kick: true }, 'Fighting style: a barrage of kicks.'],
    ['Muay Thai', 'fists', { dmg: 0.12, range: -0.2 }, 'Rare', { k: 'bind', word: 'SKULL BREAK' }, 'Fighting style: knees and elbows that break the guard.'],
    ['Unstable', 'fists', { speed: 0.06, arc: 0.2, range: -0.15 }, 'Rare', { k: 'spin', r: 110 }, 'Fighting style: spinning kicks, stronger with Vizard.'],
  ],
  arrancar: [
    ['Heatpiercer', 'lanza', { dmg: 0.18, range: 0.2, arc: -0.15 }, 'Legendary', { k: 'through', burn: true, col: '#ff6d00' }, 'A burning lance; Critical pierces straight through the target, setting it ablaze.'],
    ['Piety', 'santa', { dmg: 0.14, arc: 0.25, range: 0.1 }, 'Legendary', { k: 'proj', n: 5, col: '#fff59d' }, 'A holy crescent; Critical fires a fan of light.'],
    ['Cero Crusher', 'axe', { dmg: 0.2, speed: -0.05 }, 'Epic', { k: 'proj', n: 1, cero: true, col: '#ff1744' }, 'A crushing weapon that fires a Cero on Critical.'],
    ['Destello', 'rapier', { dmg: 0.1, speed: 0.05, range: 0.1 }, 'Epic', { k: 'multi', n: 4, lunge: true }, 'A flashing rapier — a burst of thrusts.'],
    ['Hollow Burden', 'cleaver', { dmg: 0.2, range: 0.06, speed: -0.07 }, 'Epic', { k: 'shock', col: '#7e57c2', posture: 50 }, 'A heavy greatblade; the Critical crushes posture.'],
    ['Scar', 'tiburon', { dmg: 0.14, arc: 0.1 }, 'Epic', { k: 'multi', n: 2, bleed: true }, 'A jagged blade that leaves bleeding scars.'],
    ['Serpentinize Breaker', 'bonewhip', { range: 0.35, arc: -0.12, dmg: 0.06 }, 'Epic', { k: 'pull', n: 1 }, 'A serpent blade that lashes out and drags the enemy in.'],
    ['Bloodedge', 'katana', { dmg: 0.12, arc: 0.1 }, 'Epic', { k: 'multi', n: 3, bleed: true, steal: 0.25 }, 'A crimson edge that drinks blood on Critical.'],
    ['Calibre', 'trident', { range: 0.22, dmg: 0.1 }, 'Epic', { k: 'proj', n: 3, col: '#80d8ff' }, 'A weapon that fires reishi rounds on Critical.'],
    ['Cloud Splitter', 'long', { range: 0.28, dmg: 0.12 }, 'Epic', { k: 'shock', col: '#e0f7fa', r: 170 }, 'A sky-cleaving blade; the Critical splits the air around you.'],
    ['Neliel Katana', 'katana', { dmg: 0.08, speed: 0.03 }, 'Rare', { k: 'lunge' }, 'Neliel\'s sealed katana — a clean, lunging Critical.'],
    ['Verglas', 'reishi', { dmg: 0.08, range: 0.08 }, 'Rare', { k: 'shock', col: '#80deea', stun: 0.7, word: 'FROZEN' }, 'A frost blade; the Critical freezes nearby foes.'],
    ['Elipson', 'scythe', { arc: 0.25, dmg: 0.05 }, 'Rare', { k: 'spin', r: 140 }, 'A sweeping blade that spins through crowds.'],
    ['Ulquiorra\'s Katana', 'katana', {}, 'Common', { k: 'multi', n: 1 }, 'The Cuarta\'s plain katana.'],
    ['Nnoitora\'s Scythe', 'santa', { arc: 0.3, range: 0.12, speed: -0.04 }, 'Common', { k: 'spin', r: 150 }, 'Santa Teresa: a huge crescent on a chain.'],
    ['Grimmjow\'s Claws', 'pantera', { speed: 0.06, range: -0.15, arc: 0.15 }, 'Common', { k: 'multi', n: 3 }, 'Hakuda claws for Desgarrón-style rakes.'],
    ['Nelliel\'s Lance', 'lanza', { range: 0.3, arc: -0.25 }, 'Common', { k: 'lunge' }, 'Gamuza\'s lance — long reach.'],
    ['Tessen', 'twin', { arc: 0.25, speed: 0.04 }, 'Common', { k: 'proj', n: 2, col: '#ce93d8' }, 'War fans that throw slicing gusts.'],
    ['Harribel\'s Dagger', 'short', { speed: 0.07, range: -0.15 }, 'Common', { k: 'proj', n: 1, col: '#4fc3f7' }, 'Tiburón\'s short blade — throws an Ola Azul wave.'],
    ['Wonderweiss Sword', 'katana', { dmg: 0.05 }, 'Common', { k: 'shock', col: '#fff' }, 'A strange sword that roars on impact.'],
    ['Barragan\'s Axe', 'axe', { dmg: 0.16, speed: -0.06 }, 'Common', { k: 'shock', col: '#ffd54f', posture: 30 }, 'Arrogante\'s great axe.'],
    ['Soul Leg', 'fists', { speed: 0.08, range: -0.15 }, 'Rare', { k: 'multi', n: 3, kick: true }, 'Fighting style: soul-powered kicks.'],
    ['Unstable', 'fists', { speed: 0.06, arc: 0.2, range: -0.15 }, 'Rare', { k: 'tp' }, 'Fighting style: summon a shadow by your foe and teleport through it.'],
  ],
  quincy: [
    ['Hoffnung', 'tengen', { dmg: 0.2, range: 0.12, speed: -0.03 }, 'Legendary', { k: 'proj', n: 1, cero: true, charge: true, col: '#82b1ff' }, 'Charges up; the empowered Critical unleashes a huge blast.'],
    ['Reichweite', 'pole', { range: 0.32, arc: -0.2, dmg: 0.08 }, 'Epic', { k: 'shock', col: '#82b1ff', r: 150 }, 'A naginata with a spinning dial — Critical sends a blue shockwave (overhead slash in the air).'],
    ['Kehren', 'rapier', { range: 0.12, arc: -0.2, dmg: 0.08 }, 'Epic', { k: 'lunge', sweep: true }, 'A blue rapier: a lunge followed by a circular sweep if it lands.'],
    ['Warden Gauntlets', 'fists', { dmg: 0.1, range: -0.15 }, 'Epic', { k: 'pull', chain: true }, 'Chains wrap the target — pull them back if they try to escape.'],
    ['Great Lance', 'pole', { range: 0.3, dmg: 0.12, speed: -0.03 }, 'Epic', { k: 'tp', stack: true }, 'A dark charging lance; each hit stacks damage and the empowered Critical appears next to the target.'],
    ['Spalten', 'long', { range: 0.2, dmg: 0.1 }, 'Epic', { k: 'through', n: 3, col: '#82b1ff' }, 'A glowing longsword — dash straight through the target, hitting many times.'],
    ['Fulmen', 'reishi', { dmg: 0.1, speed: 0.03 }, 'Epic', { k: 'shock', col: '#fff176', stun: 0.4, word: 'SHOCKED' }, 'A lightning blade; the Critical discharges around you.'],
    ['Quincy Glock', 'gun', { range: 0.4, dmg: -0.05, arc: -0.3, speed: 0.04 }, 'Epic', { k: 'proj', n: 3, gun: true, col: '#ffe082' }, 'Literally a Glock. Critical fires three quick shots, on the ground or in the air.'],
    ['Blight', 'scythe', { dmg: 0.12, arc: 0.2 }, 'Epic', { k: 'spin', r: 140, bleed: true }, 'A corrupted scythe that leaves a festering blight.'],
    ['Antithesis', 'cleaver', { dmg: 0.1, range: 0.05 }, 'Common', { k: 'multi', n: 4 }, 'A glowing sword with a Celtic-cross guard — Critical strikes forward many times.'],
    ['Quincy Cutlass', 'saber', { arc: 0.12 }, 'Common', { k: 'spin', r: 110, trueDmg: true }, 'A curved two-pointed sword: a spinning leap that deals partial true damage.'],
    ['Jugram\'s Shield', 'saber', { dmg: -0.03 }, 'Common', { k: 'proj', n: 1, col: '#4fc3f7', guard: true }, 'Sword and shield: Balance from hits; Critical fires from the shield.'],
    ['Cang Du Claws', 'pantera', { speed: 0.05, range: -0.15 }, 'Common', { k: 'bind', word: 'STUNNED' }, 'Four-pronged Hakuda claws — stunning strikes.'],
    ['Schwert', 'reishi', {}, 'Common', { k: 'proj', n: 1, col: '#ff5252' }, 'A glowing energy sword; Critical fires a red arrow from your bow.'],
    ['Quilge', 'rapier', { range: 0.1, arc: -0.15 }, 'Common', { k: 'proj', n: 1, col: '#ffd54f', lock: true }, 'A gold-guard rapier: the Critical locks the target\'s arms (no M1s).'],
    ['Shadesworn', 'scythe', { arc: 0.22 }, 'Common', { k: 'spin', r: 130 }, 'A curved scythe-blade — spin through everything in range.'],
    ['Oathbreaker', 'long', { dmg: 0.12, range: 0.1 }, 'Epic', { k: 'multi', n: 2, burn: true }, 'Quincy exclusive: a broken oath that burns on Critical.'],
    ['Karate', 'fists', { dmg: 0.05, speed: 0.05, range: -0.15 }, 'Rare', { k: 'spin', r: 120, tp: true }, 'Fighting style: a knockback vortex, then appear beside them.'],
  ],
};
const WR_NAME = { Common: 'Common', Rare: 'Rare', Epic: 'Legendary', Legendary: 'Mythic' };
// Alpha v16.0 weapon M1 traits: [label, { lunge, reach, status, chance, posture, steal, multi, gun, sweep, pierceGuard, speed }]
const W_M1 = {
  Rapier: ['Lunging thrusts', { lunge: 520, speed: 1.12 }], Odachi: ['Long, sweeping cuts', { reach: 1.2, sweep: 1.15 }], Shirayuki: ['Frostbite: 20% to slow', { status: 'slow', chance: 0.2 }], 'Long Sword': ['Guard-cracking slashes', { posture: 10 }],
  Dagger: ['Quick bleeding cuts', { status: 'bleed', chance: 0.2, speed: 1.2 }], Scythe: ['Wide reaping arcs', { sweep: 1.3 }], Branchsword: ['Splitting strikes hit twice', { multi: 0.35 }], Paintbrush: ['Brush strokes Ink foes (slow)', { status: 'slow', chance: 0.3 }],
  Petals: ['Petal flurries cause bleed', { status: 'bleed', chance: 0.25 }], 'Reishi Talon': ['Rending claws', { speed: 1.15, posture: 6 }], Shinso: ['Extending jabs', { reach: 1.35 }], Sakanade: ['Disorienting cuts', { posture: 8, chance: 0.1, status: 'stun' }],
  Katana: ['Balanced strikes', { speed: 1.05 }], Greatsword: ['Crushing heavy swings', { posture: 14, speed: 0.88 }], 'Dual Swords': ['Twin hits', { multi: 0.3, speed: 1.08 }], Hammer: ['Concussive blows', { posture: 20, speed: 0.85 }],
  Spear: ['Long-reach pokes', { reach: 1.3 }], Twinblade: ['Spinning double strikes', { multi: 0.25, sweep: 1.15 }], 'Hakuda Gauntlets': ['Rapid jabs', { speed: 1.2, posture: 5 }], Wabisuke: ['Each hit adds weight (slow)', { status: 'slow', chance: 0.3, posture: 8 }],
  Minazuki: ['Crippling arcs', { status: 'slow', chance: 0.25, steal: 0.05 }], Nozarashi: ['Earth-splitting cleaves', { posture: 18, sweep: 1.2, speed: 0.86 }], Taekwondo: ['Long kicks', { reach: 1.15, speed: 1.1 }], 'Muay Thai': ['Bone-breaking strikes', { posture: 16 }], Unstable: ['Spin kicks', { sweep: 1.4 }],
  Heatpiercer: ['Burning thrusts', { status: 'burn', chance: 0.35, reach: 1.2 }], Piety: ['Holy crescents hit twice', { multi: 0.35, sweep: 1.15 }], 'Cero Crusher': ['Cero-charged smashes', { posture: 16, speed: 0.88 }], Destello: ['Flashing lunges', { lunge: 480, speed: 1.12 }],
  'Hollow Burden': ['Crushing weight', { posture: 22, speed: 0.84 }], Scar: ['Jagged bleeding cuts', { status: 'bleed', chance: 0.35 }], 'Serpentinize Breaker': ['Whip-like reach', { reach: 1.4 }], Bloodedge: ['Blood-drinking cuts', { steal: 0.08, status: 'bleed', chance: 0.15 }],
  Calibre: ['Reishi rounds with every swing', { gun: 0.5 }], 'Cloud Splitter': ['Sky-cleaving arcs', { reach: 1.2, sweep: 1.2 }], 'Neliel Katana': ['Clean lunges', { lunge: 380 }], Verglas: ['Frost cuts (slow)', { status: 'slow', chance: 0.3 }], Elipson: ['Sweeping orbits', { sweep: 1.35 }],
  "Ulquiorra's Katana": ['Precise cuts', { speed: 1.08 }], "Nnoitora's Scythe": ['Huge crescents', { reach: 1.25, sweep: 1.25, speed: 0.9 }], "Grimmjow's Claws": ['Raking claws (bleed)', { status: 'bleed', chance: 0.2, speed: 1.15 }], "Nelliel's Lance": ['Lance reach', { reach: 1.35 }],
  Tessen: ['Fan gusts push foes', { sweep: 1.2, kb: 1.4 }], "Harribel's Dagger": ['Tidal cuts', { speed: 1.15, status: 'slow', chance: 0.15 }], 'Wonderweiss Sword': ['Roaring hits', { posture: 10 }], "Barragan's Axe": ['Aging blows (slow)', { status: 'slow', chance: 0.25, posture: 12 }],
  'Soul Leg': ['Soul kicks', { reach: 1.15, speed: 1.12 }], Hoffnung: ['Charged slams', { posture: 18, speed: 0.88 }], Reichweite: ['Naginata reach', { reach: 1.35 }], Kehren: ['Parrying lunges', { lunge: 420 }],
  'Warden Gauntlets': ['Chain jabs', { speed: 1.15, posture: 6 }], 'Great Lance': ['Charging pokes', { reach: 1.3, lunge: 300 }], Spalten: ['Piercing cuts ignore guard', { pierceGuard: true }], Fulmen: ['Shocking cuts', { status: 'stun', chance: 0.1 }],
  'Quincy Glock': ['Every M1 fires a bullet', { gun: 1 }], Blight: ['Festering cuts (bleed)', { status: 'bleed', chance: 0.3, sweep: 1.15 }], Antithesis: ['Rapid strikes hit twice', { multi: 0.3 }], 'Quincy Cutlass': ['Leaping slashes', { lunge: 360 }],
  "Jugram's Shield": ['Shield bashes', { posture: 12 }], 'Cang Du Claws': ['Stunning claws', { status: 'stun', chance: 0.12, speed: 1.1 }], Schwert: ['Reishi edge', { reach: 1.1 }], Quilge: ['Fencing thrusts', { lunge: 300, speed: 1.1 }],
  Shadesworn: ['Spinning scythe', { sweep: 1.3 }], Oathbreaker: ['Burning cuts', { status: 'burn', chance: 0.3 }], Karate: ['Precise strikes', { speed: 1.12, posture: 6 }],
};
for (const L of Object.values(WEAPON_STYLES)) for (const w of L) { const m = W_M1[w[0]]; if (m && !w[5].includes('M1:')) w[5] = w[5] + ' M1: ' + m[0] + '.'; }
// Type Soul universal weapons (every race; Mythic)
const UNIVERSAL_W = [
  ['Yamato', 'long', { range: 0.2, speed: 0.06, dmg: 0.08 }, 'Legendary', { k: 'spin', r: 170 }, 'Universal (Speed): a long white-hilted katana — the Critical spins, cutting everything around you.'],
  ['Muramasa', 'katana', { dmg: 0.12, arc: 0.1 }, 'Legendary', { k: 'proj', n: 3, col: '#ff5252' }, 'Universal (Kendo): Critical releases a stream of reiatsu slashes.'],
  ['Muramasa Legacy', 'katana', { dmg: 0.1, range: 0.08 }, 'Legendary', { k: 'multi', n: 3 }, 'Universal (Kendo): the original Muramasa — a rapid three-cut Critical.'],
  ["Siphon's Wretch", 'scythe', { arc: 0.2, dmg: 0.06 }, 'Legendary', { k: 'multi', n: 2, steal: 0.4 }, 'Universal (Medic): siphons reiatsu — the Critical heals you.'],
  ['Abject', 'saber', { dmg: 0.08, range: 0.05 }, 'Legendary', { k: 'proj', n: 5, col: '#82b1ff' }, 'Universal (Kido): Critical summons floating blades and hurls them at the enemy.'],
];
for (const [race, L] of Object.entries(WEAPON_STYLES)) { for (const w of UNIVERSAL_W) L.push([w[0], w[1], w[2], w[3], w[4], w[5]]); if (race === 'quincy' && !L.some((w) => w[0] === 'Unstable')) L.push(['Unstable', 'fists', { speed: 0.06, arc: 0.2, range: -0.15 }, 'Rare', { k: 'tp' }, 'Fighting style: summon a shadow by your foe and teleport through it.']); }
Object.assign(W_M1, { Yamato: ['Swift dimensional cuts', { speed: 1.12, reach: 1.15 }], Muramasa: ['Reiatsu-stream slashes', { status: 'bleed', chance: 0.15 }], 'Muramasa Legacy': ['Classic cuts', { speed: 1.08 }], "Siphon's Wretch": ['Life-siphoning sweeps', { steal: 0.06, sweep: 1.15 }], Abject: ['Reiatsu-wreathed cuts', { multi: 0.2 }] });
for (const L of Object.values(WEAPON_STYLES)) for (const w of L) { const m = W_M1[w[0]]; if (m && !w[5].includes('M1:')) w[5] = w[5] + ' M1: ' + m[0] + '.'; }
// Type Soul element odds: Common 86.5% · Rare 10% · Legendary 3% · Mythic 0.5%
function rollElemTier() { const r = Math.random() * 100; return r < 0.5 ? 'Legendary' : r < 3.5 ? 'Epic' : r < 13.5 ? 'Rare' : 'Common'; }
function raceElemList(race) { const T = RACE_ELEMENTS[race === 'lost' ? 'shinigami' : race]; return T ? Object.values(T).flat() : []; }
// Alpha v21.0: universal weapons and fighting styles come from usable items (like Type Soul)
const WEAPON_ITEMS = [['wi_yamato', 'Dimensional Shard', 'Yamato'], ['wi_muramasa', 'Stream of Reiatsu', 'Muramasa'], ['wi_muralegacy', 'Legacy Stream of Reiatsu', 'Muramasa Legacy'], ['wi_siphon', 'Siphon of Reiatsu', "Siphon's Wretch"], ['wi_abject', 'Shard of Reiatsu', 'Abject'],
  ['wi_karate', 'Karate Style Manual', 'Karate'], ['wi_soulleg', 'Soul Leg Manual', 'Soul Leg'], ['wi_capoeira', 'Capoeira Style Manual', 'Capoeira'], ['wi_formless', 'Formless Scroll', 'Formless']];
const STYLE_W = [['Karate', 'fists', { dmg: 0.05, speed: 0.05, range: -0.15 }, 'Rare', { k: 'spin', r: 120, tp: true }, 'Fighting style: precise strikes; the Critical is a knockback vortex, then you appear beside them.'],
  ['Soul Leg', 'fists', { speed: 0.08, range: 0.05 }, 'Rare', { k: 'multi', n: 3, kick: true }, 'Fighting style: every attack is a kick — long, sweeping legwork.'],
  ['Capoeira', 'fists', { speed: 0.1, arc: 0.3, range: 0 }, 'Rare', { k: 'spin', r: 140 }, 'Fighting style: flowing spinning kicks and cartwheels — hard to read.'],
  ['Formless', 'fists', { dmg: 0.08, speed: 0.06, range: -0.1 }, 'Epic', { k: 'bind', word: 'FORMLESS' }, 'Fighting style: mixes every style at once — punches, kicks and palm strikes in random order.']];
const KICK_STYLES = new Set(['Soul Leg', 'Capoeira', 'Taekwondo']);
for (const L of Object.values(WEAPON_STYLES)) { for (let i = L.length - 1; i >= 0; i--) if (['Karate', 'Soul Leg'].includes(L[i][0])) L.splice(i, 1); for (const w of STYLE_W) L.push([...w]); for (const w of L) { const it = WEAPON_ITEMS.find((q) => q[2] === w[0]); if (it) w[6] = { ...(w[6] || {}), item: it[0] }; } }
Object.assign(W_M1, { Karate: ['Precise strikes', { speed: 1.12, posture: 6 }], 'Soul Leg': ['Long-reaching kicks', { reach: 1.25, speed: 1.08 }], Capoeira: ['Spinning kicks', { sweep: 1.5, speed: 1.1 }], Formless: ['Unreadable mixed strikes', { multi: 0.25, speed: 1.1, posture: 6 }] });
for (const L of Object.values(WEAPON_STYLES)) for (const w of L) { const m = W_M1[w[0]]; if (m && !w[5].includes('M1:')) w[5] = w[5] + ' M1: ' + m[0] + '.'; }
function useWeaponItem(k) { const P = G.profile, it = WEAPON_ITEMS.find((q) => q[0] === k); if (!it || !((P.witems || {})[k] > 0)) return false; const set = weaponSetFor(P); if (!set || !set.some((w) => w[0] === it[2])) { G.toastMsg('Your race cannot use ' + it[2] + ' yet', '#ff8a80'); return false; }
  P.witems[k]--; P.ownedW = [...new Set([...(P.ownedW || []), it[2]])]; P.weapon = it[2]; if (G.player) { G.applyStats(G.player); FX.pillar(G.W, G.player.x, G.player.y + G.player.r, '#ffd54f', 40, 1, 220); } SFX.play('level'); G.showBanner('NEW WEAPON: ' + it[2].toUpperCase(), 'Learned from the ' + it[1] + ' — switch any time in Inventory', '#ffd54f', 3); Save.write(); return true; }
function weaponM1(P) { const w = weaponOf(P); return w && W_M1[w[0]] ? W_M1[w[0]][1] : null; }
function weaponAllowed(P, w) { const q = w[6]; if (!q) return true; if (q.item) return (P.ownedW || []).includes(w[0]) || !!P.devAll; if (q.el && !q.el.includes(P.element)) return false; if (q.div && P.division !== q.div) return false; return true; }
function rollWeapon(P, r) { const WS = weaponSetFor(P); if (!WS) return null; const order = ['Legendary', 'Epic', 'Rare', 'Common']; let i = order.indexOf(r); while (i < order.length) { const pool = WS.filter((w) => w[3] === order[i] && !(w[6] && w[6].item) && weaponAllowed(P, w) && w[0] !== P.weapon); if (pool.length) return pick(pool); i++; } return WS[0]; }
// Critical add-on for the equipped weapon (fires alongside the normal Critical)
function weaponCrit(f, W) { if (f.isPlayer && G.profile.race === 'hollow' && !G.profile.arrancar) return; const P = f.isPlayer ? G.profile : null, w = P ? weaponOf(P) : null, c = w && w[4]; if (!c) return; const a = f.aim, col = c.col || f.bladeCol || '#e0e0e0', D = f.dmgMul * f.formMul('dmg') * f.critMul;
  const foes = () => W.fighters.filter((t) => t !== f && f.hostile(t) && t.alive && !t.dead), front = (r, arc = 1.4) => foes().filter((t) => dist(t.x, t.y, f.x, f.y) < r + t.r && Math.abs(angDiff(Math.atan2(t.y - f.y, t.x - f.x), a)) < arc / 2);
  const hit = (t, dmg, o = {}) => { W.applyHit(f, t, { dmg: dmg * D, kb: 250, ang: Math.atan2(t.y - f.y, t.x - f.x), unblockable: c.guard || c.trueDmg, status: c.burn ? 'burn' : c.bleed ? 'bleed' : undefined, posture: c.posture, ...o }); if (c.steal) f.hp = Math.min(f.maxHp, f.hp + dmg * D * c.steal); if (c.ink) { t.status.slow = 3; t.inkedT = W.time + 4; } if (c.cripple) t.status.slow = Math.max(t.status.slow || 0, 3); if (c.lock) { t.lockT = W.time + 2.5; FX.text(W, t.x, t.y - 40, 'ARMS LOCKED', col, 12); } if (c.stun && !t.isBoss) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, c.stun); if (c.word) FX.text(W, t.x, t.y - 40, c.word, col, 12); } };
  const R = 110 * (c.reach || 1) * (f.rangeMul || 1);
  switch (c.k) {
    case 'multi': for (let i = 1; i < (c.n || 1) + 1; i++) W.delayed(0.12 + i * 0.07, () => { for (const t of front(R)) hit(t, 4); FX.slashArc ? 0 : FX.ring(W, f.x + Math.cos(a) * 60, f.y + Math.sin(a) * 60, col, 34, 0.18, 3); }); if (c.fling) W.delayed(0.5, () => { for (const t of front(R)) hit(t, 4, { kb: 1300, heavy: true }); }); if (c.lunge) { f.body.vx += Math.cos(a) * 600; f.body.vy += Math.sin(a) * 600; } break;
    case 'lunge': f.body.vx += Math.cos(a) * 1100; f.body.vy += Math.sin(a) * 1100; f.body.kbT = 0.15; W.delayed(0.18, () => { const L = front(R, 1.0); for (const t of L) hit(t, 6); if (c.sweep && L.length) W.delayed(0.15, () => { for (const t of foes()) if (dist(t.x, t.y, f.x, f.y) < 140) hit(t, 5); FX.ring(W, f.x, f.y, col, 140, 0.3, 6); }); }); break;
    case 'pull': W.delayed(0.1, () => { for (const t of foes()) { const d = dist(t.x, t.y, f.x, f.y); if (d < 320 && Math.abs(angDiff(Math.atan2(t.y - f.y, t.x - f.x), a)) < 0.8 && !t.isBoss) { W.particles.push({ x: f.x, y: f.y, x2: t.x, y2: t.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 3, color: c.chain ? '#9e9e9e' : col, type: 'line' }); t.body.vx += (f.x - t.x) / d * 1000; t.body.vy += (f.y - t.y) / d * 1000; t.body.kbT = 0.2; for (let i = 0; i < (c.n || 1); i++) W.delayed(0.2 + i * 0.15, () => hit(t, 5)); } } }); break;
    case 'spin': f.body.vx += Math.cos(a) * 500; f.body.vy += Math.sin(a) * 500; for (let i = 0; i < 3; i++) W.delayed(0.12 + i * 0.1, () => { for (const t of foes()) if (dist(t.x, t.y, f.x, f.y) < (c.r || 130) + t.r) hit(t, 3, { kb: 400 }); FX.ring(W, f.x, f.y, col, c.r || 130, 0.25, 6); }); if (c.tp) W.delayed(0.5, () => { const t = W.nearestHostile(f, 400); if (t) { f.body.x = f.body.px = t.x - Math.cos(a) * (t.r + f.r + 6); f.body.y = f.body.py = t.y - Math.sin(a) * (t.r + f.r + 6); } }); break;
    case 'proj': W.delayed(c.charge ? 0.4 : 0.1, () => { for (let i = 0; i < (c.n || 1); i++) W.delayed(c.gun ? i * 0.09 : 0, () => { const pr = W.spawnProj(f, c.cero ? 'cero' : c.gun ? 'bolt' : 'getsuga', a + (c.gun ? 0 : (i - ((c.n || 1) - 1) / 2) * 0.15), c.gun ? 1500 : 1000, (c.cero ? 18 : c.gun ? 5 : 7) * D * (c.charge ? 1.6 : 1), 200, { r: c.cero ? (c.charge ? 30 : 20) : c.gun ? 6 : 20, pierce: c.cero ? 4 : 1, color: col, life: 0.7 }); if (pr && c.lock) pr.onHit = (t) => { t.lockT = W.time + 2.5; FX.text(W, t.x, t.y - 40, 'ARMS LOCKED', col, 12); }; }); SFX.play(c.cero ? 'cero' : 'arrow', f.x, f.y); }); if (c.charge) FX.ring(W, f.x, f.y, col, 60, 0.4, 3); break;
    case 'through': { const t = W.nearestHostile(f, 300); if (!t) break; const x2 = t.x + Math.cos(a) * (t.r + f.r + 30), y2 = t.y + Math.sin(a) * (t.r + f.r + 30); if (W.phys.pointBlocked(x2, y2, f.r)) break; W.particles.push({ x: f.x, y: f.y, x2, y2, vx: 0, vy: 0, life: 0.3, max: 0.3, size: 6, color: col, type: 'line' }); f.body.x = f.body.px = x2; f.body.y = f.body.py = y2; f.iframes = Math.max(f.iframes, 0.25); for (let i = 0; i < (c.n || 2); i++) W.delayed(0.05 + i * 0.08, () => { if (t.alive) hit(t, 5); }); break; }
    case 'shock': W.delayed(0.22, () => { const r = c.r || 140; for (const t of foes()) if (dist(t.x, t.y, f.x, f.y) < r + t.r) hit(t, 6, { kb: 600 }); FX.ring(W, f.x, f.y, col, r, 0.4, 9); FX.shards(W, f.x, f.y + f.r, col, r * 0.5, 0.5, 8); FX.shake(5); }); break;
    case 'tp': { const t = W.nearestHostile(f, 380); if (!t) break; W.delayed(0.05, () => { if (!t.alive) return; if (c.petals) for (let i = 0; i < 8; i++) W.particles.push({ x: f.x + (t.x - f.x) * i / 8, y: f.y + (t.y - f.y) * i / 8, vx: rand(-30, 30), vy: rand(-30, 30), life: 1, max: 1, size: 4, color: '#f48fb1', type: 'circle' }); const aa = Math.atan2(t.y - f.y, t.x - f.x); f.body.x = f.body.px = t.x - Math.cos(aa) * (t.r + f.r + 6); f.body.y = f.body.py = t.y - Math.sin(aa) * (t.r + f.r + 6); f.aim = aa; W.delayed(0.08, () => hit(t, c.stack ? 8 : 6, { kb: 500 })); }); break; }
    case 'bind': W.delayed(0.15, () => { for (const t of front(R)) { hit(t, 5); if (!t.isBoss) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, 1.1); t.body.vx = t.body.vy = 0; } FX.text(W, t.x, t.y - 40, c.word || 'BOUND', col, 12); FX.ring(W, t.x, t.y, col, t.r + 14, 1.1, 3); } }); break;
  } }
function weaponSetFor(P) { return P.race === 'shinigami' ? WEAPON_STYLES.shinigami : P.race === 'quincy' ? WEAPON_STYLES.quincy : P.race === 'hollow' && P.arrancar ? WEAPON_STYLES.arrancar : null; }
function weaponOf(P) { const set = weaponSetFor(P); if (!set) return null; const w = set.find((q) => q[0] === P.weapon); return w && weaponAllowed(P, w) ? w : set.find((q) => q[3] === 'Common' && !q[6]) || set[0]; }
const WEAPONS = { Common: ['Standard', { }], Rare: ['Heavy', { dmg: 0.15, range: 0.1 }], Epic: ['Twin', { dmg: 0.05, arc: 0.15 }], Legendary: ['Reaper', { dmg: 0.2, arc: 0.3, range: 0.15 }] };
const WEAPON_NAMES = { lost: ['Fists', 'Iron Fists', 'Twin Fists', 'Soul Fists'], shinigami: ['Katana', 'Odachi', 'Twin Blades', 'Scythe'], hollow: ['Claws', 'Great Claws', 'Twin Claws', 'Reaper Claws'], quincy: ['Spirit Bow', 'Longbow', 'Twin Bows', 'Seele Bow'] };
const ELEM_BY = { Common: ['None', 'Wind', 'Water', 'Earth'], Rare: ['Fire', 'Ice', 'Sound'], Epic: ['Lightning', 'Poison', 'Blood', 'Shadow', 'Magma'], Legendary: ['Light', 'Gravity', 'Reishi'] };
const DIVISIONS = [['1st', '#c0392b', '+8% damage', { dmg: 0.08 }], ['2nd', '#34495e', '+8% speed', { speed: 0.08 }], ['4th', '#27ae60', '+1.5 HP/s regen', { regen: 1.5 }], ['6th', '#ecf0f1', '+20 posture', { posture: 20 }], ['11th', '#e67e22', '+15% max HP', { hp: 0.15 }], ['13th', '#2980b9', '+15% Kido damage', { kido: 0.15 }]];
const ACC_NAMES = ['Garganta Locket', 'Senkaimon Key', 'Hell Butterfly Pin', 'Reiraku Thread', 'Kyokko Cloak Clasp', 'Hollow Mask Shard', 'Sōkyoku Splinter', 'Quincy Medallion Charm', 'Seireitei Bell', 'Dangai Compass', 'Kidō Talisman', 'Arrancar Number Ring', 'Menos Eye Gem', 'Sternritter Ribbon', 'Jigokuchō Earring', 'Zanpakutō Sheath Tie', 'Rukongai Amulet', 'Karakura Charm Bracelet', 'Spirit Bead', 'Iron Band', 'Guard Charm', 'Release Sigil', 'Reishi Ring', 'Bone Talisman', 'Frost Pendant', 'Ember Seal', 'Lieutenant Armband', 'Seireitei Badge', 'Quincy Cross', 'Kido Bracelet', 'Soul Candy Charm', 'Hogyoku Shard', 'Hollow Fang Necklace', 'Kenseikan Pin', 'Shihakusho Sash', 'Gintei Pendant', 'Limiter Seal', 'Garganta Shard', 'Sakura Hairpin', 'Thunder Earring', 'Moonlit Rosary', 'Spirit Anklet', 'Espada Number Tag', 'Vasto Lorde Fang', 'Sternritter Medal', 'Captain\'s Haori Pin', 'Kurotsuchi Implant', 'Shihoin Anklet', 'Kuchiki Kenseikan', 'Hell Butterfly Charm', 'Bount Doll', 'Fullbring Locket', 'Zangetsu Fragment', 'Royal Guard Seal'];
const ACC_STATS = { hp: 8, def: 0.025, posture: 8, transDur: 0.06, dmg: 0.03, speed: 0.025, stamina: 6, reiatsu: 6, crit: 0.05, regen: 0.35, kido: 0.04, lifesteal: 0.015 };
const RACE_ACC_NAMES = { shinigami: ['Soul Pager', 'Division Badge', 'Zanpakutō Tassel', 'Kidō Scroll Case', 'Gikongan Dispenser', 'Captain\'s Seal Ring'], quincy: ['Quincy Cross Pendant', 'Sanrei Glove', 'Seele Schneider Case', 'Gintō Vial', 'Sternritter Insignia', 'Blut Vene Bracer'],
  hollow: ['Mask Fragment Charm', 'Hollow Hole Ring', 'Cero Crystal', 'Espada Tattoo Seal', 'Garganta Shard Earring', 'Menos Bone Necklace'], lost: ['Chain of Fate Link', 'Plus Spirit Ribbon'] };
function makeAccessory(rarity, boss) {
  const m = { Common: 1, Rare: 1.6, Epic: 2.3, Legendary: 3.2 }[rarity]; const RN = typeof G !== 'undefined' && G.profile && RACE_ACC_NAMES[G.profile.race]; const name = boss ? 'Bawa Scale' : RN && Math.random() < 0.5 ? pick(RN) : pick(ACC_NAMES); const st = {};
  const all = Object.keys(ACC_STATS); const keys = boss ? ['hp', 'def', 'dmg', 'transDur'] : [pick(all), pick(all)];
  for (const k of keys) st[k] = (st[k] || 0) + ACC_STATS[k] * m;
  return { id: 'a' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: 'acc', name, rarity, stats: st };
}
// captain-class accessories: real stats for every race; haori pieces are also worn visibly
// haori: boss-only drops, stronger than any regular accessory (4 big stats) and worn visibly
const HAORIS = [['Captain\'s Haori', 'Legendary', { dmg: 0.13, def: 0.1, posture: 35, hp: 40 }, { cape: 'Haori', capeColor: '#fafafa' }], ['Sleeveless Captain Haori', 'Legendary', { dmg: 0.15, speed: 0.09, crit: 0.2, hp: 30 }, { cape: 'Sleeveless Haori', capeColor: '#fafafa' }],
  ['Commander\'s Black Haori', 'Legendary', { kido: 0.2, transDur: 0.25, reiatsu: 25, dmg: 0.08 }, { cape: 'Haori', capeColor: '#212121' }]];
function makeHaori() { const c = pick(HAORIS); return { id: 'a' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: 'acc', name: c[0], rarity: c[1], stats: { ...c[2] }, look: c[3], captain: true, haori: true }; }
const CAPTAIN_ACCS = [['Lieutenant\'s Armband', 'Epic', { dmg: 0.06, hp: 20 }], ['Captain\'s Kenseikan', 'Epic', { posture: 25, def: 0.05 }], ['Captain\'s Cloak Clasp', 'Rare', { def: 0.04, regen: 0.8 }], ['Espada Captain Sash', 'Epic', { dmg: 0.07, lifesteal: 0.02 }], ['Sternritter Captain Mantle', 'Legendary', { def: 0.07, hp: 30, stamina: 15 }, { cape: 'Royal Mantle', capeColor: '#eceff1' }]];
function makeCaptainAcc(name) { if (name && HAORIS.some((q) => q[0] === name)) { const h = makeHaori(); const c2 = HAORIS.find((q) => q[0] === name); return { ...h, name: c2[0], stats: { ...c2[2] }, look: c2[3] }; } const c = name ? CAPTAIN_ACCS.find((q) => q[0] === name) : pick(CAPTAIN_ACCS); return { id: 'a' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: 'acc', name: c[0], rarity: c[1], stats: { ...c[2] }, look: c[3] || null, captain: true }; }
// what an accessory looks like when worn
function accVisual(a) { const n = (a.name || '').toLowerCase(), col = { Common: '#b0bec5', Rare: '#4fc3f7', Epic: '#b388ff', Legendary: '#ffd54f' }[a.rarity] || '#fff';
  const kind = /haori|cloak|mantle|coat/.test(n) ? 'cape' : /scale/.test(n) ? 'scales' : /necklace|pendant|bead|cross|chain|talisman|charm|tassel/.test(n) ? 'necklace' : /ring|band|bracer|glove|bracelet/.test(n) ? 'band' : /sash|armband|badge|insignia|seal|kenseikan|clasp/.test(n) ? 'badge' : /mask|fang|bone|skull|hole/.test(n) ? 'mask' : /crystal|orb|vial|pager|dispenser|case|scroll|earring|shard|doll/.test(n) ? 'orb' : 'necklace';
  return { kind, col }; }
function accDesc(a) { const s = a.stats || {}; return Object.entries(s).map(([k, v]) => k === 'hp' ? '+' + Math.round(v) + ' HP' : k === 'def' ? '+' + Math.round(v * 100) + '% Def' : k === 'posture' ? '+' + Math.round(v) + ' Posture' : k === 'dmg' ? '+' + Math.round(v * 100) + '% Damage' : k === 'speed' ? '+' + Math.round(v * 100) + '% Speed' : k === 'stamina' ? '+' + Math.round(v) + ' Stamina' : k === 'reiatsu' ? '+' + Math.round(v) + ' Reiatsu' : k === 'crit' ? '+' + Math.round(v * 100) + '% Crit dmg' : k === 'regen' ? '+' + v.toFixed(1) + ' HP/s' : k === 'kido' ? '+' + Math.round(v * 100) + '% Kido' : k === 'lifesteal' ? '+' + (v * 100).toFixed(1) + '% Lifesteal' : '+' + Math.round(v * 100) + '% Form time').join(', '); }

// ============================== SAVE ==============================
const SAVE_KEY = 'soulReaperRoyale_v1';
const NAME_FIRST = ['Kaito', 'Rin', 'Haru', 'Sora', 'Mei', 'Ren', 'Yuki', 'Daichi', 'Akane', 'Shiro', 'Kenji', 'Hana', 'Takeru', 'Aoi', 'Riku', 'Nanami', 'Sosuke', 'Kaede', 'Jin', 'Hikari', 'Tetsuya', 'Misaki', 'Ryo', 'Asuka', 'Isamu', 'Natsuki', 'Kazuki', 'Suzume', 'Raiden', 'Tomoe'];
const NAME_LAST = ['Kurosaki', 'Ishida', 'Abarai', 'Hinamori', 'Kotetsu', 'Madarame', 'Hisagi', 'Kira', 'Matsuda', 'Shiba', 'Kanzaki', 'Tachibana', 'Fujimoto', 'Amagai', 'Hoshino', 'Sakaki', 'Mizuno', 'Kagura', 'Tsukishima', 'Yamada'];
function randomName() { return pick(NAME_FIRST); } // first name only — the family is your second name
// local requests: [name, line, short title, type, need, filter(H = Hollows, R = rogues)]
const LOCAL_QUESTS_EXTRA = { soulsociety: [['Wandering Monk', 'Meditation is harder with Hollows howling. Silence 6 of them.', 'defeat 6 Hollows', 'kill', 6, 'H'], ['Lost Child', 'I lost my lanterns at three spots… can you check them?', 'check 3 nearby spots', 'patrol', 3], ['Sake Brewer', 'Bandits broke into my storehouse — smash their stolen crates.', 'smash 5 crates', 'crates', 5]],
  hueco: [['Hungry Gillian', 'So… hungry… hunt for me.', 'defeat 6 Hollows', 'kill', 6, 'H'], ['Old Adjuchas', 'Prove your strength — slam three foes into the rocks.', 'perform 3 wall slams', 'wallslam', 3], ['Sand Prophet', 'Three omens lie around this dune. Read them.', 'check 3 nearby omens', 'patrol', 3]],
  wandenreich: [['Medic Corps', 'We are short on supplies — destroy the contaminated crates.', 'smash 5 crates', 'crates', 5], ['Young Quincy', 'Teach me — show me three perfect parries!', 'land 3 perfect parries', 'parry', 3], ['Border Guard', 'Rogues slip past us at night.', 'defeat 3 rogue souls', 'kill', 3, 'R']],
  karakura: [['Delivery Boy', 'Weird monsters keep knocking over my bike. Chase 6 of them off!', 'defeat 6 Hollows', 'kill', 6, 'H'], ['Shrine Maiden', 'Three charms around here have gone dark. Please check them.', 'check 3 nearby charms', 'patrol', 3], ['Street Vendor', 'Somebody dumped crates on my stall. Smash them?', 'smash 5 crates', 'crates', 5]] };
const LOCAL_QUESTS = {
  soulsociety: [['Old Farmer', 'Hollows keep trampling my rice fields. Please, drive them off!', 'defeat 5 Hollows', 'kill', 5, 'H'], ['Lost Traveller', 'I dropped my charms at three waypoints out here. Could you check them?', 'check 3 nearby waypoints', 'patrol', 3], ['Rukon Merchant', 'Thieves wrecked my cart. Smash their crates and take back my goods!', 'smash 4 crates', 'crates', 4], ['Retired Officer', 'Deserters roam these hills. Bring them to justice.', 'defeat 2 rogue souls', 'kill', 2, 'R'], ['Shrine Keeper', 'Prove your discipline before the shrine: two perfect parries.', 'land 2 perfect parries', 'parry', 2], ['Village Elder', 'A pack of Hollows nests nearby. Thin their numbers.', 'defeat 8 Hollows', 'kill', 8, 'H']],
  hueco: [['Starving Hollow', 'Too weak to hunt… bring down some prey for me.', 'defeat 5 Hollows', 'kill', 5, 'H'], ['Bone Collector', 'Three old bone piles lie around here. Go look.', 'check 3 nearby bone piles', 'patrol', 3], ['Numeros Deserter', 'Hunt the Arrancar who betrayed me.', 'defeat 2 rogue souls', 'kill', 2, 'R'], ['Sand Wanderer', 'Smash the old supply caches before the Menos find them.', 'smash 4 crates', 'crates', 4], ['Masked Hermit', 'Show me you can slam a foe into stone. Three times.', 'perform 3 wall slams', 'wallslam', 3], ['Pack Leader', 'A rival pack hunts my territory. Devour them.', 'defeat 8 Hollows', 'kill', 8, 'H']],
  wandenreich: [['Jagdarmee Scout', 'Hollows breached the snowline. Clear them out.', 'defeat 5 Hollows', 'kill', 5, 'H'], ['Cartographer', 'Survey three markers around this outpost for me.', 'check 3 nearby markers', 'patrol', 3], ['Quartermaster', 'Destroy the abandoned supply crates before thieves loot them.', 'smash 4 crates', 'crates', 4], ['Sternritter Aide', 'Traitors fled into the woods. Find them.', 'defeat 2 rogue souls', 'kill', 2, 'R'], ['Archer Instructor', 'Two perfect parries — then I will believe you are ready.', 'land 2 perfect parries', 'parry', 2], ['Frontier Captain', 'The Hollow tide is rising. Hold the line.', 'defeat 8 Hollows', 'kill', 8, 'H']],
  karakura: [['Shopkeeper', 'Something keeps smashing my storefront at night… please stop the Hollows!', 'defeat 5 Hollows', 'kill', 5, 'H'], ['Student', 'My friends dared me to visit three spooky spots. Will you check them first?', 'check 3 nearby spots', 'patrol', 3], ['Old Man', 'Those crates by the road are full of junk. Mind smashing them?', 'smash 4 crates', 'crates', 4], ['Plus Spirit', 'A scary soul keeps chasing me… make it stop!', 'defeat 2 rogue souls', 'kill', 2, 'R'], ['Dojo Master', 'Show me two perfect parries, young one.', 'land 2 perfect parries', 'parry', 2], ['Medium', 'I sense many Hollows gathering. Please exorcise them.', 'defeat 8 Hollows', 'kill', 8, 'H']],
};
// consumables: [key, name, desc, price (Kan)]
const CONSUMABLES = [['soulcandy', 'Soul Candy', 'Restores 40% HP over 8 seconds.', 60], ['reipill', 'Reiatsu Pill', 'Instantly restores 60 Reiatsu.', 70], ['stampill', 'Stamina Tonic', 'Full stamina and +30% stamina regen for 30s.', 50],
  ['ironskin', 'Iron Skin Talisman', '-25% damage taken for 45s.', 140], ['swiftdraught', 'Swift Draught', '+20% move speed for 45s.', 120], ['berserk', 'Berserker Pill', '+20% damage for 30s, but -10% defense.', 160],
  ['purify', 'Purifying Salts', 'Cures burn, bleed and slow; immune for 10s.', 80], ['smoke', 'Smoke Bomb', 'Turn invisible for 4s and drop aggro.', 110], ['senkai', 'Senkaimon Key', 'Instantly return to your world spawn.', 200],
  ['grandcandy', 'Grand Soul Candy', 'Instantly restores all HP.', 220], ['elixir', 'Reiatsu Elixir', 'Full Reiatsu and full posture.', 180], ['kidoscroll', 'Kidō Scroll: Shakkahō', 'Fires a crimson blast toward your aim (heavy damage).', 130], ['gikonbomb', 'Exploding Gikon', 'Drop a pill that explodes after 1s, blasting nearby foes.', 150],
  ['bakudo', 'Bakudō Talisman', '3 seconds of complete invulnerability.', 240], ['focus', 'Focus Incense', 'Instantly resets your Critical and Dash cooldowns and refills Dash charges.', 100], ['fortune', 'Fortune Charm', '+50% Kan and XP from everything for 2 minutes.', 300], ['hogyokushard', 'Hōgyoku Shard', 'Instantly fills your release / Bankai gauge.', 400], ['quickseal', 'Quickening Seal', 'Your next mode cooldown is 1 minute instead of 5 — but that mode drains 60% faster.', 350]];
// Alpha v23: ultimates are bigger — scaled pillars, rings and a reference-style reiatsu column
const UPIL = (W, x, y, c, s, l, h) => { FX.pillar(W, x, y, c, s * 1.7, l * 1.25, (h || 260) * 1.6); FX.ring(W, x, y, '#ffffff', s * 2.4, 0.5, 6); };
const URNG = (W, x, y, c, r, l, w) => FX.ring(W, x, y, c, r * 1.6, l * 1.2, (w || 4) * 1.4);
function useConsumable(k) { const P = G.profile, p = G.player; if (!p || !G.W || (P.items || {})[k] < 1) return false; P.items[k]--; const W = G.W;
  if (k === 'soulcandy') { p.candyT = 8; p.regenAmt = p.maxHp * 0.05; } if (k === 'reipill') p.reiatsu = Math.min(p.maxReiatsu, p.reiatsu + 60); if (k === 'stampill') { p.stamina = p.maxStamina; p.buffs.stamRegen = 30; }
  if (k === 'ironskin') p.buffs.ironskin = 45; if (k === 'swiftdraught') p.buffs.swift = 45; if (k === 'berserk') p.buffs.berserk = 30; if (k === 'purify') { p.status.burn = p.status.bleed = p.status.slow = 0; p.buffs.cleanse = 10; } if (k === 'smoke') { p.invis = 4; FX.burst(W, p.x, p.y, '#9e9e9e', 30, 160, 9, 1); for (const f of W.fighters) if (f.ai && f.ai.target === p) f.ai.target = null; }
  if (k === 'grandcandy') { p.hp = p.maxHp; FX.burst(W, p.x, p.y, '#ff80ab', 20, 200, 4, 0.6); }
  if (k === 'elixir') { p.reiatsu = p.maxReiatsu; p.posture = p.maxPosture; FX.ring(W, p.x, p.y, '#64b5f6', 70, 0.5, 5); }
  if (k === 'kidoscroll') { const a = p.aim; FX.pillar(W, p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 60, '#ff3d00', 30, 0.5, 120); W.spawnProj(p, 'bolt', a, 1100, 34 * p.dmgMul, 600, { r: 14, color: '#ff3d00', life: 0.8 }); SFX.play('cero', p.x, p.y); }
  if (k === 'gikonbomb') { const bx = p.x, by = p.y; FX.ring(W, bx, by, '#ff9100', 160, 1.0, 2); W.delayed(1, () => { FX.burst(W, bx, by, '#ff9100', 40, 420, 7, 0.7); FX.ring(W, bx, by, '#ffd180', 170, 0.4, 10); FX.shake(10); SFX.play('break', bx, by); for (const f of W.fighters) if (f !== p && f.alive && !f.dead && p.hostile(f) && dist(f.x, f.y, bx, by) < 170) W.applyHit(p, f, { dmg: 40, kb: 900, ang: Math.atan2(f.y - by, f.x - bx), heavy: true }); }); }
  if (k === 'bakudo') { p.iframes = Math.max(p.iframes, 3); FX.ring(W, p.x, p.y, '#ffd54f', 60, 3, 3); }
  if (k === 'focus') { p.cds.crit = 0; p.dashCharges = G.pstats.maxDash || p.dashCharges; p.dashRe = 0; }
  if (k === 'fortune') { p.buffs.fortune = 120; }
  if (k === 'quickseal') { P.quickSeal = (P.quickSeal || 0) + 1; if ((P.modeCdUntil || 0) > Date.now() + 60000) P.modeCdUntil = Date.now() + 60000; FX.ring(W, p.x, p.y, '#ffd54f', 80, 0.6, 6); }
  if (k === 'hogyokushard') { p.bankaiMeter = 100; p.fullMeter = 100; p.segMeter = 100; if (p.form && isFinite(p.formT)) p.formT = FORMS[p.form].dur * (G.pstats.transDur || 1); FX.pillar(W, p.x, p.y + p.r, '#b388ff', 60, 1, 220); }
  if (k === 'senkai') { const sp = W.map.townSpawn || W.map.spawn; p.body.x = p.body.px = sp[0]; p.body.y = p.body.py = sp[1]; G.cam.x = sp[0]; G.cam.y = sp[1]; FX.ring(W, sp[0], sp[1], '#ffd54f', 80, 0.6, 6); }
  FX.ring(W, p.x, p.y, '#b9f6ca', 50, 0.4, 4); SFX.play('collect'); G.toastMsg('Used ' + CONSUMABLES.find((c) => c[0] === k)[1], '#b9f6ca'); Save.write(); return true; }
for (const k in LOCAL_QUESTS_EXTRA) LOCAL_QUESTS[k].push(...LOCAL_QUESTS_EXTRA[k]);
// combat styles: one master teaches each in their own world. Equip one at a time.
// each style: a level requirement, a higher price and a trial quest given by its master
const STYLE_TRIALS = {
  iaido: { lvl: 15, cost: 1500, title: 'Iaidō Trial: land 6 perfect parries', type: 'parry', need: 6 },
  brawler: { lvl: 15, cost: 1500, title: 'Brawl Trial: slam 5 foes into walls', type: 'wallslam', need: 5 },
  fencing: { lvl: 15, cost: 1500, title: 'Fencing Trial: land 8 perfect parries', type: 'parry', need: 8 },
  street: { lvl: 12, cost: 1200, title: 'Street Trial: defeat 20 foes', type: 'kill', need: 20 },
  shunko: { lvl: 30, cost: 3000, title: 'Shunkō Trial: defeat a world boss', type: 'boss', need: 1 },
  capoeira: { lvl: 20, cost: 2200, title: 'Capoeira Trial: slam 8 foes into walls', type: 'wallslam', need: 8 },
  drunken: { lvl: 20, cost: 2200, title: 'Drunken Trial: defeat 25 Hollows', type: 'kill', need: 25, filter: ['hollow', 'fishbone', 'adjuchas', 'menos', 'h_brute', 'h_stalker', 'h_spitter', 'h_winged', 'h_serpent', 'h_shell'] },
  twinfang: { lvl: 30, cost: 3000, title: 'Twin Fang Trial: defeat a world boss', type: 'boss', need: 1 },
  tenshin: { lvl: 25, cost: 2600, title: 'Heavy Blade Trial: defeat 4 Menos or Adjuchas', type: 'kill', need: 4, filter: ['menos', 'adjuchas'] },
  ginrei: { lvl: 25, cost: 2600, title: 'Ginrei Trial: land 12 perfect parries', type: 'parry', need: 12 },
};
// each fighting style grants a unique Style Art (G)
const STYLE_ARTS = {
  iaido: ['Battōjutsu', 'Sheathe, then a blinding draw-cut dash that slices everything in a line.', TPL.dash({ imp: 1500, iframes: 0.35, dmg: 30, kb: 700, arc: 1.2, range: 110, delay: 0.2 })],
  brawler: ['Feral Pounce', 'Leap forward and crash down, cratering the ground around you.', TPL.dash({ imp: 1100, iframes: 0.3, dmg: 24, kb: 1000, aoe: 130, delay: 0.26 })],
  fencing: ['Flèche', 'A long piercing lunge that shatters posture.', TPL.dash({ imp: 1300, iframes: 0.2, dmg: 22, kb: 400, arc: 0.6, range: 140, stun: 0.6 })],
  street: ['Haymaker', 'A wind-up punch that launches foes into walls.', TPL.arc({ dmg: 26, range: 80, arc: 1.4, kb: 1600, color: '#ffab40' })],
  shunko: ['Shunkō Burst', 'Lightning wraps your body: a stunning blast and a burst of speed.', (f, W) => { TPL.aoe({ r: 150, dmg: 18, kb: 700, stun: 1.0, color: '#fff59d', sfx: 'kido' })(f, W); f.buffs.swift = 4; FX.ring(W, f.x, f.y, '#fff59d', 150, 0.5, 6); }],
  capoeira: ['Meia Lua', 'A 360° spinning kick that sends every foe around you flying.', TPL.arc({ dmg: 18, range: 95, arc: 6.3, kb: 1300, color: '#ffd180' })],
  drunken: ['Drunken Sway', 'Stagger unpredictably: 1.5s of untouchable sway and a quick drink (+12% HP).', (f, W) => { f.iframes = Math.max(f.iframes, 1.5); f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.12); f.buffs.swift = 2; FX.ring(W, f.x, f.y, '#ffcc80', 60, 0.5, 4); FX.text(W, f.x, f.y - 40, '*hic*', '#ffcc80', 14); }],
  twinfang: ['Twin Fang Rend', 'Blink twice through your target, leaving afterimages.', TPL.blink({ n: 2, dmg: 16, kb: 420, heavy: true })],
  tenshin: ['Heaven Splitter', 'Raise your blade — after a moment it splits the ground at your cursor.', TPL.aoe({ cursor: true, delay: 0.7, r: 150, dmg: 40, kb: 1200, heavy: true, color: '#ff9800', sfx: 'explode' })],
  ginrei: ['Flowing Waltz', 'Three gliding slashes in quick succession.', (f, W) => { for (let i = 0; i < 3; i++) W.delayed(i * 0.22, () => { if (f.dead || f.state === 'downed') return; TPL.dash({ imp: 900, iframes: 0.18, dmg: 11, kb: 350, arc: 1.8, range: 85 })(f, W); }); }],
};
const COMBAT_STYLES = {
  iaido: { name: 'Iaidō', kind: 'Sword Style', map: 'soulsociety', master: 'Iaidō Master Tōshirō', cost: 600, desc: 'Quick-draw: crits charge 30% faster and deal +25% damage.', mods: { critCharge: 0.7, critBonus: 0.25 }, anim: 'quick' },
  brawler: { name: 'Bestial Brawl', kind: 'Fighting Style', map: 'hueco', master: 'Old Brawler Hollow', cost: 600, desc: 'Savage: +15% damage, +20 posture, slightly slower.', mods: { dmg: 0.15, posture: 20, speed: -0.04 }, anim: 'heavy' },
  fencing: { name: 'Blut Fencing', kind: 'Sword Style', map: 'wandenreich', master: 'Fencing Master Liltotto', cost: 600, desc: 'Precise: +12% defense, +12% reach, narrower swings.', mods: { def: 0.12, range: 0.12, arc: -0.1 }, anim: 'trail' },
  street: { name: 'Street Fighting', kind: 'Fighting Style', map: 'karakura', master: 'Street Brawler Chad', cost: 600, desc: 'Scrappy: +10% speed, +1 combo hit, +1 dash charge.', mods: { speed: 0.1, extraHit: 1, maxDash: 1 }, anim: 'quick' },
  shunko: { name: 'Shunkō', kind: 'Fighting Style', map: 'soulsociety', master: 'Flash Master Sui-Feng', cost: 900, desc: 'Lightning-clad strikes: +12% damage; hits crackle and sometimes daze.', mods: { dmg: 0.12 }, anim: 'lightning' },
  capoeira: { name: 'Capoeira Spin', kind: 'Fighting Style', map: 'karakura', master: 'Dancer Ginga', cost: 900, desc: 'Spinning kicks: +25% swing arc, +6% speed.', mods: { arc: 0.25, speed: 0.06 }, anim: 'spin' },
  drunken: { name: 'Drunken Fist', kind: 'Fighting Style', map: 'hueco', master: 'Wobbly Hollow Sake', cost: 900, desc: 'Unpredictable sway: +10% defense, +15 posture.', mods: { def: 0.1, posture: 15 }, anim: 'sway' },
  twinfang: { name: 'Twin Fang', kind: 'Sword Style', map: 'hueco', master: 'Blade Master Nnoitra', cost: 900, desc: 'Double cuts leave afterimages: +1 combo hit, +5% damage.', mods: { extraHit: 1, dmg: 0.05 }, anim: 'afterimage' },
  tenshin: { name: 'Tenshin Heavy Blade', kind: 'Sword Style', map: 'wandenreich', master: 'Greatsword Master Gerard', cost: 900, desc: 'Crushing arcs: +18% damage, +10% reach, slower.', mods: { dmg: 0.18, range: 0.1, speed: -0.06 }, anim: 'heavy' },
  ginrei: { name: 'Ginrei Flow', kind: 'Sword Style', map: 'wandenreich', master: 'Flow Master Bambietta', cost: 900, desc: 'Flowing cuts trail light: +8% speed, crits charge 15% faster.', mods: { speed: 0.08, critCharge: 0.85 }, anim: 'trail' },
};
// [id, name, colour, shape, race] — very rare boss drops: world bosses 2%, field bosses 1%, mini-bosses 0.2%
const FACE_EYES = ['Sharp', 'Round', 'Narrow', 'Sleepy', 'Fierce', 'Gentle', 'Hollowfied', 'Tear Marks', 'Eyepatch', 'Crazed', 'Calm', 'Glare'], FACE_BROWS = ['Normal', 'Thick', 'Thin', 'Angry', 'Raised'], FACE_MOUTHS = ['Neutral', 'Smile', 'Smirk', 'Frown', 'Grin', 'Shark Grin', 'Fox Smile', 'Shout', 'Tongue', 'Fangs', 'Stitched'];
const HAT_PRICES = (h) => /Crown|Halo|Kenseikan|Sternritter|Bone Crown/.test(h) ? 900 : /Hood|Kasa|Straw|Goggles|Headphones|Mask/.test(h) ? 400 : 200;
// v12.0: a Vasto Lorde can evolve into a smaller, weaker version of any boss (pick at the Character page)
const BOSS_FORMS = { bawa: { name: 'Lesser Bawa', ht: 'serpent', col: '#2e7d32', mask: 'Shark', scale: 1.3, mods: { hp: 0.2, dmg: 0.05, speed: -0.04 }, move: 'burrow' }, fisher: { name: 'Little Fisher', ht: 'tendril', col: '#3e2723', mask: 'Fox', scale: 1.25, mods: { hp: 0.15, dmg: 0.08 }, move: 'tendrilWhip' }, aaroniero: { name: 'Hollow Echo', ht: 'watcher', col: '#311b92', mask: 'Insect', scale: 1.25, mods: { hp: 0.15, kido: 0.12 }, move: 'devour' },
  dragon: { name: 'Hueso Wyrmling (bone dragon)', ht: 'winged', col: '#5d4037', mask: 'Beak', scale: 1.35, mods: { hp: 0.2, dmg: 0.08, speed: -0.03 }, move: 'breath' }, gargoyle: { name: 'Frost Imp', ht: 'gargoyle', col: '#90a4ae', mask: 'Fanged', scale: 1.3, mods: { hp: 0.25, def: 0.1 }, move: 'iceSpikes' },
  shrieker: { name: 'Screecher', ht: 'winged', col: '#4a148c', mask: 'Beak', scale: 1.25, mods: { hp: 0.1, speed: 0.06 }, move: 'sonicScream' }, menos: { name: 'Gillian Spawn', ht: null, col: '#141418', mask: 'Gillian', scale: 1.45, mods: { hp: 0.35, dmg: 0.05, speed: -0.1 }, move: 'ceroBurst', menos: true } };
for (const [id, B] of Object.entries(BOSS_FORMS)) ABIL['bf_' + id] = { tree: 'race', name: B.name + ': ' + B.move.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), cd: 14, cost: 30, desc: 'Your boss form\'s signature attack (a weaker copy of the boss move).', cast(f, W) { f.cast(0.4); const save = f.dmgMul; f.dmgMul = save * 0.55; W.bossAct(f, B.move); f.dmgMul = save; } };
// v12.8 Vizard masks (canon-inspired) — each gives its own perk while Hollowfied
const VIZ_MASKS = { Ichigo: ['Ichigo', 'Red-striped skull', { dmg: 0.1 }, '+10% damage'], Hirako: ['Hirako', 'Pharaoh grin', { speed: 0.08 }, '+8% speed'], Kensei: ['Kensei', 'Vented hockey mask', { def: 0.08 }, '-8% damage taken'], Hiyori: ['Hiyori', 'Horned oni', { crit: 0.2 }, 'crits charge 20% faster'],
  Mashiro: ['Mashiro', 'Bug-eyed visor', { dash: 1 }, '+1 dash charge'], Lisa: ['Lisa', 'Crested skull', { kido: 0.15 }, '+15% reiatsu-move damage'], Love: ['Love', 'Tiki mask', { posture: 25 }, '+25 posture'], Rose: ['Rose', 'Knight visor', { regen: 0.6 }, '+0.6 HP/s'], Hachigen: ['Hachigen', 'Twin-horned oni', { rei: 25 }, '+25 max Reiatsu'] };
const VIZ_MASK_IDS = Object.keys(VIZ_MASKS);
// v13.5 dev moves — assignable to hotbar slots 1-4 from the Dev Console
const DEV_MOVES = {
  dev_annihilate: { tree: 'dev', name: 'Soul Annihilation', cd: 3, cost: 0, desc: 'DEV · a storm of reiatsu pillars that one-shots everything nearby.', cast(f) { G.devOpMove(); } },
  dev_blackhole: { tree: 'dev', name: 'Black Hole', cd: 4, cost: 0, desc: 'DEV · a singularity at your cursor drags everything in, then implodes.', cast(f, W) { const [x, y] = aimPoint(f, 320); W.particles.push({ x, y, vx: 0, vy: 0, life: 2.4, max: 2.4, size: 120, color: '#7c4dff', type: 'resball', seed: 1 }); for (let i = 0; i < 22; i++) W.delayed(i * 0.1, () => { for (const t of W.fighters) { if (t === f || !f.hostile(t) || !t.alive || t.dead) continue; const d = dist(t.x, t.y, x, y); if (d < 520 && d > 10) { t.body.vx += (x - t.x) / d * 260; t.body.vy += (y - t.y) / d * 260; } } }); W.delayed(2.3, () => { FX.pillar(W, x, y, '#7c4dff', 160, 1.4, 420); FX.shake(18); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, x, y) < 220) W.applyHit(f, t, { dmg: t.isBoss ? t.maxHp * 0.25 : 9999, kb: 1400, ang: Math.atan2(t.y - y, t.x - x), heavy: true, unblockable: true }); }); } },
  dev_timestop: { tree: 'dev', name: 'Time Stop', cd: 6, cost: 0, desc: 'DEV · freeze every enemy on screen for 5 seconds.', cast(f, W) { FX.ring(W, f.x, f.y, '#ffffff', 900, 0.8, 6); G.screenFlash = 0.35; G.flashColor = '#9fa8da'; for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, f.x, f.y) < 1100) { t.state = 'stun'; t.stateT = 5; t.atk = null; t.blocking = false; t.cancelGrip && t.cancelGrip(); t.body.vx = t.body.vy = 0; FX.text(W, t.x, t.y - 40, 'TIME STOP', '#9fa8da', 14); } G.toastMsg('ZA WARUDO — time stops', '#9fa8da'); } },
  dev_meteor: { tree: 'dev', name: 'Meteor Shower', cd: 4, cost: 0, desc: 'DEV · rain 14 meteors around your cursor.', cast(f, W) { const [cx, cy] = aimPoint(f, 300); for (let i = 0; i < 14; i++) W.delayed(i * 0.1, () => { const x = cx + rand(-260, 260), y = cy + rand(-200, 200); FX.ring(W, x, y, '#ff6d00', 70, 0.5, 2); W.delayed(0.45, () => { FX.pillar(W, x, y, '#ff6d00', 60, 0.8, 300); FX.burst(W, x, y, '#ffab40', 20, 300, 6, 0.6); FX.shake(6); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, x, y) < 80) W.applyHit(f, t, { dmg: 60 * f.dmgMul, kb: 700, ang: Math.atan2(t.y - y, t.x - x), heavy: true, status: 'burn' }); }); }); } },
  dev_judgement: { tree: 'dev', name: 'Divine Judgement', cd: 4, cost: 0, desc: 'DEV · four colossal beams of light cross the screen through your aim.', cast(f, W) { const [cx, cy] = aimPoint(f, 200); for (let k = 0; k < 4; k++) W.delayed(k * 0.18, () => { const a = k * Math.PI / 4; for (let i = -6; i <= 6; i++) { const x = cx + Math.cos(a) * i * 70, y = cy + Math.sin(a) * i * 70; FX.pillar(W, x, y, '#fff59d', 36, 0.7, 260); for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, x, y) < 60) W.applyHit(f, t, { dmg: 40 * f.dmgMul, kb: 500, ang: a, unblockable: true }); } FX.shake(8); }); } },
  dev_clone: { tree: 'dev', name: 'Shadow Army', cd: 8, cost: 0, desc: 'DEV · summon five shadow clones that fight for you for 20s.', cast(f, W) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = W.addFighter({ kind: 'rival', x: f.x + Math.cos(a) * 90, y: f.y + Math.sin(a) * 90, team: f.team, lvl: (G.profile.level || 10) + 10, name: 'Shadow', color: '#212121', outfit: '#000000', hair: G.profile.hair, hairColor: '#000000' }); c.ally = true; c.lifeT = 20; c.dmgMul *= 2; FX.shards(W, c.x, c.y, '#212121', 30, 0.5, 6); } } },
  dev_heal: { tree: 'dev', name: 'Full Revive', cd: 1, cost: 0, desc: 'DEV · fully restore HP, Reiatsu, stamina, posture and every gauge.', cast(f, W) { f.hp = f.maxHp; f.reiatsu = f.maxReiatsu; f.stamina = f.maxStamina; f.posture = f.maxPosture; f.bankaiMeter = f.fullMeter = f.segMeter = f.subMeter = f.ultraMeter = 100; FX.pillar(W, f.x, f.y + f.r, '#69f0ae', 50, 1, 240); } },
};
Object.assign(typeof ABIL !== 'undefined' ? ABIL : {}, DEV_MOVES);
const ULTRAS = [['u_getsuga', 'Getsuga Pillar', '#7c4dff', 'pillar', 'shinigami'], ['u_senbon', 'Senbonzakura Storm', '#f48fb1', 'nova', 'shinigami'], ['u_hado90', 'Hadō #90 Kurohitsugi', '#4a148c', 'big', 'shinigami'], ['u_tensa', 'Tensa Line', '#212121', 'line', 'shinigami'],
  ['u_heilig', 'Heilig Pfeil Rain', '#82b1ff', 'rain', 'quincy'], ['u_sankt', 'Sankt Zwinger', '#e3f2fd', 'nova', 'quincy'], ['u_licht', 'Licht Regen', '#bbdefb', 'line', 'quincy'], ['u_volt', 'Vollständig Judgement', '#fff59d', 'big', 'quincy'],
  ['u_granrey', 'Gran Rey Cero', '#ff1744', 'shot', 'hollow'], ['u_lanza', 'Lanza del Relámpago', '#69f0ae', 'line', 'hollow'], ['u_cerooscuras', 'Cero Oscuras', '#311b92', 'pillar', 'hollow'], ['u_desgarron', 'Desgarrón', '#00e5ff', 'nova', 'hollow'],
  ['u_soulflare', 'Soul Flare', '#ffd54f', 'nova', 'lost'], ['u_chainburst', 'Chain of Fate Burst', '#b0bec5', 'line', 'lost']];
function defaultProfile() {
  return { items: { soulcandy: 3, reipill: 2, stampill: 1 }, v: 1, utility: null, shunpoGrant: true, race: 'lost', tutorialDone: false, xp: 0, level: 1, lvlXp: 0, sp: 2, kan: 300, raidTokens: 0, hogyoku: 0, tokens: 1, gems: 0, nodes: {}, loadout: [null, null, null, null], elo: 1000, wins: 0, losses: 0,
    titles: ['Newcomer'], title: 'Newcomer', inventory: [], equip: { acc1: null, acc2: null }, unlocks: {}, stage: 0, consumed: 0, arrancar: false, division: null,
    clan: 'Kuchiki', clanR: 'Common', weaponR: 'Common', element: 'None', elementR: 'Common', missions: [], codes: [], difficulty: 'normal', clanPoints: 0, raidWins: 0, bossKills: 0, eliteGrips: 0, rankedWins: 0, clanWarWins: 0, cyber: 0, cyberKills: 0,
    awaken: 0, ult: 0, ultProg: {}, ult2: 0, ult2Prog: {}, vizardGrips: 0, deathlessGrips: 0, skin: '#f1c27d', grade: 0, name: randomName(), hat: 'none', aura: 'none', outfit: 'auto', gloves: 'auto', marking: 'none', hair: 'Short', hairColor: '#3e2723', cape: 'none', capeColor: '#fafafa', size: 'Normal' };
}
const Save = {
  // three independent save slots; the legacy single save migrates into slot 1
  slot: clamp(+(localStorage.getItem('srr_slot') || 1), 1, 6), SLOTS: 3, MAX: 6, SLOT_COST: 50,
  count() { return clamp(3 + (+localStorage.getItem('srr_extra_slots') || 0), 3, 6); },
  letter(n) { return 'ABCDEF'[n - 1]; },
  writeSlot(n, p) { const k = this.key(n), cur = localStorage.getItem(k); if (cur && this.parse(cur)) localStorage.setItem(k + '_bak', cur); localStorage.setItem(k, this.envelope(p)); delete this._last[n]; },
  buySlot() { const c = this.count(); if (c >= this.MAX) return 'max'; let best = 0, bg = -1; for (let n = 1; n <= c; n++) { const p = this.readRaw(n); if (p && (p.gems || 0) >= this.SLOT_COST && (p.gems || 0) > bg) { bg = p.gems; best = n; } } if (!best) return 'gems'; const p = this.readRaw(best); p.gems -= this.SLOT_COST; this.writeSlot(best, p); if (G.profile && this.slot === best) G.profile.gems = p.gems; localStorage.setItem('srr_extra_slots', String(c - 3 + 1)); return best; },
  key(n = this.slot) { return SAVE_KEY + '_slot' + n; },
  migrate() { const old = localStorage.getItem(SAVE_KEY); if (old && !localStorage.getItem(this.key(1))) localStorage.setItem(this.key(1), old); if (old) localStorage.removeItem(SAVE_KEY); },
  use(n) { this.slot = n; localStorage.setItem('srr_slot', String(n)); },
  // ---- safety: checksummed envelope, verified writes, rolling backup, trash for deleted saves, export/import ----
  _last: {},
  hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); },
  parse(raw) { if (!raw) return null; try { const o = JSON.parse(raw); if (o && o.sv === 2 && typeof o.d === 'string') { if (this.hash(o.d) !== o.h) return null; const p = JSON.parse(o.d); return p && p.v === 1 ? p : null; } return o && o.v === 1 ? o : null; } catch (e) { return null; } },
  readRaw(n) { const k = this.key(n); let p = this.parse(localStorage.getItem(k)); if (!p) { p = this.parse(localStorage.getItem(k + '_bak')); if (p) { this.recovered = n; try { localStorage.setItem(k, localStorage.getItem(k + '_bak')); } catch (e) { } } } return p; },
  envelope(p) { const d = JSON.stringify(p); return JSON.stringify({ sv: 2, t: Date.now(), h: this.hash(d), d }); },
  hasTrash(n) { return !!this.parse(localStorage.getItem(this.key(n) + '_trash')); },
  restore(n) { const t = localStorage.getItem(this.key(n) + '_trash'); if (!this.parse(t)) return false; localStorage.setItem(this.key(n), t); localStorage.removeItem(this.key(n) + '_trash'); delete this._last[n]; return true; },
  exportSlot(n) { const p = this.readRaw(n); if (!p) return; const blob = new Blob([this.envelope(p)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'clorox-save-' + this.letter(n) + '-' + (p.name || 'soul').replace(/[^a-z0-9]/gi, '') + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); },
  importText(text) { const p = this.parse(text.trim()); if (!p) return 'bad'; for (let n = 1; n <= this.count(); n++) if (!this.parse(localStorage.getItem(this.key(n)))) { localStorage.setItem(this.key(n), this.envelope(p)); delete this._last[n]; return n; } return 'full'; },
  load(n = this.slot) { try { const s = this.readRaw(n); if (s && s.v === 1) { const p = Object.assign(defaultProfile(), s);
      // drop skill nodes / moves from older tree versions and refund their SP
      if (!p.shunpoGrant) { p.shunpoGrant = true; if (!p.nodes.sp_0) p.sp += 1; } // older saves: 1 SP to learn the new Shunpo node
      for (const id of Object.keys(p.nodes)) if (!NODE[id]) { delete p.nodes[id]; p.sp += 1; } p.loadout = p.loadout.map((a) => (a && ABIL[a] ? a : null)); if (!p.utility) { const u = p.loadout.find((a) => UTILITY_MOVES.includes(a)); if (u) { p.utility = u; p.loadout = p.loadout.map((a) => (a === u ? null : a)); } } return p; } } catch (e) { } return null; },
  write() {
    if (!G.profile) return; let d; try { d = JSON.stringify(G.profile); } catch (e) { return; } if (d === this._last[this.slot]) return;
    const k = this.key(), env = JSON.stringify({ sv: 2, t: Date.now(), h: this.hash(d), d });
    try { const cur = localStorage.getItem(k); if (cur && this.parse(cur)) localStorage.setItem(k + '_bak', cur); localStorage.setItem(k, env); if (!this.parse(localStorage.getItem(k))) throw new Error('verify failed');
      this._last[this.slot] = d; G.savedAt = performance.now(); this._warned = false; }
    catch (e) { if (!this._warned) { this._warned = true; if (G.toastMsg) G.toastMsg('⚠ Save failed (browser storage full or blocked) — export your save from the save screen!', '#ff5252'); } }
  },
  reset(n = this.slot) { const k = this.key(n), cur = localStorage.getItem(k); if (cur && this.parse(cur)) localStorage.setItem(k + '_trash', cur); localStorage.removeItem(k); localStorage.removeItem(k + '_bak'); delete this._last[n]; },
};

// =============================== GAME ===============================
Save.migrate();
const G = {
  profile: defaultProfile(), W: null, player: null, mode: { freeRoam: false }, phase: 'menu', cam: { x: 0, y: 0, z: 1 }, shake: 0, hitstop: 0, dmgFlash: 0, debug: false, bigMap: false,
  mouseWorld: { x: 0, y: 0 }, pathBudget: 4, raidClock: CONFIG.raid.interval, banner: null, prompt: '', stats: {}, pstats: {}, toast: [], meditation: null, kHold: 0,
  // ---- combo system: chained hits raise a damage bonus; named combo routes trigger extra effects ----
  combo: { n: 0, t: 0, best: 0, seq: [], hit() { this.n++; this.t = 2.4; this.best = Math.max(this.best, this.n); }, bonus() { return 1 + Math.min(0.3, this.n * 0.015); },
    rank() { const n = this.n; return n >= 40 ? 'SSS' : n >= 25 ? 'SS' : n >= 15 ? 'S' : n >= 10 ? 'A' : n >= 6 ? 'B' : n >= 3 ? 'C' : ''; },
    act(type, id) { const p = G.player, W = G.W; if (!p || !W) return; const now = W.time; this.seq.push({ type, id, t: now }); this.seq = this.seq.filter((q) => now - q.t < 2.4).slice(-8); const S = this.seq, L = S.length, last = (k) => S[L - 1 - k];
      const fire = (name, col) => { FX.text(W, p.x, p.y - 74, name.toUpperCase() + '!', col, 18); SFX.play('combo'); this.lastName = name; this.lastNameT = 1.6; G.stats.combos = (G.stats.combos || 0) + 1; };
      // Flash Pursuit: three M1 then dash → blink to the target and strike
      if (type === 'dash' && L >= 4 && ['m1', 'm1', 'm1'].every((t2, i) => last(i + 1) && last(i + 1).type === t2)) { const tg = W.nearestHostile(p, 320); if (tg) { const a = Math.atan2(tg.y - p.y, tg.x - p.x), nx = tg.x - Math.cos(a) * (tg.r + p.r + 6), ny = tg.y - Math.sin(a) * (tg.r + p.r + 6); if (!W.phys.pointBlocked(nx, ny, p.r)) { p.body.x = p.body.px = nx; p.body.y = p.body.py = ny; p.body.vx = p.body.vy = 0; } p.aim = a; W.delayed(0.05, () => radialHit(p, W, tg.x, tg.y, 30, 10 * p.dmgMul, 500, { heavy: true })); fire('Flash Pursuit', '#80d8ff'); } }
      // Break Chain: crit then an ability within 1.2s → +30% on that ability
      if (type === 'abil' && last(1) && last(1).type === 'crit' && now - last(1).t < 1.2) { p._comboBoost = 1.3; p._comboBoostT = now + 1.4; fire('Break Chain', '#ff5252'); }
      // Art Cancel: two different abilities within 1s → refund half the second one's cost
      else if (type === 'abil' && last(1) && last(1).type === 'abil' && last(1).id !== id && now - last(1).t < 1.0 && ABIL[id]) { p.reiatsu = Math.min(p.maxReiatsu, p.reiatsu + (ABIL[id].cost || 0) * 0.5); fire('Art Cancel', '#b388ff'); }
      // Riposte: perfect parry then M1 within 1s → the strike crits
      if (type === 'm1' && last(1) && last(1).type === 'parry' && now - last(1).t < 1.0) { p._comboBoost = 1.5; p._comboBoostT = now + 0.6; fire('Riposte', '#fff59d'); }
      // Dash Strike: dash then M1 within 0.4s → lunging hit
      else if (type === 'm1' && last(1) && last(1).type === 'dash' && now - last(1).t < 0.4) { p.body.vx += Math.cos(p.aim) * 520; p.body.vy += Math.sin(p.aim) * 520; p._comboBoost = 1.2; p._comboBoostT = now + 0.5; fire('Dash Strike', '#69f0ae'); }
      // Finisher: 10+ hit combo into a Style Art, form move or ability → +40% and a shockwave
      if ((type === 'art' || type === 'abil') && this.n >= 10) { p._comboBoost = Math.max(p._comboBoost || 1, 1.4); p._comboBoostT = now + 1.4; FX.ring(W, p.x, p.y, '#ffd54f', 130, 0.45, 6); FX.shake(6); fire(this.n + '-Hit Finisher', '#ffd54f'); this.n = Math.max(0, this.n - 10); }
    } },
  gradeStep() { const xp = this.profile.xp; let g = 0; CONFIG.progression.grades.forEach((gr, i) => { if (xp >= gr.xp) g = i; }); return g; },
  gradeIdx() { return CONFIG.progression.grades[this.gradeStep()].tier; },
  gradeName() { return CONFIG.progression.grades[this.gradeStep()].name; },
  rankName(elo = this.profile.elo) { let n = 'Bronze'; for (const [r, e] of CONFIG.ranked.ranks) if (elo >= e) n = r; return n; },
  showBanner(t, sub, color = '#ffd54f', dur = 2.6) { this.banner = { t, sub, color, life: dur, max: dur }; },
  toastMsg(t, c = '#fff') { this.toast.push({ t, c, life: 2.6 }); if (this.toast.length > 5) this.toast.shift(); },
  // ---------- stats from profile ----------
  computeStats() {
    const P = this.profile, n = P.nodes, gi = this.gradeIdx(); const s = { maxHp: 100 + P.level * 3 + gi * 15, dmg: 1, def: 1, speed: 1, posture: 100 + gi * 10, kido: 1, canDash: false, kidoCost: 1, regen: 0, maxDash: 1, dashMul: 1, dashCdMul: 1, extraHit: 0, critCharge: CONFIG.combat.critCharge, critBonus: 0, transDur: 1, range: 1, arc: 1, mass: 1, r: 18, style: 'fists' };
    s.style = { lost: 'fists', shinigami: 'sword', hollow: P.arrancar ? 'sword' : 'claws', quincy: 'sword' }[P.race] || 'fists';
    if (P.race === 'hollow' && HOLLOW_TYPES[P.htype]) { const q = HOLLOW_TYPES[P.htype].mods; s.maxHp *= 1 + (q.hp || 0); s.dmg *= 1 + (q.dmg || 0); s.speed *= 1 + (q.speed || 0); s.posture += q.posture || 0; s.def *= q.def || 1; s.kido *= 1 + (q.kido || 0); s.maxDash += q.dash || 0; s.dashMul *= q.dashMul || 1; if (q.crit) s.critCharge *= q.crit; s.massAdd = q.mass || 0; }
    if (P.race === 'hollow') { const H = CONFIG.hollowStages[P.stage]; s.maxHp *= H.hp; s.dmg *= H.dmg; s.speed *= H.speed; s.mass = H.mass; s.r = P.arrancar ? 18 : H.r; if (P.arrancar) { s.dmg *= 1.15; s.maxHp *= 1.1; } }
    { const MB = treeMastery(P); s.dmg *= 1 + MB.kendo * 0.02; s.posture += MB.hakuda * 6; s.kido *= 1 + MB.kido * 0.04; s.speed *= 1 + MB.speed * 0.02; s.regen += MB.medic * 0.25; } // v10.8 tree mastery
    if (P.race === 'quincy' && P.element === 'Overkill' && P.overkill) { const O = P.overkill; s.dmg *= 1 + O.dmg / 100; s.def *= 1 - O.def / 100; s.speed *= 1 + O.speed / 100; s.posture += O.posture; s.maxRei = (s.maxRei || 0) + O.rei; }
    if (P.race === 'shinigami' && P.unlocks.vizard && this.player && this.player.subOn) { const VM = (P.vizMasks || []).includes(P.vizMask) && VIZ_MASKS[P.vizMask]; if (VM) { const q = VM[2]; if (q.dmg) s.dmg *= 1 + q.dmg; if (q.speed) s.speed *= 1 + q.speed; if (q.def) s.def *= 1 - q.def; if (q.crit) s.critCharge *= 1 - q.crit; if (q.dash) s.maxDash += q.dash; if (q.kido) s.kido *= 1 + q.kido; if (q.posture) s.posture += q.posture; if (q.regen) s.regen += q.regen; if (q.rei) s.maxRei = (s.maxRei || 0) + q.rei; } const ML = P.vizMastery || 0; s.dmg *= 1 + ML * 0.03; }
    { if (P.bossForm && !BOSS_FORMS[P.bossForm]) P.bossForm = null; const BF = P.race === 'hollow' && !P.arrancar && P.stage >= 3 && BOSS_FORMS[P.bossForm]; if (BF) { const q = BF.mods; if (q.hp) s.maxHp *= 1 + q.hp; if (q.dmg) s.dmg *= 1 + q.dmg; if (q.speed) s.speed *= 1 + q.speed; if (q.def) s.def *= 1 - q.def; if (q.kido) s.kido *= 1 + q.kido; } }
    for (const id in n) { const q = NODE[id] && NODE[id].pas; if (!q) continue; // passive nodes from the skill trees
      if (q.dmg) s.dmg *= 1 + q.dmg; if (q.def) s.def *= q.def; if (q.speed) s.speed *= 1 + q.speed; if (q.posture) s.posture += q.posture; if (q.extraHit) s.extraHit = Math.max(s.extraHit, q.extraHit);
      if (q.critCharge) s.critCharge *= q.critCharge; if (q.critBonus) s.critBonus += q.critBonus; if (q.kido) s.kido *= 1 + q.kido; if (q.kidoCost) s.kidoCost *= q.kidoCost; if (q.regen) s.regen += q.regen;
      if (q.maxDash) s.maxDash += q.maxDash; if (q.dashMul) s.dashMul *= q.dashMul; if (q.dashCdMul) s.dashCdMul *= q.dashCdMul; if (q.hp) s.maxHp *= 1 + q.hp; if (q.style) s.style = q.style; if (q.unlockDash) s.canDash = true; }
    const ci = clanInfo(P), cb = ci.stats; s.maxHp *= 1 + (cb.hp || 0); if (ci.perk === 'flashgod') s.maxDash += 1; if (ci.perk === 'auswahlen') s.lifesteal = (s.lifesteal || 0) + 0.07; s.dmg *= 1 + (cb.dmg || 0); s.def *= 1 - (cb.def || 0); s.speed *= 1 + (cb.speed || 0); s.posture += cb.posture || 0; s.kido *= 1 + (cb.kido || 0); s.regen += cb.regen || 0;
    const wb = WEAPONS[P.weaponR][1]; s.dmg *= 1 + (wb.dmg || 0); s.range *= 1 + (wb.range || 0); s.arc *= 1 + (wb.arc || 0);
    { const cw = weaponOf(P); if (cw && weaponAllowed(P, cw)) { const q = cw[2]; s.dmg *= 1 + (q.dmg || 0); s.range *= 1 + (q.range || 0); s.arc *= 1 + (q.arc || 0); s.speed *= 1 + (q.speed || 0); } }
    if (P.division) { const d = DIVISIONS.find((x) => x[0] === P.division); if (d) { const b = d[3]; s.dmg *= 1 + (b.dmg || 0); s.speed *= 1 + (b.speed || 0); s.regen += b.regen || 0; s.posture += b.posture || 0; s.maxHp *= 1 + (b.hp || 0); s.kido *= 1 + (b.kido || 0); } }
    if (P.race === 'quincy') s.maxHp *= 0.95; // Quincy balance: slightly frailer bodies
    if (P.race === 'quincy' && P.cyber) { s.maxHp *= 1 + 0.1 * P.cyber; s.posture += 10 * P.cyber; s.dmg *= 1 + 0.06 * P.cyber; }
    for (const k of ['acc1', 'acc2']) { const a = P.equip[k] && P.inventory.find((i) => i.id === P.equip[k]); if (!a) continue; const st0 = a.stats, st = {}; for (const k in st0) st[k] = st0[k] * 0.85; /* v16.0: accessories are 15% weaker */ s.maxHp += st.hp || 0; s.def *= 1 - (st.def || 0); s.posture += st.posture || 0; s.transDur += st.transDur || 0; s.dmg *= 1 + (st.dmg || 0); s.speed *= 1 + (st.speed || 0); s.accStamina = (s.accStamina || 0) + (st.stamina || 0); s.accReiatsu = (s.accReiatsu || 0) + (st.reiatsu || 0); s.critBonus = (s.critBonus || 0) + (st.crit || 0); s.regen += st.regen || 0; s.kido *= 1 + (st.kido || 0); s.lifesteal = (s.lifesteal || 0) + (st.lifesteal || 0); }
    if (P.race === 'lost') { s.maxHp *= 0.8; s.dmg *= 0.85; }
    if (P.primal) { s.maxHp *= 1.15; s.dmg *= 1.15; }
    if ((P.race === 'shinigami' && P.trueVizard) || (P.race === 'quincy' && P.trueLetzt) || (P.race === 'hollow' && P.trueVasto)) { s.dmg *= 1.05; s.def *= 0.95; s.maxHp *= 1.05; } // True sub-modes: +5%
    if (P.race === 'hollow' && P.vastocar && P.arrancar && P.stage < 3) { s.maxHp *= 1.1; s.dmg *= 1.08; }
    { const cs = COMBAT_STYLES[P.cstyle]; if (cs && (P.cstyles || []).includes(P.cstyle)) { const q = cs.mods; if (q.dmg) s.dmg *= 1 + q.dmg; if (q.def) s.def *= 1 - q.def; if (q.speed) s.speed *= 1 + q.speed; if (q.posture) s.posture += q.posture; if (q.range) s.range *= 1 + q.range; if (q.arc) s.arc *= 1 + q.arc; if (q.critCharge) s.critCharge *= q.critCharge; if (q.critBonus) s.critBonus = (s.critBonus || 0) + q.critBonus; if (q.extraHit) s.extraHit += q.extraHit; if (q.maxDash) s.maxDash += q.maxDash; } }
    s.dashMul = Math.min(s.dashMul || 1, 1.45); s.dashCdMul = Math.max(s.dashCdMul || 1, 0.6); s.maxDash = Math.min(s.maxDash || 1, 4); // Shunpo stays a real movement at max level, never instant
    s.dmg *= 0.92; s.maxHp *= 0.95; // v16.0 slight player nerf
    s.maxHp = Math.round(s.maxHp); this.pstats = s; return s;
  },
  applyStats(f) {
    const s = this.computeStats(), P = this.profile; const ratio = f.hp / f.maxHp || 1;
    f.maxHp = s.maxHp; f.hp = Math.min(f.maxHp, Math.max(1, ratio * f.maxHp)); f.dmgMul = s.dmg; f.defMul = s.def; f.speedMul = s.speed; f.maxPosture = s.posture; f.lifesteal = s.lifesteal || 0; f.maxStamina = 100 + (s.accStamina || 0); f.maxReiatsu = 100 + (s.accReiatsu || 0); f.posture = Math.min(f.posture, f.maxPosture); f.kidoMul = s.kido; f.kidoCost = s.kidoCost; f.regen = s.regen;
    f.clanPerk = clanInfo(P).perk; f.cstyleId = COMBAT_STYLES[P.cstyle] && (P.cstyles || []).includes(P.cstyle) ? P.cstyle : null; f.styleAnim = COMBAT_STYLES[P.cstyle] && (P.cstyles || []).includes(P.cstyle) ? COMBAT_STYLES[P.cstyle].anim : null;
    { const cw = weaponOf(P); f.wshape = cw ? (cw[1] === 'fists' ? 'fists' : cw[1]) : null; { const ew = ELEM_WEAPONS[(P.race === 'hollow' && P.element === 'Lightning') ? 'Storm' : P.element]; if (ew && P.race !== 'quincy' && (P.race === 'hollow' ? P.arrancar : !!f.form)) f.wshape = ew.shape; } f.bladeCol = P.bladeColor || null; f.hiltCol = P.hiltColor || null; }
    f.maxDash = s.maxDash; f.dashCharges = Math.min(f.dashCharges, f.maxDash); f.dashMul = s.dashMul; f.dashCdMul = s.dashCdMul; f.extraHit = s.extraHit; f.critCharge = s.critCharge; f.rangeMul = s.range; f.arcMul = s.arc;
    f.styleName = s.style; f.body.mass = s.mass; if (f.state !== 'downed') f.body.r = s.r; f.element = P.element === 'None' ? null : (P.race === 'hollow' && P.element === 'Lightning') ? 'Storm' : P.element; f.race = P.race; f.stage = P.stage; f.arrancar = P.arrancar; f.mask = P.race === 'hollow' && !P.arrancar; f.division = P.division;
    f.color = P.race === 'hollow' && !P.arrancar ? ['#3b3b4a', '#1c1c24', '#4a2f5e', '#f5f5f5'][P.stage] : P.skin; f.title = P.title; f.weaponSkin = null; delete P.equip.skin; f.hat = P.hat; f.aura = P.aura; f.htype = P.race === 'hollow' ? P.htype : null; f.bossLook = null; f.vscale = 1; f.vastoHuman = P.race === 'hollow' && !P.arrancar && P.stage >= 3 && !P.bossForm; f.vSkin = P.skin; if (P.race === 'hollow' && !P.arrancar && P.stage === 1 && !P.bossForm) { f.bossLook = 'menos'; f.vscale = 1.25; } { const BF = P.race === 'hollow' && !P.arrancar && P.stage >= 3 && BOSS_FORMS[P.bossForm]; if (BF) { if (BF.ht) f.htype = BF.ht; f.bossLook = BF.menos ? 'menos' : P.bossForm; f.vscale = BF.scale; f.bossCol = BF.col; f.bossMask = BF.mask; } } if (s.massAdd) f.body.mass += s.massAdd; if (P.race === 'hollow' && P.htype === 'serpent' && !f.element) f.element = 'Poison'; f.hair = P.hair; f.hairColor = P.hairColor; f.gender = P.gender || 'Guy'; f.human = !!(P.human && P.devAll); f.beard = P.beard; f.freckles = P.freckles; f.earring = P.earring; f.streak = P.streak; f.eyeStyle = P.eyeStyle; f.browStyle = P.browStyle; f.mouthStyle = P.mouthStyle; f.vizMask = (P.vizMasks || []).includes(P.vizMask) ? P.vizMask : 'Skull'; f.eyeColor = P.eyeColor || null; f.cape = P.cape; { f.accLooks = []; const V = P.vanity || {}; const shown = V.hide ? [] : V.acc ? [P.inventory.find((i) => i.id === V.acc)].filter(Boolean) : ['acc1', 'acc2'].map((k) => P.equip[k] && P.inventory.find((i) => i.id === P.equip[k])).filter(Boolean); for (const a of shown) f.accLooks.push(accVisual(a)); for (const a of shown) { if (a && a.look) { f.cape = a.look.cape; f.capeColor = a.look.capeColor; } } for (const k of []) { const a = P.equip[k] && P.inventory.find((i) => i.id === P.equip[k]); if (a && a.look) { f.cape = a.look.cape; f.capeColor = a.look.capeColor; } } } f.capeColor = f.capeColor && f.cape !== P.cape ? f.capeColor : P.capeColor; f.vscale = { Small: 0.9, Normal: 1, Large: 1.1 }[P.size] || 1; f.outfit = P.outfit; f.gloves = P.gloves; f.marking = P.marking; f.name = P.name || 'You';
  },
  formFor(tier) { const U = this.profile.unlocks, P = this.profile;
    if (tier === 'ult' && (P.stolenUntil || 0) > Date.now()) return 'bankai'; // a Bankai stolen with the Quincy Medallion
    if (P.race === 'shinigami' && tier === 'ult' && (P.sealedUntil || 0) > Date.now()) return null;
    if (P.race === 'shinigami') { const pl = this.player; return tier === 'ult' ? (U.bankai ? (this.HELL_ARC && pl && (pl.form === 'bankai' || pl.form === 'truebankai') && U.truebankai ? 'truebankai' : 'bankai') : null) : U.shikai ? 'shikai' : null; }
    if (P.race === 'hollow' && !P.arrancar) return P.stage < 3 ? null : tier === 'ult' ? (U.hollowking ? 'hollowking' : null) : 'vasto'; // a masked Vasto Lorde releases its own power
    // Arrancar: first mode = Full Resurrección, second mode = Segunda Etapa (released from inside Resurrección)
    // Arrancar: J = Partial Resurrección → J again = Full Resurrección (timed) → Ctrl+K inside Full = Segunda Etapa
    if (P.race === 'hollow') { if (tier === 'ult') return U.segunda ? 'segunda' : null; if (!(U.full || U.partial)) return null; const pl = this.player; return pl && pl.form === 'segunda' ? 'segunda' : 'full'; } // J = Full Resurrección directly (Partial is passive)
    if (P.race === 'quincy') return tier === 'ult' ? (U.volt ? 'volt' : null) : U.schrift ? 'schrift' : null; return null; },
  bestForm() { const U = this.profile.unlocks, P = this.profile; if (P.race === 'shinigami') return this.HELL_ARC && U.truebankai ? 'truebankai' : U.bankai ? 'bankai' : U.shikai ? 'shikai' : null; if (P.race === 'hollow' && !P.arrancar) return P.stage >= 3 ? (U.hollowking ? 'hollowking' : 'vasto') : null; if (P.race === 'hollow') return P.arrancar ? (U.segunda ? 'segunda' : U.full || U.partial ? 'full' : null) : null; if (P.race === 'quincy') return U.volt ? 'volt' : U.schrift ? 'schrift' : null; return null; },
  // the name of your race's first / second mode (hints use these, never a Shinigami-only word)
  // ---- release / ultimate cinematics: letterbox, slow-mo, zoom, invincibility ----
  CINE_LINES: { bankai: ['BAN…', 'KAI!'], truebankai: ['TRUE', 'BANKAI!'], partial: ['Kudakero…', 'RESURRECCIÓN'], partial: ['Despierta…', 'PARTIAL RESURRECCIÓN'], full: ['Kudakero…', 'FULL RESURRECCIÓN'], segunda: ['Segunda', 'ETAPA'], schrift: ['The Letter is', 'GRANTED'], volt: ['Vollständig…', 'ASCEND'], vasto: ['The King of Beasts', 'AWAKENS'], hollowking: ['Kneel before the', 'HOLLOW KING'] },
  startCine(kind, title, color, dur, line) { const p = this.player; if (!p) return; if (!SETTINGS.cinematics) { p.iframes = Math.max(p.iframes, dur * 0.6); return; } this.cine = { kind, title, color, t0: performance.now(), dur: dur * 1000, line: line || ['', title] }; p.iframes = Math.max(p.iframes, dur + 0.6); p.state = 'cast'; p.stateT = Math.max(p.stateT || 0, dur * 0.45); p.atk = null; },
  cineScale() { const c = this.cine; if (!c) return 1; const k = (performance.now() - c.t0) / c.dur; if (k >= 1) { this.cine = null; return 1; } return k < 0.75 ? 0.25 : 0.25 + (k - 0.75) * 3; },
  baseUnlocked() { const P = this.profile, U = P.unlocks; return P.race === 'shinigami' ? !!U.shikai : P.race === 'quincy' ? !!U.schrift : P.race === 'hollow' ? (P.arrancar ? !!(U.full || U.partial) || !!U.partial : P.stage >= 3) : false; },
  ultUnlocked() { const P = this.profile, U = P.unlocks; return P.race === 'shinigami' ? !!U.bankai : P.race === 'quincy' ? !!U.volt : P.race === 'hollow' ? (P.arrancar ? !!U.segunda : !!U.hollowking) : false; },
  partialRestrict() { const P = this.profile, p = this.player; if (P.race !== 'hollow' || !P.arrancar || !p || (p.form && p.form !== 'partial') || !(P.unlocks.partial || P.unlocks.full)) return null; /* passive: works without a release */ const n = (P.stage >= 3 || P.vastocar) ? 2 : 1;
    if (!Array.isArray(P.partialMoves) || P.partialMoves.length !== n) { P.partialMoves = n === 2 ? pick([[0, 1], [1, 2], [0, 2]]) : [Math.floor(Math.random() * 3)]; Save.write(); } return P.partialMoves; },
  grantPartialMoves() { const P = this.profile; if (!P.partialMoves) P.partialMoves = pick([[0, 1], [1, 2], [0, 2]]); return P.partialMoves.map((i) => ['Z', 'X', 'C'][i]).join(' and '); },
  HELL_ARC: false, // True Bankai / True Segunda / True Vollständig arrive with the Hell Arc
  // sub-modes layered on your modes: Vizard (Shinigami), Letzt Stil (Quincy), Vastocar (Arrancar)
  subMode(f) { const P = this.profile; if (!f || !f.isPlayer || !f.subOn) return null; if (P.race === 'shinigami' && P.unlocks.vizard && f.form) return P.trueVizard ? 'tvizard' : 'vizard'; if (P.race === 'quincy' && P.unlocks.letzt && f.form) return P.trueLetzt ? 'tletzt' : 'letzt'; if (P.race === 'hollow' && P.arrancar && P.vastocar) return P.trueVasto ? 'tvasto' : 'vasto'; return null; },
  // visual flourish on every move used while a sub-mode is active
  subFx(f) { const sm = this.subMode(f); if (!sm) return; const W = this.W, tr = sm[0] === 't', base = tr ? sm.slice(1) : sm; const C = { vizard: ['#212121', '#d50000'], letzt: ['#e3f2fd', '#82b1ff'], vasto: ['#1a1a1a', '#ff1744'] }[base];
    FX.burst(W, f.x, f.y, C[0], 16, 260, 6, 0.5); FX.ring(W, f.x, f.y, C[1], 70, 0.4, 5); if (tr) { FX.ring(W, f.x, f.y, '#ffd54f', 95, 0.5, 3); FX.burst(W, f.x, f.y, '#ffd54f', 8, 200, 3, 0.4, 'spark'); }
    if (base === 'letzt') for (const s2 of [-1, 1]) for (let i = 0; i < 5; i++) W.particles.push({ x: f.x - Math.cos(f.aim) * 20 + Math.cos(f.aim + s2 * (1.2 + i * 0.2)) * (24 + i * 10), y: f.y - Math.sin(f.aim) * 20 + Math.sin(f.aim + s2 * (1.2 + i * 0.2)) * (24 + i * 10), vx: 0, vy: -20, life: 0.6, max: 0.6, size: 5, color: '#e3f2fd', type: 'circle' });
    if (base === 'vizard') FX.text(W, f.x, f.y - 60, 'Hollowfication', '#ff5252', 12); },
  // Ctrl+V: switch your sub-mode on/off (Vizard and Letzt Stil need an active mode; Vastocar works any time)
  hasPressure() { const n = this.profile.nodes, P = this.profile; return !!(n.rs_reiatsu || n.rh_reiatsu || n.rq_reiatsu || (P.race === 'hollow' && !P.arrancar && P.stage >= 3)); },
  togglePressure() { const p = this.player; if (!p) return; if (!this.hasPressure()) { FX.text(this.W, p.x, p.y - 44, 'Unlock Reiatsu Release in your Race tree', '#ffcc80', 13); return; }
    if (p.clashCd > this.W.time && !p.pressureOn) { FX.text(this.W, p.x, p.y - 44, 'Pressure sealed ' + Math.ceil(p.clashCd - this.W.time) + 's', '#ff8a80', 13); return; }
    p.pressureTier = ((p.pressureTier || 0) + 1) % 3; p.pressureOn = p.pressureTier > 0; const col = { shinigami: '#ffd54f', hollow: '#d500f9', quincy: '#82b1ff' }[this.profile.race] || '#fff';
    if (p.pressureTier === 1) { FX.ring(this.W, p.x, p.y, col, 260, 0.6, 8); FX.shake(5); SFX.play('transform'); this.toastMsg('Pressure RELEASED — weaker foes are slowed and crushed (Ctrl+X again: Overwhelming)', col); }
    else if (p.pressureTier === 2) { FX.ring(this.W, p.x, p.y, '#ffffff', 380, 0.7, 12); FX.ring(this.W, p.x, p.y, col, 300, 0.9, 8); FX.flash(this.W, p.x, p.y, col, 120, 0.4); FX.shake(10); SFX.play('transform'); this.toastMsg('Pressure OVERWHELMING — foes kneel, +10% damage, heavy Reiatsu drain', col); }
    else { p.pressureBuff = 1; this.toastMsg('Spiritual pressure suppressed', '#aaa'); } },
  showMoves() { return SETTINGS.moveBar; }, // sheathed: slots stay visible (items in 1-4)
  toggleSheathe() { const p = this.player; if (!p || p.styleName !== 'sword' || p.state === 'attack' || p.state === 'downed') return; p.sheathed = !p.sheathed; SFX.play(p.sheathed ? 'ui' : 'swing'); FX.text(this.W, p.x, p.y - 40, p.sheathed ? 'Sheathed' : 'Drawn', '#e0e0e0', 12); if (!p.sheathed) FX.ring(this.W, p.x, p.y, '#ffffff', 40, 0.25, 2); },
  styleArt() { if (this.combo) this.combo.act('art'); const P = this.profile, p = this.player, id = P.cstyle; if (!p || !id || !(P.cstyles || []).includes(id) || !STYLE_ARTS[id]) { if (p) FX.text(this.W, p.x, p.y - 40, 'Equip a fighting style to use a Style Art', '#ffcc80', 13); return; }
    const A = STYLE_ARTS[id]; if ((p.cds.styleArt || 0) > 0) { FX.text(this.W, p.x, p.y - 40, A[0] + ' ' + Math.ceil(p.cds.styleArt) + 's', '#aaa', 13); return; } if (p.reiatsu < 15 || p.state === 'downed' || p.state === 'cast' || p.stun > 0) return;
    p.reiatsu -= 15; p.cds.styleArt = 9; FX.text(this.W, p.x, p.y - 52, A[0].toUpperCase(), '#ff9100', 15); A[2](p, this.W); },
  // v10.1 ULTRA skills: a huge race finisher on U — unlocked at level 20, 90s cooldown, costs 60 Reiatsu
  itemBar() { const P = this.profile, it = P.items || {}; const own = CONSUMABLES.filter((c) => it[c[0]] > 0).map((c) => c[0]); return [...own, null, null, null, null].slice(0, 4); },
  ultraInfo() { const P = this.profile, u = ULTRAS.find((q) => q[0] === P.ultra); return u ? [u[1], u[2], u[3]] : ['No Ultra', '#777', 'pillar']; },
  dropUltra(f, chance) { const P = this.profile; P.ultras = P.ultras || []; const pool = ULTRAS.filter((u) => (u[4] === P.race || u[4] === 'any') && !P.ultras.includes(u[0]) && !(P.ultraItems || []).includes(u[0])); if (!pool.length || Math.random() > chance) return false; const u = pick(pool); P.ultraItems = P.ultraItems || []; if (P.ultraItems.includes(u[0])) return false; P.ultraItems.push(u[0]); // drops as an item — use it from the Inventory to learn it
    FX.pillar(this.W, f.x, f.y + f.r, u[2], 90, 1.8, 340); this.showBanner('ULTRA OBTAINED: ' + u[1].toUpperCase(), 'Use the Ultra Scroll in your Inventory to learn it' + ' · dropped by ' + f.name, u[2], 4); SFX.play('level'); Save.write(); return true; },
  // v12.7 real cutscene for ultimate moves: the world freezes, letterbox + a close-up of your character, speed lines, the move name, a slash, then play resumes
  // v13.2 dev OP move: Soul Annihilation — a cutscene, then a vast pillar storm that one-shots everything nearby (bosses take 40%)
  devOpMove() { const p = this.player, W = this.W; if (!p || !W || !this.profile.devAll) return; if ((p.cds.devop || 0) > 0) return; p.cds.devop = 3; this.ultCutscene('Soul Annihilation', '#7c4dff'); p.iframes = Math.max(p.iframes, 3);
    W.delayed(0.2, () => { FX.pillar(W, p.x, p.y + p.r, '#7c4dff', 160, 2.2, 520); FX.shake(22); for (let i = 0; i < 14; i++) W.delayed(i * 0.07, () => { const a = i / 14 * TAU, d = 160 + (i % 3) * 110, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; FX.pillar(W, x, y, i % 2 ? '#b388ff' : '#ffffff', 60, 1.2, 360); FX.shards(W, x, y, '#7c4dff', 60, 0.8, 9); });
      for (let k = 0; k < 4; k++) W.delayed(0.2 + k * 0.15, () => FX.ring(W, p.x, p.y, k % 2 ? '#ffffff' : '#7c4dff', 200 + k * 160, 0.7, 14));
      W.delayed(0.4, () => { for (const t of W.fighters) if (t !== p && t.alive && !t.dead && p.hostile(t) && dist(t.x, t.y, p.x, p.y) < 700) { const big = t.isBoss || t.fieldBoss; W.applyHit(p, t, { dmg: big ? t.maxHp * 0.4 : t.maxHp * 5, kb: 1400, ang: Math.atan2(t.y - p.y, t.x - p.x), heavy: true, unblockable: true }); if (!big && t.alive && t.state === 'downed') { t.hp = 0; W.kill ? W.kill(t, p) : (t.dead = true); } } SFX.play('explode', p.x, p.y); }); }); },
  devItemRain(kind, n) { const p = this.player, W = this.W; if (!p || !W) return; for (let i = 0; i < n; i++) W.delayed(i * 0.05, () => { const x = p.x + rand(-340, 340), y = p.y + rand(-260, 260); W.particles.push({ x, y: y - 260, x2: x, y2: y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 2, color: '#ffd54f', type: 'line' }); W.pickups.push(kind === 'kan' ? { x, y, type: 'kan', val: 100, t: 60 } : ['acc', 'token', 'frag', 'heal'].includes(kind) ? { x, y, type: kind, t: 60, boss: kind === 'acc' } : { x, y, type: 'item', item: kind, t: 60 }); FX.burst(W, x, y, '#ffd54f', 4, 120, 3, 0.3, 'spark'); }); this.toastMsg('It is raining ' + kind + '!', '#ffd54f'); },
  devTp(x, y) { const p = this.player, W = this.W; if (!p || !W) return; FX.ring(W, p.x, p.y, '#ff4081', 60, 0.4, 5); FX.burst(W, p.x, p.y, '#ff4081', 16, 260, 4, 0.4, 'spark'); p.body.x = p.body.px = clamp(x, 30, W.map.w - 30); p.body.y = p.body.py = clamp(y, 30, W.map.h - 30); p.body.vx = p.body.vy = 0; this.cam.x = p.x; this.cam.y = p.y; FX.ring(W, p.x, p.y, '#ff4081', 80, 0.5, 6); FX.shards(W, p.x, p.y + p.r, '#ff4081', 40, 0.5, 8); SFX.play('dash'); },
  devToggleFly() { const p = this.player; if (!p) return; p.devFly = !p.devFly; p.iframes = p.devFly ? 1e9 : 0.5; this.toastMsg(p.devFly ? 'FLIGHT ON — fly through walls (F8 to land)' : 'Flight off', '#ff4081'); SFX.play(p.devFly ? 'transform' : 'ui'); },
  ultCutscene(name, col) { const p = this.player; if (!p || this._cut) return; const P = this.profile; this._cut = { t0: performance.now(), dur: 1500, name, col, look: { gender: P.gender, eyeStyle: P.eyeStyle, browStyle: P.browStyle, mouthStyle: P.mouthStyle, color: P.race === 'hollow' && !P.arrancar ? '#3b3b4a' : P.skin, hat: P.hat, outfit: P.outfit, gloves: P.gloves, race: P.race, hair: P.hair, hairColor: P.hairColor, cape: p.cape, capeColor: p.capeColor, htype: P.htype, arrancar: P.arrancar, division: P.division, isNpc: true } }; p.iframes = Math.max(p.iframes, 2); SFX.play('transform'); },
  drawCutscene() { const c = this._cut; if (!c) return false; const k = (performance.now() - c.t0) / c.dur; if (k >= 1) { this._cut = null; return false; } const g = ctx, t = performance.now() / 1000, bar = Math.min(1, k * 6) * CH * 0.16;
    g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = 'rgba(0,0,0,' + Math.min(0.75, k * 4) + ')'; g.fillRect(0, 0, CW, CH);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46; i++) { const y = (i * 53 + t * 900) % CH, x0 = ((i * 97) % CW); g.globalAlpha = 0.25; g.fillStyle = i % 3 ? c.col : '#ffffff'; g.fillRect((x0 - t * 2400 % CW + CW) % CW, y, 160 + (i % 5) * 60, 2); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const sl = Math.min(1, k * 3); g.fillStyle = c.col; g.beginPath(); g.moveTo(0, CH * 0.62); g.lineTo(CW * sl, CH * 0.38 - 6); g.lineTo(CW * sl, CH * 0.38 + 6); g.lineTo(0, CH * 0.62 + 10); g.fill();
    const cx = CW * (0.3 + (1 - Math.min(1, k * 4)) * -0.2), cy = CH * 0.52, s = Math.min(CW, CH) * 0.18; const gr = g.createRadialGradient(cx, cy, s * 0.2, cx, cy, s * 2.2); gr.addColorStop(0, c.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.55; g.fillStyle = gr; g.fillRect(cx - s * 2.4, cy - s * 2.4, s * 4.8, s * 4.8); g.globalAlpha = 1;
    drawAvatar(g, c.look, cx, cy, s * 0.55, 0, t);
    g.fillStyle = '#000'; g.fillRect(0, 0, CW, bar); g.fillRect(0, CH - bar, CW, bar);
    const tx = CW * 0.62 + (1 - Math.min(1, k * 5)) * 200; g.globalAlpha = Math.min(1, k * 5) * (k > 0.85 ? (1 - k) / 0.15 : 1); g.font = '900 ' + Math.round(Math.min(64, CW / 16)) + 'px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(c.name.toUpperCase(), tx, CH * 0.5); g.fillStyle = '#fff'; g.fillText(c.name.toUpperCase(), tx, CH * 0.5); g.font = '700 16px Trebuchet MS'; g.fillStyle = c.col; g.fillText('— ULTIMATE —', tx, CH * 0.5 + 46);
    if (k > 0.82) { g.globalAlpha = (k - 0.82) / 0.18; g.fillStyle = '#fff'; g.fillRect(0, 0, CW, CH); } g.restore(); return true; },
  ultra() { const p = this.player, W = this.W, P = this.profile; if (!p || !W || p.state === 'downed' || p.dead) return; const [nm, col] = this.ultraInfo();
    if (!P.ultra) { FX.text(W, p.x, p.y - 44, 'No Ultra — a very rare boss drop', '#ffcc80', 13); return; } if ((p.ultraMeter || 0) < 100) { FX.text(W, p.x, p.y - 44, 'Ultra charge ' + Math.floor(p.ultraMeter || 0) + '% — fight to charge it', '#ffcc80', 13); return; } p.ultraMeter = 0; if (typeof startReleaseScene === 'function') { const sc = { owner: p, x: p.x, y: p.y }; startReleaseScene(W, p, p.element, this.ultraInfo()[1], this.ultraInfo()[0]); const S2 = W.scenes[W.scenes.length - 1]; if (S2) S2.dur = 1.6; } this.ultCutscene(this.ultraInfo()[0], this.ultraInfo()[1]); const shape = this.ultraInfo()[2]; if ((p.cds.ultra || 0) > 0) { FX.text(W, p.x, p.y - 44, 'Ultra ready in ' + Math.ceil(p.cds.ultra) + 's', '#aaa', 13); return; } if (p.reiatsu < 60) { FX.text(W, p.x, p.y - 44, 'Need 60 Reiatsu', '#64b5f6', 13); return; }
    p.reiatsu -= 60; p.cds.ultra = 90; p.iframes = Math.max(p.iframes, 1.2); p.cast(1.0); this.startCine('move', nm, col, 1.4, ['ULTRA', nm.toUpperCase()]); SFX.play('transform'); FX.shake(10);
    const tx = G.mouseWorld ? G.mouseWorld.x : p.x + Math.cos(p.aim) * 220, ty = G.mouseWorld ? G.mouseWorld.y : p.y + Math.sin(p.aim) * 220, dmg = (45 + (P.level || 1) * 1.5) * p.dmgMul;
    const hitAt = (x, y, R0, d) => { const R = R0 * 1.5; for (const f of W.fighters) if (f !== p && f.alive && !f.dead && p.hostile(f) && dist(f.x, f.y, x, y) < R + f.r) W.applyHit(p, f, { dmg: d, kb: 700, ang: Math.atan2(f.y - y, f.x - x), heavy: true, unblockable: true, posture: 60 }); };
    if (shape === 'rain') { for (let i = 0; i < 9; i++) W.delayed(0.15 + i * 0.12, () => { const x = tx + rand(-140, 140), y = ty + rand(-140, 140); UPIL(W, x, y, col, 34, 0.7, 220); URNG(W, x, y, '#ffffff', 50, 0.3, 4); hitAt(x, y, 60, dmg * 0.35); SFX.play('arrow', x, y); }); }
    else if (shape === 'shot') { const a = Math.atan2(ty - p.y, tx - p.x), D = Math.min(700, Math.max(160, dist(p.x, p.y, tx, ty))); W.delayed(0.35, () => { FX.shake(8); SFX.play('cero', p.x, p.y); const T = D / 1600; W.particles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 1600, vy: Math.sin(a) * 1600, life: T, max: T, size: 26, color: col, type: 'circle' }); for (let i = 1; i < 8; i++) W.particles.push({ x: p.x + Math.cos(a) * D * i / 8, y: p.y + Math.sin(a) * D * i / 8, vx: 0, vy: 0, life: 0.25 + i * 0.03, max: 0.4, size: 18 - i, color: '#ffffff', type: 'ghost' });
        const ex = p.x + Math.cos(a) * D, ey = p.y + Math.sin(a) * D; for (const f of W.fighters) if (f !== p && f.alive && !f.dead && p.hostile(f)) { const px2 = f.x - p.x, py2 = f.y - p.y, along = px2 * Math.cos(a) + py2 * Math.sin(a), off = Math.abs(-px2 * Math.sin(a) + py2 * Math.cos(a)); if (along > 0 && along < D && off < 40 + f.r) W.applyHit(p, f, { dmg: dmg * 0.4, kb: 300, ang: a }); }
        W.delayed(T, () => { UPIL(W, ex, ey, col, 170, 1.4, 320); URNG(W, ex, ey, '#ffffff', 240, 0.5, 14); URNG(W, ex, ey, col, 280, 0.8, 8); FX.burst(W, ex, ey, col, 50, 520, 8, 0.9); FX.shake(16); SFX.play('explode', ex, ey); hitAt(ex, ey, 220, dmg * 1.5); }); }); }
    else if (shape === 'nova') { W.delayed(0.3, () => { for (let i = 0; i < 4; i++) W.delayed(i * 0.18, () => { URNG(W, p.x, p.y, col, 120 + i * 90, 0.5, 10); hitAt(p.x, p.y, 120 + i * 90, dmg * 0.3); }); UPIL(W, p.x, p.y + p.r, col, 140, 1.6, 360); FX.shake(14); }); }
    else if (shape === 'line') { const a = Math.atan2(ty - p.y, tx - p.x); for (let i = 1; i <= 7; i++) W.delayed(0.2 + i * 0.07, () => { const x = p.x + Math.cos(a) * i * 85, y = p.y + Math.sin(a) * i * 85; UPIL(W, x, y, col, 50, 0.8, 240); hitAt(x, y, 70, dmg * 0.3); }); FX.shake(10); }
    else { const n = shape === 'big' ? 1 : 3; for (let i = 0; i < n; i++) W.delayed(0.35 + i * 0.25, () => { const k = (i - (n - 1) / 2) * 110, a = p.aim + Math.PI / 2, x = tx + Math.cos(a) * k, y = ty + Math.sin(a) * k, R = shape === 'big' ? 170 : 95; UPIL(W, x, y, col, R, 1.6, 340); URNG(W, x, y, col, R * 1.6, 0.6, 10); FX.shake(12); hitAt(x, y, R, dmg * (shape === 'big' ? 1.6 : 0.7)); SFX.play('cero', x, y); }); }
    FX.pillar(W, p.x, p.y + p.r, col, p.r * 2, 1.0, 200); this.questEvent && this.questEvent('ultra'); },
  toggleSub() { const P = this.profile, p = this.player; if (!p) return; if (P.race === 'hollow' && P.trueVasto) { FX.text(this.W, p.x, p.y - 50, 'True Vastocar is always active', '#ff8a80', 13); return; } if (p.subOn) { p.subOn = false; p.buffs.vizard = 0; FX.text(this.W, p.x, p.y - 50, 'Sub-mode sealed', '#aaa', 14); this.applyStats(p); return; }
    const has = P.race === 'shinigami' ? P.unlocks.vizard : P.race === 'quincy' ? P.unlocks.letzt : P.race === 'hollow' && P.arrancar ? P.vastocar : false;
    const nm = P.race === 'shinigami' ? (P.trueVizard ? 'True Vizard' : 'Vizard') : P.race === 'quincy' ? (P.trueLetzt ? 'True Letzt Stil' : 'Letzt Stil') : (P.trueVasto ? 'True Vastocar' : 'Vastocar');
    if (!has) { FX.text(this.W, p.x, p.y - 44, 'No sub-mode yet — fuse a Hogyoku at Aizen', '#ffcc80', 13); return; }
    if (P.race === 'shinigami' && !p.form) { FX.text(this.W, p.x, p.y - 44, 'Release ' + this.modeName('base') + ' first, then Ctrl+V', '#ffcc80', 13); return; }
    if ((p.subMeter || 0) < 100) { FX.text(this.W, p.x, p.y - 44, nm + ' gauge ' + Math.floor(p.subMeter || 0) + '% — fight to charge it', '#ffcc80', 13); return; }
    p.subOn = true; if (P.race === 'shinigami') { p.buffs.vizard = 'on'; FX.shards(this.W, p.x, p.y + p.r, '#d50000', 70, 0.8, 12); for (const t of this.W.fighters) if (t !== p && p.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, p.x, p.y) < 150) { this.W.applyHit(p, t, { dmg: 12 * p.dmgMul, kb: 800, ang: Math.atan2(t.y - p.y, t.x - p.x) }); } } this.applyStats(p); p.iframes = Math.max(p.iframes, 1);
    const col = P.race === 'shinigami' ? '#d50000' : P.race === 'quincy' ? '#e3f2fd' : '#ff1744'; this.startCine('move', nm, col, 1.2, ['', nm.toUpperCase()]); FX.ring(this.W, p.x, p.y, col, 160, 0.6, 10); FX.burst(this.W, p.x, p.y, col, 40, 380, 6, 0.8); SFX.play('transform'); this.subFx(p); },
  afkRate() { const L = this.profile.level || 1, gi = this.gradeIdx(); return { xp: Math.round(30 + L * 6 + gi * 20), kan: Math.round(10 + L * 1.5 + gi * 5) }; },
  claimOffline() { const P = this.profile; if (!P.afkSince) return; const mins = Math.min(480, Math.floor((Date.now() - P.afkSince) / 60000)); P.afkSince = null; if (mins < 1) return; const r = this.afkRate(), xp = Math.round(r.xp * mins * 0.6), kan = Math.round(r.kan * mins * 0.6); this.addXp(xp); this.addKan(kan); Save.write();
    setTimeout(() => UI.message('Welcome back!', '<p>While you were away your fighter trained in the <b style="color:#b388ff">AFK World</b> for <b>' + (mins >= 60 ? Math.floor(mins / 60) + 'h ' : '') + (mins % 60) + 'm</b>.</p><p style="font-size:18px"><b style="color:#b388ff">+' + xp + ' XP</b> · <b style="color:#ffd54f">+' + kan + ' Kan</b></p><p class="small">Offline rewards run at 60% of the live rate, up to 8 hours.</p>'), 600); },
  summonDragon() { const W = this.W, p = this.player, P = this.profile; if (!W || !p || !this.mode.freeRoam || !['soulsociety', 'hueco', 'wandenreich', 'karakura'].includes(W.mapId)) { this.toastMsg('The ritual only works out in an open world', '#ff8a80'); return false; }
    if (W.boss2 && !W.boss2.dead) { this.toastMsg('The Ice Dragon is already here!', '#80d8ff'); return false; } if ((P.ritualStones || 0) <= 0) return false;
    const a = p.aim + Math.PI, sp = W.freeSpot(p.x + Math.cos(a) * 450, p.y + Math.sin(a) * 450, 0, 900, 70) || [p.x + 450, p.y]; P.ritualStones--; Save.write();
    FX.ring(W, sp[0], sp[1], '#80d8ff', 260, 1.2, 10); FX.burst(W, sp[0], sp[1], '#e1f5fe', 60, 420, 6, 1.2); FX.shake(14); SFX.play('transform'); this.startCine('release', 'Ice Dragon', '#80d8ff', 1.8, ['The Ritual Stone shatters…', 'THE ICE DRAGON AWAKENS']);
    W.delayed(1.0, () => { W.spawnDragon(sp); this.showBanner('THE ICE DRAGON', 'Summoned by your Ritual Stone', '#80d8ff', 3.5); }); return true; },
  fuseHog(kind) { const P = this.profile; if (kind === 'full') { if ((P.hogyoku || 0) < 7 || P.kan < 1500) return 'Need 7 Hogyoku Fragments and 1500 Kan'; P.hogyoku -= 7; P.kan -= 1500; P.fullHog = (P.fullHog || 0) + 1; } else { if ((P.fullHog || 0) < 3 || P.kan < 6000) return 'Need 3 Full Hogyoku and 6000 Kan'; P.fullHog -= 3; P.kan -= 6000; P.trueHog = (P.trueHog || 0) + 1; } Save.write(); return null; },
  modeName(tier) { const P = this.profile; if (P.race === 'quincy') return tier === 'ult' ? 'Vollständig' : 'Schrift'; if (P.race === 'hollow') return P.arrancar || P.stage < 3 ? (tier === 'ult' ? 'Segunda Etapa' : this.player && this.player.form === 'partial' ? 'Full Resurrección' : 'Partial Resurrección') : (tier === 'ult' ? 'Hollow King' : 'Vasto Lorde Release'); return tier === 'ult' ? 'Bankai' : 'Shikai'; },
  formLockReason(tier) { const P = this.profile; if (tier === 'ult' && (P.sealedUntil || 0) > Date.now()) return 'Your Bankai was stolen — back in ' + Math.ceil((P.sealedUntil - Date.now()) / 1000) + 's'; if (tier === 'ult' && P.race !== 'lost' && !(P.race === 'hollow' && !P.arrancar)) return G.modeName('ult') + ' locked — Elite ultimate quest (L)'; if (P.race === 'lost') return 'Choose a race first'; if (P.race === 'hollow' && !P.arrancar) return 'Evolve into a Vasto Lorde — or rip your mask';  return 'Unlock via the Grade 2 Awakening quest (L)'; },
  // ---------- progression ----------
  addXp(n) {
    if (this.player && this.player.buffs && this.player.buffs.fortune > 0) n = Math.round(n * 1.5);
    if ((this.profile.level || 1) < 10) n = Math.round(n * (this.profile.level < 5 ? 2 : 1.5)); // starter XP boost
    const P = this.profile, g0 = this.gradeIdx(), s0 = this.gradeStep(); P.xp += n; P.lvlXp += n; FX.text(this.W, this.player.x, this.player.y - 60, '+' + n + ' XP', '#b388ff', 16);
    if (P.level >= 100) { P.level = 100; P.lvlXp = 0; } // maximum level
    while (P.level < 100 && P.lvlXp >= CONFIG.progression.xpToLevel(P.level)) { P.lvlXp -= CONFIG.progression.xpToLevel(P.level); P.level++; P.sp += CONFIG.progression.spPerLevel; SFX.play('level'); this.toastMsg('Level ' + P.level + '! +1 Skill Point (press M)', '#ffd54f'); FX.ring(this.W, this.player.x, this.player.y, '#ffd54f', 90, 0.6, 6); }
    const g1 = this.gradeIdx(); if (g1 === g0 && this.gradeStep() > s0) { P.sp += 1; this.showBanner('PROMOTED: ' + this.gradeName(), '+1 Skill Point', '#ffe082', 3); SFX.play('level'); }
    if (g1 > g0) { P.sp += CONFIG.progression.spPerGrade; this.showBanner('RANK UP: ' + this.gradeName(), '+2 Skill Points' + (g1 === 2 && P.race === 'shinigami' ? ' — Shikai awakening unlocked (L)' : g1 === 3 ? ' — Awakening quest unlocked (L)' : g1 === 4 ? ' — Ultimate quest unlocked (L)' : ''), '#ffd54f', 3.5); SFX.play('transform'); this.questEvent('grade'); }
    this.applyStats(this.player); Save.write();
  },
  addKan(n) { if (this.player && this.player.buffs && this.player.buffs.fortune > 0) n = Math.round(n * 1.5); this.profile.kan += clanInfo(this.profile).perk === 'kan' ? Math.round(n * 1.25) : n; },
  collect(k) {
    const P = this.profile; SFX.play('collect');
    if (k.type === 'kan') { P.kan += k.val; FX.text(this.W, k.x, k.y - 10, '+' + k.val + ' Kan', '#ffd54f', 14); }
    else if (k.type === 'heal') { this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.maxHp * 0.25); FX.text(this.W, k.x, k.y - 10, '+HP', '#69f0ae', 15); }
    else if (k.type === 'token') { P.tokens++; this.toastMsg('Reroll Token found!', '#c27bff'); }
    else if (k.type === 'frag') { P.hogyoku++; this.toastMsg('Hogyoku Fragment!', '#ff80ab'); }
    else if (k.type === 'acc') { const a = makeAccessory(k.boss ? 'Legendary' : rollRarity(), k.boss); P.inventory.push(a); this.toastMsg('Accessory: ' + a.name + ' (' + a.rarity + ') — press I', RCOL[a.rarity]); }
    else if (k.type === 'item') { P.items = P.items || {}; P.items[k.item] = (P.items[k.item] || 0) + 1; const c = CONSUMABLES.find((q) => q[0] === k.item); FX.text(this.W, k.x, k.y - 10, '+' + (c ? c[1] : k.item), '#b9f6ca', 13); }
    else if (k.type === 'mission') { this.questEvent('collect'); FX.text(this.W, k.x, k.y - 10, 'Collected', '#80deea', 14); }
    Save.write();
  },
  onDowned(f, by) {
    if (f === this.player) { this.toastMsg('You are DOWNED — enemies can grip you! Survive ' + CONFIG.combat.downedTime + 's', '#ff5252'); }
    if (this.mode.onDowned) this.mode.onDowned(f, by);
  },
  onKill(f, by) {
    if (f._zombieBy && !f._zombieBy.dead && this.W && !f.isBoss) { const z = this.W.addFighter({ kind: 'hollow', x: f.x, y: f.y, team: f._zombieBy.team, lvl: f.lvl || 3, name: 'Zombie', color: '#8bc34a', hp: 90 }); z.ally = true; z.lifeT = 20; FX.burst(this.W, f.x, f.y, '#8bc34a', 20, 240, 5, 0.6); FX.text(this.W, f.x, f.y - 40, 'RISE', '#8bc34a', 14); } // Zombie Schrift
    if (by === this.player && this.profile.human && f !== this.player && !f.dummy) { const P0 = this.profile; P0.humanKills = (P0.humanKills || 0) + 1; this.toastMsg('Killed as a human (' + P0.humanKills + ') — something stirs in your soul…', '#ffd54f'); Save.write(); } // groundwork for Fullbringers (coming later)
    const P = this.profile;
    if (f.race === 'hollow' && !f.isPlayer && !f.isRemote && by && by.race === 'hollow' && !by.arrancar && this.W) this.W.addCorpse(f, by);
    if (f === this.player) { if (this.mode.onPlayerKilled) this.mode.onPlayerKilled(by); else this.playerDied(by); return; }
    if (by === this.player && by.clanPerk === 'glutton') { by.hp = Math.min(by.maxHp, by.hp + by.maxHp * 0.12); FX.text(this.W, by.x, by.y - 50, '+HP', '#69f0ae', 14); }
    if (by === this.player && by.clanPerk === 'mender' && f.state !== undefined) { by.hp = Math.min(by.maxHp, by.hp + by.maxHp * 0.15); }
    if (by === this.player && f.champion) { this.addKan(60 + f.lvl * 10); if (Math.random() < 0.35) { const a = makeAccessory(Math.random() < 0.3 ? 'Legendary' : 'Epic'); this.profile.inventory.push(a); this.toastMsg('Champion loot: ' + a.name, '#ffd54f'); } }
    if (by === this.player && f.isRemote) { const P = this.profile; P.pvpStreak = (P.pvpStreak || 0) + 1; P.pvpKills = (P.pvpKills || 0) + 1; this.addXp(120); this.addKan(60); const bounty = (Net.roster.get(f.netId) || {}).ks >= 3; if (bounty) { this.addKan(150); this.toastMsg('BOUNTY CLAIMED +150 Kan', '#ffd54f'); } Net.send({ t: 'kf', killer: P.name, victim: f.name, streak: P.pvpStreak }); this.toastMsg('You gripped ' + f.name + (P.pvpStreak >= 3 ? ' — ' + P.pvpStreak + ' streak! Bounty on you!' : ''), '#ff8a80'); }
    if (by === this.player) {
      this.addXp(Math.round(f.xpValue)); if (!f.isRemote) Net.shareXp(Math.round(f.xpValue)); this.addKan(Math.round(4 + f.lvl * 3));
      this.questEvent('kill', f);
      if (P.race === 'hollow' && !P.arrancar && f.race !== 'hollow') this.consume(f); // souls are devoured on the spot; fallen Hollows must be eaten (E)
      if (f.isBoss) { P.bossKills++; if (f.fieldBoss) { this.addKan(300); this.addXp(450); this.toastMsg(f.name + ' defeated: +300 Kan · +450 XP', '#ffd54f'); } else this.bossRewards(f); this.questEvent('boss'); P.bossFirst = P.bossFirst || {}; const first = !P.bossFirst[f.name]; P.bossFirst[f.name] = true; this.dropUltra(f, f.fieldBoss ? 0.01 : 0.02); } // v10.6: Ultras are truly rare — 2% from world bosses, 1% from field bosses
      else if (f.miniBoss) { this.dropUltra(f, 0.002); this.addKan(120); this.addXp(150); if (this.W) this.W.miniDead(f); }
      if (f.elite || f.lvl >= 7) this.questEvent('eliteGrip');
      if (P.race === 'quincy') P.cyberKills++;
    }
    if (this.mode.onKill) this.mode.onKill(f, by);
  },
  // E on a Hollow corpse: a short devour channel
  devour(c) { const p = this.player, W = this.W; if (!p || p.state === 'cast' || this.profile.race !== 'hollow' || this.profile.arrancar) return; p.state = 'cast'; p.stateT = 1.1; FX.text(W, p.x, p.y - 44, 'Devouring…', '#b388ff', 14);
    W.delayed(1.0, () => { const i = W.corpses.indexOf(c); if (i < 0 || p.dead || p.state === 'downed' || dist(p.x, p.y, c.x, c.y) > 120) return; W.corpses.splice(i, 1); FX.burst(W, c.x, c.y, '#7f0000', 24, 260, 6, 0.7); SFX.play('grip', c.x, c.y); FX.shake(4); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15); this.consume(c); }); },
  nearPlus() { const p = this.player, W = this.W; if (!p || !W || !W.pluses || !W.pluses.length) return null; let best = null, bd = 70; for (const s of W.pluses) { const d = dist(p.x, p.y, s.x, s.y); if (d < bd) { bd = d; best = s; } } return best; },
  plusAction() { const P = this.profile, r = P.race; return r === 'shinigami' ? 'Konsō (send on)' : r === 'quincy' ? 'Destroy the soul' : r === 'hollow' ? (P.arrancar ? 'Devour' : 'Devour') : null; },
  usePlus(s) { const W = this.W, p = this.player, P = this.profile, r = P.race; if (!this.plusAction()) return; const i = W.pluses.indexOf(s); if (i < 0) return; W.pluses.splice(i, 1); const gi = this.gradeIdx();
    if (r === 'shinigami') { for (let k = 0; k < 8; k++) W.particles.push({ x: s.x, y: s.y, vx: rand(-40, 40), vy: -rand(60, 140), life: 1.4, max: 1.4, size: 5, color: '#ce93d8', type: 'circle' }); FX.ring(W, s.x, s.y, '#e1bee7', 50, 0.6, 3); FX.text(W, s.x, s.y - 36, 'KONSŌ — rest in peace', '#e1bee7', 13); P.konso = (P.konso || 0) + 1; this.addXp(40 + gi * 15); this.addKan(25); SFX.play('collect'); }
    else if (r === 'quincy') { FX.burst(W, s.x, s.y, '#82b1ff', 20, 300, 4, 0.5, 'spark'); W.particles.push({ x: p.x, y: p.y, x2: s.x, y2: s.y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 3, color: '#82b1ff', type: 'line' }); FX.text(W, s.x, s.y - 36, 'Soul destroyed', '#82b1ff', 13); this.addXp(50 + gi * 15); p.reiatsu = Math.min(p.maxReiatsu, p.reiatsu + 15); SFX.play('arrow'); }
    else { FX.burst(W, s.x, s.y, '#7f0000', 18, 220, 5, 0.6); FX.text(W, s.x, s.y - 36, 'Devoured', '#b388ff', 13); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.1); this.addXp(45 + gi * 15); SFX.play('grip'); }
    this.questEvent('plus'); this.stats.pluses = (this.stats.pluses || 0) + 1; Save.write(); },
  nearCorpse() { const p = this.player, W = this.W; if (!p || !W || !W.corpses || this.profile.race !== 'hollow' || this.profile.arrancar) return null; let best = null, bd = 80; for (const c of W.corpses) { const d = dist(p.x, p.y, c.x, c.y); if (d < bd) { bd = d; best = c; } } return best; },
  spawnRedEye() { const W = this.W, p = this.player; if (!W || W.fighters.some((f) => f.redeye && !f.dead)) return; const a = Math.random() * TAU; let x = p.x + Math.cos(a) * 650, y = p.y + Math.sin(a) * 650; const [rx, ry, rr2] = W.map.ring; if (dist(x, y, rx, ry) > rr2 * 0.85) { x = rx + (x - rx) * 0.5; y = ry + (y - ry) * 0.5; }
    const f = W.addFighter({ kind: 'hollow', x, y, team: 'wild', lvl: 4 + this.gradeIdx(), name: 'Red-Eyed Hollow', hp: 160 + this.gradeIdx() * 40 }); f.redeye = true; f.marker = true; f.pack = -1; f.home = { x, y }; f.leash = 600;
    this.showBanner('A RED-EYED HOLLOW STIRS', 'Devour the glowing red-eyed Hollow to become a Menos (marked on your map)', '#ff1744', 4); SFX.play('fail'); },
  consume(f) {
    const P = this.profile;
    if (P.stage === 0 && CONFIG.hollowStages[1] && P.consumed + 1 >= CONFIG.hollowStages[1].need && !f.redeye) { P.consumed = Math.max(P.consumed, CONFIG.hollowStages[1].need - 1); FX.text(this.W, this.player.x, this.player.y - 74, 'Hunger unsated — find the red-eyed Hollow', '#ff5252', 15); this.spawnRedEye(); Save.write(); return; }
    if (!CONFIG.hollowStages[P.stage + 1]) { P.feast = (P.feast || 0) + (f.isBoss ? 3 : 1); if (P.feast % 6 === 0 || f.isBoss) { P.sp++; this.toastMsg('FEAST — the Vasto Lorde grows stronger: +1 Skill Point', '#d500f9'); SFX.play('level'); } }
    P.consumed += f.isBoss ? 5 : f.kind === 'menos' || f.kind === 'adjuchas' ? 2 : 1; FX.text(this.W, this.player.x, this.player.y - 74, 'Consumed (' + P.consumed + ')', '#b388ff', 16);
    const next = CONFIG.hollowStages[P.stage + 1]; if (next && P.consumed >= next.need) { P.stage++; if (P.stage >= 3 && !P.arrancar) this.toastMsg('Vasto Lorde Release grants two moves: ' + this.grantPartialMoves(), '#eceff1'); this.applyStats(this.player); this.player.hp = this.player.maxHp; SFX.play('transform'); FX.ring(this.W, this.player.x, this.player.y, '#b388ff', 160, 0.8, 10); this.showBanner('EVOLVED: ' + next.name.toUpperCase(), P.stage >= 1 ? 'You can now rip your mask: Ctrl+K or hold K' : 'Keep consuming Hollows', '#b388ff', 3.5); if (P.stage === 1 && !P.menosChoice) { P.menosChoice = true; setTimeout(() => UI.menosChoice(), 1600); } if (P.stage === 1 && !P.nodes.rh_cero) this.toastMsg('Cero node now available in the Race tree', '#ff8a80'); }
  },
  ripMask() {
    const P = this.profile; if (P.race !== 'hollow' || P.arrancar) return; if (P.stage < 1) { FX.text(this.W, this.player.x, this.player.y - 40, 'Must be a Menos+ to rip your mask', '#ff8a80', 14); return; }
    P.arrancar = true; this.applyStats(this.player); SFX.play('transform'); FX.shake(14); FX.burst(this.W, this.player.x, this.player.y, '#ffffff', 50, 420, 7, 1);
    this.showBanner(P.stage >= 3 ? 'VASTOCAR' : P.stage === 1 ? 'MENOSCAR' : 'ARRANCAR', 'The mask breaks — you wield a Zanpakuto. Resurrección can now be unlocked.', '#ffffff', 4); Save.write();
  },
  // world positions players should head to for active missions / main quests
  // ---- RAID EVENTS (every 7:00 in the open world): assault an enemy outpost OR defend your base ----
  raidFoe(W, lvl) { const id = W.mapId, P = this.profile; if (id === 'hueco' || (id === 'karakura' && Math.random() < 0.6) || (P.race !== 'hollow' && Math.random() < 0.35)) { const k = pick(['hollow', 'fishbone', 'h_' + pick(Object.keys(HOLLOW_TYPES)), lvl > 5 ? 'adjuchas' : 'hollow']); return { kind: k, team: 'raiders', lvl, rogue: true }; }
    const o = this.makeRival(id, lvl); return { ...o, team: 'raiders', lvl, rogue: true, provoked: true, name: (P.race === o.race ? 'Rogue ' : 'Invading ') + (o.name || 'Rival') }; },
  startRaidEvent() { const W = this.W, p = this.player; if (!W || !p) return; const gi = this.gradeIdx(), lvl = Math.round(Math.max(3, (this.profile.level || 1) * 0.6) + gi), type = Math.random() < 0.5 ? 'assault' : 'defend';
    const ev = { type, t: CONFIG.raid.eventTime, lvl, foes: [], wave: 0, lives: 3 }; W.raidEv = ev; SFX.play('fail'); FX.shake(6);
    if (type === 'assault') { const a = Math.random() * TAU; const s = W.freeSpot(p.x + Math.cos(a) * 1900, p.y + Math.sin(a) * 1900, 0, 1500, 160) || [p.x + 900, p.y]; ev.x = s[0]; ev.y = s[1];
      ev.core = W.phys.addStatic({ cx: s[0], cy: s[1], hw: 26, hh: 26, ang: 0, style: 'throne', kind: 'pillar', hp: 700 + gi * 200, maxHp: 700 + gi * 200, label: 'War Banner', raidCore: true });
      for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; if (i % 5 === 0) continue; W.phys.addStatic({ cx: s[0] + Math.cos(an) * 210, cy: s[1] + Math.sin(an) * 210, hw: 40, hh: 10, ang: an + Math.PI / 2, style: 'fence', kind: 'wall', hp: 60, maxHp: 60, raidWall: true }); }
      for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, f = W.addFighter({ ...this.raidFoe(W, lvl), x: s[0] + Math.cos(an) * 120, y: s[1] + Math.sin(an) * 120, leash: 600 }); f.home = { x: s[0], y: s[1] }; f.raider = true; ev.foes.push(f); }
      this.showBanner('RAID: ASSAULT THE OUTPOST', 'An enemy outpost has appeared — destroy its War Banner within 4:00', '#ff5252', 4); }
    else { const sp = W.map.townSpawn || W.map.spawn; const s = W.freeSpot(sp[0], sp[1], 120, 900, 60) || sp; ev.x = s[0]; ev.y = s[1];
      ev.core = W.phys.addStatic({ circle: true, cx: s[0], cy: s[1], r: 30, style: 'crystal', kind: 'crystal', hp: 0, maxHp: 0, raidCore: true, link: { x: s[0], y: s[1] } }); ev.coreHp = ev.coreMax = 1500 + gi * 300; W.crystals.push(ev.core.link);
      this.showBanner('RAID: DEFEND YOUR BASE', 'Raiders are coming for the Base Crystal — survive 3 waves', '#ffb300', 4); ev.next = 3; }
    this.toastMsg('Raid event started! Objective marked on your map', '#ff8a80'); },
  updateRaidEvent(dt) { const W = this.W, ev = W.raidEv, p = this.player; if (!ev) return; ev.t -= dt; ev.foes = ev.foes.filter((f) => !f.dead);
    if (ev.type === 'assault') { if (ev.core.dead) return this.endRaidEvent(true, 'The War Banner falls!'); if (ev.t <= 0) return this.endRaidEvent(false, 'The raiders held their outpost.'); }
    else { ev.next -= dt; if (ev.wave < 3 && ev.next <= 0 && (ev.wave === 0 || ev.foes.length <= 2)) { ev.wave++; ev.next = 12; const n = 4 + ev.wave * 2, a0 = Math.random() * TAU; this.showBanner('WAVE ' + ev.wave + ' / 3', n + ' raiders incoming!', '#ffb300', 2); SFX.play('fail');
        for (let i = 0; i < n; i++) { const an = a0 + (i / n - 0.5) * 1.2, x = ev.x + Math.cos(an) * 1300, y = ev.y + Math.sin(an) * 1300; if (W.phys.pointBlocked(x, y, 22)) continue; const f = W.addFighter({ ...this.raidFoe(W, ev.lvl + ev.wave - 1), x, y, leash: 9999 }); f.home = { x: ev.x, y: ev.y }; f.raider = true; f.ai.D = { ...f.ai.D, aggro: 380 }; ev.foes.push(f); FX.ring(W, x, y, '#ff5252', 50, 0.5, 4); } }
      for (const f of ev.foes) { if (f.asleep) { f.asleep = false; } if (f.alive && f.state !== 'downed' && dist(f.x, f.y, ev.x, ev.y) < 95 + f.r) { ev.coreHp -= 9 * dt * (f.dmgMul || 1); f.aim = Math.atan2(ev.y - f.y, ev.x - f.x); if (Math.random() < dt * 3) { FX.burst(W, ev.x, ev.y, '#80deea', 4, 160, 3, 0.3, 'spark'); f.swing = 1; } } }
      if (ev.coreHp <= 0) { ev.core.dead = true; ev.core.link.dead = true; FX.debris(W, ev.x, ev.y, '#80deea', 30); FX.shake(10); return this.endRaidEvent(false, 'The Base Crystal shattered.'); }
      if (ev.wave >= 3 && !ev.foes.length) return this.endRaidEvent(true, 'All raiders repelled!'); if (ev.t <= 0) return this.endRaidEvent(ev.coreHp > 0, ev.coreHp > 0 ? 'The base held until reinforcements arrived!' : ''); } },
  endRaidEvent(win, msg) { const W = this.W, ev = W.raidEv, P = this.profile; if (!ev) return; W.raidEv = null;
    for (const s of W.phys.statics) if (s.raidWall && !s.dead) { s.dead = true; FX.debris(W, s.cx, s.cy, '#8d6e63', 6); } if (ev.core && ev.type === 'defend') { ev.core.dead = true; ev.core.link.dead = true; }
    for (const f of ev.foes) if (!f.dead) { f.leash = 400; f.home = { x: f.x, y: f.y }; }
    if (win) { const gi = this.gradeIdx(), xp = 350 + gi * 120, kan = 200 + gi * 60; this.addXp(xp); this.addKan(kan); P.raidTokens = (P.raidTokens || 0) + 5; P.raidWins = (P.raidWins || 0) + 1; if (Math.random() < 0.2) { const ca = makeCaptainAcc(); P.inventory.push(ca); this.toastMsg('Raid reward: ' + ca.name + '!', '#ffd54f'); } const tok = Math.random() < 0.25; if (tok) P.tokens++; const frag = Math.random() < 0.12; if (frag) P.hogyoku++; this.questEvent('raidWin');
      this.showBanner('RAID VICTORY', msg + '  +' + xp + ' XP · +' + kan + ' Kan · +5 Raid Tokens' + (tok ? ' · +1 Reroll Token' : '') + (frag ? ' · +1 Hogyoku Fragment' : ''), '#69f0ae', 5); SFX.play('level'); }
    else { this.showBanner('RAID FAILED', msg + ' Next raid in 7:00.', '#ff8a80', 4); SFX.play('fail'); }
    this.raidClock = CONFIG.raid.interval; Save.write(); },
  questTargets() {
    const W = this.W, P = this.profile, out = []; if (!W || !this.mode.freeRoam || !this.player) return out; const p = this.player;
    if (W.raidEv) out.push({ x: W.raidEv.x, y: W.raidEv.y, label: W.raidEv.type === 'assault' ? 'RAID: destroy the War Banner' : 'RAID: defend the Base Crystal', color: '#ff5252' });
    const nearCamp = (pred) => { let best = null, bd = 1e9; for (const c of W.camps) if (pred(c)) { const d = dist(p.x, p.y, c.x, c.y); if (d < bd) { bd = d; best = c; } } return best; };
    for (const m of (W.mapId === RACE_MAP[P.race] ? P.missions : [])) {
      let t = null;
      if (m.type === 'kill') { const c = nearCamp((c2) => m.filter.includes(c2.kind) || (m.filter.includes('hollow') && ['hollow', 'fishbone', 'adjuchas', 'menos'].includes(c2.kind))); if (c) t = [c.x, c.y]; }
      if (m.type === 'duty') { const c = nearCamp(() => true); if (c) t = [c.x, c.y]; }
      if (m.type === 'rival') { const f = W.fighters.find((q) => q.missionTarget === m.id && !q.dead); if (f) t = [f.x, f.y]; }
      if (m.type === 'escort') t = m.dest;
      if (m.map && W.mapId !== m.map) continue; if (m.type === 'visit') { const L = (W.map.labels || []).find((l) => l[0] === m.place); if (L) t = [L[1], L[2]]; }
      if (m.type === 'patrol' && m.points) t = m.points[m.prog];
      if (m.type === 'boss') { const b = W.boss && !W.boss.dead ? W.boss : null; if (b) t = [b.x, b.y]; else if (W.map.boss) t = W.map.boss; }
      if (m.type === 'crates') { let bd = 1e9; for (const pr of W.props) if (!pr.dead && pr.type === 'crate') { const d = dist(p.x, p.y, pr.body.x, pr.body.y); if (d < bd) { bd = d; t = [pr.body.x, pr.body.y]; } } }
      if (m.type === 'kill' && !t && m.filter) { let bd = 1e9; for (const f2 of W.fighters) if (!f2.dead && f2.alive && m.filter.includes(f2.kind)) { const d = dist(p.x, p.y, f2.x, f2.y); if (d < bd) { bd = d; t = [f2.x, f2.y]; } } }
      if (m.type === 'collect') { let bd = 1e9; for (const k of W.pickups) if (k.type === 'mission') { const d = dist(p.x, p.y, k.x, k.y); if (d < bd) { bd = d; t = [k.x, k.y]; } } if (!t && m.area) t = [m.area[0], m.area[1]]; }
      if (t) out.push({ x: t[0], y: t[1], label: m.title, color: '#80deea' });
    }
    const gi = this.gradeIdx(); const npc = (type) => W.npcs.find((n) => n.type === type);
    if (gi >= 3 || (P.race === 'shinigami' && gi >= 2)) { const step = P.race === 'shinigami' && !P.unlocks.shikai ? ['meditate', 'Awakening: meditate'] : P.race === 'hollow' && !P.unlocks.partial ? ['portal', 'Awakening: Hollow Obby'] : P.race === 'quincy' && !P.unlocks.schrift ? ['trial', 'Awakening: Sternritter Trial'] : null; if (step) { const n = npc(step[0]); if (n) out.push({ x: n.x, y: n.y, label: step[1], color: '#ffd54f' }); } }
    if (P.ult === 1 && !P.ultProg.boss && W.map.boss) { const b = W.boss && !W.boss.dead ? W.boss : null; out.push({ x: b ? b.x : W.map.boss[0], y: b ? b.y : W.map.boss[1], label: 'Ultimate: defeat ' + (W.map.bossKind === 'gatekeeper' ? 'the Gatekeeper' : 'Bawa'), color: '#ffd54f' }); }
    if (P.ult === 2 && (P.ult2Prog.boss || 0) < 1 && W.map.boss) out.push({ x: W.map.boss[0], y: W.map.boss[1], label: 'Pinnacle: defeat ' + (W.map.bossKind === 'gatekeeper' ? 'the Gatekeeper' : 'Bawa'), color: '#ffd54f' });
    if (this.waypoint && this.waypoint.map === W.mapId) out.push({ x: this.waypoint.x, y: this.waypoint.y, label: 'Waypoint', color: '#ff5252', wp: true });
    return out;
  },
  // in combat = hit or dealt damage within the last 8s, or a hostile is actively hunting you nearby
  combatLeft() { const p = this.player, W = this.W; if (!p || !W) return 0; return Math.max(0, 8 - (W.time - Math.max(p.lastHitT || -99, p.lastDealtT || -99))); },
  inCombat() { const p = this.player, W = this.W; if (!p || !W) return false; if (this.combatLeft() > 0) return true; return W.fighters.some((f) => f.ai && f.ai.target === p && dist(f.x, f.y, p.x, p.y) < 420); },
  resetCharacter() { const p = this.player; if (!p || p.dead) return; if (this.inCombat()) { this.toastMsg("You can't reset in combat (" + Math.max(1, Math.ceil(this.combatLeft())) + 's)', '#ff8a80'); SFX.play('fail'); return; }
    UI.close(); FX.burst(this.W, p.x, p.y, '#ffffff', 24, 260, 5, 0.6); this.lastDeathKind = 'reset'; this.W.kill(p, { name: 'yourself' }); },
  ownedCapes() { const P = this.profile; return [...new Set(['none', ...(P.capes || [])])]; }, // Elite-grade: only boss drops unlock capes/haori
  // Alpha v23: every boss has unique named drops (Legendary accessories with fixed, stronger stats)
  UNIQUES: { 'jidanbo': [['Gatekeeper\'s Axe Shard', { hp: 40, posture: 30, def: 0.06 }], ['Jidanbō\'s Great Gate Key', { hp: 30, dmg: 0.06 }]], 'bawa': [['Bawabawa Fang', { dmg: 0.1, lifesteal: 0.03 }], ['Sand Lurker Scale', { def: 0.08, posture: 20 }]], 'james': [['Sternritter Sigil', { kido: 0.12, crit: 0.15 }], ['Silbern Crown Shard', { dmg: 0.08, reiatsu: 20 }]],
    'aizen': [['Hōgyoku Pendant', { dmg: 0.12, hp: 40, transDur: 0.15 }], ['Kyōka Suigetsu Tsuba', { speed: 0.06, crit: 0.2 }], ['Shattered Illusion Lens', { crit: 0.25, kido: 0.12 }], ['Transcendent Chrysalis', { hp: 60, regen: 1.5, def: 0.06 }], ['Captain\'s Betrayal Haori Pin', { dmg: 0.14, speed: 0.04 }], ['Kurohitsugi Seal', { kido: 0.2, reiatsu: 25 }]], 'dragon': [['Dragon Heart Ember', { dmg: 0.1, regen: 1.2 }], ['Wyrm Scale Mail', { def: 0.1, hp: 30 }]], 'field': [['Champion\'s Mantle Pin', { dmg: 0.06, speed: 0.04 }], ['Field Boss Trophy', { hp: 30, stamina: 15 }]], 'mini': [['Elite\'s Fang Charm', { dmg: 0.05, crit: 0.1 }], ['Veteran\'s Band', { hp: 20, posture: 12 }]] },
  // Sōsuke Aizen: a guaranteed unique every kill, plus rare extras
  aizenDrops(b) { const P = this.profile, W = this.W, L = this.UNIQUES.aizen; P.aizenKills = (P.aizenKills || 0) + 1; const owned = new Set(P.inventory.filter((a) => a.unique).map((a) => a.name)); const pool = L.filter((u) => !owned.has(u[0])); const U = pick(pool.length ? pool : L);
    P.inventory.push({ id: 'u' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: 'acc', name: U[0], rarity: 'Legendary', unique: true, aizen: true, stats: { ...U[1] } }); const got = [U[0]];
    if (Math.random() < 0.35) { P.witems = P.witems || {}; P.witems.wi_abject = (P.witems.wi_abject || 0) + 1; got.push('Shard of Reiatsu'); }
    if (Math.random() < 0.25) { P.tokens = (P.tokens || 0) + 2; got.push('2 Reroll Tokens'); }
    for (const [t, need] of [['Illusion Breaker', 1], ['Beyond the Hōgyoku', 5]]) if (P.aizenKills >= need && !P.titles.includes(t)) { P.titles.push(t); got.push('Title: ' + t); }
    if (W && b) FX.pillar(W, b.x, b.y + 20, '#7c4dff', 80, 2, 460); this.showBanner('AIZEN\'S TREASURE', got.join(' · '), '#b388ff', 5); SFX.play('level'); Save.write(); },
  uniqueDrop(f, top) { const n = (f.name || '').toLowerCase(), key = /jidan|gatekeeper/.test(n) ? 'jidanbo' : /bawa/.test(n) ? 'bawa' : /james|sternritter kaiser/.test(n) ? 'james' : /aizen/.test(n) ? 'aizen' : /dragon|ryūjin|ryujin|hueso|wyrm/.test(n) ? 'dragon' : f.miniBoss ? 'mini' : 'field';
    const ch = (top ? 0.45 : 0.18) * (f.miniBoss ? 0.6 : 1); if (Math.random() > ch) return; const U = pick(this.UNIQUES[key]); const a = { id: 'u' + Date.now().toString(36) + ((Math.random() * 1e4) | 0), kind: 'acc', name: U[0], rarity: 'Legendary', unique: true, stats: { ...U[1] } };
    this.profile.inventory.push(a); FX.pillar(this.W, f.x, f.y + 20, '#e040fb', 60, 1.6, 360); this.showBanner('UNIQUE DROP: ' + U[0].toUpperCase(), accDesc(a) + ' — equip it in the Inventory', '#e040fb', 4); SFX.play('level'); Save.write(); },
  bossRewards(f) { if (Math.random() < 0.25) { const it = pick(WEAPON_ITEMS); const P0 = this.profile; P0.witems = P0.witems || {}; P0.witems[it[0]] = (P0.witems[it[0]] || 0) + 1; this.toastMsg('Rare drop: ' + it[1] + ' (use it in Inventory)', '#ffd54f'); }
    const P = this.profile, L = BOSS_LOOT[f.lootKind || f.kind] || BOSS_LOOT.bawa, got = ['+' + L.kan + ' Kan', '+' + L.xp + ' XP']; this.addKan(L.kan); this.addXp(L.xp);
    for (const [name, sub, ch, type] of L.drops) { if (Math.random() >= (type === 'title' ? ch : ch * 0.7)) continue; // boss drops are a bit rarer
      if (type === 'acc') { const a = makeAccessory('Legendary', true); a.name = name; P.inventory.push(a); }
      if (type === 'medallion') { P.medallions = (P.medallions || 0) + 1; this.toastMsg('ULTRA RARE — QUINCY MEDALLION!', '#ffd54f'); }
      if (type === 'cacc') { const ca = makeCaptainAcc(); P.inventory.push(ca); got.push(ca.name); continue; }
      if (type === 'haori') { const ha = makeHaori(); P.inventory.push(ha); got.push(ha.name); this.toastMsg('BOSS DROP — ' + ha.name + '!', '#ffd54f'); continue; }
      if (type === 'token') P.tokens++; if (type === 'frag') P.hogyoku++; if (type === 'gems') P.gems = (P.gems || 0) + 10;
      if (type === 'title') { const t = name.replace('Title: ', ''); if (P.titles.includes(t)) continue; P.titles.push(t); }
      got.push(name); }
    { const owned = this.ownedCapes(), left = CAPES.filter((c) => !owned.includes(c) && !/Haori/.test(c)); if (left.length && Math.random() < 0.01) { const c = pick(left); P.capes = [...(P.capes || []), c]; got.push('ELITE: ' + c); this.toastMsg('ELITE DROP — ' + c + '!', '#ff4081'); } }
    this.showBanner('WORLD BOSS DEFEATED', f.name, '#76ff03', 3.5); SFX.play('transform');
    setTimeout(() => UI.message('Boss Rewards — ' + f.name, '<div class="list">' + got.map((g2, i) => '<div class="item" style="color:' + (i < 2 ? '#ffe082' : '#69f0ae') + '">' + g2 + '</div>').join('') + '</div><h3>Drop list</h3><div class="list">' + L.drops.map((d) => '<div class="item"><span>' + d[0] + '</span><span class="small">' + Math.round(d[2] * 100) + '%</span></div>').join('') + '</div>'), 600);
    Save.write();
  },
  playerDied(by) { this.profile.lastPos = null; { const ev = this.W && this.W.raidEv; if (ev) { ev.lives--; if (ev.lives <= 0) this.endRaidEvent(false, 'You fell 3 times — the raid is lost.'); else { this.toastMsg('Raid life lost — ' + ev.lives + ' / 3 left', '#ff5252'); FX.shake(8); } } } this.profile.pvpStreak = 0; this.profile.deaths = (this.profile.deaths || 0) + 1; this.profile.deathlessGrips = 0; const lost = this.lastDeathKind === 'reset' ? 0 : Math.round(this.profile.kan * 0.1); this.profile.kan -= lost; Save.write(); this.phase = 'dead'; UI.death(by, lost, this.lastDeathKind || null); this.lastDeathKind = null; },
  // ---------- quest manager ----------
  questEvent(type, data) {
    const P = this.profile; this.stats[type] = (this.stats[type] || 0) + 1;
    for (const m of P.missions) {
      if (m.done) continue; if (m.map && (!this.W || this.W.mapId !== m.map)) continue; // travel quests only count in their world
      if (m.type === 'kill' && type === 'kill' && (!m.filter || m.filter.includes(data.kind) || (m.filter.includes('rival') && data.isRival))) m.prog++;
      if (m.type === 'rival' && type === 'kill' && data.missionTarget === m.id) m.prog++;
      if (m.type === 'collect' && type === 'collect') m.prog++;
      if (m.type === 'duty' && type === 'kill') m.prog++;
      if (m.type === 'plus' && type === 'plus') m.prog++;
      if ((m.type === 'crates' && type === 'crate') || (m.type === 'parry' && type === 'parry') || (m.type === 'wallslam' && type === 'wallslam') || (m.type === 'boss' && type === 'boss')) m.prog++;
      if (m.prog >= m.need && !m.done) { m.done = true; this.completeMission(m); }
    }
    P.missions = P.missions.filter((m) => !m.done);
    // awakening & ultimate quests
    if (type === 'kill' && P.ult === 2) { P.ultProg.boss = P.ultProg.boss || 0; }
    if (type === 'boss') { if (P.ult >= 1 && !P.ultProg.boss) { P.ultProg.boss = 1; this.toastMsg('Ultimate quest: world boss defeated!', '#76ff03'); } if (P.ult2Prog) P.ult2Prog.boss = (P.ult2Prog.boss || 0) + 1; }
    if (type === 'eliteGrip' && P.ult >= 1) { P.deathlessGrips++; if (P.deathlessGrips >= 1 && !P.ultProg.elite) { P.ultProg.elite = 1; this.toastMsg('Ultimate quest: Elite gripped without dying!', '#76ff03'); } }
    if (type === 'raidWin' || type === 'rankedWin') { P.ultProg.pvp = (P.ultProg.pvp || 0) + (type === 'raidWin' ? 3 : 1); }
    // Vizard is now trained by Shinji in Karakura with a Full Hogyoku
    this.checkUltimate(); Save.write();
  },
  checkUltimate() {
    const P = this.profile, gi = this.gradeIdx(); if (P.race === 'lost') return;
    if (gi >= 4 && P.ult === 0) { P.ult = 1; this.toastMsg('Elite Grade! Ultimate quest started (L)', '#ffd54f'); }
    if (P.ult === 1 && (P.ultProg.pvp || 0) >= 3 && P.ultProg.boss && P.ultProg.elite && (P.bossKills || 0) >= 3 && this.baseUnlocked()) {
      P.ult = 2; const f = { shinigami: 'bankai', hollow: P.arrancar ? 'segunda' : 'hollowking', quincy: 'volt' }[P.race]; P.unlocks[f] = true; this.showBanner(FORMS[f].name.toUpperCase() + ' UNLOCKED', 'Press Ctrl+K to release. True power awaits (L).', FORMS[f].color, 5); SFX.play('transform'); P.ult2Prog = { boss: 0 };
      if (!P.titles.includes('Ascendant')) P.titles.push('Ascendant');
    }
    if ((this.HELL_ARC || (P.race === 'hollow' && !P.arrancar)) && P.ult === 2 && (P.raidWins || 0) >= 1 && (P.ult2Prog.boss || 0) >= 1 && P.elo >= 1250 && (P.raidWins || 0) >= 3 && (P.ultDmg || 0) >= 20000) { P.ult = 3; const f = { shinigami: 'truebankai', hollow: P.arrancar ? 'segunda' : null, quincy: null }[P.race]; if (P.race === 'hollow' && !P.arrancar && !P.primal) { P.primal = true; this.toastMsg('PRIMAL VASTO LORDE: +15% damage and HP forever', '#d500f9'); } if (f) { P.unlocks[f] = true; this.showBanner(FORMS[f].name.toUpperCase() + ' UNLOCKED', 'The pinnacle of your path.', FORMS[f].color, 5); } else { P.cyber = Math.max(P.cyber, 3); this.showBanner('CYBERNETIC APEX', 'Max cybernetic enhancement installed.', '#82b1ff', 4); } if (!P.titles.includes('Transcendent')) P.titles.push('Transcendent'); }
  },
  // ===== TEMPORARY TESTING TOOL — remove before going online (to return later as a dev menu) =====
  getEverything() { const P = this.profile;
    const top = CONFIG.progression.grades[CONFIG.progression.grades.length - 1].xp; if (P.xp < top) { P.xp = top; } P.level = 100; P.lvlXp = 0; P.sp = Math.max(P.sp, 999);
    for (const n of NODES) if (n.tree !== 'hakuda') P.nodes[n.id] = 1; // every skill node (Hakuda is exclusive with your weapon style, so it is left to choose)
    Object.assign(P.unlocks, { shikai: true, bankai: true, vizard: true, partial: true, full: true, segunda: true, truebankai: true, schrift: true, volt: true, letzt: true, hollowking: true }); // all modes for all races
    P.ult = 3; P.ultProg = { pvp: 3, boss: 1, elite: 1 }; P.ult2Prog = { boss: 1 }; P.awaken = 3; P.raidWins = Math.max(P.raidWins || 0, 1); P.elo = Math.max(P.elo || 0, 1250);
    if (P.race === 'hollow') { P.stage = CONFIG.hollowStages.length - 1; P.consumed = Math.max(P.consumed, CONFIG.hollowStages[P.stage].need); P.arrancar = true; P.menosChoice = true; }
    P.cyber = 3; P.kan = Math.max(P.kan, 999999); P.gems = Math.max(P.gems || 0, 9999); P.tokens = Math.max(P.tokens, 999); P.raidTokens = Math.max(P.raidTokens || 0, 999); P.hogyoku = Math.max(P.hogyoku || 0, 99);
    P.medallions = Math.max(P.medallions || 0, 1); P.fullHog = Math.max(P.fullHog || 0, 3); P.trueHog = Math.max(P.trueHog || 0, 1); P.capes = CAPES.filter((c) => !/Haori/.test(c) && c !== 'none'); P.clanR = 'Legendary'; P.weaponR = 'Legendary'; P.elementR = 'Legendary'; if (!P.element || P.element === 'None') P.element = 'Lightning';
    for (const t of ['Ascendant', 'Gatebreaker', 'Serpent Slayer', 'Silbern Conqueror', 'Tester']) if (!P.titles.includes(t)) P.titles.push(t);
    for (let i = 0; i < 2; i++) P.inventory.push(makeAccessory('Legendary')); if (P.race === 'shinigami' && !P.division) P.division = '11th';
    // everything else: sub-modes (and their True forms), all styles + trials, every haori / captain piece, every title, relics, stones, weapons
    Object.assign(P, { trueVizard: true, trueLetzt: true, vastocar: P.race === 'hollow' ? true : P.vastocar, trueVasto: P.race === 'hollow' ? true : P.trueVasto, ritualStones: Math.max(P.ritualStones || 0, 5), fullHog: Math.max(P.fullHog || 0, 5), trueHog: Math.max(P.trueHog || 0, 3), medallions: Math.max(P.medallions || 0, 3), weaponR: 'Legendary', clanR: 'Legendary' });
    P.cstyles = Object.keys(COMBAT_STYLES); P.styleTrials = Object.fromEntries(P.cstyles.map((k) => [k, true])); if (!P.cstyle) P.cstyle = P.cstyles[0];
    for (const h of HAORIS) if (!P.inventory.some((a) => a.name === h[0])) P.inventory.push(makeCaptainAcc(h[0])); for (const c of CAPTAIN_ACCS) if (!P.inventory.some((a) => a.name === c[0])) P.inventory.push(makeCaptainAcc(c[0]));
    for (const nm of ['Bawa Scale', 'Ice Dragon Scale']) for (let i = P.inventory.filter((a) => a.name === nm).length; i < 3; i++) { const a = makeAccessory('Legendary', true); a.name = nm; P.inventory.push(a); }
    const allT = new Set(P.titles); for (const L of Object.values(BOSS_LOOT)) for (const d of L.drops) if (d[3] === 'title') allT.add(d[0].replace('Title: ', '')); ['Ascendant', 'Gatebreaker', 'Serpent Slayer', 'Silbern Conqueror', 'Dragonslayer', 'Tester', 'Max Level', 'Collector'].forEach((t) => allT.add(t)); P.titles = [...allT];
    P.capes = CAPES.filter((c) => !/Haori/.test(c) && c !== 'none'); P.cosmeticsAll = true; P.questsDone = P.questsDone || {}; P.bossKills = Math.max(P.bossKills || 0, 10); P.consumed = Math.max(P.consumed || 0, 99); if (!P.weapon && weaponSetFor(P)) P.weapon = weaponSetFor(P)[0][0];
    if (this.player) { this.applyStats(this.player); this.player.hp = this.player.maxHp; this.player.reiatsu = this.player.maxReiatsu; this.player.bankaiMeter = 100; }
    Save.write(); SFX.play('transform'); this.showBanner('EVERYTHING UNLOCKED', 'Level 100 · every mode and sub-mode (True forms) · all skills, styles, haori, titles, relics and currency', '#ff4081', 4); },
  devRace(r) { const P = this.profile; P.race = r; P.raceCustomized = true; P.tutorialDone = true; if (r === 'hollow') { P.arrancar = true; P.htype = P.htype || 'brute'; } this.getEverything(); this.goHome(); if (this.player) this.player.bankaiMeter = 100; },
  questLog() {
    const P = this.profile, gi = this.gradeIdx(), out = [];
    out.push({ name: 'Climb the Grades', desc: 'Current: ' + this.gradeName() + ' (' + P.xp + ' XP). Next: ' + (CONFIG.progression.grades[this.gradeStep() + 1] ? CONFIG.progression.grades[this.gradeStep() + 1].name + ' at ' + CONFIG.progression.grades[this.gradeStep() + 1].xp + ' XP' : 'MAX'), prog: this.gradeStep() / (CONFIG.progression.grades.length - 1) });
    if (P.race === 'lost') { out.push({ name: 'Lost Soul', desc: 'Finish the tutorial and pass the Senkaimon to choose your race.', prog: 0 }); return out; }
    const aw = { shinigami: ['Awakening: Shikai', ['Reach Grade 3', 'Meditate at the Hidden Cave spot (west of Seireitei, press E)', 'Defeat your Zanpakuto spirit in the Inner World'], 'shikai'],
      hollow: P.arrancar || P.stage < 3 ? ['Awakening: Full Resurrección', ['Reach Grade 2', 'Clear the Hollow Obby (portal at Oasis Camp, press E)', 'Rip your mask (Adjuchas+, Ctrl+K / hold K) to use it'], 'partial'] : ['Awakening: Vasto Lorde Release', ['', '', ''], 'vastoAuto'],
      quincy: ['Awakening: Schrift', ['Reach Grade 2', 'Challenge the Sternritter Trial at the hub (press E)', 'Defeat the Wandenreich elite'], 'schrift'] }[P.race];
    const need = P.race === 'shinigami' ? 2 : 3; const done = aw[2] === 'vastoAuto' ? true : P.unlocks[aw[2]]; const step = done ? 3 : gi < need ? 0 : Math.max(1, P.awaken || 0);
    out.push({ name: aw[0], desc: done ? 'COMPLETE' : 'Step ' + (step + 1) + ': ' + aw[1][Math.min(2, step)], prog: done ? 1 : step / 3 });
    const ul = { shinigami: 'Bankai', hollow: P.arrancar || P.stage < 3 ? 'Segunda Etapa' : 'Hollow King', quincy: 'Vollständig' }[P.race];
    if (P.ult < 2) out.push({ name: 'Ultimate: ' + ul, desc: P.ult === 0 ? 'Reach Elite Grade to begin.' : 'Win a Raid or 3 Ranked matches [' + Math.min(3, P.ultProg.pvp || 0) + '/3] • Defeat a world boss (Bawa / Gatekeeper) [' + (P.ultProg.boss ? 'done' : 'no') + '] • Grip an Elite enemy without dying [' + (P.ultProg.elite ? 'done' : 'no') + ']' + ' • ' + this.modeName('base') + ' unlocked [' + (this.baseUnlocked() ? 'done' : 'no') + '] • Defeat 3 world bosses [' + Math.min(3, P.bossKills || 0) + '/3]', prog: P.ult === 0 ? 0 : ((Math.min(3, P.ultProg.pvp || 0) / 3) + (P.ultProg.boss ? 1 : 0) + (P.ultProg.elite ? 1 : 0)) / 3 });
    else { const t2 = { shinigami: 'True Bankai', hollow: P.arrancar ? 'Segunda Etapa' : 'Primal Vasto Lorde', quincy: 'Cybernetic Apex' }[P.race]; out.push({ name: ul, desc: 'UNLOCKED — press Ctrl+K', prog: 1 }); if (!this.HELL_ARC && P.race !== 'hollow' || (!this.HELL_ARC && P.arrancar)) out.push({ name: 'Hell Arc: ' + { shinigami: 'True Bankai', hollow: 'True Segunda', quincy: 'True Vollständig' }[P.race], desc: 'Sealed — coming with the Hell Arc.', prog: 0 }); else out.push({ name: 'Pinnacle: ' + t2, desc: P.ult >= 3 ? 'COMPLETE' : 'Win 3 Raid events [' + Math.min(3, P.raidWins || 0) + '/3] • Deal 20,000 damage in ' + this.modeName('ult') + ' [' + Math.min(20000, Math.round(P.ultDmg || 0)) + '] • Defeat a world boss again [' + Math.min(1, P.ult2Prog.boss || 0) + '/1] • Reach Gold rank [' + this.rankName() + ']' + (P.race === 'shinigami' || (P.race === 'hollow' && P.arrancar) ? ' — then fill the second bar while in ' + this.modeName('ult') + ' and press Ctrl+K' : ''), prog: P.ult >= 3 ? 1 : 0.3 }); }
    if (P.race === 'shinigami') out.push({ name: 'Vizard' + (P.trueVizard ? ' (True)' : ''), desc: P.unlocks.vizard ? (P.trueVizard ? 'True Vizard — +5% power' : 'Mask awakened · a True Hogyoku makes it True (Shinji)') : 'Bring a Full Hogyoku to Shinji Hirako at the Karakura warehouse (7 fragments → 1 Full Hogyoku at Aizen)', prog: P.unlocks.vizard ? (P.trueVizard ? 1 : 0.6) : Math.min(0.5, (P.fullHog || 0) * 0.5) });
    if (P.race === 'quincy') out.push({ name: 'Letzt Stil' + (P.trueLetzt ? ' (True)' : ''), desc: P.unlocks.letzt ? (P.trueLetzt ? 'True Letzt Stil — +5% power' : 'Awakened · use a True Hogyoku for its true form') : 'Use a Full Hogyoku from your inventory', prog: P.unlocks.letzt ? (P.trueLetzt ? 1 : 0.6) : 0 });
    if (P.race === 'hollow' && P.arrancar) out.push({ name: 'Vastocar' + (P.trueVasto ? ' (True)' : ''), desc: P.vastocar ? (P.trueVasto ? 'True Vastocar — +5% power' : 'Vastocar — upgraded Cero · a True Hogyoku makes it True') : 'Use a Full Hogyoku from your inventory to become a Vastocar', prog: P.vastocar ? (P.trueVasto ? 1 : 0.6) : 0 });
    if (P.race === 'hollow') out.push({ name: 'Evolution', desc: 'Stage: ' + CONFIG.hollowStages[P.stage].name + (P.arrancar ? ' (Arrancar)' : '') + ' — consumed ' + P.consumed + (CONFIG.hollowStages[P.stage + 1] ? ' / ' + CONFIG.hollowStages[P.stage + 1].need + ' for ' + CONFIG.hollowStages[P.stage + 1].name : ' — Feast: ' + (P.feast || 0) % 6 + '/6 to the next Skill Point'), prog: CONFIG.hollowStages[P.stage + 1] ? P.stage / 3 : ((P.feast || 0) % 6) / 6 });
    if (P.race === 'quincy') out.push({ name: 'Cybernetics Lab', desc: 'Enhancement tier ' + P.cyber + '/3. Visit the Lab (west wing) with kills + Kan.', prog: P.cyber / 3 });
    if (P.race === 'shinigami') out.push({ name: 'Division', desc: P.division ? 'Member of the ' + P.division + ' Division — Division Duty missions available on the board.' : 'Visit a Division House in the Seireitei (D on the map) to join a Division.', prog: P.division ? 1 : 0 });
    return out;
  },
  // ---------- mission board ----------
  missionOffers() {
    const r = this.profile.race, gi = this.gradeIdx(), sc = 1 + gi * 0.4; const xp = (b) => Math.round(b * sc);
    const T = {
      shinigami: [{ title: 'Purify Hollows', type: 'kill', filter: ['hollow', 'fishbone', 'adjuchas', 'menos'], need: 5, xp: xp(110), kan: 70 }, { title: 'Arrest the Rogue Officer', type: 'rival', need: 1, xp: xp(160), kan: 110 }, { title: 'Escort a Rukongai Villager to the Cemetery', type: 'escort', dest: [3040, 3050], need: 1, xp: xp(150), kan: 100 }, { title: 'Collect Spirit Ribbons in the Slums', type: 'collect', area: [1800, 2900, 350], need: 5, xp: xp(100), kan: 60 }],
      hollow: [{ title: 'Devour the Weak', type: 'kill', filter: ['fishbone', 'hollow'], need: 5, xp: xp(110), kan: 70 }, { title: 'Hunt the Rogue Arrancar', type: 'rival', need: 1, xp: xp(160), kan: 110 }, { title: 'Guide a Lost Hollow to the Bone Ribs', type: 'escort', dest: [1250, 2080], need: 1, xp: xp(150), kan: 100 }, { title: 'Gather Reishi Shards in the Dunes', type: 'collect', area: [2400, 2500, 350], need: 5, xp: xp(100), kan: 60 }],
      quincy: [{ title: 'Exterminate Hollows', type: 'kill', filter: ['hollow', 'fishbone', 'adjuchas'], need: 5, xp: xp(110), kan: 70 }, { title: 'Duel the Rogue Quincy', type: 'rival', need: 1, xp: xp(160), kan: 110 }, { title: 'Escort a Lab Technician to the Laboratory', type: 'escort', dest: [800, 1775], need: 1, xp: xp(150), kan: 100 }, { title: 'Recover Reishi Cores near the Frozen Lake', type: 'collect', area: [820, 1150, 300], need: 5, xp: xp(100), kan: 60 }],
    }[r] || [];
    const MM = MAPS[RACE_MAP[r]] || {}, k = MM.k || 1, off = MM.off || [0, 0]; for (const t of T) { if (t.dest) t.dest = t.dest.map((v, i) => v * k + off[i % 2]); if (t.area) t.area = t.area.map((v, i) => v * k + (i < 2 ? off[i] : 0)); }
    // extra board quests shared by every world (flavoured per race)
    const foe = r === 'hollow' ? 'Shinigami' : 'Hollows'; const pk = (a) => pick(a);
    T.push(
      { title: 'Break Their Supplies: smash 6 crates', type: 'crates', need: 6, xp: xp(80), kan: 60 },
      { title: 'Steel Nerves: land 3 perfect parries', type: 'parry', need: 3, xp: xp(120), kan: 70 },
      { title: 'Into the Wall: perform 3 wall slams', type: 'wallslam', need: 3, xp: xp(120), kan: 70 },
      { title: r === 'shinigami' ? 'Topple the Gatekeeper' : 'Slay the Serpent: defeat Bawa', type: 'boss', need: 1, xp: xp(400), kan: 300 },
      { title: 'Hunt ' + (r === 'hollow' ? 'Brute' : pk(['Brute', 'Stalker', 'Spitter', 'Winged', 'Serpent', 'Shell'])) + ' Hollows (3)', type: 'kill', filter: ['h_brute', 'h_stalker', 'h_spitter', 'h_winged', 'h_serpent', 'h_shell'], need: 3, xp: xp(150), kan: 90 },
      { title: 'Bounty: grip 3 rogue souls', type: 'kill', filter: ['rival'], need: 3, xp: xp(160), kan: 110 },
      { title: 'Cull the Pack: defeat 8 ' + foe, type: 'kill', filter: ['hollow', 'fishbone', 'adjuchas', 'menos', 'h_brute', 'h_stalker', 'h_spitter', 'h_winged', 'h_serpent', 'h_shell', 'rival'], need: 8, xp: xp(180), kan: 120 },
      { title: 'Patrol Route: check 3 outposts', type: 'patrol', need: 3, xp: xp(130), kan: 80 },
      { title: 'Big Game: defeat a Menos or Adjuchas', type: 'kill', filter: ['menos', 'adjuchas'], need: 1, xp: xp(200), kan: 130 },
      ...({ soulsociety: [{ title: 'Bounty: defeat 5 Rukongai Bandits', type: 'kill', filter: ['bandit'], need: 5, xp: xp(140), kan: 90 }], hueco: [{ title: 'Bounty: defeat 3 Números Arrancar', type: 'kill', filter: ['numeros'], need: 3, xp: xp(180), kan: 120 }], wandenreich: [{ title: 'Bounty: defeat 4 Jagdarmee Deserters', type: 'kill', filter: ['jagd'], need: 4, xp: xp(160), kan: 110 }] }[this.W ? this.W.mapId : ''] || []),
    );
    if (r === 'shinigami' && this.profile.division) T.push({ title: this.profile.division + ' Division Duty: grip 4 enemies', type: 'duty', need: 4, xp: xp(140), kan: 90 });
    return T;
  },
  cancelMission(id) {
    const P = this.profile, m = P.missions.find((x) => x.id === id); if (!m) return; P.missions = P.missions.filter((x) => x.id !== id); const W = this.W;
    if (W) { for (const f of W.fighters) if ((f.missionTarget === id || f.escortFor === id) && !f.dead) { f.dead = true; f.deadT = 9; W.phys.removeBody(f.body); FX.burst(W, f.x, f.y, '#b0bec5', 12, 160, 5, 0.5); }
      if (m.type === 'collect' && !P.missions.some((x) => x.type === 'collect')) W.pickups = W.pickups.filter((k) => k.type !== 'mission'); }
    this._boardOffers = null; Save.write(); SFX.play('fail'); this.toastMsg('Mission cancelled: ' + m.title, '#ffcc80');
  },
  acceptMission(m) {
    const P = this.profile; if (P.missions.filter((x) => !!x.qid === !!m.qid).length >= 3) { this.toastMsg(m.qid ? 'Max 3 active quests' : 'Max 3 active missions', '#ff8a80'); return false; }
    const mm = { ...m, id: 'm' + Date.now().toString(36), prog: 0 }; if (mm.type === 'patrol' && this.W && !mm.points) { const c = this.W.camps.slice().sort(() => Math.random() - 0.5).slice(0, 3); const [rx, ry, rr2] = this.W.map.ring; mm.points = c.length >= 3 ? c.map((q) => [q.x + q.r + 120, q.y]) : [0, 1, 2].map((i) => [rx + Math.cos(i * 2.1) * rr2 * 0.5, ry + Math.sin(i * 2.1) * rr2 * 0.5]); } P.missions.push(mm); this.spawnMissionStuff(mm); Save.write(); this.toastMsg('Mission accepted: ' + m.title, '#80deea'); return true;
  },
  spawnMissionStuff(m) {
    const W = this.W; if (!this.mode.freeRoam) return;
    if (m.type === 'collect') { for (let i = 0; i < m.need; i++) { let x, y, n = 0; do { const a = Math.random() * TAU, r = Math.random() * m.area[2]; x = m.area[0] + Math.cos(a) * r; y = m.area[1] + Math.sin(a) * r; } while (W.phys.pointBlocked(x, y, 14) && n++ < 20); W.pickups.push({ x, y, type: 'mission', t: 9999 }); } }
    if (m.type === 'rival') { const camp = W.camps.slice().sort((a, b) => dist(b.x, b.y, W.map.spawn[0], W.map.spawn[1]) - dist(a.x, a.y, W.map.spawn[0], W.map.spawn[1]))[1] || W.camps[0]; const o = this.makeRival(W.mapId, 3 + this.gradeIdx()); const f = W.addFighter({ x: camp.x, y: camp.y, team: 'enemy', lvl: 3 + this.gradeIdx(), ...o, elite: true, rogue: true, name: 'Rogue ' + (o.name || 'Rival'), hp: 220 + this.gradeIdx() * 60 }); f.missionTarget = m.id; f.isRival = true; f.marker = true; this.toastMsg('Target marked on the map (N)', '#ff8a80'); }
    if (m.type === 'escort') { const s = W.map.spawn; const e = W.mapId === 'hueco' ? W.addFighter({ kind: 'fishbone', x: s[0] + 40, y: s[1] + 40, team: 'player', name: 'Lost Hollow', friendly: true, hp: 140 }) : W.addFighter({ kind: 'escort', x: s[0] + 40, y: s[1] + 40, team: 'player', name: 'Villager', friendly: true }); e.ally = true; e.escortFor = m.id; e.dest = m.dest; e.ai.D = { ...e.ai.D, aggro: 0 }; e.styleName = 'none'; }
  },
  // ---- Quest Keeper: one-time + daily quests (daily resets 12 h after you finish it) ----
  questBook(mapId) { const HK = ['hollow', 'fishbone', 'adjuchas', 'menos', ...Object.keys(HOLLOW_TYPES).map((k) => 'h_' + k)], R = ['rival'];
    const B = {
      soulsociety: { once: [['ss_o1', 'Rukongai Watch: check 3 outposts', 'patrol', 3], ['ss_o2', 'Purge the Woods: defeat 12 Hollows', 'kill', 12, HK], ['ss_o3', 'Deserter Hunt: defeat 3 rogue souls', 'kill', 3, R], ['ss_o4', "Seireitei's Bane: defeat the world boss", 'boss', 1], ['ss_o5', 'Gotei Patrol: check 3 more outposts', 'patrol', 3], ['ss_o6', 'Menace of the Wilds: defeat a Menos or Adjuchas', 'kill', 1, ['menos', 'adjuchas']], ['ss_o7', 'Perfect Form: land 5 perfect parries', 'parry', 5]],
        daily: [['ss_d1', 'Daily Drills: land 3 perfect parries', 'parry', 3], ['ss_d2', 'Daily Patrol: defeat 8 Hollows', 'kill', 8, HK], ['ss_d3', 'Daily Supplies: smash 5 crates', 'crates', 5], ['ss_d4', 'Daily Duel Practice: perform 3 wall slams', 'wallslam', 3], ['ss_d5', 'Daily Bounty: defeat 3 rogue souls', 'kill', 3, R]] },
      hueco: { once: [['hm_o1', 'Scout the Dunes: check 3 outposts', 'patrol', 3], ['hm_o2', 'Hunger of the Dunes: defeat 12 Hollows', 'kill', 12, HK], ['hm_o3', 'Menos Forest: defeat a Menos or Adjuchas', 'kill', 1, ['menos', 'adjuchas']], ['hm_o4', 'King of the Sands: defeat the world boss', 'boss', 1], ['hm_o5', 'Desert Survey: check 3 outposts', 'patrol', 3], ['hm_o6', 'Arrancar Hunter: defeat 3 rogue souls', 'kill', 3, R], ['hm_o7', 'Bone Breaker: perform 5 wall slams', 'wallslam', 5]],
        daily: [['hm_d1', 'Daily Hunt: defeat 8 Hollows', 'kill', 8, HK], ['hm_d2', 'Daily Brawl: perform 3 wall slams', 'wallslam', 3], ['hm_d3', 'Daily Ruins: smash 4 crates', 'crates', 4], ['hm_d4', 'Daily Feast: defeat 10 Hollows', 'kill', 10, HK], ['hm_d5', 'Daily Duel: land 3 perfect parries', 'parry', 3]] },
      wandenreich: { once: [['wr_o1', 'Jagdarmee Initiation: check 3 outposts', 'patrol', 3], ['wr_o2', 'Silbern Purge: defeat 12 Hollows', 'kill', 12, HK], ['wr_o3', "Traitor's End: defeat 3 rogue souls", 'kill', 3, R], ['wr_o4', 'Shadow of the Empire: defeat the world boss', 'boss', 1], ['wr_o5', 'Frontier Survey: check 3 outposts', 'patrol', 3], ['wr_o6', 'Big Game: defeat a Menos or Adjuchas', 'kill', 1, ['menos', 'adjuchas']], ['wr_o7', 'Hold the Snowline: defeat 20 Hollows', 'kill', 20, HK]],
        daily: [['wr_d1', 'Daily Discipline: land 3 perfect parries', 'parry', 3], ['wr_d2', 'Daily Extermination: defeat 8 Hollows', 'kill', 8, HK], ['wr_d3', 'Daily Requisition: smash 5 crates', 'crates', 5], ['wr_d4', 'Daily Bounty: defeat 3 rogue souls', 'kill', 3, R], ['wr_d5', 'Daily Brawl: perform 3 wall slams', 'wallslam', 3]] },
      karakura: { once: [['kk_o1', 'Night Watch: check 3 outposts', 'patrol', 3], ['kk_o2', 'Protect the Town: defeat 10 Hollows', 'kill', 10, HK], ['kk_o3', 'Rogue Hunt: defeat 3 rogue souls', 'kill', 3, R], ['kk_o4', 'Town Guardian: defeat 20 Hollows', 'kill', 20, HK], ['kk_o5', 'Perfect Defence: land 5 perfect parries', 'parry', 5], ['kk_o6', 'Clean Streets: smash 8 crates', 'crates', 8]],
        daily: [['kk_d1', 'Daily Sweep: defeat 6 Hollows', 'kill', 6, HK], ['kk_d2', 'Daily Cleanup: smash 4 crates', 'crates', 4], ['kk_d3', 'Daily Sparring: perform 2 wall slams', 'wallslam', 2], ['kk_d4', 'Daily Patrol: check 3 outposts', 'patrol', 3], ['kk_d5', 'Daily Bounty: defeat 2 rogue souls', 'kill', 2, R]] },
    }[mapId]; if (!B) return null; const gi = this.gradeIdx(), race = this.profile.race;
    // travel quests: your own world's keeper sends you abroad (reach the Dimensional Gate in Karakura to cross worlds)
    const TRAVEL = { shinigami: [['tr_s1', 'Recon: reach Las Noches in Hueco Mundo', 'visit', 1, null, 'hueco', 'Las Noches'], ['tr_s2', 'Hollow Cull: defeat 15 Hollows in Hueco Mundo', 'kill', 15, HK, 'hueco'], ['tr_s3', 'Gillian Report: defeat 3 Menos in Hueco Mundo', 'kill', 3, ['menos'], 'hueco'], ['tr_s4', 'Seal the Rift: reach the Garganta Scar', 'visit', 1, null, 'hueco', 'Garganta Scar'], ['tr_s5', 'Slay the Serpent: defeat Bawa in Hueco Mundo', 'boss', 1, null, 'hueco'], ['tr_s6', 'Shadow Watch: reach Silbern Castle in the Wandenreich', 'visit', 1, null, 'wandenreich', 'Silbern Castle']],
      hollow: [['tr_h1', 'Invasion: reach the Seireitei in Soul Society', 'visit', 1, null, 'soulsociety', 'Seireitei'], ['tr_h2', 'Soul Feast: defeat 4 rogue souls in Soul Society', 'kill', 4, R, 'soulsociety'], ['tr_h3', 'Gatebreaker: defeat Jidanbo in Soul Society', 'boss', 1, null, 'soulsociety'], ['tr_h4', 'Raid the Rukongai: reach Rukongai West', 'visit', 1, null, 'soulsociety', 'Rukongai West'], ['tr_h5', 'Hunt the Living: defeat 10 foes in Karakura Town', 'kill', 10, null, 'karakura']],
      quincy: [['tr_q1', 'Purge Hueco Mundo: defeat 15 Hollows there', 'kill', 15, HK, 'hueco'], ['tr_q2', 'Infiltrate the Seireitei', 'visit', 1, null, 'soulsociety', 'Seireitei'], ['tr_q3', 'Guard Karakura: defeat 12 Hollows in Karakura Town', 'kill', 12, HK, 'karakura'], ['tr_q4', 'Survey Las Noches', 'visit', 1, null, 'hueco', 'Las Noches'], ['tr_q5', 'Gotei Duel: defeat 3 rogue souls in Soul Society', 'kill', 3, R, 'soulsociety']] };
    const MORE = { soulsociety: [['ss_o9', 'Woodsman: smash 10 crates', 'crates', 10], ['ss_o10', 'Wall Breaker: perform 6 wall slams', 'wallslam', 6], ['ss_o11', 'Bandit Sweep: defeat 10 Rukongai Bandits', 'kill', 10, ['bandit']], ['ss_o12', 'Fallen Officers: defeat 5 Ronin Shinigami', 'kill', 5, ['ronin']], ['ss_o13', 'Rukongai Peace: defeat 20 bandits or ronin', 'kill', 20, ['bandit', 'ronin']]],
      hueco: [['hm_o9', 'Bone Collector: smash 10 crates', 'crates', 10], ['hm_o10', 'Apex Predator: defeat 25 Hollows', 'kill', 25, HK], ['hm_o11', 'Números Cull: defeat 6 Números Arrancar', 'kill', 6, ['numeros']], ['hm_o12', 'Under the Sand: defeat 5 Sand Lurkers', 'kill', 5, ['sandworm']], ['hm_o13', 'Rank Climber: defeat 15 Números', 'kill', 15, ['numeros']]],
      wandenreich: [['wr_o9', 'Iron Discipline: land 10 perfect parries', 'parry', 10], ['wr_o10', 'Sternritter Trial: defeat 25 Hollows', 'kill', 25, HK], ['wr_o11', 'Desertion: defeat 8 Jagdarmee Deserters', 'kill', 8, ['jagd']], ['wr_o12', 'Purge the Ranks: defeat 20 Deserters', 'kill', 20, ['jagd']]],
      karakura: [['kk_o7', 'Night Shift: defeat 30 Hollows', 'kill', 30, HK], ['kk_o8', 'Bount Hunt: defeat 6 Bounts', 'kill', 6, ['bount']], ['kk_o9', 'Doll Breaker: defeat 15 Bounts', 'kill', 15, ['bount']]] }[mapId] || [];
    const MORED = { soulsociety: [['ss_d6', 'Daily Bandits: defeat 6 Rukongai Bandits', 'kill', 6, ['bandit']]], hueco: [['hm_d6', 'Daily Números: defeat 4 Números', 'kill', 4, ['numeros']], ['hm_d7', 'Daily Lurkers: defeat 3 Sand Lurkers', 'kill', 3, ['sandworm']]], wandenreich: [['wr_d6', 'Daily Deserters: defeat 5 Jagdarmee', 'kill', 5, ['jagd']]], karakura: [['kk_d6', 'Daily Bounts: defeat 4 Bounts', 'kill', 4, ['bount']]] }[mapId] || []; B.daily = [...B.daily, ...MORED];
    { const M = MAPS[mapId], regs = (M.labels || []).filter((l) => l[4] === 'region'), KN = { hollow: 'Hollows', fishbone: 'Fishbone Hollows', adjuchas: 'Adjuchas', menos: 'Menos', rival: 'rogue souls', bandit: 'Rukongai Bandits', ronin: 'Ronin Shinigami', numeros: 'Números', sandworm: 'Sand Lurkers', jagd: 'Jagdarmee Deserters', bount: 'Bounts' };
      const gen = []; regs.forEach((l, i) => { gen.push(['zv_' + mapId + i, 'Explore ' + l[0] + (l[5] ? ' (Lv ' + l[5][0] + '+)' : ''), 'visit', 1, null, mapId, l[0]]); });
      const kinds = [...new Set((M.camps || []).map((c) => c[3]))]; kinds.forEach((k, i) => { const f = k === 'hollow' ? HK : k === 'rival' ? R : [k]; gen.push(['zk_' + mapId + i, 'Bounty: defeat 12 ' + (KN[k] || k), 'kill', 12, f], ['zk2_' + mapId + i, 'Veteran Bounty: defeat 30 ' + (KN[k] || k), 'kill', 30, f]); });
      gen.push(['zc_' + mapId, 'Scavenger: smash 15 crates', 'crates', 15], ['zp_' + mapId, 'Duelist: land 15 perfect parries', 'parry', 15], ['zw_' + mapId, 'Brawler: perform 10 wall slams', 'wallslam', 10], ['zb_' + mapId, 'Boss Hunter: defeat the world boss 3 times', 'boss', 3], ['zpl_' + mapId, 'Soul Keeper: handle 10 lost souls', 'plus', 10]);
      const have = new Set([...B.once, ...B.daily].map((q) => q[0])); for (const q of gen) { if (B.once.length + B.daily.length >= 32) break; if (!have.has(q[0])) B.once.push(q); } } if (mapId === RACE_MAP[race]) B.daily.push(race === 'shinigami' ? ['px_s', 'Daily Konsō: send 5 lost souls on', 'plus', 5] : race === 'quincy' ? ['px_q', 'Daily Purge: destroy 5 lost souls', 'plus', 5] : ['px_h', 'Daily Feast: devour 5 lost souls', 'plus', 5]);
    B.once = [...B.once, ...MORE, ...(mapId === RACE_MAP[race] ? TRAVEL[race] || [] : [])];
    const mk = (q, kind) => { const tr = !!q[5]; return { qid: q[0], qkind: kind, title: q[1], type: q[2], need: q[3], filter: q[4], map: q[5] || null, place: q[6] || null, xp: Math.round((kind === 'once' ? 350 : 160) * (tr ? 2.2 : 1) * (1 + gi * 0.5)), kan: Math.round((kind === 'once' ? 220 : 110) * (tr ? 2.2 : 1) * (1 + gi * 0.3)), gems: kind === 'once' ? (tr ? 12 : 5) : 1 }; };
    return { once: B.once.map((q) => mk(q, 'once')), daily: B.daily.map((q) => mk(q, 'daily')) }; },
  localQuest(n) { const T = LOCAL_QUESTS[this.W.mapId] || LOCAL_QUESTS.soulsociety, tpl = T[n.qi % T.length], gi = this.gradeIdx(), [rx, ry, rR] = this.W.map.ring, far = clamp(dist(n.x, n.y, rx, ry) / rR, 0.2, 1);
    const HK = ['hollow', 'fishbone', 'adjuchas', 'menos', ...Object.keys(HOLLOW_TYPES).map((k) => 'h_' + k)];
    const q = { qid: this.W.mapId + '_loc' + n.qi, qkind: 'once', title: n.name + ': ' + tpl[2], type: tpl[3], need: tpl[4], filter: tpl[5] === 'H' ? HK : tpl[5] === 'R' ? ['rival'] : undefined, xp: Math.round((200 + 400 * far) * (1 + gi * 0.4)), kan: Math.round((120 + 260 * far) * (1 + gi * 0.3)), gems: far > 0.6 ? 3 : 2, line: tpl[1] };
    if (q.type === 'patrol') q.points = [0, 1, 2].map((i) => { const a = n.qi + i * 2.1; return [n.x + Math.cos(a) * 750, n.y + Math.sin(a) * 750]; }); return q; },
  DAILY_MS: 12 * 3600 * 1000,
  dailyLeft(qid) { const t = (this.profile.dailyDone || {})[qid]; return t ? Math.max(0, t + this.DAILY_MS - Date.now()) : 0; },
  // Alpha v15.1: Kisuke Urahara phones Shinigami with special missions — boosted drops while active, bigger rewards
  uraharaTick(dt) { const P = this.profile; if (P.race !== 'shinigami' || !this.mode || !this.mode.freeRoam || !this.player || this.phase !== 'playing') return; if (P.missions.some((m) => m.urahara)) return;
    this.uraT = (this.uraT == null ? 75 : this.uraT) - dt; if (this.uraT > 0) return; if (this.inCombat && this.inCombat()) { this.uraT = 10; return; } this.uraT = rand(180, 300); this.uraharaCall(); },
  uraharaCall() { const gi = this.gradeIdx(), HK = ['hollow', 'fishbone', 'adjuchas', 'menos', ...Object.keys(HOLLOW_TYPES).map((k) => 'h_' + k)];
    const T = pick([{ title: 'Urahara: exterminate ' + (10 + gi * 3) + ' Hollows', type: 'kill', filter: HK, need: 10 + gi * 3, line: 'Ah, hello hello~! My sensors are going crazy — a nest of Hollows near you. Clean it up and I\'ll make it worth your while!' },
      { title: 'Urahara: defeat a Menos or Adjuchas', type: 'kill', filter: ['menos', 'adjuchas'], need: 1, line: 'Something big just tore through the Garganta. A Menos, maybe an Adjuchas… could you take a look? For science!' },
      { title: 'Urahara: smash 8 supply crates', type: 'crates', need: 8, line: 'Those crates hide reishi samples I need. Break a few for me, would you? I\'ll pay well!' },
      { title: 'Urahara: send 4 lost souls on (Konsō)', type: 'plus', need: 4, line: 'Lost souls are attracting Hollows all over town. Perform Konsō on a few before it gets ugly.' },
      { title: 'Urahara: defeat the world boss', type: 'boss', need: 1, line: 'Kisuke here! The local boss is awake. Bring it down and I\'ll throw in something special from the shop~' }]);
    T.xp = Math.round((300 + gi * 200) * 1.8); T.kan = Math.round((200 + gi * 120) * 1.8); T.urahara = true; T.boost = true;
    UI.uraharaCall(T); SFX.play('ui'); },
  completeMission(m) { if (m.urahara) { const P0 = this.profile; P0.tokens = (P0.tokens || 0) + 1; P0.items = P0.items || {}; P0.items.reipill = (P0.items.reipill || 0) + 2; P0.items.soulcandy = (P0.items.soulcandy || 0) + 2; if (Math.random() < 0.5) P0.inventory.push(makeAccessory(Math.random() < 0.3 ? 'Legendary' : 'Epic')); this.showBanner('URAHARA\'S THANKS', 'Bonus: +1 Reroll Token, 2 Reiatsu Pills, 2 Soul Candy' , '#69f0ae', 3.5); } if (m.bonekeeper) { this.profile.bkReady = true; this.showBanner('RITE COMPLETE', 'Return to the Bonekeeper in Hueco Mundo for your Ritual Stone', '#efebe9', 3.5); } if (m.styleTrial) { const P0 = this.profile; P0.styleTrials = P0.styleTrials || {}; P0.styleTrials[m.styleTrial] = true; this.showBanner('TRIAL COMPLETE', 'Return to ' + COMBAT_STYLES[m.styleTrial].master + ' to learn ' + COMBAT_STYLES[m.styleTrial].name, '#ff9100', 3.5); } if (m.qid) { const P = this.profile; if (m.qkind === 'once') { P.questsDone = P.questsDone || {}; P.questsDone[m.qid] = true; } else { P.dailyDone = P.dailyDone || {}; P.dailyDone[m.qid] = Date.now(); } if (m.gems) { P.gems = (P.gems || 0) + m.gems; this.toastMsg('+' + m.gems + ' Gems', '#7cf2ff'); } }
    this.addXp(m.xp); this.addKan(m.kan); SFX.play('level'); this.showBanner('MISSION COMPLETE', m.title + '  +' + m.xp + ' XP  +' + m.kan + ' Kan', '#69f0ae'); if (Math.random() < 0.05) { this.profile.tokens++; this.toastMsg('+1 Reroll Token (rare!)', '#c27bff'); } },
  makeRival(mapId, lvl) {
    const races = { soulsociety: ['shinigami', 'quincy'], hueco: ['arrancar'], wandenreich: ['quincy', 'shinigami'], karakura: ['shinigami', 'quincy', 'arrancar'] }[mapId] || ['shinigami', 'quincy', 'arrancar'];
    const r = pick(races); const skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
    if (r === 'shinigami') return { kind: 'rival', race: 'shinigami', style: 'sword', color: pick(skins), skills: ['byakurai', 'flashstep', 'getsuga'].slice(0, 1 + (lvl > 3 ? 2 : 1)), name: pick(['Rogue Shinigami', 'Renegade Officer', 'Deserter']), aiForm: lvl >= 5 ? 'shikai' : null, isRival: true };
    if (r === 'quincy') return { kind: 'rival', race: 'quincy', style: 'sword', color: pick(skins), skills: ['heilig', 'hirenkyaku'], name: pick(['Rogue Quincy', 'Jagdarmee Scout']), aiForm: lvl >= 5 ? 'schrift' : null, isRival: true };
    return { kind: 'rival', race: 'hollow', style: 'sword', wshape: pick(WEAPON_STYLES.arrancar)[1], color: pick(skins), mask: false, arrancar: true, hair: pick(['Short', 'Spiky', 'Long', 'Undercut']), hairColor: pick(['#212121', '#e0e0e0', '#4fc3f7', '#ff8a65']), skills: ['cero', 'sonido'], name: pick(['Arrancar', 'Numeros']), aiForm: lvl >= 5 ? 'full' : null, isRival: true };
  },
};
