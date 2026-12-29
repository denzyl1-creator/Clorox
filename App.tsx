/*
 * Placeholder game showing Functional Core, Imperative Shell:
 *
 * keyboard -> domain commands -> pure starterState step -> typed events
 *          -> R3F refs / HUD external-store snapshot / audio / particles
 *
 * Replace the brief-specific state, data, and presentation. Keep this boundary:
 * App.tsx does not decide scores, hits, stages, upgrades, wins, or losses.
 */

import { Suspense, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import SceneShell from './SceneShell';
import { ensureAudio, playCollect, playCombo, playDeath, playHit, playJump } from './audio';
import ChaseCamera from './game/ChaseCamera';
import { FloatingTexts, ScreenFlash } from './game/FloatingText';
import GameFlow from './game/GameFlow';
import { DEFAULT_SKY, makeDaylightRig } from './game/atmosphere';
import { installGameplayInspection } from './game/gameplayInspection';
import { installInput } from './game/input';
import {
  MAX_PARTICLES,
  burst,
  flash,
  floatWorldText,
  freeze,
  getParticles,
  resetJuice,
  shake,
  stepFreeze,
  stepParticles,
  stepShake,
} from './game/juice';
import { endRun, resettable, useGameFrame, useGamePhase } from './game/loop';
import { readStarterCommands } from './game/starterInput';
import { installStarterUiTest } from './game/starterUiTest';
import {
  STARTER_GRAVITY,
  STARTER_JUMP_SPEED,
  STARTER_MOVE_SPEED,
  STARTER_PLATFORMS,
  STARTER_ROUTES,
  STARTER_SUPPORTS,
  STARTER_PLAYER_HALF_HEIGHT,
  STARTER_PLAYER_RADIUS,
  STARTER_STAGES,
  STARTER_UPGRADES,
  type StarterEvent,
} from './game/starterState';
import { starterStore } from './game/starterStore';
import { groundAlbedoUrl } from './game/textures';

const PALETTE = {
  sky: DEFAULT_SKY,
  ground: '#c9c3b4',
  gridLine: '#b5aea0',
  gridEdge: '#a79e8c',
  platform: '#93a48f',
  player: '#dd6f3c',
  playerTrim: '#f4e6d2',
  pickup: '#efbc45',
  spark: '#ffd97a',
  hazard: '#ab4359',
};

const MAX_PICKUPS = Math.max(...STARTER_STAGES.map(({ quota }) => quota));
const MAX_HAZARDS = STARTER_STAGES.length;
const HAZARD_RADIUS = 0.7;
const playerRef = { current: null as THREE.Group | null };
const playerVisualRef = { current: null as THREE.Group | null };
const pickupRefs: (THREE.Mesh | null)[] = [];
const hazardRefs: (THREE.Mesh | null)[] = [];
const eventPosition = new THREE.Vector3();
const rollAxis = new THREE.Vector3();

function useStarterHud() {
  return useSyncExternalStore(
    starterStore.subscribeHud,
    starterStore.getHudSnapshot,
    starterStore.getHudSnapshot,
  );
}

function Ground({ map }: { map?: THREE.Texture }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow userData={{ gameScaffold: true }}>
      <planeGeometry args={[90, 90]} />
      <meshStandardMaterial
        map={map}
        color={map ? '#ffffff' : PALETTE.ground}
        roughness={0.96}
        metalness={0}
      />
    </mesh>
  );
}

function TexturedGround() {
  const albedo = useTexture(groundAlbedoUrl());
  useMemo(() => {
    albedo.wrapS = THREE.RepeatWrapping;
    albedo.wrapT = THREE.RepeatWrapping;
    albedo.repeat.set(18, 18);
    albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = 4;
  }, [albedo]);
  return <Ground map={albedo} />;
}

function WorldPresentation() {
  const { stage } = useStarterHud();
  const config = STARTER_STAGES[stage];
  return (
    <group>
      <Suspense fallback={<Ground />}>
        <TexturedGround />
      </Suspense>
      <gridHelper args={[64, 32, PALETTE.gridEdge, PALETTE.gridLine]} position={[0, 0.012, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[config.arenaRadius - 0.3, config.arenaRadius, 96]} />
        <meshBasicMaterial color={config.presentation.accent} transparent opacity={0.65} />
      </mesh>
      {STARTER_PLATFORMS.map((platform) => (
        <mesh
          key={platform.id}
          position={[platform.x, platform.h / 2, platform.z]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[platform.w, platform.h, platform.d]} />
          <meshStandardMaterial color={PALETTE.platform} roughness={0.88} metalness={0.02} />
        </mesh>
      ))}
    </group>
  );
}

function PlayerPresentation() {
  return (
    <group ref={playerRef}>
      <group ref={playerVisualRef}>
        <mesh position={[0, STARTER_PLAYER_HALF_HEIGHT, 0]} castShadow>
          <capsuleGeometry args={[STARTER_PLAYER_RADIUS, 0.5, 6, 16]} />
          <meshStandardMaterial color={PALETTE.player} roughness={0.5} metalness={0.05} />
        </mesh>
        <mesh position={[0, 1.48, 0]} castShadow>
          <sphereGeometry args={[0.18, 18, 12]} />
          <meshStandardMaterial
            color={PALETTE.playerTrim}
            roughness={0.4}
            metalness={0.05}
          />
        </mesh>
      </group>
    </group>
  );
}

function PickupPresentation() {
  return (
    <>
      {Array.from({ length: MAX_PICKUPS }, (_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pickupRefs[index] = mesh;
          }}
          visible={false}
          castShadow
        >
          <octahedronGeometry args={[0.36, 0]} />
          <meshStandardMaterial
            color={PALETTE.pickup}
            roughness={0.32}
            metalness={0.15}
            emissive={PALETTE.pickup}
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}
    </>
  );
}

function HazardPresentation() {
  return (
    <>
      {Array.from({ length: MAX_HAZARDS }, (_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            hazardRefs[index] = mesh;
          }}
          visible={false}
          castShadow
        >
          <icosahedronGeometry args={[HAZARD_RADIUS, 1]} />
          <meshStandardMaterial
            color={PALETTE.hazard}
            roughness={0.55}
            metalness={0.08}
            flatShading
          />
        </mesh>
      ))}
    </>
  );
}

function syncPresentation(time: number, dt: number): void {
  const state = starterStore.getState();
  const player = playerRef.current;
  if (player) {
    player.position.set(
      state.position.x,
      state.position.y - STARTER_PLAYER_HALF_HEIGHT,
      state.position.z,
    );
    const speed = Math.hypot(state.velocity.x, state.velocity.z);
    if (speed > 0.2) player.rotation.y = Math.atan2(state.velocity.x, state.velocity.z);
  }
  if (playerVisualRef.current) {
    playerVisualRef.current.visible =
      state.invulnerableFor <= 0 || Math.floor(time * 14) % 2 === 0;
  }

  for (let index = 0; index < MAX_PICKUPS; index += 1) {
    const mesh = pickupRefs[index];
    if (!mesh) continue;
    const pickup = state.pickups[index];
    mesh.visible = Boolean(pickup?.active);
    if (!pickup) continue;
    mesh.position.set(
      pickup.position[0],
      pickup.position[1] + 0.12 * (0.5 + 0.5 * Math.sin(time * 2.4 + index)),
      pickup.position[2],
    );
    mesh.rotation.set(0.35, time * 1.6 + index, 0);
  }

  for (let index = 0; index < MAX_HAZARDS; index += 1) {
    const mesh = hazardRefs[index];
    if (!mesh) continue;
    const hazard = state.hazards[index];
    mesh.visible = Boolean(hazard);
    if (!hazard) continue;
    const x = Math.cos(hazard.angle) * hazard.radius;
    const z = Math.sin(hazard.angle) * hazard.radius;
    mesh.position.set(x, HAZARD_RADIUS, z);
    if (dt > 0) {
      rollAxis.set(Math.cos(hazard.angle), 0, Math.sin(hazard.angle)).normalize();
      mesh.rotateOnWorldAxis(rollAxis, Math.abs(hazard.angularSpeed) * dt);
    }
  }
}

function consumeEvents(
  events: readonly StarterEvent[],
  camera: THREE.Camera,
  width: number,
  height: number,
): void {
  for (const event of events) {
    if (event.type === 'collect') {
      playCollect();
      burst(...event.position, PALETTE.spark, 12, 4.6);
      floatWorldText(
        `+${event.points}`,
        eventPosition.set(...event.position),
        camera,
        width,
        height,
        'score',
      );
      shake(0.12);
    } else if (event.type === 'hit') {
      playHit(0.4);
      flash('hit');
      shake(0.7);
      freeze(0.08);
      burst(...event.position, PALETTE.hazard, 14, 5.2);
    } else if (event.type === 'stage_changed') {
      playCombo();
      flash('score');
      shake(0.35);
      freeze(0.2);
    } else if (event.type === 'upgrade_chosen') {
      playJump();
    } else if (event.type === 'won') {
      playCombo();
      endRun();
    } else if (event.type === 'lost') {
      playDeath();
      endRun();
    }
  }
}

/**
 * The sole gameplay tick. It orders input, pure simulation, events, then view
 * synchronization. Other useFrame callbacks below animate presentation only.
 */
function SimulationRoot() {
  const { camera, size } = useThree();
  useEffect(() => {
    const reset = () => {
      starterStore.reset();
      resetJuice();
      syncPresentation(0, 0);
    };
    reset();
    return resettable(reset);
  }, []);

  useGameFrame((rawDt, time) => {
    const dt = stepFreeze(rawDt);
    if (dt > 0) starterStore.tick(readStarterCommands(), dt);
    consumeEvents(starterStore.drainEvents(), camera, size.width, size.height);
    syncPresentation(time, dt);
  });
  return null;
}

function Particles() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);
  useFrame((_state, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    stepParticles(Math.min(delta, 1 / 20));
    const particles = getParticles();
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      dummy.position.set(particle.x, particle.y, particle.z);
      dummy.rotation.set(particle.x * 3, particle.y * 3, particle.z * 3);
      dummy.scale.setScalar(
        particle.life > 0 ? particle.size * (particle.life / particle.ttl) : 0,
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color.setRGB(particle.r, particle.g, particle.b));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, MAX_PARTICLES]}
      frustumCulled={false}
      userData={{ gameScaffold: true }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.55} metalness={0} />
    </instancedMesh>
  );
}

function ShakeRig() {
  const { camera } = useThree();
  useFrame((_state, delta) => {
    camera.position.add(stepShake(Math.min(delta, 1 / 20)));
  });
  return null;
}

function Hud() {
  const state = useStarterHud();
  const health = Math.max(0, (state.health / state.maxHealth) * 100);
  return (
    <div className="hud">
      <div className="hud-bar">
        <div className="hud-panel">
          <div className="hud-score">SCORE {String(state.score).padStart(5, '0')}</div>
          <div className="hud-line">
            {STARTER_STAGES[state.stage].label} · {state.collected}/{state.quota} SHARDS
          </div>
        </div>
        <div className="hud-panel right">
          <div className="hud-line">{state.upgrades.length} UPGRADES</div>
          <div className="health-bar">
            <div
              className={`health-bar-fill${state.health <= 1 ? ' low' : ''}`}
              style={{ width: `${health}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function UpgradeChoice() {
  const state = useStarterHud();
  if (state.phase !== 'upgrade') return null;
  return (
    <div className="overlay" data-game-overlay="upgrade">
      <div className="overlay-card">
        <h2>CHOOSE YOUR TRADEOFF</h2>
        {state.offeredUpgrades.map((id) => {
          const upgrade = STARTER_UPGRADES.find((candidate) => candidate.id === id);
          return (
            <button
              key={id}
              type="button"
              data-game-action={`upgrade-${id}`}
              onClick={() => starterStore.dispatch({ type: 'choose_upgrade', id })}
            >
              {upgrade?.title}: {upgrade?.description}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const phase = useGamePhase();
  const hud = useStarterHud();
  const stage = STARTER_STAGES[hud.stage];

  useEffect(() => installInput(), []);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    return installStarterUiTest();
  }, []);
  useEffect(
    () =>
      installGameplayInspection(() => {
        const state = starterStore.getState();
        return {
          version: 1,
          player: {
            position: [state.position.x, state.position.y, state.position.z],
            radius: STARTER_PLAYER_RADIUS,
            halfHeight: STARTER_PLAYER_HALF_HEIGHT,
            velocity: [state.velocity.x, state.velocity.y, state.velocity.z],
          },
          supports: STARTER_SUPPORTS.map((support) => ({
            ...support,
            aabb: { min: [...support.aabb.min], max: [...support.aabb.max] },
          })),
          walls: [],
          physics: {
            gravity: STARTER_GRAVITY,
            jumpSpeed: STARTER_JUMP_SPEED,
            moveSpeed: STARTER_MOVE_SPEED,
          },
          controls: { forward: 'keyw', left: 'keya', right: 'keyd' },
          routes: STARTER_ROUTES.map((route) => ({
            ...route,
            via: [...route.via],
          })),
          settings: {
            spawnMaxGap: 0.08,
            spawnMaxPenetration: 0.03,
            clearanceMargin: 0.25,
          },
        };
      }),
    [],
  );

  const over = phase === 'gameover';
  const title = over
    ? hud.phase === 'won'
      ? 'Resonance Complete'
      : 'Signal Lost'
    : 'Placeholder Starter';
  const tagline = over
    ? `Finished with ${hud.score} points and ${hud.upgrades.length} chosen upgrades.`
    : 'WASD / arrows to move · Space to jump. Collect each signal, then choose a tradeoff.';

  return (
    <>
      <SceneShell
        controls={false}
        ground={false}
        lights={false}
        environment
        post
        background={stage.presentation.fog}
        fog={[stage.presentation.fog, 35, 92]}
        camera={{ position: [0, 6, 11], fov: 50 }}
      >
        {makeDaylightRig()}
        <WorldPresentation />
        <PlayerPresentation />
        <PickupPresentation />
        <HazardPresentation />
        <Particles />
        <SimulationRoot />
        <ChaseCamera
          target={playerRef}
          offset={[0, 6, 11]}
          smoothing={0.2}
          lookAhead={1.4}
        />
        <ShakeRig />
      </SceneShell>
      <GameFlow
        title={title}
        tagline={tagline}
        startLabel="Start"
        resultLabel="Play again"
        onStart={() => void ensureAudio()}
        hud={
          <>
            <Hud />
            <UpgradeChoice />
          </>
        }
      />
      <FloatingTexts />
      <ScreenFlash />
    </>
  );
}
