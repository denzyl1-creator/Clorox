/**
 * Camera yaw/pitch state driven by mouse look.
 *
 * Both the input system and presentation layer read from here. At yaw 0,
 * the camera sits on world -Z and looks toward +Z. Three.js objects face
 * local -Z, so the player presentation uses yaw + PI to face camera-forward.
 */

import { consumeLookDelta } from './mouseLook';

const SENSITIVITY = 0.002;
const MIN_PITCH = -Math.PI / 3;
const MAX_PITCH = Math.PI / 4;

let yaw = 0;
let pitch = 0.3;

export function getCameraYaw(): number {
  return yaw;
}

export function getCameraPitch(): number {
  return pitch;
}

export function resetCameraState(): void {
  yaw = 0;
  pitch = 0.3;
}

/** Call once per frame to drain mouse deltas and update yaw/pitch. */
export function updateCameraFromMouse(): void {
  const { dx, dy } = consumeLookDelta();
  if (dx === 0 && dy === 0) return;
  yaw -= dx * SENSITIVITY;
  pitch -= dy * SENSITIVITY;
  pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, pitch));
}
