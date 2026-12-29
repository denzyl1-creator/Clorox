
// =============================== MODES ===============================
const RACE_KIND = { lost: 'lost', shinigami: 'shinigami', hollow: 'hollowP', quincy: 'quincy' };
const RACE_MAP = { shinigami: 'soulsociety', hollow: 'hueco', quincy: 'wandenreich', lost: 'tutorial' };
Object.assign(G, {
  enter(mapId, mode) {
    UI.showLoading(mapId); UI.close(); this.cine = null; this.W = new World(mapId, mode.name); this.mode = mode; const W = this.W; const sp = mode.spawn ? mode.spawn() : W.map.spawn;
    this.player = W.addFighter({ kind: RACE_KIND[this.profile.race], x: sp[0], y: sp[1], team: mode.playerTeam || 'player', isPlayer: true, name: 'You' });
    this.applyStats(this.player); this.player.hp = this.player.maxHp; this.player.reiatsu = 60; this.player.bankaiMeter = clamp(this.profile.modeBar || 0, 0, 100); this.player.segMeter = clamp(this.profile.segBar || 0, 0, 100); // mode bars carry over between worlds and servers
    if (mode.init) mode.init(W); this.cam.x = sp[0]; this.cam.y = sp[1]; this.phase = 'playing'; this.bigMap = false; this.stats = {};
    this.showBanner(mode.title || W.map.name, mode.sub || '', '#9fe3ff', 3); SFX.play('ui');
    this.loadUntil = performance.now() + 1200; this.player.iframes = Math.max(this.player.iframes, 2.5); this.warmI = 0; // loading screen: world settles and art caches warm before you get control
  },
  skipTutorial() { const P = this.profile; P.tutorialDone = true; Save.write(); UI.close(); this.goHome(); },
  // Lost Soul paths: Urahara -> Shinigami, James -> Quincy, pull the Chain of Fate 3x -> Hollow (always with a warning)
  chooseRace(r, noAsk) { const P = this.profile, nm = { shinigami: 'Shinigami', quincy: 'Quincy', hollow: 'Hollow' }[r];
    const go = () => { P.race = r; P.tutorialDone = false; P.chain = 0; Save.write(); UI.close(); UI._custSnap = null; SFX.play('transform'); if (r === 'hollow') { P.raceCustomized = true; Save.write(); G.showBanner('YOU ARE NOW A HOLLOW', 'Choose what kind of Hollow you become', '#b388ff', 3); UI.hollowType(true); return; } G.showBanner('YOU ARE NOW A ' + nm.toUpperCase(), 'Customize your look, then learn to fight', '#ffd54f', 3); UI.customize('race'); };
    if (noAsk) go(); else UI.ask('<b style="color:#ff8a80">⚠ Permanent choice</b><br><br>Becoming a <b>' + nm + '</b> ends your life as a Lost Soul.<br>You cannot change race on this save slot (start another save to try a different path).<br><br>Continue?', go, 'Become a ' + nm); },
  pullChain() { const P = this.profile, p = this.player; P.chain = P.chain || 0;
    if (P.chain >= 2) { UI.ask('<b style="color:#ff8a80">⚠ Final pull</b><br><br>Tearing your Chain of Fate a third time will turn you into a <b>Hollow</b>.<br>This choice is permanent for this save slot. Continue?', () => { P.chain = 3; FX.burst(this.W, p.x, p.y, '#424242', 40, 300, 6, 0.9); FX.shake(14); this.chooseRace('hollow', true); }, 'Become a Hollow'); return; }
    P.chain++; p.hp = Math.max(1, p.hp - p.maxHp * 0.15); FX.burst(this.W, p.x, p.y + 6, '#9e9e9e', 16, 220, 4, 0.6, 'spark'); FX.shake(6); SFX.play('break'); FX.text(this.W, p.x, p.y - 44, 'Your Chain of Fate tears… (' + P.chain + '/3)', '#e0e0e0', 15); Save.write(); },
  // drop the player into a random public server, or host one if none exist
  autoOnline() {
    if (Net.peer) return; G.toastMsg('Searching for a server…', '#9fd8ff');
    Net.scan((items, done) => { if (!done || Net.peer) return; const open = items.filter((q) => (q.players || 0) < Net.MAX_PLAYERS); if (open.length) { const sv = pick(open); Net.joinServer(sv.slot); G.toastMsg('Joined server "' + sv.name + '"', '#69f0ae'); } else { const was = SETTINGS.serverPublic; SETTINGS.serverPublic = true; Net.hostServer(''); SETTINGS.serverPublic = was; G.toastMsg('No public servers yet — you opened a new public server', '#69f0ae'); } });
  },
  // rejoin: return to where you left (if you left alive and outside a boss area) with a five-step shield
  resumeOrHome() { const P = this.profile, L = P.lastPos; if (!L || P.race === 'lost' || !P.tutorialDone || !MAPS[L.map] || P.afkSince) { this.goHome(); return; }
    this.enter(L.map, FreeRoam()); const W = this.W, p = this.player; const Lr = W.map.lair; if (Lr && dist(L.x, L.y, Lr.x, Lr.y) < Lr.r + 150) return; const sp = W.phys.pointBlocked(L.x, L.y, p.r) ? W.freeSpot(L.x, L.y, 0, 400, p.r + 4) : [L.x, L.y]; if (!sp) return;
    p.body.x = p.body.px = sp[0]; p.body.y = p.body.py = sp[1]; this.cam.x = sp[0]; this.cam.y = sp[1]; p.returnShield = 5; p.shieldAcc = 0; p.shieldLast = [sp[0], sp[1]]; this.toastMsg('Welcome back — you return where you left. Shielded until you take 5 steps.', '#80d8ff'); },
  goHome() { const r = this.profile.race; if (this.profile.human && !this.profile.devAll) this.profile.human = false; // Human is dev-only for now
    if (this.profile.human) { this.enter('karakura', FreeRoam()); return; } if (r === 'lost') { this.enter('karakura', LostSoulMode()); return; } if (!this.profile.tutorialDone) { this.enter('training', TutorialMode()); return; } this.enter(RACE_MAP[r], FreeRoam()); },
  respawnPlayer(x, y) {
    const p = this.player, W = this.W; p.dead = false; p.deadT = 0; p.state = 'idle'; p.gripBy = null; p.body.r = p.baseR || p.body.r; p.body.x = p.body.px = x; p.body.y = p.body.py = y; p.body.vx = p.body.vy = 0;
    if (!W.phys.bodies.includes(p.body)) W.phys.addBody(p.body); this.applyStats(p); p.hp = p.maxHp; p.posture = p.maxPosture; p.stamina = 100; p.iframes = 3; FX.ring(W, x, y, '#9fe3ff', 60, 0.5, 5); // 3s spawn protection
  },
  nearNpc() { const p = this.player; if (!p || !this.W) return null; let best = null, bd = 80; for (const n of this.W.npcs) { if (n.deadT > this.W.time) continue; const d = dist(p.x, p.y, n.x, n.y); if (d < bd) { bd = d; best = n; } } return best; },
  nearWalker() { const p = this.player, W = this.W; if (!p || !W || !W.walkers) return null; let best = null, bd = 60; for (const w of W.walkers) { const d = dist(p.x, p.y, w.x, w.y); if (d < bd) { bd = d; best = w; } } return best; },
  interact() { const cp = this.nearCorpse(); if (cp) { this.devour(cp); return; } { const ps = this.nearPlus(); if (ps && this.plusAction()) { this.usePlus(ps); return; } } const n = this.nearNpc();
    if (!n) { const w = this.nearWalker(); if (w && w.talks) { const L = { soulsociety: ['Fine weather for patrol duty.', 'The 11th Division is brawling again…', 'Have you seen the Sokyoku? Gives me chills.', 'Hollows near the cemetery, be careful.', 'Captain says we need more recruits.'], wandenreich: ['For His Majesty.', 'The ice plaza is slippery today.', 'Have you visited the laboratory? I hear they pay well.', 'Stay in formation, soldier.'], tutorial: ['Another lost soul? Welcome.', 'The Senkaimon is to the north.'] }[this.W.mapId] || ['Hello there.']; w.say = pick(L); w.sayT = 3.5; SFX.play('ui'); } return; } SFX.play('ui'); if (['shop', 'trainer', 'lab', 'trial', 'portal', 'gate', 'urahara', 'james'].includes(n.type)) UI.dialogue(n); else this.npcAction(n); },
  npcAction(n) {
    const P = this.profile, gi = this.gradeIdx();
    switch (n.type) {
      case 'board': if (this.profile.race === 'hollow' && !this.profile.arrancar && this.profile.stage < 3) { FX.text(this.W, this.player.x, this.player.y - 44, 'Hollows cannot read the board', '#ff8a80', 14); this.toastMsg('A mindless Hollow can\'t take missions — rip your mask to become an Arrancar first', '#ff8a80'); SFX.play('fail'); break; } UI.board(); break;
      case 'shop': UI.shop(); break;
      case 'trainer': if (P.race === 'shinigami') UI.division(); else UI.skillTree(); break;
      case 'divhouse': UI.divHouse(n); break;
      case 'quest': UI.questKeeper(); break;
      case 'raidshop': UI.raidShop(); break;
      case 'stylemaster': UI.styleMaster(n); break;
      case 'stylist': UI.customize(false); break;
      case 'jeweler': UI.jeweler(n); break; case 'apothecary': UI.apothecary(n); break; case 'market': UI.market(n); break;
      case 'qgiver': UI.questKeeper(n); break;
      case 'aizen': UI.aizen(); break;
      case 'hirako': UI.hirako(); break;
      case 'bank': UI.bank(); break;
      case 'dgate': UI.dgate(); break;
      case 'worldgate': UI.worldGate(); break;
      case 'bonekeeper': UI.bonekeeper(); break;
      case 'trader': UI.trader(); break;
      case 'shinji': UI.shinji(); break;
      case 'wquest': UI.localQuest(n); break;
      case 'lab': UI.lab(); break;
      case 'gate': if (P.race === 'lost') this.toastMsg('The Senkaimon will not open for a Lost Soul. Find your path first.', '#ff8a80'); else { P.tutorialDone = true; Save.write(); this.goHome(); } break;
      case 'urahara': case 'james': UI.dialogue(n); break;
      case 'exit': if (this.W.mapId === 'afk') { this.profile.afkSince = null; Save.write(); this.goHome(); break; } if (this.W.mapId === 'menosforest') { this.enter('hueco', FreeRoam()); const c = MAPS.hueco.menosCrack; if (c) { this.player.body.x = this.player.body.px = c[0] + 150; this.player.body.y = this.player.body.py = c[1] + 150; this.cam.x = this.player.x; this.cam.y = this.player.y; } } else this.goHome(); break;
      case 'guide': { P.tutorialDone = true; Save.write(); const p = this.player; p.iframes = 9; p.state = 'cast'; p.stateT = 1.2; this.toastMsg('"Hold still — off you go!"', '#ffd54f'); SFX.play('transform');
        for (let i = 0; i < 4; i++) this.W.delayed(i * 0.2, () => { FX.ring(this.W, p.x, p.y, '#ffd54f', 40 + i * 30, 0.5, 5); FX.burst(this.W, p.x, p.y, '#fff8e1', 14, 200, 4, 0.6); });
        this.W.delayed(0.9, () => { this.screenFlash = 0.6; this.flashColor = '#ffffff'; }); this.W.delayed(1.1, () => this.goHome()); break; }
      case 'meditate': if (P.unlocks.shikai) this.toastMsg('Your Zanpakuto already answers you.', '#9fe3ff'); else if (gi < 2) this.toastMsg('Reach Grade 3 to begin meditation.', '#ff8a80'); else this.startMeditation(); break;
      case 'portal': this.enter('obby', ObbyMode()); break;
      case 'trial': if (P.unlocks.schrift) this.toastMsg('You already carry a Schrift. Spar anyway!', '#9fe3ff'); if (gi < 3 && !P.unlocks.schrift) { this.toastMsg('Reach Grade 2 to take the Sternritter Trial.', '#ff8a80'); break; } this.enter('arena', DuelMode('trial')); break;
    }
  },
  startVizTrain() { const P = this.profile; if (P.race !== 'shinigami' || !P.unlocks.vizard) { this.toastMsg('Only a Vizard can train their Inner Hollow (fuse a Hōgyoku at Aizen).', '#ff8a80'); return; } if ((P.vizMastery || 0) >= 5) { this.toastMsg('Your Inner Hollow is fully mastered.', '#69f0ae'); return; } if ((P.vizTrainCd || 0) > Date.now()) { this.toastMsg('Rest first — train again in ' + Math.ceil((P.vizTrainCd - Date.now()) / 60000) + ' min.', '#ffcc80'); return; }
    SFX.play('transform'); this.enter('inner', DuelMode('innerhollow')); },
  startVizTrainOld() { const P = this.profile; if (P.race !== 'shinigami' || !P.unlocks.vizard) { this.toastMsg('Only a Vizard can train their Inner Hollow (fuse a Hōgyoku at Aizen).', '#ff8a80'); return; } if ((P.vizMastery || 0) >= 5) { this.toastMsg('Your Inner Hollow is fully mastered.', '#69f0ae'); return; } if ((P.vizTrainCd || 0) > Date.now()) { this.toastMsg('Rest first — train again in ' + Math.ceil((P.vizTrainCd - Date.now()) / 60000) + ' min.', '#ffcc80'); return; }
    const L = P.vizMastery || 0; this.vizTrain = { pos: 0.5, vel: 0, zone: 0.4, zw: 0.26 - L * 0.02, zv: 0.18 + L * 0.035, prog: 0, fail: 0, t: 0 }; this.phase = 'viztrain'; SFX.play('transform'); },
  updateVizTrain(dt) { const v = this.vizTrain; if (!v) return; v.t += dt; const L = this.profile.vizMastery || 0;
    v.vel += (down('Space') ? 1.6 : -1.3) * dt; v.vel *= 0.96; v.pos = clamp(v.pos + v.vel * dt, 0, 1); if (v.pos === 0 || v.pos === 1) v.vel = 0;
    v.zone += v.zv * dt * Math.sin(v.t * (1.3 + L * 0.2)) * 1.4 + (Math.random() - 0.5) * dt * (0.3 + L * 0.1); v.zone = clamp(v.zone, 0, 1 - v.zw);
    const inZ = v.pos >= v.zone && v.pos <= v.zone + v.zw; if (inZ) v.prog = Math.min(1, v.prog + dt / 9); if (!inZ) v.fail = Math.min(1, v.fail + dt / (7 - L * 0.4)); else v.fail = Math.max(0, v.fail - dt * 0.04);
    if (v.prog >= 1) { const P = this.profile; P.vizMastery = Math.min(5, (P.vizMastery || 0) + 1); P.vizTrainCd = Date.now() + 3 * 60000; this.vizTrain = null; this.phase = 'playing'; this.showBanner('INNER HOLLOW SUPPRESSED', 'Vizard Mastery ' + P.vizMastery + ' / 5 — stronger and longer Hollowfication', '#ff1744', 3.5); SFX.play('level'); if (this.player) this.applyStats(this.player); Save.write(); }
    else if (v.fail >= 1) { this.vizTrain = null; this.phase = 'playing'; const p = this.player; if (p) { p.hp = Math.max(1, p.hp - p.maxHp * 0.25); p.stunFor && p.stunFor(1.2, 'HOLLOW TAKEOVER'); FX.ring(this.W, p.x, p.y, '#d50000', 120, 0.6, 10); } this.profile.vizTrainCd = Date.now() + 60000; this.toastMsg('Your Inner Hollow took over… try again in a minute.', '#ff5252'); SFX.play('fail'); }
    if (press('Escape')) { this.vizTrain = null; this.phase = 'playing'; } },
  startMeditation() { this.meditation = { hits: 0, miss: 0, pos: 0, dir: 1, zone: 0.4, w: 0.26, speed: 0.6 }; this.phase = 'meditate'; },
  updateMeditation(dt) {
    const m = this.meditation; m.pos += m.dir * m.speed * dt; if (m.pos > 1) { m.pos = 1; m.dir = -1; } if (m.pos < 0) { m.pos = 0; m.dir = 1; }
    if (press('Space') || press('KeyE') || Input.m1p) {
      if (m.pos >= m.zone && m.pos <= m.zone + m.w) { m.hits++; SFX.play('collect'); m.zone = rand(0.05, 0.7); m.w = Math.max(0.18, m.w - 0.02); m.speed += 0.1; } else { m.miss++; SFX.play('fail'); }
      if (m.hits >= 3) { this.meditation = null; this.profile.awaken = 2; Save.write(); this.enter('inner', DuelMode('inner')); }
      else if (m.miss >= 5) { this.meditation = null; this.phase = 'playing'; this.toastMsg('Your focus breaks… try again.', '#ff8a80'); }
    }
    if (press('Escape')) { this.meditation = null; this.phase = 'playing'; }
  },
});

function FreeRoam() {
  return {
    name: 'free', freeRoam: true,
    spawn() { const M = G.W.map; return M.castleSpawn && G.profile.race === 'hollow' && G.profile.arrancar ? M.castleSpawn : M.townSpawn || M.spawn; }, // Arrancars spawn in Las Noches
    init(W) {
      if (W.mapId === 'karakura') { this.title = 'KARAKURA TOWN'; G.showBanner('KARAKURA TOWN', 'The World of the Living — use your gate move again to return', '#9fe3ff', 3.5); }
      for (const c of W.camps) while (c.members.length < c.count) W.spawnCampMember(c);
      if (W.map.boss) { const left = ((G.profile.bossTimers || {})[W.mapId] || 0) - Date.now(); if (left > 0) W.bossRespawn = left / 1000; else W.spawnBoss(); }
      if (W.mapId === RACE_MAP[G.profile.race]) for (const m of G.profile.missions) { const left = { ...m, need: m.need - m.prog }; G.spawnMissionStuff(left); }
      if (G.profile.race === 'hollow' && !HOLLOW_TYPES[G.profile.htype]) setTimeout(() => UI.hollowType(true), 50);
      else if (G.profile.race !== 'lost' && !G.profile.seenIntro) { G.profile.seenIntro = true; UI.message('Welcome to ' + W.map.name, '<p>Your goal: climb from <b>Grade 5</b> to <b>Elite Grade</b> and unlock your ultimate form.</p><p class="small">Mission Board, shops and trainers are at the hub (safe zone) — talk to NPCs with <kbd>E</kbd>. Reroll from your Inventory (<kbd>I</kbd>). Press <kbd>E</kbd> to interact, <kbd>M</kbd> skill tree, <kbd>L</kbd> quests, <kbd>Tab</kbd> players &amp; servers, <kbd>N</kbd> map, <kbd>I</kbd> inventory. Raids open every 5 minutes (<kbd>Enter</kbd>).</p>'); }
    },
    update(dt) {
      const W = G.W;
      for (const f of W.fighters) if (f.escortFor && !f.dead) { if (f.state === 'downed') continue; if (dist(f.x, f.y, f.dest[0], f.dest[1]) < 100) { const m = G.profile.missions.find((x) => x.id === f.escortFor); if (m) { m.prog = m.need; m.done = true; G.completeMission(m); G.profile.missions = G.profile.missions.filter((x) => !x.done); } f.escortFor = null; f.ally = false; f.ai.objective = null; FX.text(W, f.x, f.y - 30, 'Thank you!', '#69f0ae', 16); W.delayed(2, () => { f.dead = true; W.phys.removeBody(f.body); }); } else f.ai.objectiveOverride = dist(f.x, f.y, G.player.x, G.player.y) < 220 ? f.dest : null; }
      for (const m of G.profile.missions) if (m.type === 'visit' && !m.done && m.map === W.mapId) { const L = (W.map.labels || []).find((l) => l[0] === m.place); if (L && dist(G.player.x, G.player.y, L[1], L[2]) < 700) { m.prog = m.need; m.done = true; SFX.play('level'); G.toastMsg('Reached ' + m.place + '!', '#80deea'); G.completeMission(m); G.profile.missions = G.profile.missions.filter((x) => !x.done); Save.write(); } }
      for (const m of G.profile.missions) if (m.type === 'patrol' && m.points && !m.done) { const pt = m.points[m.prog]; if (pt && dist(G.player.x, G.player.y, pt[0], pt[1]) < 140) { m.prog++; SFX.play('collect'); G.toastMsg('Outpost checked (' + m.prog + '/' + m.need + ')', '#80deea'); if (m.prog >= m.need) { m.done = true; G.completeMission(m); G.profile.missions = G.profile.missions.filter((x) => !x.done); } Save.write(); } }
      // falling into the Menos Forest through the crack in Hueco Mundo's floor
      if (W.map.menosCrack && !G.falling && dist(G.player.x, G.player.y, W.map.menosCrack[0], W.map.menosCrack[1]) < 70) { G.falling = true; const p = G.player; p.state = 'cast'; p.stateT = 1.4; p.iframes = 3; SFX.play('fail'); FX.shake(10); G.startCine('move', 'The sand gives way…', '#b388ff', 1.3, ['The floor cracks open…', 'MENOS FOREST']); setTimeout(() => { G.falling = false; G.enter('menosforest', MenosForestMode()); }, 1300); }
      { G.zoneT = (G.zoneT || 0) - dt; if (G.zoneT <= 0) { G.zoneT = 0.6; const regs = (W.map.labels || []).filter((l) => l[4] === 'region' && l[5]); if (regs.length) { const p = G.player, l = regs.reduce((b, q) => (dist(q[1], q[2], p.x, p.y) < dist(b[1], b[2], p.x, p.y) ? q : b), regs[0]); const inCore = W.map.city ? dist(p.x, p.y, W.map.city.x, W.map.city.y) < W.map.city.R3 : dist(p.x, p.y, W.map.ring[0], W.map.ring[1]) < (W.map.coreR || 3000);
        const zn = inCore ? '__hub' : l[0]; if (zn !== G.zoneName) { G.zoneName = zn; if (!inCore) { const pl = G.profile.level || 1, low = pl < l[5][0] - 4; G.showBanner(l[0].toUpperCase(), 'Recommended Lv ' + l[5][0] + '–' + l[5][1] + (low ? ' · DANGER: enemies far above your level' : ''), low ? '#ff5252' : '#ffd54f', 2.6); } } } } }
      { G.posT = (G.posT || 0) - dt; if (G.posT <= 0 && G.player && G.player.alive && ['soulsociety', 'hueco', 'wandenreich', 'karakura'].includes(W.mapId)) { G.posT = 2; const p = G.player, L2 = W.map.lair, inBoss = (L2 && dist(p.x, p.y, L2.x, L2.y) < L2.r + 150) || (W.boss2 && !W.boss2.dead && dist(p.x, p.y, W.boss2.x, W.boss2.y) < 900); G.profile.lastPos = inBoss ? null : { map: W.mapId, x: Math.round(p.x), y: Math.round(p.y) }; } }
      G.uraharaTick(dt);
      G.raidClock -= dt; if (G.raidClock <= 0 && !G.W.raidEv) { G.raidClock = CONFIG.raid.interval; G.startRaidEvent(); } if (G.W.raidEv) G.updateRaidEvent(dt);
    },
    objectiveFor(f) { if (f.escortFor && f.ai.objectiveOverride) return f.ai.objectiveOverride; return null; },
    onKill(f) { if (f.escortFor) { G.profile.missions = G.profile.missions.filter((m) => m.id !== f.escortFor); G.toastMsg('Escort failed — the villager was gripped.', '#ff5252'); SFX.play('fail'); } },
  };
}

function LostSoulMode() {
  const tg = () => G.W.npcs.filter((n) => n.type === 'urahara' || n.type === 'james');
  return {
    name: 'lostsoul', title: 'KARAKURA TOWN', sub: 'A Lost Soul — find Urahara, find James across the bridge, or pull your Chain',
    spawn() { const M = G.W.map; return M.castleSpawn && G.profile.race === 'hollow' && G.profile.arrancar ? M.castleSpawn : M.townSpawn || M.spawn; }, // Arrancars spawn in Las Noches
    init(W) { const M = W.map; for (const [type, pos, name] of [['urahara', M.urahara, 'Urahara'], ['james', M.james, 'James the Quincy']]) if (pos && !W.npcs.some((q) => q.type === type)) { W.npcs.push({ type, x: pos[0], y: pos[1], name }); W.phys.addStatic({ circle: true, cx: pos[0], cy: pos[1], r: 18, style: 'npc', kind: 'npc' }); } if (!G.profile.seenLost) { G.profile.seenLost = true; Save.write(); setTimeout(() => UI.message('A Lost Soul', '<p>You died, and now you wander. Three paths lie before you:</p><div class="list"><div class="item"><b style="color:#4fc3f7">Shinigami</b><span class="small">Find Urahara outside Urahara Shop on the north side of town.</span></div><div class="item"><b style="color:#82b1ff">Quincy</b><span class="small">Find James on the other side of town — cross the river bridge to the south.</span></div><div class="item"><b style="color:#b388ff">Hollow</b><span class="small">Pull your Chain of Fate three times (press C).</span></div></div><p class="small">Every path asks you to confirm first — the choice is permanent. The combat tutorial comes after you choose.</p>'), 400); } },
    update(dt) { G.prompt = ''; },
    hud() { const P = G.profile, x = 12, y = 130; ctx.fillStyle = 'rgba(20,20,28,.8)'; rr(x, y, 300, 86, 10); ctx.fill(); txt('FIND YOUR PATH', x + 12, y + 14, 12, '#ffd54f', 'left');
      txt('◆ Shinigami — Urahara, at Urahara Shop (north)', x + 12, y + 33, 10, '#4fc3f7', 'left'); txt('◆ Quincy — James, over the river bridge (south)', x + 12, y + 50, 10, '#82b1ff', 'left'); txt('◆ Hollow — pull your Chain [C]  (' + (P.chain || 0) + '/3)', x + 12, y + 67, 10, '#b388ff', 'left');
      for (const n of tg()) { const z = G.cam.z, sx = (n.x - G.cam.x) * z + CW / 2, sy = (n.y - G.cam.y) * z + CH / 2; if (sx > 30 && sx < CW - 30 && sy > 30 && sy < CH - 30) continue; const a = Math.atan2(sy - CH / 2, sx - CW / 2), ex = CW / 2 + Math.cos(a) * Math.min(CW, CH) * 0.4, ey = CH / 2 + Math.sin(a) * Math.min(CW, CH) * 0.4; ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = n.type === 'urahara' ? '#4fc3f7' : '#82b1ff'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.restore(); txt(n.name, ex, ey + 18, 10, '#fff'); } },
    onPlayerKilled() { G.toastMsg('Respawning in 2s…', '#ff8a80'); setTimeout(() => { if (G.mode === this) { const s2 = G.W.map.townSpawn || G.W.map.spawn; G.respawnPlayer(s2[0], s2[1]); } }, 2000); },
  };
}

// ---- Urahara's basement: spar with Urahara or a captain for EXP ----
const SPAR_PARTNERS = [
  { id: 'urahara', name: 'Kisuke Urahara', lvl: 8, diff: 'hard', hp: 520, dmg: 0.8, xp: 160, form: 'bankai', element: 'Weight', look: { race: 'shinigami', style: 'sword', color: '#ffdbac', outfit: '#263238', cape: 'Long Coat', capeColor: '#2e7d32', hair: 'Short', hairColor: '#fdd835', hat: 'Bandana' }, skills: ['byakurai'] },
  { id: 'yoruichi', name: 'Yoruichi Shihoin', lvl: 10, diff: 'hard', hp: 600, dmg: 0.9, xp: 280, form: 'shikai', element: 'Lightning', look: { race: 'shinigami', style: 'fists', color: '#8d5524', outfit: '#212121', hair: 'Ponytail', hairColor: '#6a1b9a' }, skills: ['flashstep'] },
  { id: 'byakuya', name: 'Captain Byakuya', lvl: 12, diff: 'hard', hp: 760, dmg: 1.0, xp: 420, form: 'bankai', element: 'Ash', look: { race: 'shinigami', style: 'sword', color: '#ffdbac', outfit: '#1b1b24', cape: 'Haori', capeColor: '#fafafa', hair: 'Long', hairColor: '#212121', hat: 'Headband' }, skills: ['byakurai', 'flashstep'] },
  { id: 'kenpachi', name: 'Captain Kenpachi', lvl: 15, diff: 'hard', hp: 1000, dmg: 1.2, xp: 650, form: 'bankai', element: 'Berserk', look: { race: 'shinigami', style: 'sword', color: '#e0ac69', outfit: '#1b1b24', cape: 'Haori', capeColor: '#fafafa', hair: 'Spiky', hairColor: '#212121' }, skills: ['getsuga'] },
];
function BasementMode(pid) {
  const D = SPAR_PARTNERS.find((q) => q.id === pid) || SPAR_PARTNERS[0];
  return {
    name: 'basement', title: 'UNDERGROUND TRAINING GROUND', sub: 'Spar with ' + D.name + ' — down them to earn EXP. Ladder (south) to leave.', opp: null, pause: 0, wins: 0,
    spawn() { return G.W.map.spawn; },
    init(W) { this.spawnOpp(); },
    spawnOpp() { const W = G.W, s = W.map.spawnB; if (this.opp) { const i = W.fighters.indexOf(this.opp); if (i >= 0) W.fighters.splice(i, 1); }
      const lvl = D.lvl + G.gradeIdx(); this.opp = W.addFighter({ provoked: true, kind: 'rival', x: s[0], y: s[1], team: 'enemy', lvl, diff: D.diff, hp: D.hp + G.gradeIdx() * 120, dmgMul: D.dmg * (1 + G.gradeIdx() * 0.08), name: D.name, skills: D.skills, isRival: true, leash: 9999, aiForm: D.form, element: D.element, ...D.look });
      this.opp.maxPosture = this.opp.posture = 220 + G.gradeIdx() * 30; this.opp.home = { x: s[0], y: s[1] }; this.opp.ai.D = { react: 0.25, parry: 0.24, block: 0.42, aggro: 2000, feint: 0.12, skill: 0.45 }; FX.ring(W, s[0], s[1], '#ffffff', 70, 0.5, 5); },
    update(dt) { G.prompt = ''; if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { const sp = G.W.map.spawn; G.respawnPlayer(sp[0], sp[1]); this.spawnOpp(); G.showBanner('ROUND ' + (this.wins + 1), D.name + ' is ready', '#ffd54f', 1.4); } } },
    onDowned(f) { if (this.pause > 0) return;
      if (f === this.opp) { this.wins++; const xp = Math.round(D.xp * (1 + G.gradeIdx() * 0.25)); G.addXp(xp); this.opp.noRecover = true; G.showBanner('SPAR WON', '+' + xp + ' EXP from ' + D.name, '#69f0ae', 2); SFX.play('level'); this.pause = 2.5; Save.write(); }
      else if (f === G.player) { G.addXp(Math.round(D.xp * 0.15)); G.showBanner('YOU WERE BEATEN', '"Again!" — consolation +' + Math.round(D.xp * 0.15) + ' EXP', '#ff8a80', 2); this.pause = 2.5; } },
    onPlayerKilled() { this.onDowned(G.player); },
    hud() { const x = 12, y = 130; ctx.fillStyle = 'rgba(20,20,28,.8)'; rr(x, y, 260, 52, 10); ctx.fill(); txt('SPARRING · ' + D.name, x + 12, y + 16, 12, '#ffd54f', 'left'); txt('Wins: ' + this.wins + '  ·  ' + D.xp + ' EXP per win', x + 12, y + 36, 11, '#ddd', 'left'); },
  };
}

function TutorialMode() {
  const S = () => G.stats; const sp = MAPS.training.spawn;
  // nothing exists in the void until the lesson needs it
  const spawnFor = (step) => { const W = G.W, p = G.player;
    if (step === 1) { for (const dx of [-70, 70]) W.addFighter({ kind: 'dummy', x: p.x + dx, y: p.y - 180, team: 'dummy', noAI: true, name: 'Training Dummy' }); }
    if (step === 5) { W.props.push(new Prop(W, 'crate', p.x + 120, p.y - 60), new Prop(W, 'crate', p.x + 160, p.y - 40), new Prop(W, 'barrel', p.x - 260, p.y - 80)); }
    if (step === 9) { const gx = p.x, gy = p.y - 260; W.npcs.push({ type: 'guide', x: gx, y: gy, name: 'Hell Butterfly Guide' }); W.phys.addStatic({ circle: true, cx: gx, cy: gy, r: 18, style: 'npc', kind: 'npc' }); }
    for (const f of W.fighters) if (f.dummy || f.kind === 'fishbone') FX.ring(W, f.x, f.y, '#ffffff', 50, 0.5, 4); FX.burst(W, p.x, p.y - 150, '#ffffff', 20, 200, 5, 0.6); SFX.play('collect'); };
  const near = (fn) => { const p = G.player; let best = null, bd = 1e9; for (const o of fn()) { const d = dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; best = o; } } return best; };
  const dummy = () => near(() => G.W.fighters.filter((f) => f.dummy)), hollow = () => G.W.fighters.find((f) => f.kind === 'fishbone' && !f.dead) || null;
  const crate = () => { const p = near(() => G.W.props.filter((q) => !q.dead && q.type !== 'boulder').map((q) => ({ x: q.body.x, y: q.body.y }))); return p; };
  const gate = () => G.W.npcs.find((n) => n.type === 'guide');
  const steps = [
    { t: 'Move with W A S D. You always face the mouse cursor.', key: 'WASD', ok: () => (S().moved || 0) > 320 },
    { t: 'Walk to a Training Dummy and Left-Click 4 times for a full combo.', key: 'LMB', ok: () => (S().dummyHits || 0) >= 4, target: dummy },
    { t: 'Press R for a CRITICAL strike (or hold Left Click, then release).', key: 'R', ok: () => (S().crit || 0) >= 1, target: dummy },
    { t: 'Press Q to dash twice. Tip: learn Shunpo in the Speed tree (M, 1 SP) to upgrade it.', key: 'Q', ok: () => (S().dash || 0) >= 2 },
    { t: 'Smash a crate for loot. Red barrels explode — keep your distance!', key: 'LMB', ok: () => (S().crate || 0) >= 1, target: crate },
    { t: 'A Hollow appears! Hold F to BLOCK. Tap F just before a hit to PARRY.', key: 'F', ok: () => (S().block || 0) + (S().parry || 0) >= 1, target: hollow },
    { t: 'Defeat the Hollow — Hollows are purified instantly (hold B to GRIP other foes).', key: 'LMB', ok: () => (S().kill || 0) >= 1 || !hollow(), target: hollow }, // any defeat of the Hollow counts (grip, purify, barrel, bleed)
    { t: 'Press M to open the Skill Tree. Spend SP there to learn moves.', key: 'M', ok: () => (S().tree || 0) >= 1 },
    { t: 'Training complete! A guide has appeared — talk to them (E) and they will send you to your world.', key: 'E', ok: () => false, target: gate },
  ];
  return {
    name: 'tutorial', title: 'FORT ADAMS', sub: 'The training fort at the edge of the Rukongai. Learn to fight as a ' + G.profile.race + ' — or press Skip (top right)', step: 0, lx: 0, ly: 0, spawned: false,
    init(W) { this.lx = G.player.x; this.ly = G.player.y; },
    update(dt) {
      if (this.made !== this.step) { this.made = this.step; if ([1, 5, 9].includes(this.step)) spawnFor(this.step); }
      const p = G.player; G.stats.moved = (G.stats.moved || 0) + dist(p.x, p.y, this.lx, this.ly); this.lx = p.x; this.ly = p.y;
      if (this.step === 6 && !this.spawned) { this.spawned = true; const f = G.W.addFighter({ kind: 'fishbone', x: G.player.x + 200, y: G.player.y - 200, team: 'enemy', lvl: 1, diff: 'easy', hp: 55, dmgMul: 0.45 }); f.home = { x: f.x, y: f.y }; G.stats.block = 0; G.stats.parry = 0; FX.ring(G.W, f.x, f.y, '#ff5252', 80, 0.6, 6); SFX.play('fail'); }
      // the Hollow died before the block lesson was done (combo, barrel, bleed…): send a fresh one instead of leaving you stuck
      if (this.step === 6 && this.spawned && !hollow() && !steps[6].ok()) { this.spawned = false; G.toastMsg('Another Hollow is coming — block its attack first (hold F)', '#ffcc80'); }
      if (this.step < steps.length - 1 && steps[this.step].ok()) { this.step++; SFX.play('collect'); FX.ring(G.W, p.x, p.y, '#69f0ae', 60, 0.4, 4); G.addXp(15); G.toastMsg('Step complete!', '#69f0ae'); if (this.step === steps.length - 1) { G.showBanner('TUTORIAL COMPLETE', 'A Senkaimon opens before you', '#69f0ae'); G.profile.tutorialDone = true; Save.write(); } }
      G.prompt = '';
    },
    hud() {
      const x = 12, y = 130, w = 300; ctx.fillStyle = 'rgba(20,30,56,.78)'; rr(x, y, w, 30 + steps.length * 17, 10); ctx.fill();
      txt('TUTORIAL ' + (this.step + 1) + '/' + steps.length, x + 12, y + 14, 12, '#ffd54f', 'left');
      steps.forEach((s, i) => { const done = i < this.step, cur = i === this.step; txt((done ? '✓ ' : cur ? '▶ ' : '• ') + '[' + s.key + '] ' + s.t.split('.')[0].slice(0, 40), x + 12, y + 32 + i * 17, 10, done ? '#69f0ae' : cur ? '#ffffff' : '#7f8aa3', 'left'); });
      const s = steps[this.step]; ctx.fillStyle = 'rgba(13,20,38,.85)'; const tw = Math.min(CW - 40, 640); rr(CW / 2 - tw / 2, CH - 150, tw, 40, 12); ctx.fill(); ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; ctx.stroke(); txt(s.t, CW / 2, CH - 130, 14, '#fff');
      const tg = s.target && s.target(); if (tg) { const z = G.cam.z, sx = (tg.x - G.cam.x) * z + CW / 2, sy = (tg.y - G.cam.y) * z + CH / 2; const bob = Math.sin(performance.now() / 150) * 5;
        if (sx > 20 && sx < CW - 20 && sy > 20 && sy < CH - 20) { ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(sx, sy - 34 + bob); ctx.lineTo(sx - 10, sy - 50 + bob); ctx.lineTo(sx + 10, sy - 50 + bob); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0d1426'; ctx.lineWidth = 2; ctx.stroke(); }
        else { const a = Math.atan2(sy - CH / 2, sx - CW / 2), ex = CW / 2 + Math.cos(a) * Math.min(CW, CH) * 0.4, ey = CH / 2 + Math.sin(a) * Math.min(CW, CH) * 0.4; ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0d1426'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); } }
    },
    onPlayerKilled() { G.toastMsg('Respawning in 2s…', '#ff8a80'); setTimeout(() => { if (G.mode === this) G.respawnPlayer(sp[0], sp[1]); }, 2000); },
  };
}

// --- AFK World: auto-fight training dummies of your level; rewards every minute, and while you are offline ---
function AfkMode() {
  return { name: 'afk', title: 'AFK WORLD', sub: 'You fight on your own here. Rewards every minute — and while you are offline (up to 8h).', spawn() { return G.W.map.spawn; }, t: 0, pay: 0, save: 0,
    init(W) { G.profile.afkSince = Date.now(); Save.write(); for (let i = 0; i < 5; i++) this.spawnFoe(W); G.toastMsg('AFK World: your fighter battles automatically. Move to take control.', '#b388ff'); },
    spawnFoe(W) { const a = Math.random() * TAU, d = rand(250, 600), lv = Math.max(1, (G.profile.level || 1) - 2); const f = W.addFighter({ kind: pick(['hollow', 'fishbone', 'h_' + pick(Object.keys(HOLLOW_TYPES))]), x: 1200 + Math.cos(a) * d, y: 1200 + Math.sin(a) * d, team: 'wild', lvl: lv }); f.home = { x: f.x, y: f.y }; f.leash = 9999; f.afkFoe = true; f.dmgMul *= 0.5; },
    update(dt) { const W = G.W, p = G.player; G.prompt = ''; if (!p) return; this.t += dt; this.save += dt; if (this.save > 10) { this.save = 0; G.profile.afkSince = Date.now(); Save.write(); }
      if (W.fighters.filter((f) => f.afkFoe && !f.dead).length < 5 && Math.random() < dt * 0.8) this.spawnFoe(W);
      if (p.alive && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.02 * dt); p.reiatsu = Math.min(p.maxReiatsu, p.reiatsu + 4 * dt);
      this.pay += dt; if (this.pay >= 60) { this.pay = 0; const r = G.afkRate(); G.addXp(r.xp); G.addKan(r.kan); G.toastMsg('AFK reward: +' + r.xp + ' XP · +' + r.kan + ' Kan', '#b388ff'); } },
    // auto-pilot: if you are not pressing anything, walk to the nearest foe and fight
    drive(it) { const W = G.W, p = G.player; if (!p || !p.alive) return; let t = null, bd = 1e9; for (const f of W.fighters) if (f.afkFoe && f.alive && !f.dead) { const d = dist(f.x, f.y, p.x, p.y); if (d < bd) { bd = d; t = f; } } if (!t) return;
      const a = Math.atan2(t.y - p.y, t.x - p.x); it.aim = a; if (bd > p.r + t.r + 40) { it.mx = Math.cos(a); it.my = Math.sin(a); } else { it.mx = it.my = 0; it.m1 = true; it.m1p = Math.random() < 0.25; } if (t.state === 'downed') { it.grip = true; } },
    hud() { const r = G.afkRate(); txt('AFK WORLD · +' + r.xp + ' XP & +' + r.kan + ' Kan per minute · next in ' + Math.ceil(60 - this.pay) + 's · offline rewards up to 8h', CW / 2, 92, 12, '#b388ff'); },
    onPlayerKilled() { setTimeout(() => { if (G.mode === this) { const s2 = G.W.map.spawn; G.respawnPlayer(s2[0], s2[1]); } }, 1500); },
  };
}

// --- Menos Forest: the dark forest beneath Hueco Mundo, crawling with Gillian ---
function MenosForestMode() {
  return { name: 'menosforest', title: 'MENOS FOREST', sub: 'Dozens of Menos Grande roam the dark. Climb out at the light (south).', spawn() { return G.W.map.spawn; },
    init(W) { for (const c of W.camps) while (c.members.length < c.count) W.spawnCampMember(c); FX.burst(W, G.player.x, G.player.y, '#b39ddb', 40, 300, 6, 0.9); FX.shake(14); G.toastMsg('You crash down into the Menos Forest!', '#b388ff'); },
    update(dt) { G.prompt = ''; const W = G.W; for (const c of W.camps) { c.members = c.members.filter((m) => !m.dead); c.t -= dt; if (c.members.length < c.count && c.t <= 0) { c.t = 20; if (dist(G.player.x, G.player.y, c.x, c.y) > 700) W.spawnCampMember(c); } } },
    hud() { txt('MENOS FOREST · Menos remaining nearby: ' + G.W.fighters.filter((f) => !f.dead && f.kind === 'menos').length, CW / 2, 92, 12, '#b39ddb'); },
    onPlayerKilled() { G.toastMsg('Respawning at the light in 2s…', '#ff8a80'); setTimeout(() => { if (G.mode === this) { const s2 = G.W.map.spawn; G.respawnPlayer(s2[0], s2[1]); } }, 2000); },
  };
}

// --- Ranked 1v1, Shikai spirit (Inner World) and Quincy trial share this duel mode ---
function DuelMode(kind) {
  const P = G.profile; const isRanked = kind === 'ranked';
  const oppElo = isRanked ? Math.round(P.elo + rand(-80, 80)) : 0; const OPP_NAMES = ['Kaito', 'Rin', 'Haru', 'Sora', 'Mei', 'Ren', 'Yuki', 'Daichi', 'Akane', 'Shiro', 'Kenji', 'Hana']; const oppNick = pick(OPP_NAMES); const lvl = isRanked ? clamp(Math.round((oppElo - 850) / 90), 1, 12) : 3 + G.gradeIdx();
  const diff = isRanked ? (oppElo < 1250 ? 'easy' : oppElo < 1600 ? 'normal' : 'hard') : 'normal';
  return {
    name: kind, title: isRanked ? 'RANKED 1v1 — ' + G.rankName() : kind === 'innerhollow' ? 'INNER HOLLOW' : kind === 'inner' ? 'INNER WORLD' : 'STERNRITTER TRIAL', sub: isRanked ? 'Opponent ELO ' + oppElo + ' • Down your rival twice to win' : kind === 'innerhollow' ? 'Your Hollow wears your face. Beat it down to take its power.' : kind === 'inner' ? 'Defeat your Zanpakuto spirit to learn its name' : 'Defeat the Wandenreich elite to earn a Schrift',
    rounds: { p: 0, o: 0 }, opp: null, over: false, pause: 0, playerTeam: 'player', intro: isRanked ? 3.4 : 0, roundT: 75, oppElo, oppNick,
    spawn() { return MAPS[G.W.mapId].spawn; },
    init(W) {
      const sp = W.map.spawnB; let o;
      if (kind === 'inner') o = { kind: 'spirit', name: 'Zanpakuto Spirit', lvl: Math.max(1, lvl - 2), diff: 'easy', hp: 260 + G.gradeIdx() * 40, dmgMul: 0.6, skills: ['getsuga'] };
      else if (kind === 'innerhollow') { const L = P.vizMastery || 0; o = { kind: 'rival', race: 'shinigami', name: 'Inner Hollow', lvl: lvl + 2 + L, diff: L >= 3 ? 'hard' : 'normal', hp: 380 + G.gradeIdx() * 60 + L * 120, dmgMul: 0.8 + L * 0.08, aiForm: 'shikai', element: P.element && P.element !== 'None' ? P.element : 'Zangetsu',
        color: '#f5f5f5', outfit: '#f5f5f5', hair: P.hair, hairColor: '#fafafa', gender: P.gender, eyeColor: '#ffd600', eyeStyle: P.eyeStyle, browStyle: P.browStyle, mouthStyle: 'Grin', cape: P.cape, capeColor: '#212121', wshape: weaponOf(P) && weaponOf(P)[1] || 'katana', bladeCol: '#212121', vizMask: (P.vizMasks || []).includes(P.vizMask) ? P.vizMask : 'Ichigo', skills: ['cero', 'getsuga'] }; }
      else if (kind === 'trial') o = { kind: 'elite', name: 'Sternritter Elite', lvl, diff, aiForm: 'schrift' };
      else { o = { ...G.makeRival('karakura', lvl), lvl, diff }; o.name = oppNick + ' · ' + G.rankName(oppElo); o.element = pick(raceElemList(o.race || 'shinigami').filter((e) => EKIT[e])); o.aiForm = o.race === 'quincy' ? (lvl >= 6 ? 'volt' : 'schrift') : o.race === 'hollow' ? (lvl >= 6 ? 'segunda' : 'full') : (lvl >= 6 ? 'bankai' : 'shikai'); }
      this.opp = W.addFighter({ x: sp[0], y: sp[1], team: 'enemy', ...o, kind: o.kind || 'rival', leash: 9999, provoked: true }); this.opp.home = { x: sp[0], y: sp[1] };
      this.opp.ai.D = { ...CONFIG.ai[diff], aggro: 2000 }; if (kind === 'innerhollow') { this.opp.buffs.vizard = 'on'; this.opp.form = 'shikai'; this.opp.formT = Infinity; this.opp.invertLook = true; G.showBanner('INNER HOLLOW', '"Oi, King… let\'s see if you can ride me."', '#d50000', 3); }
    },
    update(dt) {
      G.prompt = '';
      if (isRanked && !this.over) {
        if (this.intro > 0) { this.intro -= dt; G.banner = null; const W = G.W, a = W.map.spawn, b = W.map.spawnB; for (const [f, s] of [[G.player, a], [this.opp, b]]) { f.body.x = f.body.px = s[0]; f.body.y = f.body.py = s[1]; f.body.vx = f.body.vy = 0; f.iframes = 0.3; f.atk = null; if (f.state === 'attack') f.state = 'idle'; } this.opp.ai.atkCd = 0.6; if (this.intro <= 0) { SFX.play('heavy'); FX.shake(6); for (const f of [G.player, this.opp]) { f.iframes = 1.2; FX.ring(G.W, f.x, f.y, '#fff59d', 50, 0.6, 5); } } }
        else if (this.pause <= 0) { this.roundT -= dt; if (this.roundT <= 0) { const pr = G.player.hp / G.player.maxHp, orr = this.opp.hp / this.opp.maxHp; G.showBanner('TIME!', pr >= orr ? 'You win the round on health' : 'Rival wins the round on health', '#ffd54f', 1.6); this.onDowned(pr >= orr ? this.opp : G.player, true); } }
      }
      if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0 && !this.over) this.resetRound(); }
      if (kind === 'inner') G.innerMood = this.opp ? 1 - this.opp.hp / this.opp.maxHp : 0;
    },
    resetRound() { this.roundT = 75; G.player.reiatsu = Math.max(G.player.reiatsu, 50); if (this.opp) this.opp.reiatsu = Math.max(this.opp.reiatsu, 50); if (isRanked) this.intro = 2.2; const W = G.W, a = W.map.spawn, b = W.map.spawnB; G.respawnPlayer(a[0], a[1]); const o = this.opp; o.recover(); o.hp = o.maxHp; o.body.x = b[0]; o.body.y = b[1]; o.body.vx = o.body.vy = 0; G.showBanner('ROUND ' + (this.rounds.p + this.rounds.o + 1), 'Fight!', '#ffd54f', 1.5); },
    onDowned(f, timeout) {
      if (this.over || this.pause > 0) return;
      if (f === this.opp) this.rounds.p++; else if (f === G.player) this.rounds.o++; else return;
      const need = isRanked ? 2 : 1;
      if (this.rounds.p >= need) this.finish(true); else if (this.rounds.o >= need) this.finish(false); else this.pause = 1.8;
      if (f === this.opp && !timeout) this.opp.noRecover = true;
    },
    hud() { if (!isRanked) return; const P = G.profile, cx = CW / 2;
      const pip = (n, x, col) => { for (let i = 0; i < 2; i++) { ctx.fillStyle = i < n ? col : 'rgba(255,255,255,.15)'; ctx.save(); ctx.translate(x + i * 16, 82); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore(); } };
      ctx.fillStyle = 'rgba(10,10,14,.8)'; ctx.fillRect(cx - 230, 60, 460, 40); txt((P.name || 'You') + ' · ' + G.rankName() + ' ' + P.elo, cx - 40, 72, 12, '#b3e5fc', 'right'); txt(oppNick + ' · ' + G.rankName(oppElo) + ' ' + oppElo, cx + 40, 72, 12, '#ffcdd2', 'left'); pip(this.rounds.p, cx - 120, '#4fc3f7'); pip(this.rounds.o, cx + 104, '#ff5252'); { const bar = (f, x0, col) => { if (!f) return; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x0, 104, 200, 10); ctx.fillStyle = col; ctx.fillRect(x0, 104, 200 * clamp(f.hp / f.maxHp, 0, 1), 10); ctx.fillStyle = '#ffd54f'; ctx.fillRect(x0, 115, 200 * clamp(f.posture / f.maxPosture, 0, 1), 3); if (f.form) txt(FORMS[f.form].name + (f.element ? ' · ' + f.element : ''), x0 + 100, 126, 10, FORMS[f.form].color); }; bar(G.player, cx - 230, '#4fc3f7'); bar(this.opp, cx + 30, '#ff5252'); } txt(this.intro > 0 || this.over ? '—' : fmtTime(this.roundT), cx, 84, 15, this.roundT < 15 ? '#ff5252' : '#fff');
      if (this.intro > 0) { const n = Math.ceil(this.intro - 0.4); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, CH * 0.33, CW, 120); txt('VS', cx, CH * 0.33 + 26, 18, '#ffd54f'); txt((P.name || 'You').toUpperCase(), cx - 160, CH * 0.33 + 26, 22, '#4fc3f7'); txt(oppNick.toUpperCase(), cx + 160, CH * 0.33 + 26, 22, '#ff5252'); txt(n > 0 ? String(n) : 'FIGHT!', cx, CH * 0.33 + 78, n > 0 ? 44 : 50, n > 0 ? '#fff' : '#ffd54f'); }
    },
    onPlayerKilled() { if (!this.over) this.finish(false); },
    finish(win) {
      this.over = true; const P = G.profile; G.player.iframes = 99; if (this.opp) this.opp.ai.D = { ...this.opp.ai.D, aggro: 0 };
      if (isRanked) {
        const exp = 1 / (1 + Math.pow(10, (oppElo - P.elo) / 400)); P.rankStreak = win ? Math.max(0, P.rankStreak || 0) + 1 : Math.min(0, P.rankStreak || 0) - 1; const streakBonus = win && P.rankStreak >= 3 ? Math.min(10, P.rankStreak * 2) : 0; const delta = Math.round(CONFIG.ranked.k * ((win ? 1 : 0) - exp)) + streakBonus; P.rankHist = [{ win, delta, opp: oppNick, oppElo, score: this.rounds.p + '-' + this.rounds.o }, ...(P.rankHist || [])].slice(0, 6); const before = G.rankName(); P.elo += delta; if (win) { P.wins++; P.rankedWins++; G.questEvent('rankedWin'); G.addXp(150); P.kan += 80; } else P.losses++;
        const after = G.rankName(); if (!P.titles.includes(after + ' Duelist')) P.titles.push(after + ' Duelist');
        UI.result(win ? 'RANKED WIN' : 'RANKED LOSS', 'ELO ' + (delta >= 0 ? '+' : '') + delta + ' → ' + P.elo + ' (' + after + ')' + (after !== before ? '<br><b>New rank: ' + after + '!</b> Title unlocked.' : '') + (streakBonus ? '<br><span style="color:#ffd54f">Win streak ' + P.rankStreak + '! +' + streakBonus + ' bonus ELO</span>' : '') + '<br>Score ' + this.rounds.p + ' – ' + this.rounds.o + ' vs ' + oppNick + '<br>Record ' + P.wins + 'W / ' + P.losses + 'L', win, true); { const pnl = ov.querySelector('.panel'); if (pnl) { pnl.insertAdjacentHTML('beforeend', '<button class="btn green" data-game-action="again">Queue again</button>'); UI.bind({ home: () => G.goHome(), again: () => UI.rankedQueue() }); } }
      } else if (kind === 'innerhollow') {
        if (win) { P.vizMastery = Math.min(5, (P.vizMastery || 0) + 1); P.vizTrainCd = Date.now() + 3 * 60000; G.addXp(200 + P.vizMastery * 60); UI.result('INNER HOLLOW SUBDUED', 'You beat your Hollow into submission.<br><b>Vizard Mastery ' + P.vizMastery + ' / 5</b> — +3% damage per level and a longer Vizard gauge.', true); }
        else { P.vizTrainCd = Date.now() + 60000; UI.result('YOUR HOLLOW TOOK OVER', 'It nearly took your body. Rest and try again in a minute.', false); }
      } else if (kind === 'inner') {
        if (win) { P.unlocks.shikai = true; P.awaken = 3; G.addXp(250); const mv = G.grantPartialMoves(); UI.result('SHIKAI UNLOCKED', 'Your Zanpakuto tells you its name.<br>Press <kbd>J</kbd> to release Shikai — it grants two moves: <b>' + mv + '</b> (all three once you reach Bankai). Getsuga Tensho is now learnable in the Race tree.', true); }
        else { UI.result('THE SPIRIT REJECTS YOU', 'Your spirit waits for you. Try again right away.', false); const pnl = ov.querySelector('.panel'); pnl.insertAdjacentHTML('beforeend', '<button class="btn green" data-game-action="retry">Retry the Inner World</button>'); UI.bind({ home: () => G.goHome(), retry: () => G.enter('inner', DuelMode('inner')) }); }
      } else {
        if (win) { P.unlocks.schrift = true; P.awaken = 3; G.addXp(250); const mv = G.grantPartialMoves(); UI.result('SCHRIFT GRANTED', 'You receive the letter "A" — The Antithesis.<br>Granted moves: <b>' + mv + '</b> (all three once you reach Vollständig).<br>Press <kbd>J</kbd> to activate Schrift (moves on Z/X/C).', true); }
        else UI.result('TRIAL FAILED', 'Train and challenge the Sternritter again.', false);
      }
      Save.write();
    },
  };
}

// --- Hollow Obby: moving platforms, falling floors, spike traps, checkpoints ---
function ObbyMode() {
  return {
    name: 'obby', title: 'HOLLOW OBBY', sub: 'Stay on the platforms. Q dashes over short gaps, Shift+Q over long ones.', cp: [250, 500], falls: 0, done: false, onPlat: null,
    init(W) { G.player.reiatsu = 100; },
    preStep(dt) {
      const W = G.W, p = G.player, t = W.time; const prev = this.onPlat && this.onPlat.cur.slice();
      for (const pl of W.platforms) {
        if (pl.k === 'm') { const ph = ((pl.ph || 0) * TAU); pl.cur[0] = pl.r[0] + Math.sin(t * TAU / pl.p + ph) * pl.ax; pl.cur[1] = pl.r[1] + Math.sin(t * TAU / pl.p + ph) * pl.ay; }
        if (pl.k === 'f') { if (pl.gone) { pl.rt -= dt; if (pl.rt <= 0) { pl.gone = false; pl.step = 0; } } else if (pl.step > 0) { pl.step += dt; if (pl.step > 0.55) { pl.gone = true; pl.rt = 3; FX.debris(W, pl.cur[0] + 50, pl.cur[1] + 70, '#6d5a8a', 6); SFX.play('crate'); } } }
      }
      if (this.onPlat && prev && this.onPlat.k === 'm') { p.body.x += this.onPlat.cur[0] - prev[0]; p.body.y += this.onPlat.cur[1] - prev[1]; }
      for (const s of W.spikes) s.on = ((t + s.ph) % 2) < 1;
    },
    postStep(dt) {
      const W = G.W, p = G.player; if (!p.alive || this.done) return; const pl = W.obbySurface(p.x, p.y); this.onPlat = pl;
      if (pl && pl.k === 'f' && pl.step === 0) pl.step = 0.001;
      if (pl && pl.cp && (pl.r[0] + pl.r[2] / 2) > this.cp[0]) { this.cp = [pl.r[0] + pl.r[2] / 2, pl.r[1] + pl.r[3] / 2]; G.toastMsg('Checkpoint!', '#69f0ae'); SFX.play('collect'); }
      if (pl && pl.goal) { this.done = true; this.win(); return; }
      if (!pl && p.body.airborne <= 0) { this.falls++; SFX.play('fail'); FX.burst(W, p.x, p.y, '#6d5a8a', 14, 200, 5, 0.6); const hp0 = p.hp - p.maxHp * 0.08; G.respawnPlayer(this.cp[0], this.cp[1]); p.hp = Math.max(1, hp0); p.iframes = 0.3; }
      for (const s of W.spikes) if (s.on && p.x > s.r[0] && p.x < s.r[0] + s.r[2] && p.y > s.r[1] && p.y < s.r[1] + s.r[3] && p.iframes <= 0) { W.applyHit(null, p, { dmg: 12, kb: 700, ang: Math.PI, unblockable: true, status: 'bleed' }); p.iframes = 0.6; }
      G.prompt = 'Falls: ' + this.falls + ' — reach the glowing goal pad';
    },
    win() { const P = G.profile; const awaken = P.arrancar && !P.unlocks.partial; const K = ['Z', 'X', 'C'];
      if (awaken) { P.unlocks.partial = true; P.awaken = 3; P.partialMoves = P.stage >= 3 ? pick([[0, 1], [1, 2], [0, 2]]) : [Math.floor(Math.random() * 3)]; } // Vastocar: two moves · Arrancar: one
      G.addXp(awaken ? 250 : 60); UI.result('OBBY CLEARED', awaken ? 'Full Resurrección unlocked!<br>Your released form grants ' + (P.stage >= 3 ? 'two moves (Vastocar)' : 'one move (Arrancar)') + ': <b>' + P.partialMoves.map((i) => K[i]).join(' and ') + '</b>. Press J to release.' : P.arrancar ? 'Practice run complete (+60 XP).' : 'Practice run complete (+60 XP). Only an Arrancar can awaken Full Resurrección here — rip your mask first.', true); Save.write(); },
    onPlayerKilled() { G.toastMsg('Respawning in 2s…', '#ff8a80'); setTimeout(() => { if (G.mode === this) G.respawnPlayer(this.cp[0], this.cp[1]); }, 2000); },
  };
}
