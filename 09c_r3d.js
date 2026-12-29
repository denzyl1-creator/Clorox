// ===================== Alpha v29: TRUE 3D RENDERER (test mode) =====================
// Same simulation, same rules, same input — only the drawing changes: a real WebGL scene (three.js) with a perspective camera,
// lit 3D geometry for every building, wall, tree, rock, fighter, NPC, projectile and particle.
const R3D = {
  ok: false, W: null, figs: new Map(), npcs: new Map(),
  init() { if (this.ok || !window.THREE) return !!this.ok; const T = window.THREE;
    this.cv = document.createElement('canvas'); this.cv.id = 'g3d'; this.cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;display:none;z-index:1'; document.body.insertBefore(this.cv, document.getElementById('hud3d'));
    this.cv.addEventListener('mousemove', (e) => { Input.mx = e.clientX; Input.my = e.clientY; });
    for (const ev of ['mousedown', 'mouseup', 'contextmenu', 'wheel']) this.cv.addEventListener(ev, (e) => { const g = document.getElementById('game'); if (ev === 'contextmenu') e.preventDefault(); g.dispatchEvent(new e.constructor(e.type, e)); });
    this.re = new T.WebGLRenderer({ canvas: this.cv, antialias: true }); this.re.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.re.shadowMap.enabled = true; this.re.shadowMap.type = T.PCFSoftShadowMap; this.re.toneMapping = T.ACESFilmicToneMapping; this.re.outputColorSpace = T.SRGBColorSpace;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(50, 1, 10, 9000); this.ray = new T.Raycaster(); this.ground0 = new T.Plane(new T.Vector3(0, 1, 0), 0);
    this.hemi = new T.HemisphereLight(0xcfe3ff, 0x4a3b2a, 1.1); this.scene.add(this.hemi);
    this.sun = new T.DirectionalLight(0xfff1d6, 2.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -900; sc.right = sc.top = 900; sc.near = 10; sc.far = 3000; this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.geo = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 12), cone: new T.ConeGeometry(1, 1, 10), sph: new T.SphereGeometry(1, 16, 12), rock: new T.DodecahedronGeometry(1, 0), cap: new T.CapsuleGeometry(1, 1, 4, 10) };
    this.matCache = new Map(); this.v = new T.Vector2(); this.tmp = new T.Vector3();
    const pg = new T.BufferGeometry(); this.pMax = 900; this.pPos = new Float32Array(this.pMax * 3); this.pCol = new Float32Array(this.pMax * 3); pg.setAttribute('position', new T.BufferAttribute(this.pPos, 3)); pg.setAttribute('color', new T.BufferAttribute(this.pCol, 3));
    this.pts = new T.Points(pg, new T.PointsMaterial({ size: 9, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true })); this.pts.frustumCulled = false; this.scene.add(this.pts);
    this.ok = true; addEventListener('resize', () => this.resize()); this.resize(); return true; },
  mat(c, o = {}) { const T = window.THREE, k = c + JSON.stringify(o); let m = this.matCache.get(k); if (!m) { m = new T.MeshStandardMaterial({ color: new T.Color(c && c[0] === '#' ? c : '#888888'), roughness: o.rough ?? 0.8, metalness: o.metal ?? 0.05, emissive: o.emit ? new T.Color(o.emit) : 0x000000, emissiveIntensity: o.ei || 1, transparent: !!o.alpha, opacity: o.alpha || 1 }); this.matCache.set(k, m); } return m; },
  mesh(g, c, o) { const m = new window.THREE.Mesh(this.geo[g], this.mat(c, o)); m.castShadow = true; m.receiveShadow = true; return m; },
  resize() { if (!this.ok) return; this.re.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); },
  // ---------- world (built once per map) ----------
  build(W) { const T = window.THREE; if (this.world) { this.scene.remove(this.world); } this.figs.forEach((g) => this.scene.remove(g)); this.figs.clear(); this.npcs.forEach((g) => this.scene.remove(g)); this.npcs.clear();
    const root = new T.Group(); this.world = root; this.W = W; const M = W.map;
    const sky = { hueco: 0x0e0b1c, wandenreich: 0x9fb7d6, karakura: 0x8ec5ff, soulsociety: 0xa6d4ff }[W.mapId] || 0x9fc3e8; this.scene.background = new T.Color(sky); this.scene.fog = new T.Fog(sky, 1400, 4200);
    this.hemi.intensity = W.mapId === 'hueco' ? 0.55 : 1.1; this.sun.intensity = W.mapId === 'hueco' ? 0.9 : 2.2; this.sun.color.set(W.mapId === 'hueco' ? 0xb9a8ff : 0xfff1d6);
    // ground: the terrain map (roads, grass, sand, water, snow…) as the ground texture
    if (!W.mini && Render.buildMini) try { Render.buildMini(W); } catch (e) { }
    let gm; if (W.mini) { const tx = new T.CanvasTexture(W.mini); tx.colorSpace = T.SRGBColorSpace; tx.magFilter = T.NearestFilter; tx.minFilter = T.LinearFilter; gm = new T.MeshStandardMaterial({ map: tx, roughness: 1 }); } else gm = this.mat('#5b7d4a', { rough: 1 });
    const gw = W.mini ? W.mini.width / W.miniS : M.w, gh = W.mini ? W.mini.height / W.miniS : M.h; const gp = new T.Mesh(new T.PlaneGeometry(gw, gh), gm); gp.rotation.x = -Math.PI / 2; gp.position.set(gw / 2, 0, gh / 2); gp.receiveShadow = true; root.add(gp);
    const out = new T.Mesh(new T.PlaneGeometry(40000, 40000), this.mat(M.out || '#2a2f3a', { rough: 1 })); out.rotation.x = -Math.PI / 2; out.position.set(gw / 2, -2, gh / 2); out.receiveShadow = true; root.add(out);
    // statics → solid 3D blocks (instanced by kind for speed)
    const inst = (geo, mat, list, fn) => { if (!list.length) return; const im = new T.InstancedMesh(this.geo[geo], mat, list.length); im.castShadow = true; im.receiveShadow = true; const o = new T.Object3D(); list.forEach((s, i) => { fn(s, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; root.add(im); };
    const bld = [], walls = [], rocks = [], cyls = [];
    for (const s of W.phys.statics) { if (s.dead || s.kind === 'npc' || s.style === 'river' || s.style === 'furn') continue; if (s.kind === 'tree') continue; if (s.kind === 'building') bld.push(s); else if (s.circle) (s.style === 'rock' || s.kind === 'rock' ? rocks : cyls).push(s); else walls.push(s); }
    const byRoof = new Map(); for (const s of bld) { const k = s.roof || s.style || '#8d6e63'; if (!byRoof.has(k)) byRoof.set(k, []); byRoof.get(k).push(s); }
    for (const [roof, L] of byRoof) { inst('box', this.mat(s0col(roof, '#d7ccc8'), { rough: 0.9 }), L, (s, o) => { const h = 90 + Math.min(120, (s.hw + s.hh) * 0.35); o.position.set(s.cx, h / 2, s.cy); o.rotation.set(0, -(s.ang || 0), 0); o.scale.set(s.hw * 2, h, s.hh * 2); });
      inst('box', this.mat(roof && roof[0] === '#' ? roof : '#6d4c41', { rough: 0.7 }), L, (s, o) => { const h = 90 + Math.min(120, (s.hw + s.hh) * 0.35); o.position.set(s.cx, h + 8, s.cy); o.rotation.set(0, -(s.ang || 0), 0); o.scale.set(s.hw * 2 + 14, 16, s.hh * 2 + 14); }); } // walls + overhanging roof
    inst('box', this.mat('#8d8072', { rough: 0.95 }), walls, (s, o) => { const h = s.style === 'barrier' ? 40 : 64; o.position.set(s.cx, h / 2, s.cy); o.rotation.set(0, -(s.ang || 0), 0); o.scale.set(s.hw * 2, h, s.hh * 2); });
    inst('rock', this.mat('#8a8a8a', { rough: 1 }), rocks, (s, o) => { o.position.set(s.cx, s.r * 0.55, s.cy); o.rotation.set(s.cx % 3, s.cy % 3, 0); o.scale.set(s.r * 1.05, s.r * 0.85, s.r * 1.05); });
    inst('cyl', this.mat('#9e9e9e', { rough: 0.8 }), cyls, (s, o) => { const h = s.kind === 'lantern' ? 70 : s.kind === 'crystal' ? 90 : 46; o.position.set(s.cx, h / 2, s.cy); o.scale.set(s.r, h, s.r); });
    // trees: trunk + layered canopy (pine / sakura / round / crystal by world)
    const trees = W.trees || []; const leaf = W.mapId === 'soulsociety' ? '#f48fb1' : W.mapId === 'wandenreich' ? '#2e5d4b' : W.mapId === 'hueco' ? '#e0f7fa' : '#3f8f3a';
    inst('cyl', this.mat(W.mapId === 'hueco' ? '#cfd8dc' : '#5d4037'), trees, (t, o) => { o.position.set(t.x, t.r * 0.9, t.y); o.rotation.set(0, 0, 0); o.scale.set(t.r * 0.16, t.r * 1.8, t.r * 0.16); });
    inst(W.mapId === 'wandenreich' || W.mapId === 'hueco' ? 'cone' : 'sph', this.mat(leaf, W.mapId === 'hueco' ? { emit: '#4dd0e1', ei: 0.35 } : {}), trees, (t, o) => { const pine = W.mapId === 'wandenreich' || W.mapId === 'hueco'; o.position.set(t.x, t.r * (pine ? 2.6 : 2.4), t.y); o.scale.set(t.r * (pine ? 1 : 1.15), t.r * (pine ? 2.6 : 1), t.r * (pine ? 1 : 1.15)); });
    this.scene.add(root); },
  // ---------- fighters ----------
  fig(f) { const T = window.THREE; let g = this.figs.get(f); if (g) return g; g = new T.Group(); const hc = typeof humanColors === 'function' ? humanColors(f) : { sk: f.color || '#f1c27d', robe: '#1b1b24', trim: '#eee' }; const r = f.r || 18;
    const beast = typeof isHollowBeast === 'function' && isHollowBeast(f);
    if (beast) { const b = this.mesh('sph', f.color || '#3b3b4a'); b.scale.set(r * 1.1, r * 0.9, r * 1.3); b.position.y = r; g.add(b); const mask = this.mesh('sph', '#fafafa'); mask.scale.set(r * 0.55, r * 0.5, r * 0.4); mask.position.set(0, r * 1.25, r * 1.05); g.add(mask);
      for (const s of [-1, 1]) { const eye = this.mesh('sph', '#111'); eye.scale.setScalar(r * 0.1); eye.position.set(s * r * 0.2, r * 1.32, r * 1.38); g.add(eye); const leg = this.mesh('cyl', f.color || '#3b3b4a'); leg.scale.set(r * 0.22, r * 0.8, r * 0.22); leg.position.set(s * r * 0.55, r * 0.35, 0); g.add(leg); }
      const hole = this.mesh('cyl', '#000'); hole.scale.set(r * 0.25, 2, r * 0.25); hole.rotation.x = Math.PI / 2; hole.position.set(0, r, r * 1.27); g.add(hole); }
    else { const body = this.mesh('cyl', hc.robe); body.scale.set(r * 0.62, r * 1.5, r * 0.5); body.position.y = r * 0.95; g.add(body); const sash = this.mesh('box', hc.trim); sash.scale.set(r * 1.28, r * 0.16, r * 1.04); sash.position.y = r * 1.15; g.add(sash);
      const head = this.mesh('sph', hc.sk); head.scale.setScalar(r * 0.55); head.position.y = r * 2.05; g.add(head); const hair = this.mesh('sph', f.hairColor || '#3e2723'); hair.scale.set(r * 0.6, r * 0.38, r * 0.6); hair.position.y = r * 2.35; g.add(hair);
      for (const s of [-1, 1]) { const eye = this.mesh('sph', f.eyeColor || '#111'); eye.scale.setScalar(r * 0.08); eye.position.set(s * r * 0.2, r * 2.08, r * 0.5); g.add(eye); }
      if (f.race === 'hollow' && (f.vastoHuman || f.arrancar)) { const m2 = this.mesh('sph', '#fafafa'); m2.scale.set(r * 0.58, r * (f.arrancar ? 0.25 : 0.5), r * 0.4); m2.position.set(f.arrancar ? r * 0.18 : 0, r * (f.arrancar ? 2.3 : 2.1), r * 0.3); g.add(m2); }
      const hands = []; for (const s of [-1, 1]) { const h = this.mesh('sph', f.gloves && f.gloves !== 'auto' ? f.gloves : hc.sk); h.scale.setScalar(r * 0.22); h.position.set(s * r * 0.75, r * 1.0, r * 0.15); g.add(h); hands.push(h); } g.userData.hands = hands;
      if (f.cape && f.cape !== 'none') { const c = this.mesh('box', f.capeColor || '#fafafa'); c.scale.set(r * 1.2, r * 1.6, 2); c.position.set(0, r * 1.05, -r * 0.55); g.add(c); } }
    const wpn = new T.Group(); const blade = this.mesh('box', f.bladeCol || (f.race === 'quincy' ? '#82b1ff' : '#e0e0e0'), f.race === 'quincy' ? { emit: '#448aff', ei: 0.6 } : { metal: 0.8, rough: 0.25 }); blade.scale.set(3, 3, 1); blade.position.z = 0.5; wpn.add(blade); const hilt = this.mesh('box', '#212121'); hilt.scale.set(4, 4, 14); hilt.position.z = -7; wpn.add(hilt); wpn.position.set(r * 0.8, r * 1.05, r * 0.3); g.add(wpn); g.userData.wpn = wpn; g.userData.blade = blade;
    const ring = new T.Mesh(new T.RingGeometry(r * 1.05, r * 1.3, 24), new T.MeshBasicMaterial({ color: f.isPlayer ? 0x69f0ae : 0xff5252, transparent: true, opacity: 0.55, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 1; g.add(ring); // team ring at the feet
    const bar = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x76ff03, depthTest: false })); bar.renderOrder = 10; bar.position.y = r * 3; g.add(bar); g.userData.bar = bar;
    this.scene.add(g); this.figs.set(f, g); return g; },
  render(W, alpha) { const T = window.THREE; if (!this.ok && !this.init()) return false; if (this.W !== W) this.build(W);
    // fighters
    const seen = new Set(), vr = 1500 / (G.cam.z || 1); for (const f of W.fighters) { if (f.dead && (f.deadT || 0) > 1.2) continue; if (Math.abs(f.x - G.cam.x) > vr || Math.abs(f.y - G.cam.y) > vr) continue; // only nearby fighters get 3D figures const g = this.fig(f); seen.add(f); const b = f.body, x = lerp(b.px, b.x, alpha), y = lerp(b.py, b.y, alpha), r = f.r || 18;
      g.position.set(x, (f.airT > 0 ? 30 : 0) + (f.z || 0), y); g.rotation.set(f.state === 'downed' || f.dead ? Math.PI / 2 : 0, -f.aim + Math.PI / 2, 0); g.visible = !(f.invis > 0 && !f.isPlayer);
      const w = g.userData.wpn; if (w) { const L = f.wshape && f.wshape !== 'fists' ? (f.wshape === 'long' || f.wshape === 'pole' || f.wshape === 'lanza' ? 70 : f.wshape === 'short' ? 30 : 48) : 0; w.visible = L > 0 && !f.sheathed; g.userData.blade.scale.z = L; g.userData.blade.position.z = L / 2;
        const at = f.atk; let sw = 0.35; if (f.state === 'attack' && at) { const k = at.phase === 'startup' ? -0.6 * (at.t / (at.su || 1)) : at.phase === 'active' ? -0.6 + 2.2 * Math.min(1, at.t / (at.ac || 1)) : 1.6 * (1 - Math.min(1, at.t / (at.re || 1))); sw = (at.idx % 2 ? -1 : 1) * k; } w.rotation.set(0, sw, 0); }
      const hs = g.userData.hands; if (hs) { const reach = f.state === 'attack' || f.state === 'cast' ? r * 0.9 : 0; hs[1].position.z = r * 0.15 + reach; hs[0].position.z = r * 0.15 + (f.state === 'cast' ? reach : 0); }
      const bar = g.userData.bar; if (bar) { const k = clamp(f.hp / (f.maxHp || 1), 0, 1); bar.visible = !f.isPlayer && k < 1 && !f.dead; bar.scale.set(Math.max(0.01, r * 2.4 * k), 4, 1); bar.quaternion.copy(this.cam.quaternion); bar.material.color.set(k > 0.5 ? 0x76ff03 : k > 0.25 ? 0xffd600 : 0xff1744); } }
    for (const [f, g] of this.figs) if (!seen.has(f)) { this.scene.remove(g); this.figs.delete(f); }
    // NPCs
    const ns = new Set(); for (const n of W.npcs || []) { if (n.deadT > W.time) continue; if (Math.abs(n.x - G.cam.x) > vr || Math.abs(n.y - G.cam.y) > vr) continue; ns.add(n); let g = this.npcs.get(n); if (!g) { g = this.fig({ ...(typeof npcLook === 'function' ? npcLook(n) : {}), r: 18, aim: Math.PI / 2, isNpc: true, body: { x: n.x, y: n.y } }); this.figs.delete([...this.figs.keys()].pop()); this.npcs.set(n, g); g.userData.bar.visible = false; } g.position.set(n.x, 0, n.y); g.rotation.y = 0; }
    for (const [n, g] of this.npcs) if (!ns.has(n)) { this.scene.remove(g); this.npcs.delete(n); }
    // particles + projectiles as glowing points
    let i = 0; const c = new T.Color(); const push = (x, y, h, col) => { if (i >= this.pMax) return; this.pPos[i * 3] = x; this.pPos[i * 3 + 1] = h; this.pPos[i * 3 + 2] = y; c.set(col && col[0] === '#' ? col : '#ffffff'); this.pCol[i * 3] = c.r; this.pCol[i * 3 + 1] = c.g; this.pCol[i * 3 + 2] = c.b; i++; };
    for (const p of W.projectiles) { for (let k = 0; k < 3; k++) push(p.x - (p.vx || 0) * 0.008 * k, p.y - (p.vy || 0) * 0.008 * k, 24, p.color || '#4fc3f7'); }
    for (const p of W.particles) { if (p.type === 'pillar') { for (let k = 0; k < 12; k++) push(p.x + Math.cos(k * 1.7 + W.time * 6) * p.size * 0.35, p.y + Math.sin(k * 1.7 + W.time * 6) * p.size * 0.35, (k / 12) * (p.h || 200) * (p.life / (p.max || 1)), p.color); continue; } if (p.type === 'line') { for (let k = 0; k <= 4; k++) push(p.x + (p.x2 - p.x) * k / 4, p.y + (p.y2 - p.y) * k / 4, 22, p.color); continue; } push(p.x, p.y, 10 + (1 - p.life / (p.max || 1)) * 30, p.color); }
    this.pts.geometry.setDrawRange(0, i); this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
    // camera: a chase camera high above and behind, looking at the player (zoom = G.cam.z)
    const z = G.cam.z || 1, cx = G.cam.x, cy = G.cam.y, dist3 = 760 / z; this.cam.position.set(cx, dist3 * 0.95, cy + dist3 * 0.75); this.cam.lookAt(cx, 0, cy); if (G.shake > 0.5) { this.cam.position.x += (Math.random() - 0.5) * G.shake; this.cam.position.y += (Math.random() - 0.5) * G.shake; }
    this.sun.position.set(cx + 500, 1100, cy - 300); this.sun.target.position.set(cx, 0, cy);
    this.re.render(this.scene, this.cam); return true; },
  // mouse → ground point under the cursor
  pick(mx, my) { if (!this.ok) return null; this.v.set((mx / innerWidth) * 2 - 1, -(my / innerHeight) * 2 + 1); this.ray.setFromCamera(this.v, this.cam); const hit = this.ray.ray.intersectPlane(this.ground0, this.tmp); return hit ? [hit.x, hit.z] : null; },
};
function s0col(roof, d) { return d; }
function setTrue3D(on) { if (on && !window.THREE) { G.toastMsg('Loading 3D engine…', '#82b1ff'); import('https://cdn.jsdelivr.net/npm/three@0.171.0/build/three.module.js').then((m) => { window.THREE = m; setTrue3D(true); }).catch(() => { G.toastMsg('3D engine could not load', '#ff8a80'); SETTINGS.true3d = false; saveSettings(); }); return; }
  if (on && !R3D.init()) return; document.body.classList.toggle('t3d', !!on); if (R3D.cv) R3D.cv.style.display = on ? 'block' : 'none'; }
