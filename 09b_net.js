
// ============================== ONLINE (P2P) ==============================
// Peer-to-peer play over WebRTC (PeerJS public signaling, no game server).
// Star topology: the host relays every message. Damage is attacker-authoritative:
// the attacker resolves the hit and the victim's client applies it to its own player.
const Net = {
  roster: new Map(), dms: {}, unread: {}, party: [], invite: null, peer: null, conns: [], id: null, room: null, host: false, ghosts: new Map(), sendT: 0, status: 'offline',
  on() { return this.conns.some((c) => c.open); },
  load(cb) { if (window.Peer) return cb(); const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = cb; s.onerror = () => { this.status = 'network library failed to load'; G.toastMsg('Could not load networking', '#ff8a80'); }; document.head.appendChild(s); },
  bindPeer() { this.peer.on('error', (e) => { this.status = 'error: ' + (e.type || e); G.toastMsg('Online: ' + this.status, '#ff8a80'); if (UI.isOpen() && UI.cur === 'online') UI.online(); }); },
  hostRoom() { this.leave(); this.status = 'connecting…'; this.load(() => { const code = Math.random().toString(36).slice(2, 7).toUpperCase(); this.peer = new Peer('srr-' + code); this.host = true; this.room = code; this.bindPeer();
    this.peer.on('open', (id) => { this.id = id; this.status = 'hosting'; G.toastMsg('Room ' + code + ' open — share the code', '#69f0ae'); if (UI.cur === 'online') UI.online(); });
    this.peer.on('connection', (c) => this.addConn(c)); }); },
  // ---- public server list: hosts claim well-known slot ids, clients probe them ----
  SLOTS: 8, MAX_PLAYERS: 14,
  hostServer(name) {
    if (!SETTINGS.serverPublic) { this.hostRoom(); this.serverName = (name || '').trim().slice(0, 24) || (G.profile.name || 'Soul') + "'s server"; G.toastMsg('Private server — share the code. Turn on "Public Server" in Settings to list it.', '#ffd54f'); return; } // servers are public by default; private only when turned off in Settings
    this.leave(); this.status = 'connecting…'; const refresh = () => { if (UI.cur === 'online') UI.online(); };
    this.load(() => { let i = 1; const tryId = () => {
      if (i > this.SLOTS) { this.status = 'all server slots are full'; refresh(); return; }
      const p = new Peer('srr-srv-' + i); const slot = i;
      p.on('open', (id) => { this.peer = p; this.id = id; this.host = true; this.room = 'S' + slot; this.serverName = (name || '').trim().slice(0, 24) || (G.profile.name || 'Soul') + "'s server"; this.status = 'hosting public server'; p.on('connection', (c) => this.addConn(c)); G.toastMsg('Public server "' + this.serverName + '" is listed', '#69f0ae'); refresh(); });
      p.on('error', (e) => { if (e.type === 'unavailable-id' && !this.peer) { p.destroy(); i++; tryId(); } else if (this.peer === p || !this.peer) { this.status = 'error: ' + e.type; refresh(); } });
    }; tryId(); });
  },
  scan(cb) {
    this.load(() => { const found = []; const sp = new Peer(); let done = false;
      sp.on('open', () => { for (let i = 1; i <= this.SLOTS; i++) { const c = sp.connect('srr-srv-' + i, { metadata: { probe: true } }); c.on('data', (d) => { if (d && d.t === 'info' && !done) { found.push({ ...d, slot: i }); cb(found, false); } }); } });
      sp.on('error', () => {}); setTimeout(() => { done = true; try { sp.destroy(); } catch (e) { } cb(found, true); }, 4500); });
  },
  joinServer(slot) { this.leave(); this.status = 'connecting…'; this.load(() => { this.peer = new Peer(); this.host = false; this.room = 'S' + slot; this.bindPeer(); this.peer.on('open', (id) => { this.id = id; this.addConn(this.peer.connect('srr-srv-' + slot, { reliable: true })); }); }); },
  join(code) { code = (code || '').trim().toUpperCase(); if (!code) return; this.leave(); this.status = 'connecting…'; this.load(() => { this.peer = new Peer(); this.host = false; this.room = code; this.bindPeer();
    this.peer.on('open', (id) => { this.id = id; this.addConn(this.peer.connect('srr-' + code, { reliable: true })); }); }); },
  addConn(c) {
    if (c.metadata && c.metadata.probe) { c.on('open', () => { try { c.send({ t: 'info', name: this.serverName || ('Room ' + this.room), players: this.conns.filter((x) => x.open).length + 1, world: G.W ? G.W.map.name : 'Title screen' }); } catch (e) { } setTimeout(() => c.close(), 800); }); return; }
    c.on('open', () => { if (this.host && this.conns.filter((x) => x.open).length + 1 >= this.MAX_PLAYERS) { try { c.send({ t: 'full', max: this.MAX_PLAYERS }); } catch (e) { } setTimeout(() => { try { c.close(); } catch (e) { } }, 400); return; }
      this.conns.push(c); this.status = this.host ? 'hosting' : 'connected'; G.toastMsg('Player connected', '#69f0ae'); SFX.play('collect'); if (UI.cur === 'online') UI.online(); });
    c.on('data', (d) => this.recv(d, c)); c.on('close', () => { this.conns = this.conns.filter((x) => x !== c); G.toastMsg('A player left', '#ffcc80'); });
  },
  leave() { if (G.player && G.profile) { G.profile.modeBar = G.player.bankaiMeter || 0; G.profile.segBar = G.player.segMeter || 0; Save.write(); } this.serverName = null; this.roster.clear(); this.party = []; this.invite = null; for (const c of this.conns) try { c.close(); } catch (e) { } this.conns = []; if (this.peer) try { this.peer.destroy(); } catch (e) { } this.peer = null; this.room = null; this.status = 'offline'; for (const id of [...this.ghosts.keys()]) this.dropGhost(id); },
  send(m) { m.from = this.id; for (const c of this.conns) if (c.open) try { c.send(m); } catch (e) { } },
  dropGhost(id) { const g = this.ghosts.get(id); if (g && G.W && !g.dead) { g.dead = true; g.deadT = 9; G.W.phys.removeBody(g.body); } this.ghosts.delete(id); },
  hitRemote(W, src, tgt, h) {
    if (!src || !src.isPlayer || W.inSafe(tgt.x, tgt.y) || W.inSafe(src.x, src.y) || tgt.state === 'downed' || this.inParty(tgt.netId)) return 'none';
    this.send({ t: 'hit', to: tgt.netId, dmg: h.dmg, kb: h.kb, ang: h.ang, crit: !!h.crit, heavy: !!h.heavy, posture: h.posture || 0, unblockable: !!h.unblockable, status: h.status || null, proj: !!h.proj });
    tgt.flash = 0.12; FX.text(W, tgt.x, tgt.y - tgt.r - 12, Math.round(h.dmg) + '', '#fff', 17); FX.burst(W, tgt.x, tgt.y, '#e53935', 6, 200, 4, 0.4); SFX.play(h.heavy ? 'heavy' : 'hit', tgt.x, tgt.y); G.combo.hit(); return 'hit';
  },
  recv(d, c) {
    if (this.host) for (const o of this.conns) if (o !== c && o.open) try { o.send(d); } catch (e) { }
    if (d.to && d.to !== this.id) return; const W = G.W; if (!W || !G.player) return;
    if (d.t === 's') {
      this.roster.set(d.from, { name: d.name, race: d.race, map: (Object.values(MAPS).find((mm) => mm.id === d.map) || {}).name || d.map, seen: performance.now(), hp: d.hp, maxHp: d.maxHp, grade: d.grade, bk: d.bk, ks: d.ks });
      if (d.map !== W.mapId) { this.dropGhost(d.from); return; }
      let g = this.ghosts.get(d.from);
      if (!g || g.dead || !W.fighters.includes(g)) { g = W.addFighter({ kind: 'rival', x: d.x, y: d.y, team: 'net_' + d.from, noAI: true, name: d.name, race: d.race, style: d.style, color: d.color }); g.isRemote = true; g.netId = d.from; this.ghosts.set(d.from, g); }
      Object.assign(g, { tx: d.x, ty: d.y, aim: d.aim, hp: d.hp, maxHp: d.maxHp, color: d.color, race: d.race, styleName: d.style, form: d.form, blocking: d.bl, mask: d.mask, arrancar: d.arr, name: d.name, hat: d.hat, aura: d.aura, outfit: d.outfit, gloves: d.gloves, marking: d.marking, htype: d.htype, hair: d.hair, hairColor: d.hairColor, cape: d.cape, capeColor: d.capeColor, vscale: d.vscale, title: d.title, lastSeen: performance.now(), isRival: true, team: this.inParty(d.from) ? G.player.team : 'net_' + d.from, partyMate: this.inParty(d.from) });
      g.body.r = d.r; g.state = d.st === 'downed' ? 'downed' : d.atk ? 'attack' : 'idle';
      g.atk = d.atk ? { phase: d.atk[0], t: d.atk[1], su: d.atk[2], ac: d.atk[3], idx: d.atk[4], arc: d.atk[5], range: d.atk[6], ranged: d.atk[7] } : null;
    } else if (d.t === 'kf') { G.toastMsg('⚔ ' + d.killer + ' gripped ' + d.victim + (d.streak >= 3 ? ' (' + d.streak + ' streak — BOUNTY!)' : ''), '#ffab91'); if (d.victim === G.profile.name) G.profile.pvpStreak = 0;
    } else if (d.t === 'steal') { if (d.to !== this.id) return; const P = G.profile; P.sealedUntil = Date.now() + 300000; if (G.player && (G.player.form === 'bankai' || G.player.form === 'truebankai')) { G.player.form = G.formFor('base'); G.player.formT = Infinity; } G.showBanner('YOUR BANKAI WAS STOLEN', (d.name || 'A Quincy') + ' used a Quincy Medallion — sealed for 5:00', '#82b1ff', 4); SFX.play('fail'); Save.write();
    } else if (d.t === 'dm') { if (d.to !== this.id) return; Phone.receive(d.from, d.name, d.text, d.img);
    } else if (d.t === 'pinv') { if (this.inParty(d.from)) return; this.invite = { from: d.from, name: d.name, t: performance.now() }; G.toastMsg(d.name + ' invited you to a party — Y accept / U decline', '#b9f6ca'); SFX.play('collect');
    } else if (d.t === 'pacc') { if (!this.party.length) this.party = [this.id]; if (!this.party.includes(d.from)) this.party.push(d.from); this.send({ t: 'party', members: this.party }); G.toastMsg(d.name + ' joined your party', '#b9f6ca');
    } else if (d.t === 'party') { if (d.members.includes(this.id)) { this.party = d.members.slice(); } else if (this.party.includes(d.from)) { this.party = this.party.filter((x) => d.members.includes(x) || x === this.id); if (this.party.length < 2) this.party = []; }
    } else if (d.t === 'pleave') { this.party = this.party.filter((x) => x !== d.from); if (this.party.length < 2) this.party = []; G.toastMsg((d.name || 'A player') + ' left the party', '#ffcc80');
    } else if (d.t === 'devgive') { if (d.to && d.to !== this.id) return; if (!UI._devGrant) UI.devEverything(), UI.close(); UI._devGrant(G.profile, d.g); if (G.player) G.applyStats(G.player); Save.write(); G.toastMsg('Dev gift from ' + (d.from || 'a dev') + '!', '#ff80ab'); SFX.play('level');
    } else if (d.t === 'pxp') { if (this.inParty(d.from) && G.player && G.player.alive) { G.addXp(d.xp); G.toastMsg('Party XP +' + d.xp, '#b388ff'); }
    } else if (d.t === 'full') { G.toastMsg('Server is full (' + d.max + '/' + d.max + ')', '#ff8a80'); this.leave(); if (UI.cur === 'online') UI.online();
    } else if (d.t === 'scene') { const g = this.ghosts.get(d.from); if (G.W && g) startReleaseScene(G.W, g, d.E, d.col, String(d.name || 'Release').slice(0, 40), true);
    } else if (d.t === 'hit') { if (this.inParty(d.from)) return; const g = this.ghosts.get(d.from) || null; if (G.player.alive) W.applyHit(g, G.player, { dmg: d.dmg, kb: d.kb, ang: d.ang, crit: d.crit, heavy: d.heavy, posture: d.posture, unblockable: d.unblockable, status: d.status }); }
    else if (d.t === 'grip') { if (G.player.state === 'downed') W.kill(G.player, this.ghosts.get(d.from) || { name: 'another player' }); }
    else if (d.t === 'p') { const g = this.ghosts.get(d.from); if (g && d.map === W.mapId) { W.spawnProj(g, d.ty, d.ang, d.sp, 0, 0, { r: d.r, color: d.c }); W.projectiles[W.projectiles.length - 1].visual = true; } }
  },
  inParty(id) { return this.party.length > 1 && this.party.includes(id) && this.party.includes(this.id); },
  inviteTo(id) { this.send({ t: 'pinv', to: id, name: G.profile.name || 'Player' }); G.toastMsg('Party invite sent', '#b9f6ca'); },
  acceptInvite() { const iv = this.invite; if (!iv) return; this.invite = null; this.send({ t: 'pacc', to: iv.from, name: G.profile.name || 'Player' }); this.party = [iv.from, this.id]; G.toastMsg('Joined ' + iv.name + "'s party", '#b9f6ca'); },
  leaveParty() { if (!this.party.length) return; this.send({ t: 'pleave', name: G.profile.name }); this.party = []; G.toastMsg('You left the party', '#ffcc80'); },
  shareXp(xp) { if (this.party.length > 1) for (const id of this.party) if (id !== this.id) { const g = this.ghosts.get(id); if (g && !g.dead && G.player && dist(g.x, g.y, G.player.x, G.player.y) < 900) this.send({ t: 'pxp', to: id, xp: Math.max(1, Math.round(xp * 0.5)) }); } },
  tick(dt) {
    if (!this.on() || !G.W || !G.player) return; const now = performance.now();
    for (const [id, g] of this.ghosts) { if (now - g.lastSeen > 3000) { this.dropGhost(id); continue; } const b = g.body; const k = Math.min(1, dt * 14); b.px = b.x; b.py = b.y; b.x += (g.tx - b.x) * k; b.y += (g.ty - b.y) * k; b.vx = b.vy = 0; }
    this.sendT -= dt; if (this.sendT > 0) return; this.sendT = 0.05; const p = G.player, a = p.atk;
    this.send({ t: 's', map: G.W.mapId, x: Math.round(p.x), y: Math.round(p.y), aim: +p.aim.toFixed(2), hp: Math.round(p.hp), maxHp: p.maxHp, r: p.body.r, color: p.color, race: p.race, style: p.styleName, form: p.form, bl: p.blocking, mask: p.mask, arr: p.arrancar, name: G.profile.name || 'Player', grade: G.gradeName(), ks: G.profile.pvpStreak || 0, bk: !!(G.profile.unlocks.bankai && G.profile.race === 'shinigami' && !((G.profile.sealedUntil || 0) > Date.now())), hat: G.profile.hat, aura: G.profile.aura, outfit: G.profile.outfit, gloves: G.profile.gloves, marking: G.profile.marking, htype: G.profile.race === 'hollow' ? G.profile.htype : null, hair: G.profile.hair, hairColor: G.profile.hairColor, cape: G.profile.cape, capeColor: G.profile.capeColor, vscale: { Small: 0.9, Normal: 1, Large: 1.1 }[G.profile.size] || 1, title: G.profile.title,
      st: p.dead ? 'downed' : p.state, atk: a && p.state === 'attack' ? [a.phase, a.t, a.su, a.ac, a.idx, a.arc, a.range, a.ranged] : null });
  },
};

// ============================== OPENING CUTSCENE ==============================
// Procedural "your death" sequence played once before the Lost Soul tutorial.
const Cutscene = {
  t: 0, done: null, active: false,
  // random way you die before becoming a Lost Soul
  VARIANTS: ['hollow', 'truck', 'hospital', 'river', 'fire', 'storm', 'train', 'cliff', 'blizzard', 'quake', 'alley', 'construction', 'beach', 'rooftop'],
  look() { const P = (typeof G !== 'undefined' && G.profile) || {}; return { gender: P.gender, eyeStyle: P.eyeStyle, browStyle: P.browStyle, mouthStyle: P.mouthStyle, color: P.skin || '#f1c27d', outfit: '#37474f', race: 'lost', hair: P.hair || 'Short', hairColor: P.hairColor || '#3e2723', beard: P.beard, earring: P.earring, streak: P.streak, freckles: P.freckles, isNpc: true }; },
  you(px, py, rot, dead, t) { ctx.save(); ctx.translate(px, py); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(3, 22, 26, 10, 0, 0, TAU); ctx.fill(); ctx.rotate(rot); if (dead) { ctx.globalAlpha = 0.95; } drawAvatar(ctx, { ...this.look(), color: dead ? '#cdbfae' : this.look().color }, 0, 0, 24, Math.PI / 2, dead ? 0 : t); ctx.restore(); },
  soul(px, py, t) { const k = Math.min(1, (t - 7) / 2.5); ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(px, py - 30 - k * 130 + Math.sin(t * 2) * 4); drawAvatar(ctx, { ...this.look(), color: '#e8e8f2', outfit: '#e8e8f2', hairColor: '#cfd8dc' }, 0, 0, 22, Math.PI / 2, t); ctx.restore(); return [px, py - 30 - k * 130]; },
  frame(t) { const bar = Math.min(1, t * 2) * CH * 0.1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CW, bar); ctx.fillRect(0, CH - bar, CW, bar); const vg = ctx.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.3, CW / 2, CH / 2, Math.max(CW, CH) * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, CW, CH); },
  start(done) { this.t = 0; this.done = done; this.active = true; this.variant = pick(this.VARIANTS); G.phase = 'cutscene'; SFX.init(); },
  finish() { if (!this.active) return; this.active = false; G.phase = 'title'; const d = this.done; this.done = null; d && d(); },
  update(dt) {
    const prev = this.t; this.t += dt; const at = (s) => prev < s && this.t >= s;
    const v = this.variant; if (v === 'hollow' && at(4.2)) SFX.play('cero'); if (v === 'truck' && at(4.6)) SFX.play('dash'); if (v === 'hospital') { for (let b2 = 1; b2 < 5.6; b2 += 0.9) if (at(b2)) SFX.play('ui'); } if (v === 'storm' && (at(2.5) || at(4.4))) SFX.play('kido'); if (v === 'train' && (at(3.2) || at(4.2))) SFX.play('ui'); if (v === 'quake' && (at(1.5) || at(3.5))) { SFX.play('slam'); G.shake = 10; }
    if (at(5.6)) { SFX.play(v === 'river' ? 'splash' : v === 'fire' ? 'explode' : v === 'hospital' ? 'fail' : v === 'storm' ? 'cero' : 'heavy'); G.shake = v === 'hospital' ? 0 : 14; } if (at(6.0)) SFX.play('down'); if (at(8.6)) SFX.play('break'); if (at(10.5)) SFX.play('transform');
    if (this.t > 0.5 && (Input.pressed.size || Input.m1p)) this.finish(); if (this.t > 13) this.finish();
  },
  draw() { const bm0 = BOXMODE; BOXMODE = blocky(); try { if (this.variant && this.variant !== 'hollow') return this.drawAlt(this.variant); return this.drawHollow(); } finally { BOXMODE = bm0; } }, // the opening cutscene is blocky too
  drawAlt(v) {
    const t = this.t, cx = CW / 2, cy = CH / 2, s = Math.min(CW, CH) / 700, dead = t > 5.6; let px = 0, py = 30, rot = dead ? Math.min(1.2, (t - 5.6) * 3) : 0, blood = true;
    ctx.fillStyle = v === 'hospital' ? '#1c2430' : v === 'fire' ? '#1a0e08' : '#0b1020'; ctx.fillRect(0, 0, CW, CH);
    ctx.save(); ctx.translate(cx + (Math.random() - 0.5) * G.shake, cy + (Math.random() - 0.5) * G.shake); ctx.scale(s, s); G.shake *= 0.9;
    if (v === 'truck') { ctx.fillStyle = '#2b3445'; ctx.fillRect(-600, -130, 1200, 260); ctx.fillStyle = '#e8e8e8'; for (let i = -110; i < 130; i += 34) ctx.fillRect(-50, i, 100, 18); ctx.fillStyle = '#566'; ctx.fillRect(-600, -170, 1200, 40); ctx.fillRect(-600, 130, 1200, 40);
      py = Math.max(10, 190 - t * 45); if (dead) { px = Math.min(180, (t - 5.6) * 380); py = 10 + Math.min(60, (t - 5.6) * 120); }
      const tx = -900 + Math.max(0, t - 3.4) * 420; const g = ctx.createRadialGradient(tx + 140, 10, 10, tx + 260, 10, 260); g.addColorStop(0, 'rgba(255,250,210,.55)'); g.addColorStop(1, 'rgba(255,250,210,0)'); ctx.fillStyle = g; ctx.fillRect(tx + 80, -150, 420, 320);
      ctx.fillStyle = '#c62828'; ctx.fillRect(tx - 160, -60, 220, 120); ctx.fillStyle = '#8e0000'; ctx.fillRect(tx + 40, -55, 70, 110); ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.strokeRect(tx - 160, -60, 270, 120); ctx.fillStyle = '#fff59d'; ctx.fillRect(tx + 104, -50, 8, 22); ctx.fillRect(tx + 104, 28, 8, 22); }
    else if (v === 'hospital') { blood = false; rot = 0; ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-500, -260, 1000, 520); ctx.fillStyle = '#b0bec5'; for (let i = -500; i < 500; i += 60) ctx.fillRect(i, -260, 2, 520);
      ctx.fillStyle = '#eceff1'; ctx.fillRect(-130, -80, 260, 160); ctx.strokeStyle = '#78909c'; ctx.lineWidth = 4; ctx.strokeRect(-130, -80, 260, 160); ctx.fillStyle = '#90caf9'; ctx.fillRect(-60, -76, 186, 152); px = -90; py = 0;
      ctx.fillStyle = '#263238'; ctx.fillRect(200, -140, 180, 110); ctx.strokeStyle = '#69f0ae'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i <= 160; i += 4) { const ph = (i + t * 120) % 60; const beat = !dead && ph > 26 && ph < 34 ? (ph < 30 ? -28 : 20) : 0; ctx.lineTo(210 + i, -85 + beat); } ctx.stroke(); if (dead) { ctx.fillStyle = 'rgba(255,82,82,' + (0.5 + Math.sin(t * 10) * 0.4) + ')'; circle(365, -125, 8); ctx.fill(); } }
    else if (v === 'river') { ctx.fillStyle = '#0d2238'; ctx.fillRect(-600, -40, 1200, 300); ctx.strokeStyle = 'rgba(160,210,255,.25)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); for (let x = -600; x < 600; x += 30) ctx.lineTo(x, -10 + i * 34 + Math.sin(x * 0.02 + t * 2 + i) * 6); ctx.stroke(); }
      ctx.fillStyle = '#5d4037'; ctx.fillRect(-600, -150, 1200, 110); ctx.fillStyle = '#3e2723'; for (let x = -600; x < 600; x += 40) ctx.fillRect(x, -150, 4, 110); ctx.fillStyle = '#795548'; ctx.fillRect(-600, -48, 1200, 10);
      px = -200 + Math.min(t, 4.6) * 40; py = -80; if (dead) { py = -80 + Math.min(200, (t - 5.6) * 300); blood = false; } if (dead) for (let i = 0; i < 3; i++) { ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.7 - ((t - 5.6) * 0.5 + i * 0.2)) + ')'; ctx.beginPath(); ctx.arc(px, 120, 20 + ((t - 5.6) * 60 + i * 25), 0, TAU); ctx.stroke(); } if (t > 4.6 && t < 5.6) rot = Math.sin(t * 20) * 0.3; }
    else if (v === 'fire') { ctx.fillStyle = '#3e2723'; ctx.fillRect(-500, -260, 1000, 520); ctx.fillStyle = '#4e342e'; ctx.fillRect(-300, -200, 160, 90); ctx.fillRect(160, 120, 200, 70); px = Math.sin(t * 2) * 60; py = 40;
      const k = Math.min(1, t / 5.6); for (let i = 0; i < 40 * k + 6; i++) { const fx = -500 + ((i * 97) % 1000), fy = 260 - ((i * 53) % 520) * k, f2 = 18 + Math.sin(t * 9 + i) * 8; const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, f2 * 2); g.addColorStop(0, 'rgba(255,235,59,.9)'); g.addColorStop(0.5, 'rgba(255,87,34,.6)'); g.addColorStop(1, 'rgba(255,87,34,0)'); ctx.fillStyle = g; circle(fx, fy, f2 * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(30,30,30,' + Math.min(0.6, t / 9) + ')'; ctx.fillRect(-500, -260, 1000, 520); if (t > 5.2) { const by = Math.min(py, -200 + (t - 5.2) * 900); ctx.fillStyle = '#5d4037'; ctx.save(); ctx.translate(px, by); ctx.rotate(0.3); ctx.fillRect(-120, -14, 240, 28); ctx.restore(); } blood = false; }
    else if (v === 'train') { blood = true; ctx.fillStyle = '#37474f'; ctx.fillRect(-600, -250, 1200, 500); ctx.fillStyle = '#5d4037'; for (let x = -600; x < 600; x += 40) ctx.fillRect(x, -60, 14, 120); ctx.fillStyle = '#9e9e9e'; ctx.fillRect(-600, -45, 1200, 8); ctx.fillRect(-600, 37, 1200, 8);
      const on = t > 2.5 && t < 5.6 && Math.sin(t * 12) > 0; ctx.fillStyle = on ? '#ff1744' : '#4a0000'; circle(-300, -120, 12); ctx.fill(); ctx.fillStyle = '#fafafa'; for (let i = 0; i < 6; i++) ctx.fillRect(-340 + i * 14, -100, 8, 8);
      px = -40 + Math.min(t, 3) * 12; py = 0; if (dead) { px = -40 + Math.min(300, (t - 5.6) * 600); rot = (t - 5.6) * 4; }
      const tx = 900 - Math.max(0, t - 4.2) * 1400; ctx.fillStyle = '#1565c0'; ctx.fillRect(tx, -70, 700, 140); ctx.fillStyle = '#e3f2fd'; for (let i = 0; i < 8; i++) ctx.fillRect(tx + 40 + i * 80, -50, 50, 30); ctx.fillStyle = '#fff59d'; ctx.fillRect(tx - 6, -50, 10, 20); ctx.fillRect(tx - 6, 30, 10, 20); }
    else if (v === 'cliff') { blood = false; ctx.fillStyle = '#4e6e3a'; ctx.fillRect(-600, -300, 560, 600); ctx.fillStyle = '#263238'; ctx.fillRect(-40, -300, 640, 600); ctx.fillStyle = '#8d6e63'; for (let y = -300; y < 300; y += 40) ctx.fillRect(-50 + Math.sin(y) * 8, y, 18, 36);
      px = -200 + Math.min(t, 4.4) * 36; py = 0; if (t > 4.4) { px = -40 + (t - 4.4) * 30; const fall = Math.max(0, t - 4.8); rot = fall * 2; const k = Math.max(0.25, 1 - fall * 0.5); ctx.save(); ctx.translate(px, py); ctx.scale(k, k); ctx.translate(-px, -py); ctx.restore(); if (fall > 0) { py = fall * 40; } }
      if (t > 4.2 && t < 5) { ctx.fillStyle = '#8d6e63'; for (let i = 0; i < 6; i++) circle(-40 + rand(0, 40), rand(-20, 20) + (t - 4.2) * 200, 5); ctx.fill(); } }
    else if (v === 'blizzard') { blood = false; ctx.fillStyle = '#cfd8dc'; ctx.fillRect(-600, -300, 1200, 600); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 160; i++) { const sx2 = ((i * 137 + t * 900) % 1200) - 600, sy2 = ((i * 71 + t * 240) % 600) - 300; ctx.fillRect(sx2, sy2, 3, 3); }
      px = Math.sin(t) * 20; py = 40; const freeze = Math.min(1, t / 5.6); ctx.fillStyle = 'rgba(179,229,252,' + freeze * 0.6 + ')'; circle(px, py, 34); ctx.fill(); if (dead) rot = 1.2; ctx.fillStyle = 'rgba(236,239,241,' + Math.min(0.8, t / 8) + ')'; ctx.fillRect(-600, 60, 1200, 240); }
    else if (v === 'quake') { blood = true; ctx.fillStyle = '#3e2723'; ctx.fillRect(-600, -300, 1200, 600); ctx.fillStyle = '#5d4037'; ctx.fillRect(-500, -250, 1000, 500); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-500, -40); for (let x = -500; x < 500; x += 60) ctx.lineTo(x, -40 + Math.sin(x) * 30 * Math.min(1, t / 3)); ctx.stroke();
      px = Math.sin(t * 25) * Math.min(6, t * 2); py = 40; for (let i = 0; i < 5; i++) { const fy = Math.min(py - 10, -300 + Math.max(0, t - 4.4 - i * 0.12) * 900); if (fy > -300) { ctx.fillStyle = '#795548'; ctx.fillRect(-120 + i * 55, fy, 50, 30); ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 2; ctx.strokeRect(-120 + i * 55, fy, 50, 30); } } }
    else if (v === 'storm') { ctx.fillStyle = '#1b2433'; ctx.fillRect(-600, -300, 1200, 600); ctx.strokeStyle = 'rgba(180,200,230,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 90; i++) { const rx = ((i * 137 + t * 600) % 1200) - 600, ry = ((i * 71 + t * 900) % 600) - 300; ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 22); } ctx.stroke();
      ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(0, 60, 190, 0, TAU); ctx.fill(); px = Math.sin(t * 0.8) * 30; py = 40; ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 30, py); ctx.lineTo(px + 30, py - 70); ctx.stroke();
      for (const bt of [2.5, 4.4, 5.6]) if (t > bt && t < bt + 0.2) { ctx.strokeStyle = '#fffde7'; ctx.lineWidth = 6; ctx.beginPath(); let lx = px + (bt === 5.6 ? 30 : rand(-300, 300)), ly = -300; ctx.moveTo(lx, ly); while (ly < (bt === 5.6 ? py - 70 : 0)) { lx += rand(-40, 40); ly += 40; ctx.lineTo(lx, ly); } ctx.stroke(); } blood = false; }
    else if (v === 'alley') { ctx.fillStyle = '#1a1a22'; ctx.fillRect(-600, -300, 1200, 600); ctx.fillStyle = '#2b2b36'; ctx.fillRect(-600, -300, 1200, 140); ctx.fillRect(-600, 160, 1200, 140); ctx.fillStyle = '#ff4081'; ctx.globalAlpha = 0.5 + Math.sin(t * 14) * 0.3; ctx.fillRect(260, -260, 90, 26); ctx.globalAlpha = 1; for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(160,180,220,.25)'; ctx.fillRect(((i * 97 + t * 50) % 1200) - 600, ((i * 61 + t * 500) % 600) - 300, 2, 14); }
      px = -300 + Math.min(t, 4) * 70; py = 30; const mx = 380 - Math.max(0, t - 3) * 260, mx2 = Math.max(px + 46, mx); ctx.fillStyle = '#0d0d10'; circle(mx2, py - 4, 22); ctx.fill(); if (t > 4.6 && t < 5.8) { ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(mx2 - 20, py - 4); ctx.lineTo(mx2 - 46, py - 4); ctx.stroke(); } if (dead) rot = Math.min(1.4, (t - 5.6) * 3); }
    else if (v === 'construction') { ctx.fillStyle = '#263238'; ctx.fillRect(-600, -300, 1200, 600); ctx.fillStyle = '#ffb300'; for (let x = -600; x < 600; x += 60) { ctx.fillRect(x, 150, 30, 14); } ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-300, -300); ctx.lineTo(-300, -120); ctx.lineTo(300, -120); ctx.stroke();
      px = -100 + Math.min(t, 4.5) * 25; py = 40; const by = Math.min(py - 30, -300 + Math.max(0, t - 4.6) * 900); ctx.save(); ctx.translate(px + 10, by); ctx.rotate(0.15 + Math.max(0, t - 4.6) * 0.4); ctx.fillStyle = '#78909c'; ctx.fillRect(-120, -14, 240, 28); ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3; ctx.strokeRect(-120, -14, 240, 28); ctx.restore(); if (t > 4.6 && t < 5.6) txt('LOOK OUT!', 200, -180, 22, '#ffb300'); if (dead) rot = 1.2; }
    else if (v === 'beach') { ctx.fillStyle = '#ffe082'; ctx.fillRect(-600, -300, 1200, 260); ctx.fillStyle = '#0277bd'; ctx.fillRect(-600, -40, 1200, 340); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { ctx.beginPath(); for (let x = -600; x < 600; x += 30) ctx.lineTo(x, -30 + i * 50 + Math.sin(x / 60 + t * 2 + i) * 10); ctx.stroke(); }
      px = -200 + Math.min(t, 3) * 60; py = Math.min(120, -60 + Math.max(0, t - 2) * 60); if (t > 3.5) { px += Math.sin(t * 6) * 6; } if (dead) { py = 120 + Math.min(120, (t - 5.6) * 60); blood = false; ctx.globalAlpha = 0.6; } }
    else if (v === 'rooftop') { ctx.fillStyle = '#0d1b2a'; ctx.fillRect(-600, -300, 1200, 600); ctx.fillStyle = 'rgba(255,214,120,.5)'; for (let i = 0; i < 60; i++) ctx.fillRect(((i * 113) % 1200) - 600, 80 + ((i * 47) % 200), 8, 8); ctx.fillStyle = '#37474f'; ctx.fillRect(-600, -60, 700, 120); ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(100, -60); ctx.lineTo(100, 60); ctx.stroke();
      px = -300 + Math.min(t, 4.8) * 85; py = 0; if (t > 4.8) { const fall = t - 4.8; px = 108 + fall * 40; const k = Math.max(0.2, 1 - fall * 0.6); ctx.save(); ctx.translate(px, py); ctx.scale(k, k); ctx.translate(-px, -py); rot = fall * 3; blood = false; } }
    // you (fall when you die)
    this.you(px, py, rot, dead, t); if (v === 'rooftop' && t > 4.8) ctx.restore();
    if (dead && blood) { ctx.fillStyle = 'rgba(183,28,28,.7)'; ctx.beginPath(); ctx.ellipse(px + 10, py + 8, Math.min(40, (t - 5.6) * 30), Math.min(22, (t - 5.6) * 16), 0.3, 0, TAU); ctx.fill(); }
    if (t > 7) { const [sx, sy] = this.soul(px, py, t); ctx.globalAlpha = 1; ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(sx, sy + 20); if (t < 8.6) ctx.lineTo(px, py); else ctx.lineTo(sx + 6, sy + 50); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    if (t > 5.6 && t < 6.1 && v !== 'hospital') { ctx.fillStyle = (v === 'storm' || v === 'blizzard' ? 'rgba(255,255,255,' : 'rgba(255,0,0,') + (6.1 - t) + ')'; ctx.fillRect(0, 0, CW, CH); }
    if (t > 10.5) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, (t - 10.5) / 2) + ')'; ctx.fillRect(0, 0, CW, CH); }
    const C = { train: [['Karakura Station crossing — 7:02 AM', 'Headphones on. Late for class.'], ['The bells are ringing.', '']], cliff: [['Mount Karakura trail — 4:30 PM', 'Just one more step for the view…'], ['The edge gives way.', '']], blizzard: [['Snowed in on the mountain pass', 'The cold creeps into your bones.'], ['So… sleepy…', '']], quake: [['Karakura Town — 1:16 AM', 'The ground begins to tremble.'], ['The ceiling comes down.', '']], truck: [['Karakura Town — 6:15 PM', 'You check your phone as you cross.'], ['Headlights.', 'Too fast. Too close.']], hospital: [['Karakura General Hospital — 3:12 AM', 'The machines hum softly.'], ['The beeping slows…', '']], river: [['Onose River — late at night', 'The old bridge creaks under you.'], ['A loose plank.', '']], fire: [['Your apartment — 2:40 AM', 'You wake to smoke.'], ['The ceiling groans.', '']], storm: [['The hills above Karakura', 'You shouldn\'t have gone out in this storm.'], ['The sky splits open.', '']], alley: [['Karakura backstreets — 12:58 AM', 'A shortcut home through the alley.'], ['Footsteps behind you.', '']], construction: [['Karakura construction site — 8:20 AM', 'Late again. Cutting through the site.'], ['A chain snaps overhead.', '']], beach: [['Karakura Beach — summer break', 'The water is perfect today.'], ['The current pulls you out.', '']], rooftop: [['School rooftop — after class', 'Just you and the city lights.'], ['The railing is loose.', '']] }[v];
    const cap = t < 3 ? C[0] : t < 6.5 ? C[1] : t < 8.6 ? ['You died.', 'Your soul tears free of your body…'] : ['The Chain of Fate breaks.', 'Death is only the beginning.'];
    this.frame(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, CH - 110, CW, 110); ctx.globalAlpha = Math.min(1, ((t < 3 ? t : t < 6.5 ? t - 3 : t < 8.6 ? t - 6.5 : t - 8.6)) * 2); txt(cap[0], CW / 2, CH - 72, 26, t >= 6.5 && t < 8.6 ? '#ff5252' : '#fff'); ctx.globalAlpha = 1; if (cap[1]) txt(cap[1], CW / 2, CH - 40, 15, '#9fd8ff');
    txt('Click or press any key to skip', CW - 16, 20, 12, 'rgba(255,255,255,.6)', 'right');
  },
  drawHollow() {
    const t = this.t, cx = CW / 2, cy = CH / 2, s = Math.min(CW, CH) / 700; ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, CW, CH);
    ctx.save(); ctx.translate(cx + (Math.random() - 0.5) * G.shake, cy + (Math.random() - 0.5) * G.shake); ctx.scale(s, s); G.shake *= 0.9;
    // night street
    ctx.fillStyle = '#2b3445'; ctx.fillRect(-600, -110, 1200, 220); ctx.strokeStyle = '#e6d27a'; ctx.lineWidth = 4; ctx.setLineDash([40, 30]); ctx.beginPath(); ctx.moveTo(-600, 0); ctx.lineTo(600, 0); ctx.stroke(); ctx.setLineDash([]);
    for (let i = -2; i <= 2; i++) { ctx.fillStyle = '#3f4c66'; ctx.fillRect(i * 240 - 80, -330, 160, 200); ctx.fillStyle = 'rgba(255,214,120,.6)'; ctx.fillRect(i * 240 - 50, -300, 30, 30); ctx.fillRect(i * 240 + 20, -250, 30, 30); ctx.fillStyle = '#3f4c66'; ctx.fillRect(i * 240 - 80, 130, 160, 200); }
    const lamp = (x) => { const g = ctx.createRadialGradient(x, -120, 4, x, -60, 160); g.addColorStop(0, 'rgba(255,210,120,.45)'); g.addColorStop(1, 'rgba(255,210,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, -60, 160, 0, TAU); ctx.fill(); }; lamp(-300); lamp(300);
    // you walking, then the hollow strikes
    const walk = Math.min(t, 4.5); const px = -420 + walk * 90, py = 30;
    const hx = t < 3 ? 700 : Math.max(px + 70, 700 - (t - 3) * 520), hy = 10;
    if (t < 6 || t > 6) { // body
      ctx.save(); if (t > 5.6) { ctx.translate(px, py); ctx.rotate(Math.min(1.2, (t - 5.6) * 3)); ctx.translate(-px, -py); }
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px + 3, py + 12, 22, 12, 0, 0, TAU); ctx.fill();
      drawAvatar(ctx, { ...this.look(), color: t > 5.6 ? '#cdbfae' : this.look().color }, px, py, 24, 0, t > 5.6 ? 0 : t);
      ctx.restore(); if (t > 5.6) { ctx.fillStyle = 'rgba(183,28,28,.7)'; ctx.beginPath(); ctx.ellipse(px + 10, py + 8, Math.min(40, (t - 5.6) * 30), Math.min(22, (t - 5.6) * 16), 0.3, 0, TAU); ctx.fill(); }
    }
    if (t > 3 && t < 9.5) { const a = Math.max(0, Math.min(1, (9.5 - t))); ctx.globalAlpha = a; const r = 46; ctx.fillStyle = '#1c1c24'; circle(hx, hy, r); ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#fafafa'; ctx.beginPath(); ctx.arc(hx, hy, r * 0.86, Math.PI - 1.2, Math.PI + 1.2); ctx.lineTo(hx - 4, hy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#b71c1c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx - 20, hy - 18); ctx.lineTo(hx - 34, hy - 10); ctx.moveTo(hx - 20, hy + 18); ctx.lineTo(hx - 34, hy + 10); ctx.stroke(); ctx.fillStyle = '#000'; circle(hx + 10, hy, 10); ctx.fill();
      if (t > 5.3 && t < 5.9) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(hx, hy, 110, Math.PI - 0.9, Math.PI + 0.9); ctx.arc(hx, hy, 70, Math.PI + 0.9, Math.PI - 0.9, true); ctx.fill(); } ctx.globalAlpha = 1; }
    // soul rises, chain of fate snaps
    if (t > 7) { const [sx, sy] = this.soul(px, py, t); ctx.globalAlpha = 1;
      if (t < 8.6) { ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(sx, sy + 20); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([]); } else { ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(sx, sy + 20); ctx.lineTo(sx + 6, sy + 50); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.restore();
    if (t > 5.6 && t < 6.1) { ctx.fillStyle = 'rgba(255,0,0,' + (6.1 - t) + ')'; ctx.fillRect(0, 0, CW, CH); }
    if (t > 10.5) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, (t - 10.5) / 2) + ')'; ctx.fillRect(0, 0, CW, CH); }
    const cap = t < 3 ? ['Karakura Town — 11:42 PM', 'Just another walk home.'] : t < 6.5 ? ['Something is watching you.', ''] : t < 8.6 ? ['You died.', 'Your soul tears free of your body…'] : ['The Chain of Fate breaks.', 'Death is only the beginning.'];
    this.frame(t); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, CH - 110, CW, 110); ctx.globalAlpha = Math.min(1, ((t < 3 ? t : t < 6.5 ? t - 3 : t < 8.6 ? t - 6.5 : t - 8.6)) * 2); txt(cap[0], CW / 2, CH - 72, 26, t >= 6.5 && t < 8.6 ? '#ff5252' : '#fff'); ctx.globalAlpha = 1; if (cap[1]) txt(cap[1], CW / 2, CH - 40, 15, '#9fd8ff');
    txt('Click or press any key to skip', CW - 16, 20, 12, 'rgba(255,255,255,.6)', 'right');
  },
};
