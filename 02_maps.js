
// ============================ MAP DATA ================================
// Maps are pure data. Helpers below only expand compact patterns (rows,
// rings, wall boxes) into plain arrays — layouts stay editable here.
function tcol(M, t) { return (M && M.colors && M.colors[t]) || TERRAIN_COLORS[t]; }
const TERRAIN_COLORS = {
  grass: '#7cc142', road: '#c98a52', floor: '#cfc6b2', sand: '#ecdcaa', darksand: '#bba778', mud: '#8a6a45', water: '#3fa7e6',
  lava: '#ff6a2a', ice: '#c6ecff', snow: '#eef4f8', tallgrass: '#6aae46', spikes: '#9d8f80', cave: '#4d4858', bridge: '#a5763f',
  glass: '#9cb2d8', void: '#0b0b18', pit: '#a8966a',
};
const HIDING = { tallgrass: 1, darksand: 1 };
// wall box with gaps: gaps = {n:[[center,size]], s:[], e:[], w:[]}
function wallBox(x, y, w, h, t, style, gaps = {}) {
  const out = [];
  const side = (key, horiz, fx, fy, len) => {
    const gs = (gaps[key] || []).slice().sort((a, b) => a[0] - b[0]); let cur = horiz ? fx : fy; const end = (horiz ? fx : fy) + len;
    for (const [c, s] of gs) { const a = c - s / 2; if (a > cur) out.push(horiz ? [cur, fy, a - cur, t, style] : [fx, cur, t, a - cur, style]); cur = c + s / 2; }
    if (end > cur) out.push(horiz ? [cur, fy, end - cur, t, style] : [fx, cur, t, end - cur, style]);
  };
  side('n', true, x, y, w); side('s', true, x, y + h - t, w); side('w', false, x, y + t, h - 2 * t); side('e', false, x + w - t, y + t, h - 2 * t);
  return out;
}
function ringOf(type, cx, cy, r, n, jit, seed, skip = []) {
  srand(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + srnd() * 0.1; const rr = r + (srnd() - 0.5) * jit;
    if (skip.some(([a0, a1]) => { const d = ((a % TAU) + TAU) % TAU; return d >= a0 && d <= a1; })) continue;
    out.push([type, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return out;
}
function rowOf(type, x, y, dx, dy, n) { const o = []; for (let i = 0; i < n; i++) o.push([type, x + dx * i, y + dy * i]); return o; }
// groves of trees/bushes sit on a tidy hex lattice; other clusters (rocks etc.) stay natural
const LEAFY = { tree: 1, pine: 1, ctree: 1, sakura: 1, bush: 1 };
function cluster(type, cx, cy, r, n, seed) { if (LEAFY[type]) { const sp = Math.max(70, r * 1.75 / Math.sqrt(n)), pts = []; for (let row = -8; row <= 8; row++) for (let col = -8; col <= 8; col++) { const x = col * sp + (row % 2 ? sp / 2 : 0), y = row * sp * 0.87; if (Math.hypot(x, y) <= r) pts.push([x, y]); } pts.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1])); return pts.slice(0, n).map((q) => [type, cx + q[0], cy + q[1]]); } return clusterRandom(type, cx, cy, r, n, seed); }
function clusterRandom(type, cx, cy, r, n, seed) { srand(seed); const o = []; for (let i = 0; i < n; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * r; o.push([type, cx + Math.cos(a) * d, cy + Math.sin(a) * d]); } return o; }
function mirrorX(list, W, kind) { // mirror rect/point arrays for symmetric maps
  return list.map((e) => kind === 'rect' ? [W - e[0] - e[2], e[1], e[2], e[3], ...e.slice(4)] : [e[0], W - e[1], e[2], ...e.slice(3)]);
}

const MAPS = {};
// ---------------------------- Lost Soul tutorial ----------------------------
MAPS.tutorial = {
  id: 'tutorial', name: 'Rukongai Outskirts', w: 1800, h: 1800, ring: [900, 900, 850], base: 'grass', out: '#2f5a37', ambient: 'leaves', night: 0.1,
  zones: [{ t: 'floor', c: [900, 950, 200] }, { t: 'tallgrass', c: [560, 1480, 130] }, { t: 'water', c: [1350, 1200, 120] }],
  paths: [{ t: 'water', w: 110, p: [[30, 690], [1770, 690]] }, { t: 'road', w: 70, p: [[900, 1600], [900, 950], [1300, 780]] }, { t: 'road', w: 60, p: [[1300, 600], [1300, 430], [900, 260]] }, { t: 'road', w: 50, p: [[900, 1250], [400, 1220]] }, { t: 'bridge', w: 90, p: [[1300, 620], [1300, 760]] }],
  walls: [[0, 650, 1250, 80, 'river'], [1350, 650, 450, 80, 'river']], buildings: [[560, 470, 160, 130, '#a0522d'], [1100, 1300, 150, 120, '#8b4513'], [260, 1000, 220, 150, '#2e7d32', null, 'Urahara Shop'], [1420, 290, 180, 130, '#eceff1', null, 'Ishida House']],
  props: [['dummy', 1050, 900], ['dummy', 1100, 1000], ['crate', 760, 1120], ['crate', 720, 1080], ['barrel', 700, 1180], ['boulder', 1180, 760],
    ['bush', 600, 1000], ['bush', 1250, 900], ['bush', 820, 820], ['rock', 450, 800, 34], ['rock', 1400, 800, 28], ['lantern', 840, 800], ['lantern', 960, 800],
    ...ringOf('tree', 900, 900, 760, 28, 80, 7, [[4.5, 4.95]])],
  landmarks: [['statue', 760, 420]], npcs: [['gate', 900, 230, 'Senkaimon'], ['urahara', 370, 1205, 'Urahara'], ['james', 1360, 470, 'James the Quincy']], safe: [], spawn: [900, 1350], camps: [], labels: [['Training Field', 900, 1150], ['Urahara Shop', 370, 960], ['James (across the bridge)', 1400, 250], ['Bridge', 1300, 800]],
};
// ---------------------------- Training Void (post-race tutorial: nothing in sight) ----------------------------
MAPS.training = { id: 'training', name: 'The Void', w: 2400, h: 2400, ring: [1200, 1200, 1050], base: 'floor', colors: { floor: '#d9d6cf' }, out: '#a9a59b', ambient: 'none', night: 0,
  zones: [], paths: [], walls: [], buildings: [], props: [], landmarks: [], npcs: [], safe: [], spawn: [1200, 1300], camps: [], labels: [] };
// Urahara's underground training ground (beneath Urahara Shop)
MAPS.basement = { id: 'basement', name: 'Underground Training Ground', w: 2200, h: 1800, ring: [1100, 900, 820], base: 'floor', colors: { floor: '#c9a66b' }, out: '#8d6e45', ambient: 'none', night: 0,
  zones: [], paths: [], walls: [], buildings: [], props: [['boulder', 600, 600], ['boulder', 1600, 650], ['boulder', 700, 1250], ['boulder', 1550, 1200]], landmarks: [], npcs: [['exit', 1100, 1500, 'Ladder Up']], safe: [], spawn: [1100, 1250], spawnB: [1100, 650], camps: [], labels: [] };
// ---------------------------- Soul Society ----------------------------
(function () {
  const walls = wallBox(1200, 900, 1600, 1600, 36, 'white', { n: [[2000, 130]], s: [[2000, 130]], w: [[1700, 110]], e: [[1700, 110]] });
  const div = [[1280, 980, 320, 190, '#c0392b', 'red', '1st Division'], [1280, 1260, 320, 190, '#34495e', 'navy', '2nd Division'], [1280, 1450, 320, 190, '#27ae60', 'green', '4th Division'],
    [2400, 980, 320, 190, '#ecf0f1', 'white', '6th Division'], [2400, 1260, 320, 190, '#e67e22', 'orange', '11th Division'], [2400, 1450, 320, 190, '#2980b9', 'blue', '13th Division']];
  const stalls = []; [1300, 1470, 1640, 1810, 2110, 2280, 2450, 2620].forEach((x) => { stalls.push([x, 2120, 120, 80, '#d35400']); stalls.push([x, 2310, 120, 80, '#c0392b']); });
  const shacks = []; srand(91);
  [1250, 1400, 1550, 1700, 1850, 2120, 2270, 2420, 2570].forEach((x) => [2620, 2750, 2880, 3010].forEach((y) => { if (srnd() < 0.85) shacks.push([x, y, 100, 80, srnd() < 0.5 ? '#8d6e63' : '#795548']); }));
  const tombs = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) tombs.push(['tomb', 2920 + i * 70, 2960 + j * 60]);
  const caveRocks = ringOf('rock', 640, 1550, 250, 18, 20, 33, [[5.9, 6.3], [0, 0.4]]).map((p) => [...p, 42]);
  MAPS.soulsociety = {
    id: 'soulsociety', name: 'Soul Society', w: 4000, h: 4000, ring: [2000, 2000, 1950], base: 'grass', out: '#24452c', ambient: 'leaves', night: 0.3, race: 'shinigami',
    zones: [{ t: 'floor', r: [1236, 936, 1528, 1528] }, { t: 'grass', r: [1260, 1760, 620, 300] }, { t: 'water', c: [1560, 1920, 90] },
      { t: 'sand', r: [2300, 1790, 440, 270] }, { t: 'floor', c: [2000, 1250, 190] }, { t: 'road', c: [2000, 1700, 240] },
      { t: 'mud', c: [1500, 2950, 80] }, { t: 'mud', c: [2350, 2820, 70] }, { t: 'grass', r: [2860, 2900, 360, 300] },
      { t: 'cave', c: [640, 1550, 240] }, { t: 'tallgrass', c: [520, 2600, 260] }, { t: 'tallgrass', c: [3500, 2700, 240] }, { t: 'tallgrass', c: [3250, 1000, 200] },
      { t: 'water', c: [3300, 2300, 120] }, { t: 'tallgrass', c: [700, 3200, 200] }],
    paths: [{ t: 'water', w: 120, p: [[40, 650], [700, 560], [1300, 650], [2000, 600], [2700, 560], [3300, 660], [3960, 600]] },
      { t: 'road', w: 90, p: [[2000, 420], [2000, 3550]] }, { t: 'road', w: 80, p: [[1000, 1700], [3000, 1700]] },
      { t: 'road', w: 50, p: [[1200, 1700], [950, 1620], [760, 1560]] }, { t: 'road', w: 60, p: [[2800, 1700], [3150, 1760], [3450, 1820]] },
      { t: 'road', w: 56, p: [[1250, 2250], [2750, 2250]] }, { t: 'road', w: 50, p: [[2050, 3000], [2850, 3050]] }, { t: 'road', w: 50, p: [[1300, 900], [1300, 400]] },
      { t: 'bridge', w: 100, p: [[2000, 510], [2000, 700]] }, { t: 'bridge', w: 90, p: [[1300, 550], [1300, 750]] }],
    walls: [...walls, ...wallBox(2860, 2900, 360, 300, 14, 'fence', { w: [[3050, 70]] }).map((w) => [...w, 25])],
    buildings: [...div.map((d) => [d[0], d[1], d[2], d[3], '#34404a', d[5], d[6]]), ...stalls, ...shacks],
    props: [...rowOf('lantern', 1940, 950, 0, 160, 5), ...rowOf('lantern', 2060, 950, 0, 160, 5), ...rowOf('lantern', 1940, 2600, 0, 180, 5), ...rowOf('lantern', 2060, 2600, 0, 180, 5),
      ['dummy', 2380, 1860], ['dummy', 2480, 1860], ['dummy', 2580, 1860], ['dummy', 2430, 1980], ['dummy', 2530, 1980], ['dummy', 2650, 1950],
      ...rowOf('crate', 1330, 2210, 340, 0, 4), ...rowOf('barrel', 1410, 2215, 340, 0, 4), ['crate', 2700, 1830], ['crate', 2700, 1870], ['barrel', 2690, 2030],
      ['crate', 1610, 2690], ['crate', 2380, 2960], ['barrel', 1800, 2850], ['barrel', 2210, 2700], ['crate', 1470, 3060], ['boulder', 1200, 3200], ['boulder', 2900, 2500],
      ['rock', 1500, 1880, 24], ['rock', 1620, 1980, 20], ['bush', 1350, 1800], ['bush', 1420, 2030], ['bush', 1800, 1980], ['bush', 1720, 1820],
      ...tombs, ['lantern', 3040, 2920], ['tree', 2880, 3170], ['tree', 3200, 2930], ...caveRocks, ['crystal', 560, 1490], ['crystal', 590, 1640],
      ...ringOf('tree', 2000, 2000, 1720, 70, 260, 12, [[4.66, 4.78], [1.52, 1.62]]), ...ringOf('bush', 2000, 2000, 1450, 40, 200, 77),
      ...cluster('tree', 3450, 2700, 220, 6, 5), ...cluster('tree', 520, 2600, 230, 7, 6), ...cluster('bush', 3250, 1000, 180, 6, 8),
      ...ringOf('rock', 3450, 1820, 330, 10, 30, 44, [[2.8, 3.5]]).map((p) => [...p, 30]), ['barrel', 3300, 1650], ['barrel', 3600, 1980], ['boulder', 3550, 1650]],
    landmarks: [['tower', 2000, 1250], ['statue', 640, 1450, 'small']],
    npcs: [['board', 1880, 1610, 'Mission Board'], ['shop', 2120, 1610, 'Market Vendor'], ['trainer', 1880, 1790, 'Division Officer'], ['altar', 2120, 1790, 'Reroll Altar'], ['meditate', 610, 1550, 'Meditation Spot'], ['shop', 1980, 2180, 'Gear Smith']],
    safe: [[2000, 1700, 260]], spawn: [2000, 1700],
    camps: [[700, 2450, 200, 'hollow', 4, 1], [3300, 2700, 200, 'hollow', 4, 2], [3350, 1100, 220, 'rival', 3, 2], [900, 3250, 200, 'hollow', 5, 3], [3150, 3400, 150, 'hollow', 4, 3], [2000, 330, 160, 'adjuchas', 2, 4], [620, 1050, 180, 'rival', 3, 4]],
    boss: [3450, 1820],
    labels: [['Seireitei', 2000, 1050], ['Central Tower', 2000, 1430], ['Market Street', 1600, 2250], ['Training Grounds', 2520, 2100], ['Rukongai Slums', 1700, 3150], ['Cemetery', 3040, 3240], ['Hidden Cave', 640, 1840], ['Gatekeeper\'s Gate', 3450, 2180], ['Spirit River', 2400, 510]],
  };
})();
// ---------------------------- Hueco Mundo ----------------------------
(function () {
  const palace = wallBox(1400, 500, 1200, 1050, 40, 'palace', { s: [[2000, 170]] });
  const throne = wallBox(1600, 540, 800, 420, 34, 'palace', { s: [[2000, 150]] });
  const ribs = []; [850, 960, 1070, 1180].forEach((x, i) => { ribs.push([x, 1800, 30, 200, -0.45, 'bone']); ribs.push([x, 2000, 30, 200, 0.45, 'bone']); });
  const ribs2 = []; [3150, 3240, 3330].forEach((x) => { ribs2.push([x, 3250, 26, 160, 0.5, 'bone']); ribs2.push([x, 3420, 26, 160, -0.5, 'bone']); });
  MAPS.hueco = {
    id: 'hueco', name: 'Hueco Mundo', w: 4000, h: 4000, ring: [2000, 2000, 1950], base: 'sand', out: '#2a2638', ambient: 'sand', night: 0.55, race: 'hollow',
    zones: [{ t: 'floor', r: [1440, 960, 1120, 550] }, { t: 'floor', r: [1634, 574, 732, 352] }, { t: 'pit', c: [2900, 2600, 380] }, { t: 'spikes', c: [2900, 2600, 110] },
      { t: 'darksand', c: [1300, 2700, 260] }, { t: 'darksand', c: [3400, 1500, 230] }, { t: 'mud', c: [2400, 2100, 150] }, { t: 'mud', c: [1100, 2300, 110] },
      { t: 'floor', c: [2000, 3200, 230] }, { t: 'darksand', c: [700, 3000, 200] }, { t: 'lava', c: [3500, 2300, 90] }],
    paths: [{ t: 'floor', w: 70, p: [[2000, 3000], [2000, 1540]] }, { t: 'road', w: 50, p: [[2150, 3150], [2600, 2850]] }, { t: 'road', w: 50, p: [[1850, 3150], [1300, 2200], [1250, 2000]] },
      { t: 'floor', w: 120, p: [[2000, 1500], [2000, 960]] }],
    walls: [...palace, ...throne, [1900, 960, 30, 260, 'palace'], [2070, 960, 30, 260, 'palace'], [1440, 1220, 330, 30, 'palace'], [2230, 1220, 330, 30, 'palace']],
    obb: [...ribs, [1020, 1900, 380, 26, 0, 'bone'], ...ribs2],
    buildings: [],
    props: [...rowOf('pillar', 1560, 1320, 140, 0, 4), ...rowOf('pillar', 2160, 1320, 140, 0, 4), ['throne', 2000, 620], ...cluster('ctree', 850, 1050, 260, 12, 3), ...cluster('ctree', 3150, 1050, 240, 10, 4),
      ...cluster('ctree', 1200, 3350, 160, 5, 9), ['skull', 1330, 1900], ['skull', 3480, 3330, 'small'], ['crate', 1480, 1000], ['crate', 1520, 1000], ['barrel', 2500, 1000], ['barrel', 2520, 1050],
      ...ringOf('rock', 2900, 2600, 400, 14, 30, 21, [[2.0, 2.6]]).map((p) => [...p, 36]), ...cluster('boulder', 1700, 2400, 200, 3, 5), ['barrel', 2650, 2750], ['barrel', 2700, 2400],
      ...cluster('rock', 600, 2300, 300, 6, 15).map((p) => [...p, 30]), ['crystal', 2000, 2400], ['crystal', 3300, 1900], ['crystal', 900, 2700], ['crate', 2200, 2900], ['crate', 1800, 2850]],
    landmarks: [['palace', 2000, 1020]],
    npcs: [['board', 1880, 3110, 'Hunt Board'], ['shop', 2120, 3110, 'Bone Merchant'], ['altar', 1880, 3290, 'Reroll Altar'], ['portal', 2120, 3290, 'Hollow Obby'], ['trainer', 2000, 3060, 'Elder Hollow']],
    safe: [[2000, 3200, 260]], spawn: [2000, 3200], storms: [[3250, 2100, 330], [800, 2650, 380]],
    camps: [[1500, 2750, 200, 'fishbone', 5, 1], [2550, 3000, 160, 'fishbone', 4, 1], [850, 1250, 220, 'adjuchas', 3, 3], [3150, 1150, 220, 'adjuchas', 3, 3], [2900, 2600, 260, 'menos', 2, 4],
      [2000, 1200, 260, 'rival', 3, 4], [1200, 2350, 180, 'rival', 3, 2], [3300, 3200, 200, 'fishbone', 5, 2]],
    boss: [2000, 760],
    labels: [['Las Noches', 2000, 1120], ['Throne Room', 2000, 880], ['Menos Sinkhole', 2900, 3050], ['Bone Ribs', 1000, 2150], ['Crystal Forest', 850, 750], ['Sandstorm', 3250, 2100], ['Sandstorm', 800, 2650], ['Oasis Camp', 2000, 3470]],
  };
})();
// ---------------------------- Wandenreich ----------------------------
(function () {
  const fort = wallBox(1300, 1100, 1400, 1300, 40, 'steel', { s: [[2000, 170]], w: [[1750, 130]], n: [[2000, 150]], e: [[1750, 130]] });
  const hall = wallBox(1650, 1350, 700, 560, 30, 'steel', { s: [[2000, 150]], n: [[2000, 90]] });
  const towers = [...wallBox(1340, 1140, 220, 220, 24, 'steel', { s: [[1450, 80]] }), ...wallBox(2440, 1140, 220, 220, 24, 'steel', { s: [[2550, 80]] }),
    ...wallBox(1340, 2140, 220, 220, 24, 'steel', { n: [[1450, 80]] }), ...wallBox(2440, 2140, 220, 220, 24, 'steel', { n: [[2550, 80]] })];
  const throne = wallBox(1750, 620, 500, 420, 30, 'steel', { s: [[2000, 150]] });
  const lab = wallBox(500, 1550, 500, 450, 28, 'steel', { e: [[1775, 120]] });
  MAPS.wandenreich = {
    id: 'wandenreich', name: 'Wandenreich', w: 4000, h: 4000, ring: [2000, 2000, 1950], base: 'snow', out: '#1c2433', ambient: 'snow', night: 0.25, race: 'quincy',
    zones: [{ t: 'floor', r: [1340, 1140, 1320, 1220] }, { t: 'ice', r: [1350, 1380, 280, 740] }, { t: 'ice', r: [2370, 1380, 280, 740] }, { t: 'floor', r: [1780, 650, 440, 360] },
      { t: 'floor', r: [528, 1578, 444, 394] }, { t: 'floor', r: [1650, 2540, 700, 360] }, { t: 'ice', c: [820, 1150, 230] }, { t: 'ice', c: [3200, 2900, 260] }, { t: 'floor', c: [2000, 3150, 230] },
      { t: 'water', c: [3350, 1100, 120] }, { t: 'mud', c: [900, 2800, 100] }],
    paths: [{ t: 'road', w: 90, p: [[2000, 3400], [2000, 2400]] }, { t: 'road', w: 70, p: [[2000, 1100], [2000, 1040]] }, { t: 'road', w: 60, p: [[1300, 1775], [990, 1775]] }, { t: 'road', w: 60, p: [[2700, 1750], [3350, 1900]] }],
    rails: [[[2000, 3300], [2000, 2420], [2000, 1920]], [[1360, 1760], [1640, 1760]], [[2360, 1760], [2660, 1760]], [[990, 1775], [1300, 1775]], [[2000, 1340], [2000, 1050]], [[1700, 2720], [2300, 2720]], [[2700, 1750], [3330, 1890]]],
    walls: [...fort, ...hall, ...towers, ...throne, ...lab],
    buildings: [],
    props: [...rowOf('pillar', 1760, 1450, 0, 110, 4), ...rowOf('pillar', 2240, 1450, 0, 110, 4), ['throne', 2000, 700], ...rowOf('machine', 580, 1620, 110, 0, 3), ['machine', 580, 1900],
      ['dummy', 1750, 2650], ['dummy', 1900, 2650], ['dummy', 2100, 2650], ['dummy', 2250, 2650], ['crate', 1700, 2820], ['crate', 1740, 2820], ['crate', 2280, 2820], ['barrel', 2300, 2860],
      ['crate', 1420, 1200], ['barrel', 2600, 1220], ['crate', 1450, 2300], ['barrel', 2560, 2300],
      ...ringOf('pine', 2000, 2000, 1720, 66, 240, 31, [[4.66, 4.78], [1.5, 1.64], [0.04, 0.16]]), ...cluster('pine', 3300, 2900, 200, 5, 12), ...cluster('pine', 800, 2800, 200, 6, 13),
      ...cluster('rock', 3200, 1300, 220, 5, 3).map((p) => [...p, 28]), ['boulder', 3000, 2000], ['boulder', 3600, 1700], ['crystal', 2000, 2480], ['crystal', 1450, 1250], ['crystal', 2550, 1250]],
    landmarks: [['spire', 2000, 1630]],
    npcs: [['board', 1880, 3060, 'Order Board'], ['shop', 2120, 3060, 'Quartermaster'], ['altar', 1880, 3240, 'Reroll Altar'], ['trial', 2120, 3240, 'Sternritter Trial'], ['lab', 650, 1775, 'Cybernetics Lab']],
    safe: [[2000, 3150, 260]], spawn: [2000, 3150],
    camps: [[700, 2800, 200, 'hollow', 4, 2], [3300, 2700, 200, 'hollow', 4, 3], [3300, 1300, 200, 'rival', 3, 3], [900, 850, 200, 'hollow', 4, 4], [2000, 420, 180, 'adjuchas', 2, 5], [2000, 820, 120, 'rival', 2, 4]],
    boss: [3350, 1950],
    labels: [['Silbern Fortress', 2000, 1300], ['Main Hall', 2000, 1880], ['Throne Chamber', 2000, 600], ['Laboratory', 750, 2040], ['Training Yard', 2000, 2930], ['Ice Plaza', 1490, 2160], ['Frozen Lake', 820, 1420]],
  };
})();
// ---------------------------- Karakura Town (raid) ----------------------------
(function () {
  const left = [[560, 560, 170, 150], [780, 560, 170, 150], [560, 1060, 170, 160], [780, 1060, 160, 160], [560, 1560, 170, 160], [780, 1560, 160, 160],
    [560, 2060, 170, 140], [1060, 1060, 160, 150], [1060, 1800, 160, 150], [1060, 2060, 170, 140], [780, 2060, 160, 140]];
  const rects = [...left.map((r) => [...r, '#7f8c8d']), ...mirrorX(left, 3000, 'rect').map((r) => [...r, '#95a5a6']), [1300, 520, 400, 260, '#c0392b', null, 'Karakura High']];
  const crates = [['crate', 980, 1300], ['crate', 1020, 1720], ['barrel', 990, 1760], ['crate', 700, 1300], ['barrel', 740, 1290], ['crate', 1350, 1000]];
  MAPS.karakura = {
    id: 'karakura', name: 'Karakura Town', w: 3000, h: 3000, ring: [1500, 1500, 1460], base: 'grass', out: '#202a36', ambient: 'leaves', night: 0.15,
    zones: [{ t: 'floor', r: [1250, 790, 500, 160] }, { t: 'floor', r: [150, 1300, 300, 400] }, { t: 'floor', r: [2550, 1300, 300, 400] }, { t: 'grass', c: [1500, 1500, 240] }],
    paths: [...[500, 1000, 2000, 2500].map((x) => ({ t: 'road', w: 80, p: [[x, 400], [x, 2600]] })), ...[1000, 1500, 2000].map((y) => ({ t: 'road', w: 80, p: [[250, y], [2750, y]] })),
      { t: 'water', w: 120, p: [[60, 2340], [2940, 2340]] }, { t: 'bridge', w: 90, p: [[1000, 2250], [1000, 2430]] }, { t: 'bridge', w: 90, p: [[2000, 2250], [2000, 2430]] }, { t: 'bridge', w: 90, p: [[500, 2250], [500, 2430]] }, { t: 'bridge', w: 90, p: [[2500, 2250], [2500, 2430]] }],
    walls: [[180, 1280, 30, 120, 'steel', 60], [180, 1600, 30, 120, 'steel', 60], [2790, 1280, 30, 120, 'steel', 60], [2790, 1600, 30, 120, 'steel', 60]],
    buildings: rects,
    props: [...crates, ...crates.map((c) => [c[0], 3000 - c[1], c[2]]), ...ringOf('tree', 1500, 1500, 200, 8, 10, 4, [[2.9, 3.4], [6.0, 6.3], [0, 0.25], [1.4, 1.75], [4.55, 4.85]]), ['bush', 1380, 1380], ['bush', 1620, 1620], ['bush', 1620, 1380], ['bush', 1380, 1620],
      ...rowOf('tree', 300, 2560, 200, 0, 13)],
    landmarks: [], npcs: [], safe: [], spawn: [300, 1500], spawnB: [2700, 1500], flagA: [300, 1500], flagB: [2700, 1500], hill: [1500, 1500],
    labels: [['Karakura High', 1500, 480], ['Park (Hill)', 1500, 1780], ['Base A', 300, 1260], ['Base B', 2700, 1260], ['River', 1500, 2420]],
  };
})();
// ---------------------------- Ranked arena ----------------------------
MAPS.arena = {
  id: 'arena', name: 'Ranked Arena', w: 1400, h: 1400, ring: [700, 700, 640], base: 'floor', out: '#1b2030', ambient: 'none', night: 0.05,
  zones: [{ t: 'road', c: [700, 700, 120] }, { t: 'sand', c: [700, 700, 60] }], paths: [], walls: [], buildings: [],
  props: [['pillar', 480, 480], ['pillar', 920, 480], ['pillar', 480, 920], ['pillar', 920, 920], ['crate', 700, 430], ['crate', 700, 970], ['lantern', 700, 120], ['lantern', 700, 1280], ['lantern', 120, 700], ['lantern', 1280, 700]],
  landmarks: [], npcs: [], safe: [], spawn: [380, 700], spawnB: [1020, 700], labels: [],
};
// ---------------------------- Clan War field ----------------------------
(function () {
  const baseA = wallBox(250, 1350, 520, 900, 34, 'steel', { e: [[1600, 120], [2000, 120]] });
  const baseB = wallBox(3600 - 250 - 520, 1350, 520, 900, 34, 'steel', { w: [[1600, 120], [2000, 120]] });
  const cover = [['crate', 1300, 1500], ['crate', 1300, 1540], ['crate', 1300, 2100], ['crate', 1300, 2060], ['barrel', 1450, 1800], ['boulder', 1600, 1500], ['crate', 1550, 2300], ['barrel', 1200, 1200], ['crate', 1100, 2400]];
  MAPS.clanwar = {
    id: 'clanwar', name: 'Clan War Field', w: 3600, h: 3600, ring: [1800, 1800, 1760], base: 'grass', out: '#26402a', ambient: 'leaves', night: 0.2,
    zones: [{ t: 'floor', r: [284, 1384, 452, 832] }, { t: 'floor', r: [2864, 1384, 452, 832] }, { t: 'road', c: [1800, 1200, 120] }, { t: 'road', c: [1800, 1800, 140] }, { t: 'road', c: [1800, 2400, 120] },
      { t: 'mud', c: [1800, 1500, 90] }, { t: 'mud', c: [1800, 2100, 90] }, { t: 'tallgrass', c: [1800, 700, 260] }, { t: 'tallgrass', c: [1800, 2900, 260] }, { t: 'water', c: [1150, 900, 140] }, { t: 'water', c: [2450, 2700, 140] }],
    paths: [{ t: 'road', w: 70, p: [[770, 1600], [1800, 1200], [2830, 1600]] }, { t: 'road', w: 70, p: [[770, 2000], [1800, 2400], [2830, 2000]] }, { t: 'road', w: 70, p: [[770, 1800], [2830, 1800]] }],
    walls: [...baseA, ...baseB, [1000, 1650, 24, 140, 'fence', 30], [2576, 1650, 24, 140, 'fence', 30], [1000, 1900, 24, 140, 'fence', 30], [2576, 1900, 24, 140, 'fence', 30]],
    buildings: [], props: [...cover, ...cover.map((c) => [c[0], 3600 - c[1], c[2]]), ['pillar', 1700, 1800], ['pillar', 1900, 1800], ...ringOf('tree', 1800, 1800, 1620, 50, 150, 88)],
    landmarks: [['banner', 500, 1800, 'A'], ['banner', 3100, 1800, 'B']], npcs: [], safe: [], spawn: [500, 1800], spawnB: [3100, 1800], points: [[1800, 1200], [1800, 1800], [1800, 2400]],
    labels: [['Fort A', 510, 1320], ['Fort B', 3090, 1320], ['North Point', 1800, 1060], ['Center Point', 1800, 1980], ['South Point', 1800, 2560]],
  };
})();
// ---------------------------- Inner World ----------------------------
MAPS.inner = {
  id: 'inner', name: 'Inner World', w: 2000, h: 2000, ring: [1000, 1000, 900], base: 'glass', out: '#0a0f24', ambient: 'clouds', night: 0, inner: true,
  zones: [{ t: 'floor', c: [1000, 1000, 160] }], paths: [], walls: [], buildings: [],
  obb: [[700, 700, 40, 160, 0.785, 'steel'], [1300, 700, 40, 160, -0.785, 'steel'], [700, 1300, 40, 160, -0.785, 'steel'], [1300, 1300, 40, 160, 0.785, 'steel']],
  props: [['pillar', 1000, 600], ['pillar', 1000, 1400], ['pillar', 600, 1000], ['pillar', 1400, 1000]],
  landmarks: [], npcs: [], safe: [], spawn: [1000, 1250], spawnB: [1000, 750], labels: [], platforms: true,
};
// ---------------------------- Hollow Obby ----------------------------
MAPS.obby = {
  id: 'obby', name: 'Hollow Obby', w: 3700, h: 1000, ring: null, base: 'void', out: '#05050c', ambient: 'none', night: 0.35, obby: true,
  zones: [], paths: [], walls: [], buildings: [], props: [], landmarks: [], npcs: [], safe: [], spawn: [250, 500], labels: [],
  // platform course — x,y,w,h ; kind: s=static, m=moving(ax,ay,period), f=falling ; cp=checkpoint ; goal
  course: [
    { k: 's', r: [100, 400, 300, 200] }, { k: 's', r: [440, 440, 100, 120] }, { k: 's', r: [590, 440, 100, 120] }, { k: 's', r: [730, 440, 90, 120] },
    { k: 'm', r: [900, 430, 140, 140], ax: 80, ay: 0, p: 3.2 }, { k: 's', r: [1120, 420, 160, 160], cp: true },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ k: 'f', r: [1280 + i * 100, 430, 100, 140] })), { k: 's', r: [1880, 420, 150, 160], cp: true },
    { k: 's', r: [2030, 430, 520, 140] }, { k: 'm', r: [2550, 430, 140, 140], ax: 0, ay: 120, p: 2.6 }, { k: 'm', r: [2690, 430, 140, 140], ax: 0, ay: 120, p: 2.6, ph: 0.5 },
    { k: 's', r: [2830, 420, 160, 160], cp: true }, { k: 's', r: [3100, 380, 360, 240], goal: true }],
  spikes: [[2100, 430, 70, 140, 0], [2250, 430, 70, 140, 0.66], [2400, 430, 70, 140, 1.33]],
};

// ---- world scale: every authored coordinate is multiplied so maps play bigger ----
function scaleMap(M, k) {
  const P = (p) => (p ? [p[0] * k, p[1] * k] : p);
  M.k = k; M.w *= k; M.h *= k; if (M.ring) M.ring = M.ring.map((v) => v * k);
  M.zones = (M.zones || []).map((z) => ({ ...z, r: z.r && z.r.map((v) => v * k), c: z.c && z.c.map((v) => v * k) }));
  M.paths = (M.paths || []).map((p) => ({ ...p, p: p.p.map(P) }));
  M.rails = (M.rails || []).map((r) => r.map(P));
  M.walls = (M.walls || []).map((w) => [w[0] * k, w[1] * k, w[2] * k, w[3] * k, ...w.slice(4)]);
  M.obb = (M.obb || []).map((o) => [o[0] * k, o[1] * k, o[2] * k, o[3] * k, ...o.slice(4)]);
  M.buildings = (M.buildings || []).map((b) => [b[0] * k, b[1] * k, b[2] * k, b[3] * k, ...b.slice(4)]);
  for (const key of ['props', 'landmarks', 'npcs']) M[key] = (M[key] || []).map((e) => [e[0], e[1] * k, e[2] * k, ...e.slice(3)]);
  M.labels = (M.labels || []).map((l) => [l[0], l[1] * k, l[2] * k]);
  for (const key of ['safe', 'storms']) M[key] = (M[key] || []).map((s) => [s[0] * k, s[1] * k, s[2] * k]);
  M.camps = (M.camps || []).map((c) => [c[0] * k, c[1] * k, c[2] * k, c[3], Math.round(c[4] * 1.4), c[5]]);
  for (const key of ['spawn', 'spawnB', 'flagA', 'flagB', 'hill', 'boss']) if (M[key]) M[key] = P(M[key]);
  if (M.points) M.points = M.points.map(P);
}
[['soulsociety', 2.0], ['hueco', 2.1], ['wandenreich', 2.0], ['karakura', 1.6], ['clanwar', 1.5], ['tutorial', 1.4]].forEach(([id, k]) => scaleMap(MAPS[id], k));

// ---- anime look: per-world palettes and signature set pieces (applied after scaling) ----
Object.assign(MAPS.soulsociety, { colors: { floor: '#e8d9b8', road: '#c98a52', grass: '#7cc142' }, petals: true, wallFace: '#f5f1e6' });
Object.assign(MAPS.hueco, { colors: { sand: '#ecebe4', darksand: '#cfccc0', floor: '#f6f5f0', road: '#dcd8cb', pit: '#bab4a3', spikes: '#a9a49a' }, out: '#05050b', night: 0.75, moon: true, wallFace: '#f0eee8' });
Object.assign(MAPS.wandenreich, { colors: { floor: '#e3ebf3', road: '#bccbdb', snow: '#f1f6fb' }, out: '#0e1726', wallFace: '#cfd8e3' });
Object.assign(MAPS.karakura, { colors: { road: '#55595f', floor: '#b7bcc2' }, asphalt: true, wallFace: '#e8e2d6' });
Object.assign(MAPS.tutorial, { colors: { road: '#c98a52' }, petals: true });
// set pieces
(function () {
  const SS = MAPS.soulsociety, k = SS.k;
  SS.bossKind = 'gatekeeper'; SS.landmarks.push(['biggate', 3125 * k, 1820 * k]);
  SS.landmarks.push(['sokyoku', 3020 * k, 1330 * k]); SS.zones.push({ t: 'road', c: [3020 * k, 1330 * k, 190 * k] }); SS.labels.push(['Sokyoku Hill', 3020 * k, 1480 * k]);
  // sakura gardens inside the Seireitei and along the main road
  for (const [cx, cy, n] of [[1560, 1950, 6], [2000, 1250, 5], [1500, 2350, 4], [2500, 2350, 4], [1650, 1150, 3], [2350, 1150, 3]]) for (let i = 0; i < n; i++) { const a = i * TAU / n, r = 150 * k * 0.6; SS.props.push(['sakura', cx * k + Math.cos(a) * r, cy * k + Math.sin(a) * r]); } // sakura rings around garden centres
  const KK = MAPS.karakura; const roofs = ['#c0392b', '#2e86c1', '#8e5b3d', '#27ae60', '#7d3c98', '#d68910', '#566573'];
  KK.buildings = KK.buildings.map((b, i) => (b[6] ? [...b.slice(0, 4), '#9b2c2c', null, b[6]] : [...b.slice(0, 4), roofs[i % roofs.length], ...b.slice(5)]));
  const WR = MAPS.wandenreich; WR.emblems = [[2000, 1650], [2000, 2700], [2000, 830], [1490, 1760], [2510, 1760], [2000, 3150]].map((p) => [p[0] * WR.k, p[1] * WR.k]);
  MAPS.hueco.landmarks.push(['dome', 2000 * MAPS.hueco.k, 1020 * MAPS.hueco.k]);
})();
// Karakura Town free roam (reached by Senkaimon / Garganta / Schatten): roaming Hollows, park arrival point
(function () { const K = MAPS.karakura, k = K.k; K.townSpawn = [1500 * k, 1500 * k];
  // Urahara Shop (north side of town) and the Ishida house across the river; the river can only be crossed on the bridges
  K.buildings.push([1050 * k, 600 * k, 200 * k, 150 * k, '#2e7d32', null, 'Urahara Shop'], [1420 * k, 2700 * k, 180 * k, 130 * k, '#eceff1', null, 'Ishida House']);
  K.urahara = [1150 * k, 790 * k]; K.james = [1510 * k, 2640 * k]; K.npcs.push(['urahara', K.urahara[0], K.urahara[1], 'Urahara']);
  K.labels.push(['Urahara Shop', 1150 * k, 560 * k], ['Ishida House', 1510 * k, 2880 * k]);
  let rx = 0; for (const bx of [500, 1000, 2000, 2500, 3000]) { const gl = bx === 3000 ? 3000 : bx - 55; K.walls.push([rx * k, 2290 * k, (gl - rx) * k, 100 * k, 'river']); rx = bx + 55; } K.safe = [[1500 * k, 1500 * k, 170 * k]];
  K.camps = [[500 * k, 700 * k, 180 * k, 'hollow', 4, 2], [2500 * k, 700 * k, 180 * k, 'hollow', 4, 2], [1500 * k, 1000 * k, 140 * k, 'fishbone', 3, 1], [1000 * k, 2650 * k, 180 * k, 'hollow', 4, 3], [2000 * k, 2650 * k, 180 * k, 'hollow', 4, 3]]; })();
// tree-lined avenues along main roads
function avenue(M, type, path, spacing, seed) {
  const out = [], off = path.w / 2 + 55; const bad = (x, y) => { if (M.ring && dist(x, y, M.ring[0], M.ring[1]) > M.ring[2] - 90) return true; for (const p of M.paths) for (let i = 0; i < p.p.length - 1; i++) if (segDist(x, y, p.p[i][0], p.p[i][1], p.p[i + 1][0], p.p[i + 1][1]) < p.w / 2 + 30) return true;
    for (const z of M.zones) if (z.c && ['water', 'lava', 'cave'].includes(z.t) && dist(x, y, z.c[0], z.c[1]) < z.c[2] + 30) return true; for (const s of M.safe || []) if (dist(x, y, s[0], s[1]) < s[2]) return true; for (const l of [...(M.npcs || []), ...(M.landmarks || [])]) if (dist(x, y, l[1], l[2]) < 200) return true;
    for (const b of [...(M.buildings || []), ...(M.walls || [])]) if (x > b[0] - 30 && x < b[0] + b[2] + 30 && y > b[1] - 30 && y < b[1] + b[3] + 30) return true; return false; };
  for (let i = 0; i < path.p.length - 1; i++) { const [ax, ay] = path.p[i], [bx, by] = path.p[i + 1], L = dist(ax, ay, bx, by), nx = -(by - ay) / L, ny = (bx - ax) / L;
    for (let d = spacing / 2; d < L; d += spacing) for (const s of [-1, 1]) { const x = ax + (bx - ax) * d / L + nx * off * s, y = ay + (by - ay) * d / L + ny * off * s; if (!bad(x, y)) out.push([type, x, y]); } }
  M.props.push(...out);
}
avenue(MAPS.soulsociety, 'tree', MAPS.soulsociety.paths[1], 260); avenue(MAPS.soulsociety, 'tree', MAPS.soulsociety.paths[2], 260); avenue(MAPS.soulsociety, 'bush', MAPS.soulsociety.paths[5], 140);
avenue(MAPS.wandenreich, 'pine', MAPS.wandenreich.paths[0], 220);
for (const p of MAPS.karakura.paths.filter((q) => q.t === 'road')) avenue(MAPS.karakura, 'tree', p, 300);
avenue(MAPS.hueco, 'ctree', MAPS.hueco.paths[0], 320);
// fill the larger worlds: seeded scatter of world-appropriate dressing + extra outer camps,
// rejected wherever it would land on structures, water, safe hubs or paved districts
function enrichMap(M, spec, seed) {
  srand(seed); const [cx, cy, R] = M.ring; const out = [];
  const solid = [...(M.walls || []).map((w) => [w[0], w[1], w[2], w[3]]), ...(M.buildings || []).map((b) => [b[0], b[1], b[2], b[3]]), ...(M.zones || []).filter((z) => z.r && (z.t === 'floor' || z.t === 'ice')).map((z) => z.r)];
  const ok = (x, y) => { if (dist(x, y, cx, cy) > R - 80) return false; for (const r of solid) if (x > r[0] - 70 && x < r[0] + r[2] + 70 && y > r[1] - 70 && y < r[1] + r[3] + 70) return false;
    for (const s of M.safe || []) if (dist(x, y, s[0], s[1]) < s[2] + 80) return false; for (const c of M.camps || []) if (dist(x, y, c[0], c[1]) < c[2] * 0.8) return false;
    for (const z of M.zones || []) if (z.c && (z.t === 'water' || z.t === 'lava' || z.t === 'pit') && dist(x, y, z.c[0], z.c[1]) < z.c[2] + 40) return false;
    for (const p of M.paths || []) for (let i = 0; i < p.p.length - 1; i++) if (segDist(x, y, p.p[i][0], p.p[i][1], p.p[i + 1][0], p.p[i + 1][1]) < p.w / 2 + 50) return false;
    for (const l of M.landmarks || []) if (dist(x, y, l[1], l[2]) < 260) return false; return true; };
  for (const [type, n, extra] of spec.scatter) { let placed = 0, tries = 0; while (placed < n && tries++ < n * 30) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * R; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!ok(x, y)) continue;
    const leafy = LEAFY[type]; const grp = leafy ? 3 : 1, gx = leafy ? Math.round(x / 180) * 180 : x, gy = leafy ? Math.round(y / 180) * 180 : y, step = type === 'bush' ? 55 : 85; if (leafy && out.some((q) => q[1] === gx && q[2] === gy)) continue; for (let g = 0; g < grp; g++) out.push(extra ? [type, gx + g * step, gy, extra] : [type, gx + g * step, gy]); placed++; } } // neat rows of 3 on a 180-unit grid
  M.props.push(...out);
  for (const [ang, rf, kind, count, lvl] of spec.camps || []) M.camps.push([cx + Math.cos(ang) * R * rf, cy + Math.sin(ang) * R * rf, 260, kind, count, lvl]);
}
function addBuildings(M, areas, seed) {
  srand(seed); const k = M.k, [cx, cy, R] = M.ring; const rects = [...M.buildings.map((b) => b.slice(0, 4)), ...M.walls.map((w) => w.slice(0, 4))];
  const hit = (x, y, w, h) => { if (dist(x + w / 2, y + h / 2, cx, cy) > R - 160) return true;
    for (const r of rects) if (x < r[0] + r[2] + 36 && x + w + 36 > r[0] && y < r[1] + r[3] + 36 && y + h + 36 > r[1]) return true;
    for (const p of M.paths) for (let i = 0; i < p.p.length - 1; i++) if (segDist(x + w / 2, y + h / 2, p.p[i][0], p.p[i][1], p.p[i + 1][0], p.p[i + 1][1]) < p.w / 2 + Math.max(w, h) / 2 + 14) return true;
    for (const z of M.zones) if (z.c && ['water', 'cave', 'lava', 'tallgrass'].includes(z.t) && dist(x + w / 2, y + h / 2, z.c[0], z.c[1]) < z.c[2] + Math.max(w, h) / 2 + 20) return true;
    for (const z of M.zones) if (z.r && z.t === 'sand' && x < z.r[0] + z.r[2] && x + w > z.r[0] && y < z.r[1] + z.r[3] && y + h > z.r[1]) return true;
    for (const s of M.safe) if (dist(x + w / 2, y + h / 2, s[0], s[1]) < s[2] + 140) return true;
    for (const c of M.camps) if (dist(x + w / 2, y + h / 2, c[0], c[1]) < c[2] + 120) return true;
    for (const l of [...M.landmarks, ...M.npcs]) if (dist(x + w / 2, y + h / 2, l[1], l[2]) < 260) return true;
    for (const pr of M.props) if (['rock', 'lantern', 'crystal', 'tomb', 'dummy'].includes(pr[0]) && pr[1] > x - 40 && pr[1] < x + w + 40 && pr[2] > y - 40 && pr[2] < y + h + 40) return true;
    return false; };
  for (const [ax, ay, aw, ah, n, roofs, labels] of areas) { let placed = 0, tries = 0;
    while (placed < n && tries++ < n * 60) { const w = (90 + srnd() * 90) * k * 0.7, h = (70 + srnd() * 60) * k * 0.7; const x = (ax + srnd() * aw) * k, y = (ay + srnd() * ah) * k; if (hit(x, y, w, h)) continue;
      const lab = labels && srnd() < 0.35 ? pick(labels) : null; M.buildings.push([x, y, w, h, roofs[(srnd() * roofs.length) | 0], null, lab]); rects.push([x, y, w, h]); placed++; } }
}
// Seireitei compounds + Rukongai districts around the walls
addBuildings(MAPS.soulsociety, [
  [1240, 940, 1520, 1520, 16, ['#2f3b44', '#37474f', '#263238'], ['Kido Corps', 'Archives', 'Barracks', 'Dojo', 'Infirmary', 'Armory']],
  [300, 1850, 850, 700, 12, ['#6d4c41', '#795548', '#8d6e63'], ['Rukongai 12', 'Tea House', 'Inn']],
  [2850, 2000, 700, 600, 10, ['#6d4c41', '#5d4037', '#8d6e63'], ['Rukongai 7', 'Smithy']],
  [500, 250, 800, 330, 8, ['#4e342e', '#6d4c41'], ['North Rukongai', 'Shrine']],
  [2500, 250, 900, 330, 8, ['#4e342e', '#6d4c41'], ['Riverside', 'Mill']],
  [2150, 3150, 650, 400, 8, ['#795548', '#6d4c41'], ['Rukongai 80', 'Shrine']],
  [1150, 3150, 650, 350, 6, ['#795548', '#8d6e63'], null],
], 9090);
enrichMap(MAPS.soulsociety, { scatter: [['tree', 70], ['bush', 60], ['rock', 25, 32], ['crate', 10], ['barrel', 6], ['boulder', 8], ['lantern', 12]], camps: [[0.3, 0.72, 'hollow', 5, 3], [2.4, 0.75, 'hollow', 5, 4], [4.0, 0.72, 'rival', 4, 4], [5.5, 0.7, 'hollow', 5, 5]] }, 7001);
enrichMap(MAPS.hueco, { scatter: [['ctree', 14], ['rock', 18, 34], ['boulder', 6], ['crystal', 4]], camps: [[0.6, 0.75, 'adjuchas', 4, 4], [2.2, 0.72, 'fishbone', 6, 2], [3.6, 0.75, 'menos', 2, 5], [5.0, 0.72, 'hollow', 5, 3]] }, 7002);
enrichMap(MAPS.wandenreich, { scatter: [['pine', 70], ['rock', 30, 30], ['crystal', 12], ['crate', 10], ['barrel', 6], ['boulder', 8]], camps: [[0.5, 0.74, 'hollow', 5, 3], [2.0, 0.75, 'rival', 4, 4], [3.8, 0.72, 'hollow', 5, 4], [5.3, 0.74, 'adjuchas', 3, 5]] }, 7003);
enrichMap(MAPS.clanwar, { scatter: [['tree', 30], ['bush', 30], ['rock', 15, 28]] }, 7004);
enrichMap(MAPS.tutorial, { scatter: [['tree', 14], ['bush', 16], ['rock', 6, 26], ['crate', 4]] }, 7005);


// ---------------- OPEN WORLD SIZE ----------------
// Every open-world map: 1:30 walking from the middle to the far left/right edge, 3:00 from edge to edge (base walk speed).
// The authored town/core stays intact in the middle; wilderness bands with roads, regions and ever-tougher camps surround it.
const WORLD_WALK_SECONDS = 45; // far left → far right ≈ 1 minute 30 seconds of walking
function expandWorld(M, theme, seed) {
  const R = Math.round(CONFIG.player.speed * (CONFIG.physics.speedMul[M.base] || 1) * (theme.walk || WORLD_WALK_SECONDS)), pad = 400, C = R + pad, dx = C - M.ring[0], dy = C - M.ring[1], R0 = M.ring[2];
  const P = (p) => (p ? [p[0] + dx, p[1] + dy, ...p.slice(2)] : p);
  M.off = [dx, dy]; M.coreR = R0; M.w = M.h = 2 * C;
  M.zones = (M.zones || []).map((z) => ({ ...z, r: z.r && [z.r[0] + dx, z.r[1] + dy, z.r[2], z.r[3]], c: z.c && [z.c[0] + dx, z.c[1] + dy, z.c[2]] }));
  M.paths = (M.paths || []).map((p) => ({ ...p, p: p.p.map(P) })); M.rails = (M.rails || []).map((r) => r.map(P));
  for (const key of ['walls', 'obb', 'buildings', 'safe', 'storms', 'camps', 'emblems']) M[key] = (M[key] || []).map(P);
  for (const key of ['props', 'landmarks', 'npcs', 'labels']) M[key] = (M[key] || []).map((e) => [e[0], e[1] + dx, e[2] + dy, ...e.slice(3)]);
  for (const key of ['spawn', 'spawnB', 'flagA', 'flagB', 'hill', 'boss', 'townSpawn', 'urahara', 'james']) if (M[key]) M[key] = P(M[key]);
  if (M.points) M.points = M.points.map(P);
  M.ring = [C, C, R];
  // ---- wilderness ----
  srand(seed); const rnd = (a, b) => a + srnd() * (b - a); const road = theme.road || 'road';
  const roads = []; for (let i = 0; i < 8; i++) { const a0 = i * Math.PI / 4 + rnd(-0.12, 0.12), pts = []; for (let k = 0; k <= 7; k++) { const d = R0 - 120 + (R - 380 - (R0 - 120)) * k / 7, a = a0 + (k ? rnd(-0.07, 0.07) : 0); pts.push([C + Math.cos(a) * d, C + Math.sin(a) * d]); } roads.push({ t: road, w: i % 2 ? 70 : 110, p: pts }); }
  M.paths.push(...roads);
  // ring roads at two radii link all spokes; each spoke start is joined to the nearest town road
  for (const f of [0.42, 0.78]) { const rr = R * f, n = 48, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; pts.push([C + Math.cos(a) * rr, C + Math.sin(a) * rr]); } const ring = { t: theme.road || 'road', w: 80, p: pts }; roads.push(ring); M.paths.push(ring); }
  { const core = M.paths.filter((p) => !roads.includes(p) && ['road', 'bridge', 'floor'].includes(p.t)); for (const rd of roads.slice(0, 8)) { const s0 = rd.p[0]; let best = null, bd = 1e9; for (const p of core) for (const q of p.p) { const d = dist(q[0], q[1], s0[0], s0[1]); if (d < bd) { bd = d; best = q; } } if (best && bd > 30 && bd < R0 * 0.9) { const link = { t: theme.road || 'road', w: 70, p: [[best[0], best[1]], [s0[0], s0[1]]] }; roads.push(link); M.paths.push(link); } } }
  const nearRoad = (x, y, m) => roads.some((p) => p.p.some((q, i) => i < p.p.length - 1 && segDist(x, y, q[0], q[1], p.p[i + 1][0], p.p[i + 1][1]) < p.w / 2 + m));
  // ---- castle / palace with an interior on the north road ----
  let castle = null; if (theme.castle) { const K = theme.castle, q = roads[6].p[2], cw = K.w, ch = K.h, x0 = q[0] - cw / 2, y0 = q[1] - ch / 2; castle = [x0, y0, cw, ch];
    M.buildings.push([x0, y0, cw, ch, K.roof, K.banner, K.name]);
    const t = 14, gx1 = x0 + cw * 0.3, gx2 = x0 + cw * 0.7, gap = 110; for (const gx of [gx1, gx2]) { M.walls.push([gx - 7, y0 + t, 14, ch / 2 - gap / 2 - t, 'bwall'], [gx - 7, y0 + ch / 2 + gap / 2, 14, ch / 2 - gap / 2 - t, 'bwall']); }
    for (let i = 1; i <= 4; i++) for (const px of [x0 + cw * 0.4, x0 + cw * 0.6]) M.props.push(['pillar', px, y0 + ch * (0.12 + i * 0.16)]);
    M.props.push(['throne', q[0], y0 + 90]); for (const sx of [x0 + cw * 0.15, x0 + cw * 0.85]) for (const sy of [y0 + ch * 0.3, y0 + ch * 0.7]) M.props.push(['crate', sx, sy]);
    for (const [cx2, cy2] of [[x0, y0], [x0 + cw, y0], [x0, y0 + ch], [x0 + cw, y0 + ch]]) M.landmarks.push([K.tower, cx2 + (cx2 > q[0] ? 90 : -90), cy2 + (cy2 > q[1] ? 90 : -90)]);
    { const r6 = roads[6], tail = r6.p.slice(3); r6.p = [r6.p[0], r6.p[1], [q[0], y0 + ch + 60]]; const north = { t: r6.t, w: r6.w, p: [[q[0], y0 - 70], ...tail] }; roads.push(north); M.paths.push(north); } // the road ends at the castle door and resumes behind it
    M.labels = M.labels.filter((l) => l[0] !== K.name); M.labels.push([K.name, q[0], y0 - 140, 0, 'castle']); if (K.boss) M.boss = [q[0], y0 + 230]; }
  // ---- walled concentric city (reference: Seireitei district map / white ring walls) on the east road ----
  let city = null; if (theme.city) { const K = theme.city, rd = roads[0].p, cc = rd[4], R3 = K.r, R2 = R3 * 0.66, R1 = R3 * 0.34, gates = [Math.atan2(rd[3][1] - cc[1], rd[3][0] - cc[0]), Math.atan2(rd[5][1] - cc[1], rd[5][0] - cc[0])]; gates.push(gates[0] + Math.PI / 2, gates[0] - Math.PI / 2);
    city = { x: cc[0], y: cc[1], r: R3 + 120 }; const angD = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const ring = (r) => { const n = Math.ceil(TAU * r / 170), d = TAU / n; for (let i = 0; i < n; i++) { const a = i * d + d / 2; if (gates.some((g) => angD(a, g) < 95 / r)) continue; M.obb.push([cc[0] + Math.cos(a) * r, cc[1] + Math.sin(a) * r, 2 * r * Math.sin(d / 2) + 12, 40, a + Math.PI / 2, K.wall]); } };
    ring(R1); ring(R2); ring(R3);
    const N = K.sectors.length; const sectorA = (i) => gates[0] + Math.PI / N + i * TAU / N;
    for (let i = 0; i < N; i++) { const a = sectorA(i); if (gates.some((g) => angD(a, g) < 0.12)) continue; for (const [r0, r1] of [[R2 + 40, (R2 + R3) / 2 - 90], [(R2 + R3) / 2 + 90, R3 - 40]]) { const rm = (r0 + r1) / 2; M.obb.push([cc[0] + Math.cos(a) * rm, cc[1] + Math.sin(a) * rm, r1 - r0, 30, a, K.wall]); } }
    const lake = K.lake ? [cc[0] + Math.cos(gates[0] + 2.3) * (R2 + R3) / 2, cc[1] + Math.sin(gates[0] + 2.3) * (R2 + R3) / 2, (R3 - R2) * 0.38] : null; if (lake) { M.zones.push({ t: 'water', c: lake }); M.labels.push([K.lake, lake[0], lake[1], 1]); }
    M.zones.push({ t: 'floor', c: [cc[0], cc[1], R1 * 0.55] }); M.landmarks.push([K.center, cc[0], cc[1]]); M.city = { x: cc[0], y: cc[1], R1, R2, R3, sectors: K.sectors.map((nm, i) => [nm, sectorA(i) + Math.PI / N]) };
    for (let gx = cc[0] - R3; gx <= cc[0] + R3; gx += 250) for (let gy = cc[1] - R3; gy <= cc[1] + R3; gy += 230) { const x = gx + rnd(-25, 25), y = gy + rnd(-25, 25), d = dist(x, y, cc[0], cc[1]), a = Math.atan2(y - cc[1], x - cc[0]);
      if (d > R3 - 150 || d < R1 * 0.62 || [R1, R2, R3].some((r) => Math.abs(d - r) < 170) || srnd() < 0.3) continue; if (gates.some((g) => angD(a, g) * d < 170)) continue;
      if (d > R2 && Array.from({ length: N }, (_, i) => sectorA(i)).some((sa) => angD(a, sa) * d < 140)) continue; if (lake && dist(x, y, lake[0], lake[1]) < lake[2] + 140) continue; if (nearRoad(x, y, 110)) continue;
      const w = rnd(120, 170), h = rnd(95, 125); M.buildings.push([x - w / 2, y - h / 2, w, h, pick2(K.roofs), null, null]); }
    K.sectors.forEach((nm, i) => { const a = sectorA(i) + Math.PI / N, r = d2(i); M.labels.push([nm, cc[0] + Math.cos(a) * r, cc[1] + Math.sin(a) * r, 1]); }); function d2(i) { return i % 2 ? (R2 + R3) / 2 : (R1 + R2) / 2; }
    M.labels.push([K.name, cc[0], cc[1] - R3 - 160, 0, 'castle']); M.labels.push([K.core, cc[0], cc[1] + R1 * 0.55 + 60, 1]); }
  const inCity = (x, y, m) => city && dist(x, y, city.x, city.y) < city.r + m;
  // ---- dense town (reference: aerial Karakura) — street grid, river through the middle, parks, blocks packed with houses ----
  const OC = 160, occ = new Set(); const occAt = (x, y, m = 0) => { for (let gx = Math.floor((x - m) / OC); gx <= Math.floor((x + m) / OC); gx++) for (let gy = Math.floor((y - m) / OC); gy <= Math.floor((y + m) / OC); gy++) if (occ.has(gx + ',' + gy)) return true; return false; };
  const mark = (x0, y0, w, h) => { for (let gx = Math.floor(x0 / OC); gx <= Math.floor((x0 + w) / OC); gx++) for (let gy = Math.floor(y0 / OC); gy <= Math.floor((y0 + h) / OC); gy++) occ.add(gx + ',' + gy); };
  if (theme.town) { const T = theme.town, S = T.street, Rc = R - 420, inner = R0 + 260;
    for (const p of M.paths) if (p.t === 'water' && Math.abs(p.p[0][1] - p.p[p.p.length - 1][1]) < 5) { const y = p.p[0][1]; p.p = [[C - R - 50, y], [C + R + 50, y]]; T.riverY = y; T.riverW = p.w; }
    const parks = T.parks.map(([an, f, r, nm]) => [C + Math.cos(an) * R * f, C + Math.sin(an) * R * f, r, nm]); for (const [x, y, r, nm] of parks) { M.zones.push({ t: 'grass', c: [x, y, r] }, { t: 'tallgrass', c: [x + r * 0.25, y - r * 0.2, r * 0.35] }); M.labels.push([nm, x, y, 1]); for (let i = 0; i < 26; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * r * 0.85; M.props.push([i % 4 ? 'tree' : 'bush', x + Math.cos(a) * d, y + Math.sin(a) * d]); } }
    const line = (x0, y0, x1, y1) => { const segs = [], n = Math.ceil(dist(x0, y0, x1, y1) / 300); let run = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (dist(x, y, C, C) < inner || dist(x, y, C, C) > Rc) { if (run.length > 1) segs.push(run); run = []; } else run.push([x, y]); } if (run.length > 1) segs.push(run); return segs; };
    for (let k = -Math.floor(Rc / S); k <= Math.floor(Rc / S); k++) { const o = k * S; for (const sg of line(C + o, C - Rc, C + o, C + Rc)) M.paths.push({ t: 'road', w: T.sw, p: sg, grid: true }); for (const sg of line(C - Rc, C + o, C + Rc, C + o)) M.paths.push({ t: 'road', w: T.sw, p: sg, grid: true }); }
    let n = 0; for (let bx = -Math.floor(Rc / S); bx < Math.floor(Rc / S); bx++) for (let by = -Math.floor(Rc / S); by < Math.floor(Rc / S); by++) {
      const x0 = C + bx * S + T.sw / 2 + 34, y0 = C + by * S + T.sw / 2 + 34, bw = S - T.sw - 68, cx = x0 + bw / 2, cy = y0 + bw / 2;
      if ([[x0, y0], [x0 + bw, y0], [x0, y0 + bw], [x0 + bw, y0 + bw]].some(([x, y]) => dist(x, y, C, C) > Rc - 60 || dist(x, y, C, C) < inner + 40)) continue;
      if (T.riverY && Math.abs(cy - T.riverY) < bw / 2 + T.riverW / 2 + 40) continue; if (parks.some(([px, py, pr]) => dist(cx, cy, px, py) < pr + bw * 0.6)) continue;
      const lots = []; const roll = srnd();
      if (roll < 0.12) lots.push([x0 + 30, y0 + 30, bw - 60, bw - 60, pick2(T.tall), 'tall']);
      else { const cols = 2 + (srnd() < 0.5 ? 1 : 0), rows = 2 + (srnd() < 0.45 ? 1 : 0), cw = bw / cols, ch = bw / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (srnd() < 0.07) continue; const w = cw - rnd(28, 52), h = ch - rnd(28, 56); lots.push([x0 + i * cw + (cw - w) / 2, y0 + j * ch + (ch - h) / 2, w, h, pick2(T.roofs)]); } }
      for (const L of lots) { if ([[L[0], L[1]], [L[0] + L[2], L[1]], [L[0], L[1] + L[3]], [L[0] + L[2], L[1] + L[3]], [L[0] + L[2] / 2, L[1] + L[3] / 2]].some(([x, y]) => nearRoad(x, y, 30))) continue; M.buildings.push([L[0], L[1], L[2], L[3], L[4], null, null, 'grid']); mark(L[0] - 30, L[1] - 30, L[2] + 60, L[3] + 60); n++; } }
    T.count = n; }
  function pick2(a) { return a[Math.floor(srnd() * a.length)]; }
  const inCastle = (x, y, m) => castle && x > castle[0] - m - 200 && x < castle[0] + castle[2] + m + 200 && y > castle[1] - m - 200 && y < castle[1] + castle[3] + m + 200;
  const inRing = (x, y, a, b) => { const d = dist(x, y, C, C); return d > a && d < b; };
  const at = (a, b) => { const an = srnd() * TAU, d = Math.sqrt(rnd((a / R) ** 2, (b / R) ** 2)) * R; return [C + Math.cos(an) * d, C + Math.sin(an) * d]; };
  // camps: four bands, tougher the farther you travel from the core
  const newCamps = []; [[0.3, 7, 2], [0.5, 8, 4], [0.7, 9, 6], [0.88, 10, 8]].forEach(([f, n, lv], bi) => { for (let i = 0; i < n; i++) { const an = (i + rnd(0.2, 0.8)) / n * TAU + bi, d = R * f + rnd(-600, 600), x = C + Math.cos(an) * d, y = C + Math.sin(an) * d; if (nearRoad(x, y, 300) || inCastle(x, y, 300) || inCity(x, y, 300) || occAt(x, y, 260)) continue; newCamps.push([x, y, 260, pick2(theme.camps), 4 + (bi > 1 ? 1 : 0), lv + Math.round(rnd(0, 1.5))]); } });
  M.camps.push(...newCamps);
  const clear = (x, y, m) => !nearRoad(x, y, m) && !inCastle(x, y, m) && !inCity(x, y, m) && !occAt(x, y, Math.min(m, 200)) && !newCamps.some((c) => dist(x, y, c[0], c[1]) < c[2] + m) && inRing(x, y, R0 + 150, R - 120);
  // terrain patches (lakes, groves, dunes…) using the map's own terrain types
  for (let i = 0; i < (theme.zoneN ?? 46); i++) { const [x, y] = at(R0 + 900, R - 900), r = rnd(260, 900); if (nearRoad(x, y, r + 40) || inCastle(x, y, r) || inCity(x, y, r) || occAt(x, y, r)) continue; M.zones.push({ t: pick2(theme.zones), c: [x, y, r] }); }
  const blocked = (x, y) => M.zones.some((z) => z.c && ['water', 'lava', 'pit', 'void'].includes(z.t) && dist(x, y, z.c[0], z.c[1]) < z.c[2] + 40);
  // scatter: leafy kinds in small groves
  for (const [type, n, extra] of theme.scatter) { let placed = 0, tries = 0; while (placed < n && tries++ < n * 6) { const [x, y] = at(R0 + 150, R - 150); if (!clear(x, y, 90) || blocked(x, y)) continue; placed++;
    const grove = ['tree', 'pine', 'ctree', 'sakura'].includes(type) ? 3 : 1; for (let g = 0; g < grove; g++) { const gx = x + (g ? rnd(-140, 140) : 0), gy = y + (g ? rnd(-140, 140) : 0); M.props.push(extra ? [type, gx, gy, extra] : [type, gx, gy]); } } }
  // ---- settlements: hamlets / ruins / outposts beside the roads ----
  const placed = []; for (let i = 0; i < (theme.settleN ?? 22); i++) { const rd = roads[i % 8], k = Math.min(1 + (i % 6), rd.p.length - 1), q = rd.p[k], nx = rd.p[k + 1] ? rd.p[k + 1][0] - q[0] : 1, ny = rd.p[k + 1] ? rd.p[k + 1][1] - q[1] : 0, L = Math.hypot(nx, ny) || 1, side = i % 2 ? 1 : -1;
    const hx = q[0] + (-ny / L) * side * rnd(380, 520), hy = q[1] + (nx / L) * side * rnd(380, 520); if (!clear(hx, hy, 260) || blocked(hx, hy) || placed.some((p) => dist(p[0], p[1], hx, hy) < 900)) continue; placed.push([hx, hy]);
    if (theme.deco === 'village') { const n = 2 + Math.floor(srnd() * 3); for (let j = 0; j < n; j++) { const a = j / n * TAU + rnd(0, 0.5), bx = hx + Math.cos(a) * 190, by = hy + Math.sin(a) * 160; M.buildings.push([bx - 65, by - 50, 130, 100, pick2(theme.roofs), null, null]); } M.props.push(['lantern', hx, hy], ['crate', hx + 40, hy + 20], ['barrel', hx - 40, hy - 10]); M.labels.push([pick2(theme.villages), hx, hy - 260, 1]); }
    else if (theme.deco === 'ruins') { for (let j = 0; j < 7; j++) { if (srnd() < 0.3) continue; const a = j / 7 * TAU; M.props.push(['pillar', hx + Math.cos(a) * 170, hy + Math.sin(a) * 170]); } M.props.push(['crystal', hx, hy], ['boulder', hx + 60, hy + 40]); if (srnd() < 0.5) M.landmarks.push(['statue', hx, hy + 260, 'small']); }
    else { M.buildings.push([hx - 70, hy - 50, 140, 100, pick2(theme.roofs), null, null]); for (let j = 0; j < 4; j++) { const a = j / 4 * TAU + 0.6; M.props.push(['crystal', hx + Math.cos(a) * 200, hy + Math.sin(a) * 160]); } M.props.push(['crate', hx + 100, hy + 80], ['crate', hx - 100, hy + 80], ['lantern', hx, hy + 110]); }
  }
  { const rects = M.buildings.slice(-60).map((b) => [b[0] - 40, b[1] - 40, b[2] + 80, b[3] + 80]); const keep = new Set(['crate', 'barrel', 'lantern', 'pillar', 'throne', 'crystal', 'boulder']); M.props = M.props.filter((p) => keep.has(p[0]) || !rects.some((r) => p[1] > r[0] && p[1] < r[0] + r[2] && p[2] > r[1] && p[2] < r[1] + r[3])); }
  // lantern posts along the roads
  for (const p of roads) for (let k = 1; k < p.p.length - 1; k++) { const q = p.p[k], q2 = p.p[k + 1], L = dist(q[0], q[1], q2[0], q2[1]) || 1; for (let s2 = 0; s2 < 1; s2 += theme.postStep || 0.34) { const x = q[0] + (q2[0] - q[0]) * s2 + (-(q2[1] - q[1]) / L) * (p.w / 2 + 40), y = q[1] + (q2[1] - q[1]) * s2 + ((q2[0] - q[0]) / L) * (p.w / 2 + 40); if (!inCastle(x, y, 0) && !inCity(x, y, 0)) M.props.push([theme.post || 'lantern', x, y]); } }
  // ---- points of interest filling the open country (shrines, graveyards, groves, skull fields, crystal gardens…) ----
  const POI = theme.poi || ['shrine', 'grove', 'camp', 'rocks']; M.pois = []; const nP = theme.poiN ?? 44;
  for (let i = 0; i < nP; i++) { const an = i * 2.399963 + rnd(-0.2, 0.2), d = R0 + 700 + (R - 900 - R0 - 700) * ((i * 0.618) % 1), x = C + Math.cos(an) * d, y = C + Math.sin(an) * d; if (!clear(x, y, 260) || blocked(x, y) || placed.some((p) => dist(p[0], p[1], x, y) < 700) || M.pois.some((p) => dist(p[0], p[1], x, y) < 900)) continue;
    const k = POI[i % POI.length]; M.pois.push([x, y, k]);
    if (k === 'shrine') { M.landmarks.push(['statue', x, y, 'small']); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + 0.785; M.props.push(['lantern', x + Math.cos(a) * 90, y + Math.sin(a) * 90]); } for (let j = 0; j < 5; j++) M.props.push(['bush', x + rnd(-200, 200), y + rnd(120, 220)]); }
    else if (k === 'grove') { for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; M.props.push([theme.grove || 'sakura', x + Math.cos(a) * 190, y + Math.sin(a) * 190]); } M.props.push(['rock', x, y, 30]); }
    else if (k === 'graveyard') { for (let gx = -2; gx <= 2; gx++) for (let gy = -1; gy <= 1; gy++) if (srnd() < 0.8) M.props.push(['tomb', x + gx * 60, y + gy * 70]); M.props.push(['lantern', x - 170, y], ['lantern', x + 170, y]); }
    else if (k === 'camp') { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; M.props.push([j % 2 ? 'crate' : 'barrel', x + Math.cos(a) * 110, y + Math.sin(a) * 110]); } M.props.push(['boulder', x + 40, y - 30], ['lantern', x, y]); }
    else if (k === 'rocks') { for (let j = 0; j < 6; j++) M.props.push(['rock', x + rnd(-220, 220), y + rnd(-180, 180), rnd(24, 44)]); }
    else if (k === 'skulls') { M.props.push(['skull', x, y, 'small']); for (let j = 0; j < 5; j++) M.props.push(['rock', x + rnd(-260, 260), y + rnd(-220, 220), rnd(20, 36)]); }
    else if (k === 'crystals') { for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; M.props.push(['crystal', x + Math.cos(a) * rnd(80, 200), y + Math.sin(a) * rnd(80, 200)]); } }
    else if (k === 'deadwood') { for (let j = 0; j < 8; j++) M.props.push([theme.grove || 'ctree', x + rnd(-260, 260), y + rnd(-220, 220)]); }
    else if (k === 'pillars') { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU; if (srnd() < 0.75) M.props.push(['pillar', x + Math.cos(a) * 160, y + Math.sin(a) * 160]); } M.props.push(['crystal', x, y]); }
    else if (k === 'depot') { for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) M.props.push([(gx + gy) % 2 ? 'barrel' : 'crate', x + gx * 55, y + gy * 55]); M.props.push(['lantern', x, y + 130]); }
  }
  // waypoint statues along the roads + region names
  for (const p of roads) for (const k of [2, 4, 6]) { const q = p.p[k]; if (!q) continue; M.landmarks.push(['statue', q[0] + 140, q[1] + 140, 'small']); }
  theme.regions.forEach((nm, i) => { const an = i * TAU / theme.regions.length + 0.35, d = R * (i % 2 ? 0.78 : 0.5); M.labels.push([nm, C + Math.cos(an) * d, C + Math.sin(an) * d, 0, 'region']); });
  M.labels.push([{ soulsociety: 'Rukongai Border', karakura: 'Karakura City Limits', hueco: 'Edge of Hueco Mundo', wandenreich: 'Edge of the Shadow Realm' }[M.id] || 'World Edge', C, C + R - 260, 0]);
}
expandWorld(MAPS.soulsociety, { poi: ['shrine', 'grove', 'graveyard', 'camp', 'rocks'], grove: 'sakura', city: { name: 'Seireitei', core: '1st Division · Sokyoku Hill', wall: 'white', r: 3300, center: 'sokyoku', lake: 'Academy Grounds', roofs: ['#5f5f66', '#4e4e55', '#6d6d74', '#7a6a5a'], sectors: ['2nd Division', '3rd Division', '4th Division', '5th Division', '6th Division', '7th Division', '8th Division', '9th Division', '10th Division', '11th Division', '12th Division', '13th Division'] }, deco: 'village', roofs: ['#8d6e63', '#795548', '#5d4037', '#a1887f'], villages: ['Rukon Hamlet', 'Junrinan Farm', 'Inuzuri Shacks', 'Kusajishi Huts', 'Hokutan Village', 'Zaraki Camp'], camps: ['hollow', 'hollow', 'rival', 'adjuchas'], zones: ['tallgrass', 'water', 'mud', 'sand', 'tallgrass'], scatter: [['tree', 520], ['sakura', 160], ['bush', 520], ['rock', 300, 32], ['lantern', 60], ['crate', 90], ['barrel', 50], ['boulder', 70]],
  regions: ['Rukongai West', 'Junrinan Fields', 'Hokutan Woods', 'Inuzuri Wastes', 'Seireitei Outskirts', 'Kusajishi Wilds', 'Zaraki Badlands', 'Sokyoku Ridge'] }, 9101);
expandWorld(MAPS.hueco, { barren: true, zoneN: 10, settleN: 6, poiN: 18, postStep: 1, poi: ['skulls', 'skulls', 'deadwood', 'rocks', 'pillars'], grove: 'ctree', deco: 'ruins', castle: { name: 'Las Noches', w: 1300, h: 1000, roof: '#f5f5f5', banner: '#212121', tower: 'spire' }, post: 'crystal', camps: ['fishbone', 'hollow', 'adjuchas', 'menos', 'hollow'], zones: ['darksand', 'darksand', 'mud'], scatter: [['ctree', 70], ['rock', 110, 34], ['boulder', 30], ['crystal', 12]],
  regions: ['Menos Forest Rim', 'Bone Dunes', 'Quartz Sea', 'White Desert', 'Garganta Scar', 'Endless Night', 'Ruins of Old Kings', 'Hunting Grounds'] }, 9102);
expandWorld(MAPS.wandenreich, { poi: ['crystals', 'grove', 'pillars', 'depot', 'rocks'], grove: 'pine', city: { name: 'Wahrwelt Citadel', core: 'Imperial Plaza', wall: 'palace', r: 3100, center: 'statue', roofs: ['#eceff1', '#cfd8dc', '#b0bec5', '#90a4ae'], sectors: ['Jagdarmee Quarter', 'Sternritter Halls', 'Armory', 'Barracks', 'Reishi Works', 'Archive', 'Chapel', 'Training Yards'] }, deco: 'outpost', roofs: ['#eceff1', '#cfd8dc', '#b0bec5'], castle: { name: 'Silbern Castle', w: 1200, h: 950, roof: '#cfd8dc', banner: '#0d47a1', tower: 'tower', boss: true }, camps: ['hollow', 'rival', 'adjuchas', 'hollow'], zones: ['ice', 'ice', 'water', 'mud'], scatter: [['pine', 620], ['rock', 320, 30], ['crystal', 140], ['crate', 90], ['barrel', 50], ['boulder', 80]],
  regions: ['Frozen Marches', 'Silbern Approach', 'Schatten Woods', 'Glacier Teeth', 'Eis Fields', 'Reishi Steppe', 'Jagdarmee Camps', 'White Hunt'] }, 9103);
expandWorld(MAPS.karakura, { walk: 45, settleN: 0, poiN: 14, zoneN: 6, town: { street: 720, sw: 70, roofs: ['#9e9e9e', '#bdbdbd', '#cfd8dc', '#8d8d8d', '#a1887f', '#d7ccc8', '#b0bec5', '#c0392b', '#2e86c1', '#795548', '#eeeeee', '#78909c'], tall: ['#607d8b', '#546e7a', '#90a4ae', '#455a64'], parks: [[0.9, 0.55, 900, 'Karakura Park'], [3.4, 0.62, 750, 'Mitsumiya Park'], [5.2, 0.4, 600, 'Naruki Riverside Park']] }, poi: ['shrine', 'grove', 'graveyard', 'camp', 'rocks'], grove: 'tree', deco: 'village', roofs: ['#c0392b', '#2e86c1', '#8e5b3d', '#27ae60', '#7d3c98'], villages: ['Naruki Suburb', 'Mitsumiya Farms', 'Onose Village', 'Kitakawase Homes', 'Highway Rest Stop', 'Seaside Cabins'], camps: ['hollow', 'hollow', 'rival'], zones: ['tallgrass', 'water', 'mud'], scatter: [['tree', 140], ['bush', 160], ['rock', 40, 28], ['crate', 40], ['barrel', 20]],
  regions: ['Naruki Outskirts', 'Mitsumiya Hills', 'Onose Riverlands', 'Kitakawase Fields', 'Old Highway', 'Mount Karakura', 'Abandoned Factory', 'Seaside Cliffs'] }, 9104);

// a little more dressing on the small maps
MAPS.arena.props.push(...ringOf('lantern', 700, 700, 560, 12, 0, 0).map((p) => ['lantern', p[1], p[2]]));
MAPS.basement.props.push(['rock', 400, 400, 40], ['rock', 1800, 420, 36], ['rock', 380, 1400, 34], ['rock', 1820, 1380, 42], ['crystal', 1100, 300], ['crystal', 300, 900], ['crystal', 1900, 900], ['crate', 700, 1500]);
MAPS.wandenreich.bossKind = 'james';

// keep every road on the world maps free of obstacles (props, small houses, stray walls) — the core towns included
function clearRoads(M) {
  const roads = (M.paths || []).filter((p) => ['road', 'bridge', 'floor'].includes(p.t));
  const onRoad = (x, y, m) => roads.some((p) => p.p.some((q, i) => i < p.p.length - 1 && segDist(x, y, q[0], q[1], p.p[i + 1][0], p.p[i + 1][1]) < p.w / 2 + m));
  const PR = { tree: 34, pine: 34, ctree: 34, sakura: 34, rock: 40, boulder: 30, crate: 22, barrel: 20, pillar: 30, crystal: 22, tomb: 20, bush: 0, lantern: 10, throne: 50, machine: 40, skull: 60, dummy: 20 };
  M.props = (M.props || []).filter((p) => (PR[p[0]] === 0) || !onRoad(p[1], p[2], (p[0] === 'rock' && p[3] ? p[3] : PR[p[0]] || 24) + 6));
  M.buildings = (M.buildings || []).filter((b) => { if (b[6] || b[7] === 'grid') return true; for (let fx = 0; fx <= 1; fx += 0.25) for (let fy = 0; fy <= 1; fy += 0.25) if (onRoad(b[0] + b[2] * fx, b[1] + b[3] * fy, 6)) return false; return true; });
  M.obb = (M.obb || []).filter((o) => { const c = Math.cos(o[4]), s = Math.sin(o[4]); for (let k = -0.5; k <= 0.5; k += 0.125) if (onRoad(o[0] + c * o[2] * k, o[1] + s * o[2] * k, 18)) return false; return true; });
  M.landmarks = (M.landmarks || []).filter((l) => l[0] !== 'statue' || !onRoad(l[1], l[2], 40));
  M.walls = (M.walls || []).filter((w) => !['white', 'palace', 'stone', 'fence', 'steel', 'bone'].includes(w[4]) || ![[0.5, 0.5], [0, 0.5], [1, 0.5], [0.5, 0], [0.5, 1]].some(([fx, fy]) => onRoad(w[0] + w[2] * fx, w[1] + w[3] * fy, 4)));
}
// roads stop at buildings / monuments instead of running through them (no obstacle ever sits on a road)
function trimRoads(M) {
  const boxes = [], circ = []; const add = (x, y, hw, hh, ang) => boxes.push([x, y, hw + 12, hh + 12, ang || 0]);
  for (const b of M.buildings || []) add(b[0] + b[2] / 2, b[1] + b[3] / 2, b[2] / 2, b[3] / 2);
  for (const w of M.walls || []) if (w[4] !== 'river') add(w[0] + w[2] / 2, w[1] + w[3] / 2, w[2] / 2, w[3] / 2);
  for (const o of M.obb || []) add(o[0], o[1], o[2] / 2, o[3] / 2, o[4]);
  for (const l of M.landmarks || []) { const [t, x, y, v] = l; if (t === 'tower') add(x, y, 75, 75); else if (t === 'sokyoku') add(x, y, 40, 40); else if (t === 'banner') add(x, y, 14, 14); else if (t === 'biggate') { add(x, y + 125, 24, 24); add(x, y - 125, 24, 24); } else if (t === 'statue') circ.push([x, y, (v === 'small' ? 24 : 40) + 12]); else if (t === 'spire') circ.push([x, y, 72]); }
  const BK = 600, bins = new Map(); boxes.forEach((b, i) => { const r = Math.max(b[2], b[3]); for (let gx = Math.floor((b[0] - r) / BK); gx <= Math.floor((b[0] + r) / BK); gx++) for (let gy = Math.floor((b[1] - r) / BK); gy <= Math.floor((b[1] + r) / BK); gy++) { const k = gx + ',' + gy; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(b); } });
  const hit = (x, y) => (bins.get(Math.floor(x / BK) + ',' + Math.floor(y / BK)) || []).some(([cx, cy, hw, hh, a]) => { const dx = x - cx, dy = y - cy, c = Math.cos(-a), s = Math.sin(-a), lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.abs(lx) < hw && Math.abs(ly) < hh; }) || circ.some(([cx, cy, r]) => dist(x, y, cx, cy) < r);
  const out = []; for (const p of M.paths || []) { if (!['road', 'bridge', 'floor'].includes(p.t)) { out.push(p); continue; } let run = [];
    const flush = () => { if (run.length >= 2) out.push({ ...p, p: run }); run = []; };
    for (let i = 0; i < p.p.length - 1; i++) { const A = p.p[i], B = p.p[i + 1], L = dist(A[0], A[1], B[0], B[1]), n = Math.max(1, Math.ceil(L / 40));
      for (let k = i ? 1 : 0; k <= n; k++) { const x = A[0] + (B[0] - A[0]) * k / n, y = A[1] + (B[1] - A[1]) * k / n; if (hit(x, y)) flush(); else if (!run.length || k === n || k === 0) run.push([x, y]); else if (hit(x + (B[0] - A[0]) / n, y + (B[1] - A[1]) / n)) run.push([x, y]); } }
    flush(); }
  M.paths = out;
  // stitch every cut piece back into one network with short, obstacle-free connectors
  const rd = M.paths.filter((p) => ['road', 'bridge', 'floor'].includes(p.t)), N = rd.length, par = [...Array(N).keys()], fd = (i) => (par[i] === i ? i : (par[i] = fd(par[i])));
  const touch = (a, b) => { for (let i = 0; i < a.p.length - 1; i++) for (const q of b.p) if (segDist(q[0], q[1], a.p[i][0], a.p[i][1], a.p[i + 1][0], a.p[i + 1][1]) < (a.w + b.w) / 2 + 40) return true; return false; };
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (fd(i) !== fd(j) && (touch(rd[i], rd[j]) || touch(rd[j], rd[i]))) par[fd(i)] = fd(j);
  const clearLine = (a, b) => { const L = dist(a[0], a[1], b[0], b[1]), n = Math.ceil(L / 25); for (let k = 1; k < n; k++) if (hit(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; };
  for (let pass = 0; pass < 3; pass++) { const groups = {}; for (let i = 0; i < N; i++) (groups[fd(i)] = groups[fd(i)] || []).push(i); const G2 = Object.values(groups).sort((a, b) => b.length - a.length); if (G2.length < 2) break; const main = G2[0];
    for (const g of G2.slice(1)) { let best = null, bd = 1e9; for (const i of g) for (const a of rd[i].p) for (const j of main) for (const b of rd[j].p) { const d = dist(a[0], a[1], b[0], b[1]); if (d >= bd || d > 4500) continue; if (clearLine(a, b)) { bd = d; best = [a, b, i, j, null]; } else for (const m of [[a[0], b[1]], [b[0], a[1]]]) if (!hit(m[0], m[1]) && clearLine(a, m) && clearLine(m, b)) { bd = d; best = [a, b, i, j, m]; break; } }
      if (best) { M.paths.push({ t: rd[best[2]].t === 'floor' ? 'floor' : 'road', w: 60, p: best[4] ? [best[0], best[4], best[1]] : [best[0], best[1]], link: true }); par[fd(best[2])] = fd(best[3]); main.push(...g); } } }
  { const groups = {}; for (let i = 0; i < N; i++) (groups[fd(i)] = groups[fd(i)] || []).push(i); const G3 = Object.values(groups).sort((a, b) => b.length - a.length); const drop = new Set(); for (const g of G3.slice(1)) { let L = 0; for (const i of g) for (let k = 0; k < rd[i].p.length - 1; k++) L += dist(rd[i].p[k][0], rd[i].p[k][1], rd[i].p[k + 1][0], rd[i].p[k + 1][1]); if (L < 900) for (const i of g) drop.add(rd[i]); } if (drop.size) M.paths = M.paths.filter((p) => !drop.has(p)); } // tiny unreachable stubs are removed
}
['soulsociety', 'hueco', 'wandenreich', 'karakura'].forEach((id) => { clearRoads(MAPS[id]); trimRoads(MAPS[id]); });

// the Menos Forest lies beneath Hueco Mundo's sands — the way in is a crack in the floor near the forest rim
{ const H = MAPS.hueco, L = H.labels.find((l) => l[0] === 'Menos Forest Rim'); if (L) { H.menosCrack = [L[1], L[2] + 380]; H.labels.push(['Crack in the Sand ↓', L[1], L[2] + 470, 1]); } }
MAPS.menosforest = { id: 'menosforest', name: 'Menos Forest', w: 5200, h: 5200, ring: [2600, 2600, 2450], base: 'darksand', colors: { darksand: '#20212b', floor: '#2f3140' }, out: '#07070c', ambient: 'none', night: 0.55, moon: false,
  zones: [{ t: 'floor', c: [2600, 4300, 260] }], paths: [], walls: [], buildings: [], landmarks: [], safe: [[2600, 4300, 220]], spawn: [2600, 4300], labels: [['Menos Forest', 2600, 700, 0], ['Way Up', 2600, 4560, 1]],
  npcs: [['exit', 2600, 4430, 'Climb Out']], camps: [[1500, 1600, 320, 'menos', 3, 6], [3700, 1600, 320, 'menos', 3, 6], [2600, 2400, 360, 'menos', 4, 7], [1200, 3100, 300, 'menos', 3, 6], [4000, 3100, 300, 'menos', 3, 6], [2600, 900, 280, 'adjuchas', 3, 8], [1800, 3800, 260, 'hollow', 4, 4], [3400, 3800, 260, 'hollow', 4, 4]],
  props: [] };
{ const MF = MAPS.menosforest; srand(4242); for (let i = 0; i < 260; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * 2350, x = 2600 + Math.cos(a) * d, y = 2600 + Math.sin(a) * d; if (dist(x, y, 2600, 4300) < 420) continue; MF.props.push([srnd() < 0.8 ? 'ctree' : 'crystal', x, y]); } for (let i = 0; i < 40; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * 2300; MF.props.push(['rock', 2600 + Math.cos(a) * d, 2600 + Math.sin(a) * d, 26 + srnd() * 20]); } }

// ---- v5.3 redesign: camps and themed landmarks spread across the WHOLE world, not packed into the centre ----
function spreadWorld(M, th, seed) {
  srand(seed); const [C, , R] = M.ring, core = M.coreR || 3000, rnd = (a, b) => a + srnd() * (b - a);
  const pathPts = []; for (const p of M.paths || []) for (let k = 0; k < p.p.length - 1; k++) { const a = p.p[k], b = p.p[k + 1], L = dist(a[0], a[1], b[0], b[1]); for (let s2 = 0; s2 <= L; s2 += 160) pathPts.push([a[0] + (b[0] - a[0]) * s2 / L, a[1] + (b[1] - a[1]) * s2 / L, p.w / 2]); }
  const used = []; const free = (x, y, r) => { const d0 = dist(x, y, C, C); if (d0 < core + 500 || d0 > R - r - 250) return false; for (const q of pathPts) if (Math.abs(q[0] - x) < r + 260 && dist(q[0], q[1], x, y) < r + q[2] + 120) return false;
    for (const b of M.buildings || []) if (x + r + 150 > b[0] && x - r - 150 < b[0] + b[2] && y + r + 150 > b[1] && y - r - 150 < b[1] + b[3]) return false; for (const u of used) if (dist(u[0], u[1], x, y) < u[2] + r + 200) return false; for (const l of M.landmarks || []) if (dist(l[1], l[2], x, y) < r + 200) return false; return true; };
  const spot = (r, tries = 80, rmin = 0.25, rmax = 0.97) => { for (let i = 0; i < tries; i++) { const a = srnd() * TAU, d = R * Math.sqrt(rmin * rmin + srnd() * (rmax * rmax - rmin * rmin)), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; if (free(x, y, r)) { used.push([x, y, r]); return [x, y]; } } return null; };
  // 1) relocate every camp that sits inside the central town circle out into the wilds
  M.camps = (M.camps || []).map((c) => { if (dist(c[0], c[1], C, C) > core + 200) { used.push([c[0], c[1], c[2]]); return c; } const p = spot(c[2]); return p ? [p[0], p[1], ...c.slice(2)] : c; });
  // 2) boss lairs
  const lair = (ang, frac, r) => { for (let i = 0; i < 40; i++) { const a = ang + rnd(-0.25, 0.25), d = R * (frac + rnd(-0.06, 0.06)), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; if (free(x, y, r)) { used.push([x, y, r]); return [x, y]; } } const p = spot(r); return p || [C + Math.cos(ang) * R * frac, C + Math.sin(ang) * R * frac]; };
  if (th.bawaSand) { const [x, y] = lair(Math.PI / 8, 0.6, 520); M.boss = [x, y]; M.zones.push({ t: 'sand', c: [x, y, 480] }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; M.props.push(['boulder', x + Math.cos(a) * 520, y + Math.sin(a) * 520]); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; M.props.push(['rock', x + Math.cos(a) * 600, y + Math.sin(a) * 600, 40]); } M.labels.push(["Bawa's Sand Pit", x, y - 600, 1]); }
  if (th.dragon) { const [x, y] = lair(Math.PI * 1.1, 0.66, 560); M.boss2 = [x, y]; M.zones.push({ t: 'ice', c: [x, y, 500] }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; M.props.push(['rock', x + Math.cos(a) * 560, y + Math.sin(a) * 560, 30 + (i % 3) * 10]); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; M.props.push(['crystal', x + Math.cos(a) * 340, y + Math.sin(a) * 340]); } M.props.push(['crystal', x + 120, y], ['crystal', x - 120, y]); M.labels.push([th.lairName || 'Ice Dragon Glacier', x, y - 640, 1]); }
  // 3) themed set-pieces scattered over the whole map
  const kinds = th.pieces; let made = 0;
  for (let n = 0; n < th.count; n++) { const k = kinds[n % kinds.length], r = { grove: 320, pond: 260, ruins: 260, shrine: 200, rocks: 240, crystals: 220, bones: 300, icelake: 300, graves: 220, camp: 220, spires: 260, field: 340 }[k] || 240; const p = spot(r); if (!p) continue; const [x, y] = p; made++;
    if (k === 'grove') { for (let i = 0; i < 16; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * r; M.props.push([th.tree, x + Math.cos(a) * d, y + Math.sin(a) * d]); } for (let i = 0; i < 5; i++) M.props.push(['bush', x + rnd(-r, r) * 0.8, y + rnd(-r, r) * 0.8]); }
    else if (k === 'pond') { M.zones.push({ t: 'water', c: [x, y, r * 0.6] }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.props.push([i % 3 ? 'bush' : th.tree, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85]); } }
    else if (k === 'icelake') { M.zones.push({ t: 'ice', c: [x, y, r * 0.7] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; M.props.push(['crystal', x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9]); } }
    else if (k === 'ruins') { for (let i = 0; i < 8; i++) { if (srnd() < 0.3) continue; const a = i / 8 * TAU; M.props.push(['pillar', x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75]); } M.props.push(['boulder', x, y]); }
    else if (k === 'shrine') { M.zones.push({ t: 'floor', c: [x, y, r * 0.55] }); M.landmarks.push(['statue', x, y, 'small']); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.props.push(['lantern', x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75]); } }
    else if (k === 'rocks') { for (let i = 0; i < 7; i++) { const a = srnd() * TAU, d = srnd() * r; M.props.push(['rock', x + Math.cos(a) * d, y + Math.sin(a) * d, 22 + srnd() * 26]); } }
    else if (k === 'crystals') { for (let i = 0; i < 9; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * r; M.props.push(['crystal', x + Math.cos(a) * d, y + Math.sin(a) * d]); } }
    else if (k === 'bones') { M.props.push(['skull', x, y, srnd() < 0.5 ? 'small' : null]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.props.push([srnd() < 0.5 ? 'rock' : 'ctree', x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, 20]); } }
    else if (k === 'graves') { for (let i = 0; i < 12; i++) M.props.push(['tomb', x + ((i % 4) - 1.5) * 70, y + (Math.floor(i / 4) - 1) * 70]); M.props.push(['lantern', x - r * 0.8, y], ['lantern', x + r * 0.8, y]); }
    else if (k === 'camp') { M.props.push(['crate', x - 50, y], ['crate', x + 50, y + 20], ['barrel', x, y - 50], ['lantern', x, y + 60]); }
    else if (k === 'spires') { M.landmarks.push(['spire', x, y]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M.props.push(['crystal', x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8]); } }
    else if (k === 'field') { M.zones.push({ t: 'tallgrass', c: [x, y, r * 0.7] }); for (let i = 0; i < 6; i++) M.props.push(['bush', x + rnd(-r, r) * 0.7, y + rnd(-r, r) * 0.7]); }
  }
  M.spreadCount = made;
}
spreadWorld(MAPS.soulsociety, { count: 70, tree: 'sakura', pieces: ['grove', 'pond', 'shrine', 'ruins', 'graves', 'field', 'rocks', 'camp'], lairName: 'Ice Dragon Glacier' }, 5301);
spreadWorld(MAPS.hueco, { dragon: true, count: 70, tree: 'ctree', bawaSand: true, lairFloor: 'darksand', pieces: ['bones', 'crystals', 'ruins', 'rocks', 'bones', 'spires', 'grove'], lairName: 'Glacial Dragon Hollow' }, 5302);
spreadWorld(MAPS.wandenreich, { count: 70, tree: 'pine', pieces: ['grove', 'icelake', 'crystals', 'ruins', 'camp', 'rocks', 'spires'], lairName: 'Ice Dragon Glacier' }, 5303);
// small maps: decorate the open ground edge to edge
for (const [id, tree, n] of [['tutorial', 'tree', 40], ['clanwar', 'tree', 70], ['menosforest', 'ctree', 60]]) { const M = MAPS[id]; if (!M) continue; srand(id.length * 977); const [cx, cy, r] = M.ring; for (let i = 0; i < n; i++) { const a = srnd() * TAU, d = r * (0.35 + 0.6 * Math.sqrt(srnd())), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if ((M.paths || []).some((p) => p.p.some((q) => dist(q[0], q[1], x, y) < p.w + 120)) || (M.camps || []).some((c) => dist(c[0], c[1], x, y) < c[2] + 60) || [M.spawn, M.spawnB, M.flagA, M.flagB, M.hill].some((q) => q && dist(q[0], q[1], x, y) < 300)) continue; M.props.push([i % 4 === 0 ? 'rock' : i % 4 === 1 ? 'bush' : tree, x, y, 24]); } }

// ---- v5.6 biomes: each named region gets terrain that fits it — dense forests, barren wastes, grass fields, ice, rocky ridges, crystal seas ----
function biomeWorld(M, seed, opt = {}) {
  srand(seed); const [C, , R] = M.ring, core = M.coreR || 3000, rnd = (a, b) => a + srnd() * (b - a);
  const kind = (nm) => /forest|woods|wilds|grove|menos/i.test(nm) ? 'forest' : /waste|badland|desert|dune|scar|night/i.test(nm) ? 'waste' : /field|steppe|march|hill|river/i.test(nm) ? 'field' : /glacier|eis|frozen/i.test(nm) ? 'ice' : /ridge|teeth|mount|cliff/i.test(nm) ? 'rocky' : /sea|quartz/i.test(nm) ? 'crystal' : 'mixed';
  const pathPts = []; for (const p of M.paths || []) for (let k = 0; k < p.p.length - 1; k++) { const a = p.p[k], b = p.p[k + 1], L = dist(a[0], a[1], b[0], b[1]); for (let s2 = 0; s2 <= L; s2 += 120) pathPts.push([a[0] + (b[0] - a[0]) * s2 / L, a[1] + (b[1] - a[1]) * s2 / L, p.w / 2]); }
  const G2 = 600, grid = new Map(); for (const q of pathPts) { const k = ((q[0] / G2) | 0) + ',' + ((q[1] / G2) | 0); (grid.get(k) || grid.set(k, []).get(k)).push(q); }
  const nearPath = (x, y, m) => { const gx = (x / G2) | 0, gy = (y / G2) | 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get((gx + i) + ',' + (gy + j)) || []) if (dist(q[0], q[1], x, y) < q[2] + m) return true; return false; };
  const blocked = (x, y, m) => { const d0 = dist(x, y, C, C); if (d0 < core + 300 || d0 > R - 200) return true; if (M.city && dist(x, y, M.city.x, M.city.y) < M.city.R3 + 300) return true; if (nearPath(x, y, m)) return true;
    for (const b of M.buildings || []) if (x + m > b[0] && x - m < b[0] + b[2] && y + m > b[1] && y - m < b[1] + b[3]) return true; for (const c of M.camps || []) if (dist(c[0], c[1], x, y) < c[2] + m) return true;
    for (const s of M.safe || []) if (dist(s[0], s[1], x, y) < s[2] + m) return true; for (const q of [M.boss, M.boss2]) if (q && dist(q[0], q[1], x, y) < 700) return true; if (M.menosCrack && dist(M.menosCrack[0], M.menosCrack[1], x, y) < 220) return true;
    for (const l of M.labels || []) if (l[3] === 1 && dist(l[1], l[2], x, y) < 500) return true; for (const l of M.landmarks || []) if (dist(l[1], l[2], x, y) < 260) return true; for (const n of M.npcs || []) if (dist(n[1], n[2], x, y) < 220) return true; return false; };
  const regions = (M.labels || []).filter((l) => l[4] === 'region'); const RR = R * 0.24; const out = { forest: 0, waste: 0 };
  for (const L of regions) { const k = opt.force && opt.force[L[0]] || kind(L[0]), cx = L[1], cy = L[2], inDisc = (x, y) => dist(x, y, cx, cy) < RR;
    if (k === 'forest') { M.zones.push({ t: opt.forestFloor || 'tallgrass', c: [cx, cy, RR * 0.9] }); for (let gx = cx - RR; gx <= cx + RR; gx += 190) for (let gy = cy - RR; gy <= cy + RR; gy += 190) { const x = gx + rnd(-70, 70), y = gy + rnd(-70, 70), dd = dist(x, y, cx, cy); if (dd > RR * (0.85 + 0.15 * srnd()) || srnd() < 0.12 || blocked(x, y, 90)) continue; M.props.push(srnd() < 0.85 ? [opt.tree, x, y] : opt.under === 'rock' ? ['rock', x, y, 12 + srnd() * 10] : ['bush', x, y]); out.forest++; } }
    else if (k === 'waste') { M.props = M.props.filter((p) => !(['tree', 'sakura', 'pine', 'ctree', 'bush', 'lantern'].includes(p[0]) && inDisc(p[1], p[2]))); M.zones.push({ t: opt.waste || 'darksand', c: [cx, cy, RR] }); for (let i = 0; i < 26; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (blocked(x, y, 60)) continue; M.props.push(srnd() < 0.7 ? ['rock', x, y, 16 + srnd() * 18] : ['boulder', x, y]); out.waste++; } }
    else if (k === 'field') { M.props = M.props.filter((p) => !(['tree', 'sakura', 'pine', 'ctree'].includes(p[0]) && inDisc(p[1], p[2]) && srnd() < 0.8)); for (let i = 0; i < 9; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR * 0.8; M.zones.push({ t: opt.fieldZone || 'tallgrass', c: [cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(350, 700)] }); } for (let i = 0; i < 40; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!blocked(x, y, 40)) M.props.push(['bush', x, y]); } }
    else if (k === 'ice') { for (let i = 0; i < 7; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR * 0.8, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!blocked(x, y, 300)) M.zones.push({ t: 'ice', c: [x, y, rnd(250, 500)] }); } for (let i = 0; i < 40; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!blocked(x, y, 50)) M.props.push(['crystal', x, y]); } }
    else if (k === 'rocky') { M.props = M.props.filter((p) => !(['tree', 'sakura', 'pine', 'ctree', 'bush'].includes(p[0]) && inDisc(p[1], p[2]) && srnd() < 0.6)); for (let i = 0; i < 90; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!blocked(x, y, 70)) M.props.push(srnd() < 0.8 ? ['rock', x, y, 22 + srnd() * 30] : ['boulder', x, y]); } }
    else if (k === 'crystal') { for (let i = 0; i < 120; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (!blocked(x, y, 50)) M.props.push(['crystal', x, y]); } }
  }
  M.biomeStats = out;
}
biomeWorld(MAPS.soulsociety, 5601, { tree: 'sakura', waste: 'darksand' });
biomeWorld(MAPS.hueco, 5602, { tree: 'ctree', under: 'rock', waste: 'sand', forestFloor: 'darksand', fieldZone: 'darksand', force: { 'Hunting Grounds': 'rocky', 'Ruins of Old Kings': 'rocky' } });
biomeWorld(MAPS.wandenreich, 5603, { tree: 'pine', waste: 'ice', forestFloor: 'snow', fieldZone: 'snow', force: { 'White Hunt': 'forest' } });
biomeWorld(MAPS.karakura, 5604, { tree: 'tree', waste: 'darksand' });
// Hueco Mundo's wastes are bare: strip any leftover foliage outside forests
{ const H = MAPS.hueco, forests = (H.labels || []).filter((l) => l[4] === 'region' && /forest|rim/i.test(l[0])); H.props = H.props.filter((p) => p[0] !== 'bush'); } // no green shrubs anywhere in the white desert
// Soul Society: the Seireitei is the main hub — spawn in its plaza, safe zone around it
{ const S = MAPS.soulsociety; if (S.city) { const c = S.city; S.townSpawn = [c.x + c.R1 * 0.3, c.y + c.R1 * 0.12]; S.spawn = S.townSpawn.slice(); S.safe = S.safe || []; S.safe.push([c.x, c.y, c.R1 * 0.95]); } }

// ---- v6.1 more enemies: new camps spread across each world ----
function addEnemyCamps(M, list, seed) { srand(seed); const [C, , R] = M.ring, core = M.coreR || 3000; const pts = []; for (const p of M.paths || []) for (let k = 0; k < p.p.length; k++) pts.push([p.p[k][0], p.p[k][1], p.w]);
  for (const [kind, n, cnt, lvl] of list) { let made = 0; for (let tries = 0; made < n && tries < n * 60; tries++) { const a = srnd() * TAU, d = core + 700 + srnd() * (R - core - 1200), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d, r = 240;
      if (M.city && dist(x, y, M.city.x, M.city.y) < M.city.R3 + 500) continue; if ((M.camps || []).some((c) => dist(c[0], c[1], x, y) < c[2] + r + 500)) continue; if ((M.safe || []).some((q) => dist(q[0], q[1], x, y) < q[2] + 400)) continue;
      if (pts.some((q) => dist(q[0], q[1], x, y) < q[2] + r)) continue; if ((M.buildings || []).some((b) => x + r > b[0] && x - r < b[0] + b[2] && y + r > b[1] && y - r < b[1] + b[3])) continue; if ([M.boss, M.boss2, M.menosCrack].some((q) => q && dist(q[0], q[1], x, y) < 900)) continue;
      M.camps.push([x, y, r, kind, cnt, lvl]); made++; } } }
addEnemyCamps(MAPS.soulsociety, [['bandit', 6, 4, 2], ['ronin', 4, 3, 5]], 6101);
addEnemyCamps(MAPS.hueco, [['numeros', 5, 3, 6], ['sandworm', 5, 2, 5]], 6102);
addEnemyCamps(MAPS.wandenreich, [['jagd', 6, 3, 5]], 6103);
addEnemyCamps(MAPS.karakura, [['bount', 4, 3, 5]], 6104);

// ---- v6.8 VV-style zones: each region is a levelled zone that gets harder the further you travel from the hub ----
function zoneWorld(M, bands, renames, seed) { srand(seed); const hub = M.city ? [M.city.x, M.city.y] : (M.townSpawn || M.spawn), regs = (M.labels || []).filter((l) => l[4] === 'region').sort((a, b) => dist(a[1], a[2], hub[0], hub[1]) - dist(b[1], b[2], hub[0], hub[1]));
  const RR = M.ring[2] * 0.24, near = (x, y) => regs.reduce((b, l) => (dist(l[1], l[2], x, y) < dist(b[1], b[2], x, y) ? l : b), regs[0]);
  regs.forEach((l, i) => { const rn = renames[i]; /* v8.0: no level-locked zones */ if (rn) { l[0] = rn.name; if (rn.biome) zoneBiome(M, l[1], l[2], RR, rn.biome); } });
  for (const c of M.camps || []) { const l = near(c[0], c[1]); if (l && l[5] && dist(l[1], l[2], c[0], c[1]) < RR * 1.6) c[5] = Math.max(c[5] || 1, l[5][0] + Math.floor(srnd() * (l[5][1] - l[5][0] + 1))); }
  M.zoneList = regs.map((l) => [l[0], l[5]]); }
function zoneBiome(M, cx, cy, RR, kind) { const rnd = (a, b) => a + srnd() * (b - a), inD = (x, y) => dist(x, y, cx, cy) < RR;
  M.props = M.props.filter((p) => !(inD(p[1], p[2]) && ['tree', 'sakura', 'pine', 'ctree', 'bush'].includes(p[0])));
  const ok = (x, y) => !(M.paths || []).some((p) => p.p.some((q) => dist(q[0], q[1], x, y) < p.w + 90)) && !(M.camps || []).some((c) => dist(c[0], c[1], x, y) < c[2] + 40) && !(M.labels || []).some((l) => l[3] === 1 && dist(l[1], l[2], x, y) < 400);
  if (kind === 'marsh') { M.zones.push({ t: 'mud', c: [cx, cy, RR * 0.95] }); for (let i = 0; i < 16; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR * 0.85, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (ok(x, y)) M.zones.push({ t: 'water', c: [x, y, rnd(120, 260)] }); }
    for (let i = 0; i < 420; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (ok(x, y)) M.props.push(srnd() < 0.6 ? ['tree', x, y] : srnd() < 0.7 ? ['bush', x, y] : ['rock', x, y, 14 + srnd() * 10]); } }
  if (kind === 'arctic') { M.zones.push({ t: 'snow', c: [cx, cy, RR] }); for (let i = 0; i < 9; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR * 0.8, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (ok(x, y)) M.zones.push({ t: 'ice', c: [x, y, rnd(200, 420)] }); }
    for (let i = 0; i < 260; i++) { const a = srnd() * TAU, d = Math.sqrt(srnd()) * RR, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (ok(x, y)) M.props.push(srnd() < 0.55 ? ['pine', x, y] : srnd() < 0.6 ? ['rock', x, y, 18 + srnd() * 16] : ['crystal', x, y]); } } }
zoneWorld(MAPS.soulsociety, [[1, 10], [5, 15], [10, 20], [20, 30], [30, 40], [40, 50], [50, 60], [55, 60]], { 1: { name: 'Soul Society Outskirts' }, 4: { name: 'The Marsh', biome: 'marsh' }, 5: { name: 'North Rukongai · Hokutan' }, 6: { name: 'East Rukongai · Kusajishi' } }, 6801);
zoneWorld(MAPS.wandenreich, [[1, 10], [10, 20], [20, 30], [30, 40], [40, 50], [50, 60], [55, 65], [60, 70]], { 3: { name: 'The Marsh of Shadows', biome: 'marsh' } }, 6802);
zoneWorld(MAPS.karakura, [[1, 10], [10, 20], [20, 30], [30, 40], [40, 50], [50, 60], [60, 65], [65, 70]], {}, 6803);
zoneWorld(MAPS.hueco, [[1, 15], [15, 30], [30, 45], [45, 60], [60, 70], [70, 80], [80, 90], [90, 100]], {}, 6804);
// (v8.0) no level gate on Hueco Mundo

// ---- v6.9: every remaining map gets the VV treatment ----
// Fort Adams (the starting/tutorial area): a palisade fort with gates, watch posts, tents and a training yard
{ const F = MAPS.training, C = 1200; Object.assign(F, { name: 'Fort Adams', base: 'grass', colors: { floor: '#c8b48a', grass: '#7fb85e' }, out: '#2f5a37', ambient: 'leaves', night: 0.08 });
  F.zones = [{ t: 'floor', c: [C, C, 560] }, { t: 'road', r: [C - 45, C - 960, 90, 1920] }, { t: 'road', r: [C - 960, C - 45, 1920, 90] }];
  const R = 880, n = 64; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; if ([0, Math.PI / 2, Math.PI, Math.PI * 1.5].some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < 0.09)) continue; F.obb = F.obb || []; F.obb.push([C + Math.cos(a) * R, C + Math.sin(a) * R, 2 * R * Math.sin(Math.PI / n) + 8, 26, a + Math.PI / 2, 'fence']); }
  for (const g of [0, 1, 2, 3]) { const a = g * Math.PI / 2; for (const s2 of [-1, 1]) F.props.push(['pillar', C + Math.cos(a + s2 * 0.12) * R, C + Math.sin(a + s2 * 0.12) * R]); F.props.push(['lantern', C + Math.cos(a) * (R - 70) + Math.cos(a + Math.PI / 2) * 60, C + Math.sin(a) * (R - 70) + Math.sin(a + Math.PI / 2) * 60]); }
  for (const [x, y, c] of [[C - 640, C - 640, '#8d6e63'], [C + 520, C - 640, '#6d4c41'], [C - 640, C + 520, '#795548'], [C + 520, C + 520, '#5d4037'], [C - 760, C - 120, '#a1887f'], [C + 640, C - 120, '#8d6e63']]) F.buildings.push([x, y, 120, 90, c]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; F.props.push([i % 2 ? 'crate' : 'barrel', C + Math.cos(a) * 690, C + Math.sin(a) * 690]); }
  F.props.push(['dummy', C - 260, C - 260], ['dummy', C + 260, C - 260], ['lantern', C - 120, C - 120], ['lantern', C + 120, C - 120], ['lantern', C - 120, C + 120], ['lantern', C + 120, C + 120]);
  srand(6901); for (let i = 0; i < 70; i++) { const a = srnd() * TAU, d = 960 + srnd() * 60, x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; if (Math.abs(x - C) < 120 || Math.abs(y - C) < 120) continue; F.props.push([srnd() < 0.8 ? 'tree' : 'bush', x, y]); }
  F.landmarks = [['banner', C + 160, C - 400], ['banner', C - 160, C - 400]]; F.labels = [['Fort Adams', C, C - 520, 0, 'region'], ['Training Yard', C, C + 220, 1]]; }
// Menos Forest: the deep end of Hueco Mundo — two zones, rim and heart
{ const MF = MAPS.menosforest; MF.labels.push(['Forest Rim', 2600, 3500, 0, 'region'], ['Heart of the Forest', 2600, 1700, 0, 'region']); }
// Clan War field: a battle zone label
{ const CW2 = MAPS.clanwar; if (CW2) { CW2.labels = CW2.labels || []; CW2.labels.push(['Clan War Front', CW2.ring[0], CW2.ring[1] - CW2.ring[2] * 0.55, 0, 'region']); } }

// Alpha v25.0: deer, tiger, boar, ape, spider and bat Hollows roam the other worlds
addEnemyCamps(MAPS.soulsociety, [['h_deer', 3, 3, 3], ['h_tiger', 3, 3, 4], ['h_boar', 2, 3, 4], ['h_ape', 2, 2, 5]], 25001); addEnemyCamps(MAPS.karakura, [['h_deer', 2, 3, 3], ['h_bat', 3, 3, 3], ['h_spider', 2, 3, 4], ['h_tiger', 2, 2, 4]], 25002); addEnemyCamps(MAPS.wandenreich, [['h_tiger', 2, 3, 4], ['h_spider', 3, 3, 4], ['h_ape', 2, 2, 5], ['h_boar', 2, 2, 4]], 25003); addEnemyCamps(MAPS.hueco, [['h_bat', 2, 3, 4], ['h_spider', 2, 3, 4]], 25004);
// v7.0: extra Hollow packs everywhere
addEnemyCamps(MAPS.soulsociety, [['hollow', 6, 4, 4]], 7001); addEnemyCamps(MAPS.hueco, [['hollow', 9, 5, 4], ['fishbone', 5, 5, 2]], 7002); addEnemyCamps(MAPS.wandenreich, [['hollow', 5, 4, 4]], 7003); addEnemyCamps(MAPS.karakura, [['hollow', 4, 4, 3]], 7004);

// AFK World: a quiet arena where you auto-fight and keep earning while away
MAPS.afk = { id: 'afk', name: 'AFK World', w: 2400, h: 2400, ring: [1200, 1200, 1000], base: 'floor', colors: { floor: '#3a3550', grass: '#4a4466' }, out: '#14111f', ambient: 'none', night: 0.35,
  zones: [{ t: 'grass', c: [1200, 1200, 420] }], paths: [], walls: [], buildings: [], props: [['lantern', 1200, 760], ['lantern', 1640, 1200], ['lantern', 1200, 1640], ['lantern', 760, 1200], ['crystal', 900, 900], ['crystal', 1500, 900], ['crystal', 900, 1500], ['crystal', 1500, 1500]],
  landmarks: [], npcs: [['exit', 1200, 1900, 'Leave AFK World']], safe: [], spawn: [1200, 1200], camps: [], labels: [['AFK World', 1200, 560, 0, 'region', [1, 100]]] };

// ---- v8.0 boss lairs: every world boss lives in its own walled dungeon off the roads (one entrance), so bosses never block paths ----
function bossLair(M, name, wall, floorT, at, seed) { srand(seed); const [C, , R] = M.ring, LR = 430; const pts = []; for (const p of M.paths || []) for (let k = 0; k < p.p.length - 1; k++) { const a = p.p[k], b = p.p[k + 1], L = dist(a[0], a[1], b[0], b[1]); for (let s2 = 0; s2 <= L; s2 += 150) pts.push([a[0] + (b[0] - a[0]) * s2 / L, a[1] + (b[1] - a[1]) * s2 / L, p.w / 2]); }
  const free = (x, y) => { if (dist(x, y, C, C) > R - LR - 300 || dist(x, y, C, C) < (M.coreR || 3000) + 600) return false; if (M.city && dist(x, y, M.city.x, M.city.y) < M.city.R3 + LR + 300) return false; if (pts.some((q) => dist(q[0], q[1], x, y) < LR + q[2] + 120)) return false;
    if ((M.buildings || []).some((b) => x + LR > b[0] && x - LR < b[0] + b[2] && y + LR > b[1] && y - LR < b[1] + b[3])) return false; if ((M.safe || []).some((q) => dist(q[0], q[1], x, y) < q[2] + LR + 200)) return false; if ((M.labels || []).some((l) => l[3] === 1 && dist(l[1], l[2], x, y) < LR + 300)) return false; if ([M.boss2, M.menosCrack].some((q) => q && dist(q[0], q[1], x, y) < LR + 500)) return false; return true; };
  let pos = at && free(at[0], at[1]) ? at : null; for (let i = 0; !pos && i < 600; i++) { const a = srnd() * TAU, d = R * (0.45 + srnd() * 0.4), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; if (free(x, y)) pos = [x, y]; } if (!pos) pos = at || M.boss; const [x, y] = pos;
  // clear the ground: no trees/props/camps inside the lair
  M.props = M.props.filter((p) => dist(p[1], p[2], x, y) > LR + 40); M.camps = (M.camps || []).filter((c) => dist(c[0], c[1], x, y) > LR + c[2] + 150); M.landmarks = (M.landmarks || []).filter((l) => dist(l[1], l[2], x, y) > LR + 60);
  // entrance faces the nearest road point
  let near = null, nd = 1e9; for (const q of pts) { const d = dist(q[0], q[1], x, y); if (d < nd) { nd = d; near = q; } } const ea = near ? Math.atan2(near[1] - y, near[0] - x) : Math.atan2(C - y, C - x);
  const n = 44; M.obb = M.obb || []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; if (Math.abs(Math.atan2(Math.sin(a - ea), Math.cos(a - ea))) < 0.26) continue; M.obb.push([x + Math.cos(a) * LR, y + Math.sin(a) * LR, 2 * LR * Math.sin(Math.PI / n) + 10, 34, a + Math.PI / 2, wall]); }
  M.zones.push({ t: floorT, c: [x, y, LR - 10] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; if (Math.abs(Math.atan2(Math.sin(a - ea), Math.cos(a - ea))) < 0.5) continue; M.props.push(['pillar', x + Math.cos(a) * (LR - 70), y + Math.sin(a) * (LR - 70)]); }
  for (const s2 of [-1, 1]) M.props.push(['lantern', x + Math.cos(ea + s2 * 0.32) * (LR + 50), y + Math.sin(ea + s2 * 0.32) * (LR + 50)]);
  // a short path from the entrance to the road
  if (near) { const ex = x + Math.cos(ea) * LR, ey = y + Math.sin(ea) * LR; M.paths.push({ t: 'road', w: 70, p: [[ex, ey], [near[0], near[1]]] }); }
  M.labels = (M.labels || []).filter((l) => !(l[3] === 1 && /Pit|Lair|Gate/.test(l[0]) && M.boss && dist(l[1], l[2], M.boss[0], M.boss[1]) < 900)); M.labels.push([name, x, y - LR - 70, 1, 'lair']);
  M.boss = [x, y]; M.lair = { x, y, r: LR, ea, name }; }
bossLair(MAPS.soulsociety, "Jidanbo's Lair", 'stone', 'floor', null, 8001);
bossLair(MAPS.hueco, "Bawa's Sand Pit", 'bone', 'sand', MAPS.hueco.boss, 8002);
bossLair(MAPS.wandenreich, "James's Sanctum", 'palace', 'floor', null, 8003);

// ---- v9.8: Las Noches gets a grand interior and becomes the Arrancar spawn ----
{ const M = MAPS.hueco, b = (M.buildings || []).find((q) => q[6] === 'Las Noches'); if (b) { const [x0, y0, w, h] = b, cx = x0 + w / 2;
  M.zones.push({ t: 'floor', r: [x0 + 14, y0 + 14, w - 28, h - 28] }, { t: 'cave', r: [cx - 60, y0 + 60, 120, h - 120] }); // marble hall + long dark carpet to the throne
  M.props = M.props.filter((p) => !(p[0] === 'crate' && p[1] > x0 && p[1] < x0 + w && p[2] > y0 && p[2] < y0 + h));
  for (let i = 0; i < 6; i++) for (const px of [cx - 150, cx + 150]) M.props.push(['pillar', px, y0 + 160 + i * (h - 280) / 5]);
  for (let i = 0; i < 5; i++) for (const px of [x0 + 40, x0 + w - 40]) M.props.push(['lantern', px, y0 + 120 + i * (h - 240) / 4]);
  for (const [dx, dy] of [[-0.36, 0.22], [0.36, 0.22], [-0.36, 0.78], [0.36, 0.78]]) M.props.push(['crystal', cx + dx * w, y0 + dy * h]);
  M.landmarks.push(['statue', cx - 230, y0 + 130, 'small'], ['statue', cx + 230, y0 + 130, 'small']);
  M.labels.push(['Throne Room', cx, y0 + 50, 1], ['Hall of the Espada', cx, y0 + h * 0.55, 1]);
  M.castleSpawn = [cx, y0 + h - 150]; } }
// ---- v9.8: worlds use the whole square map — corners get forests, ruins and Hollow packs ----
function fillCorners(M, tree, seed) { srand(seed); const [C, , R] = M.ring, S = M.w, m = 260, kinds = [...new Set((M.camps || []).map((c) => c[3]))].filter((k) => /hollow|fishbone|bandit|ronin|numeros|sandworm|jagd|bount|rival/.test(k)); M.props = M.props || []; M.camps = M.camps || [];
  const out = (x, y, pad) => dist(x, y, C, C) > R + pad && x > m && y > m && x < S - m && y < S - m;
  for (let i = 0, n = 0; i < 9000 && n < 260; i++) { const x = srnd() * S, y = srnd() * S; if (!out(x, y, 120)) continue; n++; const k = srnd(); M.props.push(k < 0.72 ? [tree, x, y] : k < 0.9 ? ['rock', x, y, 24 + srnd() * 26] : ['boulder', x, y]); }
  for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { let made = 0; for (let t = 0; t < 400 && made < 2 && kinds.length; t++) { const x = qx * S + (qx ? -1 : 1) * (500 + srnd() * S * 0.12), y = qy * S + (qy ? -1 : 1) * (500 + srnd() * S * 0.12); if (!out(x, y, 350)) continue; if (M.camps.some((c) => dist(c[0], c[1], x, y) < 900)) continue;
      M.props = M.props.filter((p) => dist(p[1], p[2], x, y) > 300); M.camps.push([x, y, 240, kinds[(made + qx + qy * 2) % kinds.length], 4, 4]); made++; }
    const lx = qx * S + (qx ? -1 : 1) * S * 0.12, ly = qy * S + (qy ? -1 : 1) * S * 0.12; { const N4 = { soulsociety: ['Rukongai District 80', 'Rukongai District 79', 'Rukongai District 78', 'Rukongai District 77'], karakura: ['Mashiba Town', 'Naruki City', 'Kawase Coast', 'Onose Hills'], hueco: ['Endless Dunes', 'Garganta Rift', 'Forest of Menos Edge', 'Tres Cifras Ruins'], wandenreich: ['Schatten Bereich', 'Eis Tundra', 'Jagdarmee Outpost', 'Gelbe Wastes'] }[M.id] || ['Outer Wilds', 'Far Reaches', 'Forgotten Corner', 'Lost Frontier']; M.labels.push([N4[qx + qy * 2], lx, ly, 1]); } }
  M.square = true; }
fillCorners(MAPS.soulsociety, 'tree', 9801); fillCorners(MAPS.hueco, 'ctree', 9802); fillCorners(MAPS.wandenreich, 'pine', 9803); fillCorners(MAPS.karakura, 'tree', 9804);

// ---- v10.5: denser worlds — groves, bushes, rocks, supply piles and roadside lanterns everywhere (never on roads, buildings, camps, safe zones or lairs) ----
function scatterMore(M, tree, seed, n) { srand(seed); const S = M.w, pts = []; for (const p of M.paths || []) for (let k = 0; k < p.p.length - 1; k++) { const a = p.p[k], b = p.p[k + 1], L = dist(a[0], a[1], b[0], b[1]) || 1; for (let s2 = 0; s2 <= L; s2 += 120) pts.push([a[0] + (b[0] - a[0]) * s2 / L, a[1] + (b[1] - a[1]) * s2 / L, p.w / 2]); }
  const grid = new Map(), key = (x, y) => Math.floor(x / 400) + ',' + Math.floor(y / 400); for (const q of pts) { const k = key(q[0], q[1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(q); }
  const nearRoad = (x, y, m) => { for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) for (const q of grid.get((Math.floor(x / 400) + gx) + ',' + (Math.floor(y / 400) + gy)) || []) if (dist(q[0], q[1], x, y) < q[2] + m) return q; return null; };
  const blocked = (x, y, m) => x < 200 || y < 200 || x > S - 200 || y > S - 200 || (M.buildings || []).some((b) => x > b[0] - m && x < b[0] + b[2] + m && y > b[1] - m && y < b[1] + b[3] + m) || (M.camps || []).some((c) => dist(c[0], c[1], x, y) < c[2] + m) || (M.safe || []).some((q) => dist(q[0], q[1], x, y) < q[2] + m) || (M.lair && dist(M.lair.x, M.lair.y, x, y) < M.lair.r + m) || (M.city && dist(M.city.x, M.city.y, x, y) < M.city.R3 + m) || (M.spawn && dist(M.spawn[0], M.spawn[1], x, y) < 350) || (M.zones || []).some((z) => z.t === 'water' && z.c && dist(z.c[0], z.c[1], x, y) < z.c[2] + m);
  let made = 0; for (let i = 0; i < n * 30 && made < n; i++) { const x = srnd() * S, y = srnd() * S; if (blocked(x, y, 90) || nearRoad(x, y, 70)) continue; const k = srnd();
    if (k < 0.3) { for (let j = 0; j < 3 + Math.floor(srnd() * 4); j++) { const gx = x + (srnd() - 0.5) * 320, gy = y + (srnd() - 0.5) * 320; if (!blocked(gx, gy, 70) && !nearRoad(gx, gy, 70)) M.props.push([tree, gx, gy]); } } // grove
    else if (k < 0.55 && tree !== 'ctree') { for (let j = 0; j < 3; j++) M.props.push(['bush', x + (srnd() - 0.5) * 120, y + (srnd() - 0.5) * 120]); }
    else if (k < 0.75) { M.props.push(['rock', x, y, 20 + srnd() * 30]); if (srnd() < 0.5) M.props.push(['rock', x + 50, y + 30, 14 + srnd() * 16]); }
    else if (k < 0.85) M.props.push(['boulder', x, y]);
    else { M.props.push(['crate', x, y], ['crate', x + 34, y + 6], ['barrel', x - 30, y + 18]); } made++; }
  // lanterns along roads every so often
  let c = 0; for (const q of pts) { if (++c % 9) continue; const x = q[0] + q[2] + 40, y = q[1]; if (!blocked(x, y, 40) && !nearRoad(x, y, 20)) M.props.push([tree === 'ctree' ? 'crystal' : 'lantern', x, y]); } }
scatterMore(MAPS.soulsociety, 'sakura', 10501, 420); scatterMore(MAPS.hueco, 'ctree', 10502, 300); scatterMore(MAPS.wandenreich, 'pine', 10503, 380); scatterMore(MAPS.karakura, 'tree', 10504, 260);

// ---- Alpha v26: Bleach-accurate place names ----
{ const REN = { soulsociety: { 'Rukongai West': 'West Rukongai · Junrinan', 'Junrinan Fields': 'South Rukongai · Junrinan Fields', 'The Marsh': 'Inuzuri Marsh', 'Inuzuri Wastes': 'South Rukongai · Inuzuri', 'Zaraki Badlands': 'North Rukongai · Zaraki', 'Soul Society Outskirts': 'Outer Rukongai', 'Market Street': 'Seireitei Market Street', 'Training Grounds': 'Shin\'ō Academy Grounds', 'Cemetery': 'Senzaikyū (Repentance Cell)', 'Hidden Cave': 'Urahara\'s Training Cave', 'Spirit River': 'Shiroi River', 'Central Tower': 'Central 46 Chambers', 'Rukongai Slums': 'Rukongai Slums' },
    karakura: { 'Naruki Outskirts': 'Naruki City', 'Mitsumiya Hills': 'Mitsumiya Hills', 'Onose Riverlands': 'Onose River', 'Kitakawase Fields': 'Kawase Fields', 'Old Highway': 'Route 4 Highway', 'Mount Karakura': 'Mount Karakura', 'Abandoned Factory': 'Abandoned Hospital', 'Seaside Cliffs': 'Karakura Bay', 'Base A': 'Kurosaki Clinic', 'Base B': 'Karakura Bridge', 'River': 'Onose River', 'Park (Hill)': 'Karakura Hill Park' },
    hueco: { 'Menos Forest Rim': 'Forest of Menos', 'Bone Dunes': 'Bone Dunes', 'Quartz Sea': 'Quartz Tree Sea', 'White Desert': 'White Sand Desert', 'Garganta Scar': 'Garganta Scar', 'Endless Night': 'Endless Night', 'Ruins of Old Kings': 'Ruins of Barragan\'s Palace', 'Hunting Grounds': 'Adjuchas Hunting Grounds', 'Sandstorm': 'Sand Storm', 'Glacial Dragon Hollow': 'Bone Dragon Roost' },
    wandenreich: { 'Frozen Marches': 'Frozen Marches', 'The Marsh of Shadows': 'Schatten Marsh', 'Schatten Woods': 'Schatten Woods', 'Glacier Teeth': 'Glacier Teeth', 'Eis Fields': 'Eis Fields', 'Reishi Steppe': 'Reishi Steppe', 'Jagdarmee Camps': 'Jagdarmee Camps', 'White Hunt': 'Wahrwelt Hunting Grounds' } };
  for (const [id, R] of Object.entries(REN)) { const M = MAPS[id]; if (M) for (const l of M.labels || []) if (R[l[0]]) l[0] = R[l[0]]; }
  // Soul Society: remove any leftover snow/ice biome circles (Soul Society has no tundra)
  { const M = MAPS.soulsociety; M.zones = M.zones.filter((z) => !(z.t === 'snow' || (z.t === 'ice' && z.c && z.c[2] > 60))); M.props = M.props.filter((q) => q[0] !== 'ice' && q[0] !== 'snowpine'); }
}
// ---- Alpha v26: connect every road — each dead end is joined to the nearest other road ----
function connectRoads(M) { const P = (M.paths || []).filter((p) => ['road', 'bridge', 'floor', 'stone'].includes(p.t) && p.p && p.p.length > 1); const add = [];
  const nearestOn = (e, self) => { let best = null, bd = 1e9; for (const q of P) { if (q === self) continue; for (let k = 0; k < q.p.length - 1; k++) { const a = q.p[k], b = q.p[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1; let u = ((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / L; u = Math.max(0, Math.min(1, u)); const x = a[0] + dx * u, y = a[1] + dy * u, d = Math.hypot(x - e[0], y - e[1]); if (d < bd) { bd = d; best = [x, y, q.w]; } } } return [best, bd]; };
  for (const p of P) for (const e of [p.p[0], p.p[p.p.length - 1]]) { const [best, bd] = nearestOn(e, p); if (!best || bd < p.w * 0.6 || bd > 2400) continue; add.push({ t: 'road', w: Math.min(p.w, best[2], 90), p: [[e[0], e[1]], [best[0], best[1]]] }); }
  M.paths.push(...add); M.roadLinks = add.length; }
for (const id of ['soulsociety', 'karakura', 'hueco', 'wandenreich']) connectRoads(MAPS[id]);
