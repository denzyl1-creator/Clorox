/*
 * Player character — presentation only, primitives only, no assets.
 *
 * FACING: the model is authored front-toward local -Z. App.tsx sets
 * `rotation.y = cameraYaw + PI`, which maps local -Z onto (sin yaw, cos yaw) —
 * exactly the world direction `cameraRelativeMovement` sends the player on W.
 * Anything you add must point its front at -Z or the character walks backwards.
 * The visor and chest badge sit at -Z, the hood, pack and antenna at +Z, so the
 * pose reads both head-on and from the chase camera's over-the-shoulder view.
 *
 * Three nested groups, each written by exactly one system:
 *   bodyRef    simulation position + facing   (syncPresentation)
 *   visualRef  invulnerability blink          (syncPresentation, .visible only)
 *   rig        idle/run animation             (this file, transforms only)
 *
 * The rig derives its gait from how far bodyRef moved since the last frame, so
 * the animation neither reads nor writes simulation state.
 */

import { useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export interface PlayerCharacterColors {
  /** Jacket and sleeves — the main mass. */
  suit: string;
  /** Helmet and collar. The lightest value, so the head tops the silhouette. */
  trim: string;
  /** Trousers, gloves, pack. Breaks the suit up into readable blocks. */
  dark: string;
  /** Visor and boots. Keep it near-black: the visor is the facing cue. */
  visor: string;
  /** Badge and antenna tip. A spot colour, used twice and no more. */
  accent: string;
}

export interface PlayerCharacterProps {
  /** Group the simulation positions and rotates. */
  bodyRef: MutableRefObject<THREE.Group | null>;
  /** Group whose visibility the invulnerability blink toggles. */
  visualRef: MutableRefObject<THREE.Group | null>;
  colors: PlayerCharacterColors;
}

/** Ground speed that reads as a full run cycle, in world units per second. */
const RUN_SPEED = 8;
/** Above this the body was teleported (respawn, restart), not walked. */
const TELEPORT_SPEED = RUN_SPEED * 3;
const SIDES = [-1, 1] as const;

export default function PlayerCharacter({ bodyRef, visualRef, colors }: PlayerCharacterProps) {
  const rigRef = useRef<THREE.Group>(null);
  const legRefs = useRef<(THREE.Group | null)[]>([]);
  const armRefs = useRef<(THREE.Group | null)[]>([]);
  const previous = useRef(new THREE.Vector3());
  const gait = useRef(0);
  const stride = useRef(0);

  useFrame((state, delta) => {
    const body = bodyRef.current;
    const rig = rigRef.current;
    const dt = Math.min(delta, 1 / 20);
    if (!body || !rig || dt <= 0) return;

    const dx = body.position.x - previous.current.x;
    const dz = body.position.z - previous.current.z;
    previous.current.copy(body.position);
    const speed = Math.hypot(dx, dz) / dt;
    const target = speed > TELEPORT_SPEED ? 0 : Math.min(1, speed / RUN_SPEED);
    gait.current += (target - gait.current) * Math.min(1, dt * 12);

    stride.current += dt * (4 + 9 * gait.current);
    const swing = Math.sin(stride.current);

    for (let index = 0; index < SIDES.length; index += 1) {
      const sign = SIDES[index];
      const leg = legRefs.current[index];
      const arm = armRefs.current[index];
      if (leg) leg.rotation.x = swing * sign * 0.7 * gait.current;
      if (arm) arm.rotation.x = swing * -sign * 0.55 * gait.current;
    }

    const breath = Math.sin(state.clock.elapsedTime * 1.7) * 0.012;
    rig.position.y = Math.abs(swing) * 0.04 * gait.current + breath * (1 - gait.current);
    rig.rotation.x = -0.1 * gait.current;
  });

  return (
    <group ref={bodyRef}>
      <group ref={visualRef} userData={{ gameDiagnosticGroup: 'player-character' }}>
        <group ref={rigRef}>
          {SIDES.map((side, index) => (
            <group
              key={`leg-${side}`}
              ref={(group) => {
                legRefs.current[index] = group;
              }}
              position={[0.145 * side, 0.68, 0]}
            >
              <mesh position={[0, -0.275, 0]} castShadow>
                <boxGeometry args={[0.17, 0.55, 0.19]} />
                <meshStandardMaterial color={colors.dark} roughness={0.72} flatShading />
              </mesh>
              <mesh position={[0, -0.6, -0.05]} castShadow>
                <boxGeometry args={[0.22, 0.16, 0.36]} />
                <meshStandardMaterial color={colors.visor} roughness={0.62} flatShading />
              </mesh>
            </group>
          ))}

          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[0.42, 0.14, 0.3]} />
            <meshStandardMaterial color={colors.dark} roughness={0.68} flatShading />
          </mesh>
          <mesh position={[0, 0.94, 0]} castShadow>
            <boxGeometry args={[0.4, 0.3, 0.29]} />
            <meshStandardMaterial color={colors.suit} roughness={0.55} flatShading />
          </mesh>
          <mesh position={[0, 1.2, 0]} castShadow>
            <boxGeometry args={[0.46, 0.24, 0.33]} />
            <meshStandardMaterial color={colors.suit} roughness={0.55} flatShading />
          </mesh>
          <mesh position={[0, 1.2, -0.175]} castShadow>
            <boxGeometry args={[0.13, 0.13, 0.03]} />
            <meshStandardMaterial
              color={colors.accent}
              roughness={0.35}
              metalness={0.2}
              emissive={colors.accent}
              emissiveIntensity={0.25}
              flatShading
            />
          </mesh>

          {SIDES.map((side, index) => (
            <group
              key={`arm-${side}`}
              ref={(group) => {
                armRefs.current[index] = group;
              }}
              position={[0.335 * side, 1.3, 0]}
              rotation={[0, 0, 0.09 * side]}
            >
              <mesh position={[0, -0.15, 0]} castShadow>
                <boxGeometry args={[0.13, 0.3, 0.155]} />
                <meshStandardMaterial color={colors.suit} roughness={0.55} flatShading />
              </mesh>
              <mesh position={[0, -0.42, 0]} castShadow>
                <boxGeometry args={[0.145, 0.24, 0.17]} />
                <meshStandardMaterial color={colors.visor} roughness={0.66} flatShading />
              </mesh>
            </group>
          ))}

          <mesh position={[0, 1.35, 0]} castShadow>
            <boxGeometry args={[0.3, 0.08, 0.27]} />
            <meshStandardMaterial color={colors.trim} roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <sphereGeometry args={[0.2, 8, 6]} />
            <meshStandardMaterial color={colors.trim} roughness={0.45} flatShading />
          </mesh>
          <mesh position={[0, 1.58, 0.15]} castShadow>
            <boxGeometry args={[0.26, 0.2, 0.1]} />
            <meshStandardMaterial color={colors.suit} roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0, 1.55, -0.115]} castShadow>
            <boxGeometry args={[0.26, 0.11, 0.16]} />
            <meshStandardMaterial
              color={colors.visor}
              roughness={0.18}
              metalness={0.45}
              flatShading
            />
          </mesh>

          <mesh position={[0, 1.1, 0.225]} castShadow>
            <boxGeometry args={[0.34, 0.36, 0.17]} />
            <meshStandardMaterial color={colors.dark} roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0, 1.1, 0.318]} castShadow>
            <boxGeometry args={[0.1, 0.24, 0.02]} />
            <meshStandardMaterial
              color={colors.accent}
              roughness={0.4}
              metalness={0.15}
              flatShading
            />
          </mesh>
          <group position={[0.125, 1.22, 0.2]} rotation={[0.32, 0, 0]}>
            <mesh position={[0, 0.21, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.022, 0.42, 5]} />
              <meshStandardMaterial color={colors.dark} roughness={0.6} flatShading />
            </mesh>
            <mesh position={[0, 0.45, 0]} castShadow>
              <sphereGeometry args={[0.045, 6, 4]} />
              <meshStandardMaterial
                color={colors.accent}
                roughness={0.3}
                metalness={0.2}
                emissive={colors.accent}
                emissiveIntensity={0.45}
                flatShading
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
