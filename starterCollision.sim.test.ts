import { describe, expect, it } from 'vitest';
import {
  assertFiniteState,
  assertStatesClose,
  runInputSequenceAtHz,
  seededInputSequence,
  type TimedInput,
} from './simTestKit';
import {
  STARTER_MOVE_SPEED,
  STARTER_PLATFORMS,
  STARTER_PLAYER_HALF_HEIGHT,
  STARTER_PLAYER_RADIUS,
  STARTER_SOLIDS,
  createStarterState,
  resolveStarterLateralMove,
  snapshotStarterState,
  stepStarterState,
  type StarterCommand,
  type StarterPlatform,
  type StarterState,
} from './starterState';

const FLOOR_CENTER_Y = STARTER_PLAYER_HALF_HEIGHT;
const IDLE: StarterCommand[] = [{ type: 'move', x: 0, z: 0 }];
/** Slack between a spawn and the face it walks into, wide enough to build up speed. */
const APPROACH_GAP = 2;

function step(state: StarterState, input: readonly StarterCommand[], dt: number): StarterState {
  return stepStarterState(state, input, dt).state;
}

/** Movement-only player: pickups and hazards would end the run mid-approach. */
function walker(x: number, z: number, y = FLOOR_CENTER_Y, grounded = true): StarterState {
  return {
    ...createStarterState(404),
    pickups: [],
    hazards: [],
    position: { x, y, z },
    velocity: { x: 0, y: 0, z: 0 },
    grounded,
  };
}

function hold(
  state: StarterState,
  input: readonly StarterCommand[],
  seconds: number,
  hz = 60,
): StarterState {
  let next = state;
  for (let frame = 0; frame < Math.round(seconds * hz); frame += 1) {
    next = step(next, input, 1 / hz);
  }
  return next;
}

function faces(platform: StarterPlatform) {
  return {
    minX: platform.x - platform.w / 2,
    maxX: platform.x + platform.w / 2,
    minZ: platform.z - platform.d / 2,
    maxZ: platform.z + platform.d / 2,
  };
}

/** Deepest overlap between the player footprint and any solid straddling its height. */
function solidPenetration(state: StarterState): number {
  const bottom = state.position.y - STARTER_PLAYER_HALF_HEIGHT;
  const top = state.position.y + STARTER_PLAYER_HALF_HEIGHT;
  let deepest = 0;
  for (const aabb of STARTER_SOLIDS) {
    if (bottom >= aabb.max[1] || top <= aabb.min[1]) continue;
    const dx = state.position.x - Math.min(Math.max(state.position.x, aabb.min[0]), aabb.max[0]);
    const dz = state.position.z - Math.min(Math.max(state.position.z, aabb.min[2]), aabb.max[2]);
    deepest = Math.max(deepest, STARTER_PLAYER_RADIUS - Math.hypot(dx, dz));
  }
  return deepest;
}

const SIDES = [
  { name: 'min-x', axis: 'x', sign: 1 },
  { name: 'max-x', axis: 'x', sign: -1 },
  { name: 'min-z', axis: 'z', sign: 1 },
  { name: 'max-z', axis: 'z', sign: -1 },
] as const;

/** One head-on walk per platform face, spawned outside it and aimed straight in. */
const APPROACHES = STARTER_PLATFORMS.flatMap((platform) =>
  SIDES.map(({ name, axis, sign }) => {
    const bounds = faces(platform);
    const face = axis === 'x'
      ? (sign === 1 ? bounds.minX : bounds.maxX)
      : (sign === 1 ? bounds.minZ : bounds.maxZ);
    const limit = face - sign * STARTER_PLAYER_RADIUS;
    const spawn = limit - sign * APPROACH_GAP;
    return {
      id: `${platform.id} ${name} side`,
      axis,
      sign,
      limit,
      spawn,
      start: axis === 'x' ? { x: spawn, z: platform.z } : { x: platform.x, z: spawn },
      move: axis === 'x'
        ? ({ type: 'move', x: sign, z: 0 } as const)
        : ({ type: 'move', x: 0, z: sign } as const),
    };
  }),
);

describe('solid platform sides', () => {
  it.each(APPROACHES)('blocks a walk into the $id', (approach) => {
    const state = hold(walker(approach.start.x, approach.start.z), [approach.move], 2);
    const along = state.position[approach.axis];

    expect(along).toBeCloseTo(approach.limit, 9);
    expect(approach.sign * (along - approach.spawn)).toBeGreaterThan(APPROACH_GAP - 0.01);
    expect(solidPenetration(state)).toBeLessThanOrEqual(1e-9);
    // Blocking must not disturb the floor contact the player walked in on.
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeCloseTo(FLOOR_CENTER_Y, 9);
  });

  it('holds a pressed footprint perfectly still instead of jittering', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX } = faces(platform);
    const push: StarterCommand[] = [{ type: 'move', x: 1, z: 0 }];
    let state = hold(walker(minX - STARTER_PLAYER_RADIUS - 1, platform.z), push, 1);

    for (let frame = 0; frame < 60; frame += 1) {
      const before = state.position;
      state = step(state, push, 1 / 60);
      expect(state.position.x).toBe(before.x);
      expect(state.position.z).toBe(before.z);
    }
    expect(state.position.x).toBeCloseTo(minX - STARTER_PLAYER_RADIUS, 9);
    expect(state.velocity.x).toBe(0);
  });

  it('slides along a wall as far as unobstructed travel would reach', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX } = faces(platform);
    const diagonal: StarterCommand[] = [{ type: 'move', x: 1, z: -1 }];
    const startZ = -1;
    const blocked = hold(walker(minX - STARTER_PLAYER_RADIUS - 0.8, startZ), diagonal, 0.35);
    const unobstructed = hold(walker(-9, startZ), diagonal, 0.35);

    expect(blocked.position.x).toBeCloseTo(minX - STARTER_PLAYER_RADIUS, 9);
    expect(blocked.velocity.x).toBe(0);
    // Only the inward axis is cancelled, so travel across the face is untouched.
    expect(blocked.position.z).toBeCloseTo(unobstructed.position.z, 9);
    expect(blocked.velocity.z).toBeCloseTo(unobstructed.velocity.z, 9);
    expect(blocked.position.z).toBeLessThan(startZ - 1);
    expect(solidPenetration(blocked)).toBeLessThanOrEqual(1e-9);
  });

  it('stops a diagonal walk on a platform corner', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX, maxZ } = faces(platform);
    const state = hold(walker(minX - 2, maxZ + 2), [{ type: 'move', x: 1, z: -1 }], 2);

    expect(Math.hypot(state.position.x - minX, state.position.z - maxZ))
      .toBeCloseTo(STARTER_PLAYER_RADIUS, 6);
    expect(solidPenetration(state)).toBeLessThanOrEqual(1e-9);
  });

  it('resolves a wall press identically at 30, 60, and 144Hz', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX } = faces(platform);
    const sequence: TimedInput<readonly StarterCommand[]>[] = [
      { input: [{ type: 'move', x: 1, z: -1 }], duration: 0.35 },
    ];
    const spawn = () => walker(minX - STARTER_PLAYER_RADIUS - 1, -1);
    const at30 = snapshotStarterState(runInputSequenceAtHz(spawn(), step, sequence, 30));

    expect(at30.position[0]).toBeCloseTo(minX - STARTER_PLAYER_RADIUS, 9);
    for (const hz of [60, 144]) {
      const candidate = snapshotStarterState(runInputSequenceAtHz(spawn(), step, sequence, hz));
      assertStatesClose(candidate.position, at30.position, 1e-9, `${hz}Hz position`);
      assertStatesClose(candidate.velocity, at30.velocity, 1e-9, `${hz}Hz velocity`);
    }
  });
});

describe('vertical behavior kept intact by solid sides', () => {
  it.each(STARTER_PLATFORMS)('lands a drop near the edge of $id on its top face', (platform) => {
    const { maxX } = faces(platform);
    const landingX = maxX - STARTER_PLAYER_RADIUS - 0.01;
    let state = walker(landingX, platform.z, platform.h + STARTER_PLAYER_HALF_HEIGHT + 2, false);
    let deepest = 0;

    for (let frame = 0; frame < 180 && !state.grounded; frame += 1) {
      state = step(state, IDLE, 1 / 60);
      deepest = Math.max(deepest, solidPenetration(state));
    }
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeCloseTo(platform.h + STARTER_PLAYER_HALF_HEIGHT, 9);
    expect(state.position.x).toBeCloseTo(landingX, 9);
    expect(state.position.z).toBeCloseTo(platform.z, 9);
    // A fall must never be nudged sideways on its way down.
    expect(deepest).toBeLessThanOrEqual(1e-9);
  });

  it('clears a blocking wall by jumping onto the platform top', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX } = faces(platform);
    const push: StarterCommand = { type: 'move', x: 1, z: 0 };
    let state = step(
      walker(minX - STARTER_PLAYER_RADIUS, platform.z),
      [push, { type: 'jump' }],
      1 / 60,
    );
    expect(state.grounded).toBe(false);

    for (let frame = 0; frame < 180 && !state.grounded; frame += 1) {
      state = step(state, [push], 1 / 60);
    }
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeCloseTo(platform.h + STARTER_PLAYER_HALF_HEIGHT, 9);
    expect(state.position.x).toBeGreaterThan(minX + STARTER_PLAYER_RADIUS);
    expect(solidPenetration(state)).toBeLessThanOrEqual(1e-9);
  });

  it('still drops the player down the side when it walks off a platform top', () => {
    const platform = STARTER_PLATFORMS[2];
    const push: StarterCommand[] = [{ type: 'move', x: 1, z: 0 }];
    let state = walker(platform.x, platform.z, platform.h + STARTER_PLAYER_HALF_HEIGHT);
    let widestStep = 0;

    for (let frame = 0; frame < 120; frame += 1) {
      const before = state.position.x;
      state = step(state, push, 1 / 60);
      widestStep = Math.max(widestStep, Math.abs(state.position.x - before));
    }
    // Leaving the top edge must fall down the side, not eject sideways.
    expect(widestStep).toBeLessThanOrEqual(STARTER_MOVE_SPEED / 60 + 1e-9);
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeCloseTo(FLOOR_CENTER_Y, 9);
  });

  it('lets a footprint that starts inside a solid walk out without a pop', () => {
    const platform = STARTER_PLATFORMS[1];
    const { maxX } = faces(platform);
    const push: StarterCommand[] = [{ type: 'move', x: 1, z: 0 }];
    let state = walker(platform.x, platform.z);
    let widestStep = 0;

    for (let frame = 0; frame < 120; frame += 1) {
      const before = state.position.x;
      state = step(state, push, 1 / 60);
      widestStep = Math.max(widestStep, Math.abs(state.position.x - before));
    }
    expect(widestStep).toBeLessThanOrEqual(STARTER_MOVE_SPEED / 60 + 1e-9);
    expect(state.position.x).toBeGreaterThan(maxX + STARTER_PLAYER_RADIUS);
    expect(solidPenetration(state)).toBe(0);
  });
});

describe('solid sides under extreme steps', () => {
  it.each([0.25, 0.5, 1, 2, 5])('never tunnels through a platform at dt %s', (dt) => {
    const platform = STARTER_PLATFORMS[1];
    const { minX } = faces(platform);
    const state = step(
      walker(minX - STARTER_PLAYER_RADIUS - 1.2, platform.z),
      [{ type: 'move', x: 1, z: 0 }],
      dt,
    );

    expect(state.position.x).toBeCloseTo(minX - STARTER_PLAYER_RADIUS, 9);
    expect(solidPenetration(state)).toBeLessThanOrEqual(1e-9);
    assertFiniteState(snapshotStarterState(state));
  });

  it('never tunnels through a platform at an extreme move speed', () => {
    const platform = STARTER_PLATFORMS[1];
    const { minX, maxX } = faces(platform);
    const base = walker(minX - STARTER_PLAYER_RADIUS - 1.2, platform.z);
    const state = step(
      { ...base, stats: { ...base.stats, moveSpeed: 400 } },
      [{ type: 'move', x: 1, z: 0 }],
      0.2,
    );

    expect(state.position.x).toBeLessThan(minX);
    expect(state.position.x).toBeLessThan(maxX);
    expect(solidPenetration(state)).toBeLessThanOrEqual(1e-9);
  });

  it('keeps a seeded high-speed floor wander outside every solid', () => {
    const base = walker(0, 0);
    const samples = seededInputSequence('starter-solid-sides', 500, (random) => ({
      x: random.unit() * 2 - 1,
      z: random.unit() * 2 - 1,
      dt: 1 / 144 + random.unit() * 0.25,
    }));
    let state: StarterState = { ...base, stats: { ...base.stats, moveSpeed: 120 } };
    let deepest = 0;

    for (const sample of samples) {
      state = step(state, [{ type: 'move', x: sample.x, z: sample.z }], sample.dt);
      assertFiniteState(snapshotStarterState(state));
      deepest = Math.max(deepest, solidPenetration(state));
    }
    // Never jumping keeps the player on the floor, so no platform may ever be entered.
    expect(state.grounded).toBe(true);
    expect(state.position.y).toBeCloseTo(FLOOR_CENTER_Y, 9);
    expect(deepest).toBeLessThanOrEqual(1e-9);
  });

  it('leaves an uncontested horizontal move exactly as integrated', () => {
    const move = { x: 0.25, z: -0.5, velocityX: 4, velocityZ: -8 };
    expect(resolveStarterLateralMove(0, 0, move, 0, 2 * STARTER_PLAYER_HALF_HEIGHT)).toBe(move);
  });
});
