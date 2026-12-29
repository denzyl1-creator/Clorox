
// ============================ PHYSICS ================================
// Body: dynamic circle. Static colliders: oriented rect (obb) or circle.
class Body {
  constructor(x, y, r, mass, kind, owner) {
    this.x = x; this.y = y; this.px = x; this.py = y; this.vx = 0; this.vy = 0; this.r = r; this.mass = mass; this.kind = kind; this.owner = owner;
    this.kbT = 0; this.solid = true; this.airborne = 0; this.lastSlam = 0; this.id = _bodyId++;
  }
}
class PhysicsWorld {
  constructor(world, w, h) {
    this.world = world; this.cell = CONFIG.physics.gridCell; this.cols = Math.ceil(w / this.cell) + 1; this.rows = Math.ceil(h / this.cell) + 1;
    this.sgrid = new Array(this.cols * this.rows); for (let i = 0; i < this.sgrid.length; i++) this.sgrid[i] = [];
    this.statics = []; this.bodies = []; this.dgrid = new Map(); this.stamp = 1; this.w = w; this.h = h; this._q = [];
  }
  addStatic(s) {
    if (s.circle) { s.minx = s.cx - s.r; s.maxx = s.cx + s.r; s.miny = s.cy - s.r; s.maxy = s.cy + s.r; }
    else { s.cos = Math.cos(s.ang || 0); s.sin = Math.sin(s.ang || 0); const ex = Math.abs(s.hw * s.cos) + Math.abs(s.hh * s.sin), ey = Math.abs(s.hw * s.sin) + Math.abs(s.hh * s.cos); s.minx = s.cx - ex; s.maxx = s.cx + ex; s.miny = s.cy - ey; s.maxy = s.cy + ey; }
    s.st = 0; this.statics.push(s);
    for (let gx = Math.max(0, (s.minx / this.cell) | 0); gx <= Math.min(this.cols - 1, (s.maxx / this.cell) | 0); gx++)
      for (let gy = Math.max(0, (s.miny / this.cell) | 0); gy <= Math.min(this.rows - 1, (s.maxy / this.cell) | 0); gy++) this.sgrid[gy * this.cols + gx].push(s);
    return s;
  }
  queryStatics(x, y, r) {
    const out = this._q; out.length = 0; this.stamp++;
    const x0 = Math.max(0, ((x - r) / this.cell) | 0), x1 = Math.min(this.cols - 1, ((x + r) / this.cell) | 0), y0 = Math.max(0, ((y - r) / this.cell) | 0), y1 = Math.min(this.rows - 1, ((y + r) / this.cell) | 0);
    for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const c = this.sgrid[gy * this.cols + gx]; for (let i = 0; i < c.length; i++) { const s = c[i]; if (s.dead || s.st === this.stamp) continue; s.st = this.stamp; out.push(s); } }
    return out;
  }
  // returns penetration {nx,ny,pen} for circle vs static or null
  circleVs(x, y, r, s) {
    if (s.circle) { const dx = x - s.cx, dy = y - s.cy, d = Math.hypot(dx, dy), pen = r + s.r - d; if (pen <= 0) return null; return d > 0.001 ? { nx: dx / d, ny: dy / d, pen } : { nx: 1, ny: 0, pen }; }
    const dx = x - s.cx, dy = y - s.cy; const lx = dx * s.cos + dy * s.sin, ly = -dx * s.sin + dy * s.cos;
    const qx = clamp(lx, -s.hw, s.hw), qy = clamp(ly, -s.hh, s.hh); let ox = lx - qx, oy = ly - qy, d = Math.hypot(ox, oy), nlx, nly, pen;
    if (d > 0.0001) { if (d >= r) return null; nlx = ox / d; nly = oy / d; pen = r - d; }
    else { const px = s.hw - Math.abs(lx), py = s.hh - Math.abs(ly); if (px < py) { nlx = Math.sign(lx) || 1; nly = 0; pen = px + r; } else { nlx = 0; nly = Math.sign(ly) || 1; pen = py + r; } }
    return { nx: nlx * s.cos - nly * s.sin, ny: nlx * s.sin + nly * s.cos, pen };
  }
  pointBlocked(x, y, r = 2) { const l = this.queryStatics(x, y, r + 4); for (const s of l) { if (!s.blocksProj && s.blocksProj !== undefined) continue; if (this.circleVs(x, y, r, s)) return s; } return null; }
  lineOfSight(ax, ay, bx, by) { const d = dist(ax, ay, bx, by), n = Math.ceil(d / 24); for (let i = 1; i < n; i++) { const t = i / n; if (this.pointBlocked(ax + (bx - ax) * t, ay + (by - ay) * t, 3)) return false; } return true; }
  addBody(b) { this.bodies.push(b); return b; }
  removeBody(b) { const i = this.bodies.indexOf(b); if (i >= 0) this.bodies.splice(i, 1); }
  step(dt) {
    const P = CONFIG.physics, W = this.world, ring = W.map.ring;
    for (const b of this.bodies) {
      b.px = b.x; b.py = b.y; b.kbT = Math.max(0, b.kbT - dt); b.airborne = Math.max(0, b.airborne - dt);
      if (b.kind !== 'char') { const fr = P.friction[W.terrainAt(b.x, b.y)] || 9; const k = Math.exp(-fr * dt * (b.kind === 'boulder' ? 1.3 : 1)); b.vx *= k; b.vy *= k; }
      const sp = Math.hypot(b.vx, b.vy); if (sp > 2200) { b.vx *= 2200 / sp; b.vy *= 2200 / sp; }
      if (sp < 0.5 && b.kbT <= 0 && b.restOk) { b.vx = b.vy = 0; continue; } b.restOk = sp < 0.5; // perf: a body that was already resolved and is not moving needs no collision work
      // sub-step fast bodies so dashes cannot tunnel through walls
      const steps = Math.max(1, Math.ceil((sp * dt) / (b.r * 0.8)));
      for (let s = 0; s < steps; s++) {
        b.x += (b.vx * dt) / steps; b.y += (b.vy * dt) / steps;
        if (!b.solid || (b.owner && b.owner.devFly)) continue;
        for (let it = 0; it < P.maxSubIter; it++) {
          const list = this.queryStatics(b.x, b.y, b.r + 2); let any = false;
          for (const st of list) {
            const c = this.circleVs(b.x, b.y, b.r, st); if (!c) continue; any = true;
            b.x += c.nx * c.pen; b.y += c.ny * c.pen; const vn = b.vx * c.nx + b.vy * c.ny;
            if (vn < 0) {
              if (b.kind === 'char' && b.kbT > 0 && -vn > P.wallSlamSpeed && W.time - b.lastSlam > 0.4) { b.lastSlam = W.time; W.onWallSlam(b, -vn, st); }
              const e = b.kind === 'char' ? (b.kbT > 0 ? 0.25 : 0) : P.propRestitution; b.vx -= (1 + e) * vn * c.nx; b.vy -= (1 + e) * vn * c.ny;
              if (b.kind !== 'char' && -vn > 260) W.onPropImpact(b, -vn);
            }
          }
          if (!any) break;
        }
      }
      if (ring && !W.map.square && !(b.owner && b.owner.devFly)) { const dx = b.x - ring[0], dy = b.y - ring[1], d = Math.hypot(dx, dy), lim = ring[2] - b.r; if (d > lim) { const nx = dx / d, ny = dy / d; b.x = ring[0] + nx * lim; b.y = ring[1] + ny * lim; const vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; } } }
      { const pd = W.map.square ? 120 : 0; b.x = clamp(b.x, b.r + pd, this.w - b.r - pd); b.y = clamp(b.y, b.r + pd, this.h - b.r - pd); }
    }
    // body-body: uniform grid broadphase
    const g = this.dgrid; g.clear(); const C = this.cell;
    for (const b of this.bodies) { if (!b.solid) continue; const k = ((b.x / C) | 0) + ((b.y / C) | 0) * 1000; let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(b); }
    for (const b of this.bodies) {
      if (!b.solid) continue; const cx = (b.x / C) | 0, cy = (b.y / C) | 0;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const a = g.get(cx + ox + (cy + oy) * 1000); if (!a) continue;
        for (const o of a) {
          if (o === b || o.id < b.id) continue; const dx = o.x - b.x, dy = o.y - b.y, rr = b.r + o.r, d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, pen = rr - d; const ib = 1 / b.mass, io = 1 / o.mass, t = ib + io;
          const pc = Math.min(pen, 24) * 0.8; b.x -= nx * pc * (ib / t); b.y -= ny * pc * (ib / t); o.x += nx * pc * (io / t); o.y += ny * pc * (io / t); b.restOk = o.restOk = false; b._pushed = o._pushed = true; // soft, capped separation (no popping)
          const rv = (o.vx - b.vx) * nx + (o.vy - b.vy) * ny;
          if (rv < 0) { const j = (-(b.kind === 'char' && o.kind === 'char' ? 1.0 : 1.2) * rv) / t; b.vx -= j * nx * ib; b.vy -= j * ny * ib; o.vx += j * nx * io; o.vy += j * ny * io; if (-rv > P.bodyPushDamageSpeed) W.onBodyImpact(b, o, -rv); }
        }
      }
    }
    for (const b of this.bodies) { if (!b._pushed) continue; b._pushed = false; if (!b.solid || (b.owner && b.owner.devFly)) continue;
      for (let it = 0; it < 3; it++) { let any = false; for (const st of this.queryStatics(b.x, b.y, b.r + 2)) { const c = this.circleVs(b.x, b.y, b.r, st); if (!c) continue; any = true; b.x += c.nx * c.pen; b.y += c.ny * c.pen; const vn = b.vx * c.nx + b.vy * c.ny; if (vn < 0) { b.vx -= vn * c.nx; b.vy -= vn * c.ny; } } if (!any) break; } }
    // unstick: a solid body that still ends a step deep inside a wall is nudged out along the shortest axis
    for (const b of this.bodies) { if (!b.solid || (b.owner && b.owner.devFly) || b.restOk) continue; for (const st of this.queryStatics(b.x, b.y, b.r * 0.5)) { const c = this.circleVs(b.x, b.y, b.r * 0.5, st); if (c && c.pen > b.r * 0.25) { b.x += c.nx * (c.pen + b.r * 0.5); b.y += c.ny * (c.pen + b.r * 0.5); } } }
  }
}
let _bodyId = 1;

// ============================ PATHFINDER ================================
class Pathfinder {
  constructor(world) {
    const W = world, c = CONFIG.physics.navCell; this.c = c; this.cols = Math.ceil(W.map.w / c); this.rows = Math.ceil(W.map.h / c); this.world = W;
    // nav costs are computed lazily per cell (huge open-world maps would take seconds to precompute)
    this.cost = new Float32Array(this.cols * this.rows).fill(-1); this.initRest();
  }
  cst(i) { let v0 = this.cost[i]; if (v0 >= 0) return v0; const W = this.world, c = this.c, x = i % this.cols, y = (i / this.cols) | 0;
    const ring = W.map.ring, tc = { water: 3, lava: 25, spikes: 12, mud: 2.2, void: 999 };
      const wx = x * c + c / 2, wy = y * c + c / 2; let v = 1;
      if (ring && (W.map.square ? (wx < 120 || wy < 120 || wx > W.map.w - 120 || wy > W.map.h - 120) : dist(wx, wy, ring[0], ring[1]) > ring[2] - 20)) v = 0;
      else { const l = W.phys.queryStatics(wx, wy, 26); for (const s of l) if (W.phys.circleVs(wx, wy, 17, s)) { v = 0; break; } if (v) v = tc[W.terrainAt(wx, wy)] || 1; }
      v0 = v >= 999 ? 0 : v; this.cost[i] = v0; return v0;
  }
  initRest() {    this.g = new Float32Array(this.cols * this.rows); this.from = new Int32Array(this.cols * this.rows); this.seen = new Uint32Array(this.cols * this.rows); this.gen = 0;
  }
  nearestFree(ix, iy) { for (let r = 0; r < 6; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const x = ix + dx, y = iy + dy; if (x >= 0 && y >= 0 && x < this.cols && y < this.rows && this.cst(y * this.cols + x) > 0) return y * this.cols + x; } return -1; }
  find(ax, ay, bx, by, maxIter = 2500) {
    const c = this.c, C = this.cols; const s = this.nearestFree((ax / c) | 0, (ay / c) | 0), e = this.nearestFree((bx / c) | 0, (by / c) | 0); if (s < 0 || e < 0) return null;
    this.gen++; const heap = [[0, s]]; this.g[s] = 0; this.seen[s] = this.gen; this.from[s] = -1; const ex = e % C, ey = (e / C) | 0; let it = 0, best = s, bestH = 1e9;
    while (heap.length && it++ < maxIter) {
      // binary heap pop
      const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
      const cur = top[1]; if (cur === e) { best = e; break; }
      const cx = cur % C, cy = (cur / C) | 0; const h0 = Math.hypot(ex - cx, ey - cy); if (h0 < bestH) { bestH = h0; best = cur; }
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= C || ny >= this.rows) continue; const ni = ny * C + nx; const cc = this.cst(ni); if (!cc) continue;
        if (dx && dy && (!this.cst(cy * C + nx) || !this.cst(ny * C + cx))) continue;
        const ng = this.g[cur] + cc * (dx && dy ? 1.414 : 1);
        if (this.seen[ni] !== this.gen || ng < this.g[ni]) {
          this.seen[ni] = this.gen; this.g[ni] = ng; this.from[ni] = cur; const f = ng + Math.hypot(ex - nx, ey - ny);
          heap.push([f, ni]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; }
        }
      }
    }
    const path = []; let n = best; while (n >= 0 && path.length < 400) { path.push([(n % C) * c + c / 2, ((n / C) | 0) * c + c / 2]); n = this.from[n]; if (n === s) break; }
    path.reverse();
    // string pulling: drop waypoints that are directly visible
    const out = []; let ox = ax, oy = ay, i = 0;
    while (i < path.length) { let j = Math.min(path.length - 1, i + 6); while (j > i && !this.world.phys.lineOfSight(ox, oy, path[j][0], path[j][1])) j--; out.push(path[j]); ox = path[j][0]; oy = path[j][1]; i = j + 1; }
    return out;
  }
}
