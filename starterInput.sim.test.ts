import { describe, expect, it } from 'vitest';
import { cameraRelativeMovement, type MovementAxes } from './starterInput';

const W: MovementAxes = { x: 0, y: 1 };
const S: MovementAxes = { x: 0, y: -1 };
const A: MovementAxes = { x: -1, y: 0 };
const D: MovementAxes = { x: 1, y: 0 };

function expectMovement(
  axes: MovementAxes,
  yaw: number,
  expected: { x: number; z: number },
): void {
  const actual = cameraRelativeMovement(axes, yaw);
  expect(actual.x).toBeCloseTo(expected.x, 12);
  expect(actual.z).toBeCloseTo(expected.z, 12);
}

describe('camera-relative movement', () => {
  it('moves W away from the yaw-zero camera and S toward it', () => {
    expectMovement(W, 0, { x: 0, z: 1 });
    expectMovement(S, 0, { x: 0, z: -1 });
  });

  it('keeps A and D on the yaw-zero camera lateral axis', () => {
    expectMovement(A, 0, { x: 1, z: 0 });
    expectMovement(D, 0, { x: -1, z: 0 });
  });

  it('rotates all four directions with a quarter-turn camera yaw', () => {
    expectMovement(W, Math.PI / 2, { x: 1, z: 0 });
    expectMovement(S, Math.PI / 2, { x: -1, z: 0 });
    expectMovement(A, Math.PI / 2, { x: 0, z: -1 });
    expectMovement(D, Math.PI / 2, { x: 0, z: 1 });
  });

  it.each([Math.PI / 4, -Math.PI / 3, Math.PI])(
    'keeps forward/back inverse and lateral orthogonal at yaw %s',
    (yaw) => {
      const forward = cameraRelativeMovement(W, yaw);
      const back = cameraRelativeMovement(S, yaw);
      const left = cameraRelativeMovement(A, yaw);
      const right = cameraRelativeMovement(D, yaw);

      expect(forward.x).toBeCloseTo(Math.sin(yaw), 12);
      expect(forward.z).toBeCloseTo(Math.cos(yaw), 12);
      expect(back.x).toBeCloseTo(-forward.x, 12);
      expect(back.z).toBeCloseTo(-forward.z, 12);
      expect(left.x).toBeCloseTo(-right.x, 12);
      expect(left.z).toBeCloseTo(-right.z, 12);
      expect(forward.x * right.x + forward.z * right.z).toBeCloseTo(0, 12);
    },
  );
});
