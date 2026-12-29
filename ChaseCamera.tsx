// Damped third-person chase camera. By default the offset is target-relative,
// so the camera trails the direction the player faces. Set offsetSpace="world"
// only for genres that intentionally need fixed world-space framing.

import { useRef, type RefObject } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { damp3 } from 'maath/easing';
import * as THREE from 'three';

export type ChaseOffsetSpace = 'target' | 'world';

export interface ChaseCameraProps {
  target: RefObject<THREE.Object3D | null>;
  offset?: [number, number, number];
  offsetSpace?: ChaseOffsetSpace;
  smoothing?: number; // seconds to close ~63% of the gap; lower = snappier
  lookAhead?: number; // world units forward along the target orientation
}

export function computeChasePose(
  targetPosition: THREE.Vector3,
  targetQuaternion: THREE.Quaternion,
  offset: THREE.Vector3,
  lookAhead: number,
  offsetSpace: ChaseOffsetSpace,
  desired: THREE.Vector3,
  lookTarget: THREE.Vector3,
  forward: THREE.Vector3,
): void {
  desired.copy(offset);
  if (offsetSpace === 'target') desired.applyQuaternion(targetQuaternion);
  desired.add(targetPosition);
  // Three.js convention: an object faces local -Z. Positive-Z camera offsets
  // therefore sit behind it, while lookAhead advances along transformed -Z.
  forward.set(0, 0, -1).applyQuaternion(targetQuaternion).normalize();
  lookTarget.copy(targetPosition).addScaledVector(forward, lookAhead);
}

export default function ChaseCamera({
  target,
  offset = [0, 5, 9],
  offsetSpace = 'target',
  smoothing = 0.25,
  lookAhead = 2,
}: ChaseCameraProps) {
  const { camera } = useThree();
  const desired = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());
  const forward = useRef(new THREE.Vector3());
  const targetPosition = useRef(new THREE.Vector3());
  const targetQuaternion = useRef(new THREE.Quaternion());
  const offsetVec = useRef(new THREE.Vector3());

  useFrame((_s, delta) => {
    const t = target.current;
    if (!t) return;
    t.getWorldPosition(targetPosition.current);
    t.getWorldQuaternion(targetQuaternion.current);
    offsetVec.current.set(...offset);
    computeChasePose(
      targetPosition.current,
      targetQuaternion.current,
      offsetVec.current,
      lookAhead,
      offsetSpace,
      desired.current,
      lookTarget.current,
      forward.current,
    );
    damp3(camera.position, desired.current, smoothing, delta);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
