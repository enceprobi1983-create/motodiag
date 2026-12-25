import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {ChevronDown, ChevronUp, Eye, Pause, Play, RotateCcw} from 'lucide-react';
import {BikeSpecProfile, BikeType, ComponentPart, ConditionAnimationState, Group3DId} from '../types';
import {buildEngine3DDiagram} from './engine3DBuilder';

interface Motorcycle3DViewerProps {
  bikeType: BikeType;
  bikeSpec?: BikeSpecProfile | null;
  conditionState?: ConditionAnimationState | null;
  parts: ComponentPart[];
  selectedPartId: string | null;
  highlightedFaultIds: string[];
  onSelectPart: (partId: string) => void;
  sceneMode?: 'bike' | 'engine';
  onSceneModeChange?: (mode: 'bike' | 'engine') => void;
}

type CameraPreset = 'threeQuarter' | 'side' | 'top' | 'engine';

const CAMERA_PRESETS: Record<CameraPreset, {pos: [number, number, number]; target: [number, number, number]; label: string}> = {
  threeQuarter: {pos: [3.2, 1.85, 3.3], target: [0, 0.85, 0], label: '3/4 Depan'},
  side: {pos: [0, 1.15, 4.4], target: [0, 0.85, 0], label: 'Samping'},
  top: {pos: [0.1, 4.6, 1.2], target: [0, 0.7, 0], label: 'Atas'},
  engine: {pos: [1.55, 1.05, 1.95], target: [0.05, 0.72, 0], label: 'Fokus Mesin'},
};

const GROUP_EXPLODE_OFFSET: Record<Group3DId, [number, number, number]> = {
  front_wheel_brake: [-0.8, 0, 0],
  rear_wheel_brake: [0.85, 0, 0],
  front_fork: [-0.45, 0.45, 0],
  rear_suspension: [0.45, 0.45, 0.35],
  engine_core: [0, -0.05, 0],
  transmission_box: [0.35, 0, 0.55],
  electrical_core: [-0.05, 0.65, -0.35],
  fuel_intake: [0.1, 0.82, 0],
  exhaust: [0.4, -0.18, -0.58],
  headlight: [-0.85, 0.65, 0],
};

// Reusable math helpers outside animation loop (zero GC)
const _pointer = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildWheelGroup(radius: number, tireTube: number, isFront: boolean): THREE.Group {
  const wheel = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x162436,
    roughness: 0.88,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x6ea8d4,
    roughness: 0.34,
    metalness: 0.78,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xcfe8fa,
    roughness: 0.25,
    metalness: 0.9,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.4,
    metalness: 0.45,
  });

  const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, tireTube, 18, 40), tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius - tireTube * 0.65, 0.032, 10, 32), rimMat);
  wheel.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 16), rimMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  // 5 alloy spokes
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, radius * 1.38, 0.032), rimMat);
    spoke.rotation.z = (i * Math.PI) / 5;
    wheel.add(spoke);
  }

  // Disc rotor & caliper
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.014, 28), discMat);
  disc.rotation.x = Math.PI / 2;
  disc.position.z = isFront ? 0.095 : -0.095;
  wheel.add(disc);

  if (isFront) {
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), caliperMat);
    caliper.position.set(radius * 0.36, 0.08, 0.095);
    wheel.add(caliper);
  }

  return wheel;
}

function buildMotorcycleAssembly(bikeType: BikeType) {
  const root = new THREE.Group();
  const subGroups: Record<Group3DId, THREE.Group> = {
    front_wheel_brake: new THREE.Group(),
    rear_wheel_brake: new THREE.Group(),
    front_fork: new THREE.Group(),
    rear_suspension: new THREE.Group(),
    engine_core: new THREE.Group(),
    transmission_box: new THREE.Group(),
    electrical_core: new THREE.Group(),
    fuel_intake: new THREE.Group(),
    exhaust: new THREE.Group(),
    headlight: new THREE.Group(),
  };

  const bodyMaterials: THREE.MeshPhysicalMaterial[] = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e9c,
    roughness: 0.42,
    metalness: 0.65,
  });
  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: bikeType === 'sport' ? 0x1e6091 : bikeType === 'bebek' ? 0x1d4e78 : 0x19537d,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    transparent: false,
    opacity: 1,
  });
  bodyMaterials.push(bodyPaintMat);

  const engineAluMat = new THREE.MeshStandardMaterial({
    color: 0x9ec5e2,
    roughness: 0.36,
    metalness: 0.82,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x20354f,
    roughness: 0.55,
    metalness: 0.6,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x0f1f33,
    roughness: 0.92,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbeeff,
    roughness: 0.14,
    metalness: 0.95,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.1,
  });

  const wheelY = bikeType === 'matic' ? 0.39 : 0.44;
  const frontX = bikeType === 'sport' ? -1.06 : -0.96;
  const rearX = bikeType === 'sport' ? 1.06 : 0.98;
  const wheelRadius = bikeType === 'matic' ? 0.31 : 0.36;
  const tireTube = bikeType === 'sport' ? 0.085 : 0.07;

  // Front Wheel
  const fw = buildWheelGroup(wheelRadius, tireTube, true);
  fw.position.set(frontX, wheelY, 0);
  subGroups.front_wheel_brake.add(fw);

  // Rear Wheel
  const rw = buildWheelGroup(wheelRadius, tireTube, false);
  rw.position.set(rearX, wheelY, 0);
  subGroups.rear_wheel_brake.add(rw);

  // Front Forks + Handlebar
  const forkGroup = subGroups.front_fork;
  [-0.12, 0.12].forEach((zOff) => {
    const forkLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.88, 12), chromeMat);
    forkLeg.position.set(frontX + 0.16, wheelY + 0.36, zOff);
    forkLeg.rotation.z = -0.38;
    forkLeg.castShadow = true;
    forkGroup.add(forkLeg);
  });
  const tripleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.32), darkMetalMat);
  tripleClamp.position.set(frontX + 0.3, wheelY + 0.72, 0);
  forkGroup.add(tripleClamp);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 12), darkMetalMat);
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(frontX + 0.33, bikeType === 'sport' ? 1.08 : 1.24, 0);
  forkGroup.add(handlebar);

  // Master cylinder box on right handlebar
  const masterCyl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.06), chromeMat);
  masterCyl.position.set(frontX + 0.31, (bikeType === 'sport' ? 1.12 : 1.28), 0.24);
  forkGroup.add(masterCyl);

  // Headlight assembly
  const head = subGroups.headlight;
  const cowl = new THREE.Mesh(
    new THREE.BoxGeometry(bikeType === 'sport' ? 0.38 : 0.26, 0.22, bikeType === 'sport' ? 0.42 : 0.32),
    bodyPaintMat,
  );
  cowl.position.set(frontX + 0.24, bikeType === 'sport' ? 1.06 : 1.12, 0);
  cowl.rotation.z = 0.25;
  head.add(cowl);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.24), lampMat);
  lens.position.set(frontX + 0.06, bikeType === 'sport' ? 1.04 : 1.1, 0);
  head.add(lens);

  // Frame spine + Outer body shell
  const bodyShellGroup = new THREE.Group();
  const spine = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.12), frameMat);
  spine.position.set(0.02, bikeType === 'matic' ? 0.56 : 0.88, 0);
  spine.rotation.z = bikeType === 'matic' ? 0.08 : -0.18;
  bodyShellGroup.add(spine);

  if (bikeType === 'matic') {
    // Floorboard
    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.44), darkMetalMat);
    floor.position.set(-0.22, 0.42, 0);
    bodyShellGroup.add(floor);
    // Front shield
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.44), bodyPaintMat);
    shield.position.set(-0.56, 0.78, 0);
    shield.rotation.z = -0.25;
    bodyShellGroup.add(shield);
    // Rear body fairing
    const rearFairing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.46), bodyPaintMat);
    rearFairing.position.set(0.56, 0.84, 0);
    rearFairing.castShadow = true;
    bodyShellGroup.add(rearFairing);
  } else if (bikeType === 'bebek') {
    const legShield = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.42), bodyPaintMat);
    legShield.position.set(-0.52, 0.78, 0);
    legShield.rotation.z = -0.28;
    bodyShellGroup.add(legShield);
    const rearTail = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.34), bodyPaintMat);
    rearTail.position.set(0.54, 0.88, 0);
    bodyShellGroup.add(rearTail);
  } else {
    // Sport full fairing
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 0.48), bodyPaintMat);
    nose.position.set(-0.36, 0.78, 0);
    nose.rotation.z = -0.18;
    nose.castShadow = true;
    bodyShellGroup.add(nose);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.22, 0.34), bodyPaintMat);
    tail.position.set(0.68, 1.06, 0);
    tail.rotation.z = 0.28;
    bodyShellGroup.add(tail);
  }

  // Seat
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(bikeType === 'sport' ? 0.64 : 0.84, 0.11, 0.34),
    seatMat,
  );
  seat.position.set(bikeType === 'sport' ? 0.38 : 0.44, bikeType === 'sport' ? 0.98 : 1.02, 0);
  seat.rotation.z = bikeType === 'sport' ? 0.08 : 0.03;
  bodyShellGroup.add(seat);
  root.add(bodyShellGroup);

  // Fuel Tank / Intake
  const fuel = subGroups.fuel_intake;
  const tank = new THREE.Mesh(
    new THREE.BoxGeometry(bikeType === 'sport' ? 0.58 : 0.38, bikeType === 'sport' ? 0.34 : 0.22, bikeType === 'sport' ? 0.4 : 0.28),
    bikeType === 'sport' ? bodyPaintMat : new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.4, metalness: 0.5}),
  );
  tank.position.set(bikeType === 'sport' ? -0.1 : 0.52, bikeType === 'sport' ? 1.06 : 0.78, 0);
  fuel.add(tank);
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.22), darkMetalMat);
  airbox.position.set(bikeType === 'matic' ? 0.56 : -0.18, 0.66, 0.1);
  fuel.add(airbox);

  // Engine Core
  const engine = subGroups.engine_core;
  const crankcase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.36), engineAluMat);
  crankcase.position.set(bikeType === 'matic' ? 0.32 : -0.02, 0.46, 0);
  crankcase.castShadow = true;
  engine.add(crankcase);

  const cylinder = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.28), engineAluMat);
  cylinder.position.set(bikeType === 'matic' ? 0.14 : -0.08, 0.68, 0);
  cylinder.rotation.z = bikeType === 'matic' ? 1.1 : bikeType === 'bebek' ? 1.3 : 0.25;
  engine.add(cylinder);

  // Spark plug accent on top of cylinder head
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 10), chromeMat);
  plug.position.set(bikeType === 'matic' ? 0.04 : -0.12, bikeType === 'sport' ? 0.84 : 0.72, 0.1);
  engine.add(plug);

  // Radiator for Matic / Sport
  if (bikeType === 'sport' || bikeType === 'matic') {
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.3), darkMetalMat);
    rad.position.set(bikeType === 'sport' ? -0.42 : 0.3, 0.54, bikeType === 'matic' ? -0.19 : 0);
    engine.add(rad);
  }

  // Transmission Box (CVT for Matic, Chain + Clutch cover for Bebek/Sport)
  const trans = subGroups.transmission_box;
  if (bikeType === 'matic') {
    const cvtBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.16), engineAluMat);
    cvtBody.position.set(0.64, 0.42, 0.22);
    trans.add(cvtBody);
    const variator = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 18), darkMetalMat);
    variator.rotation.x = Math.PI / 2;
    variator.position.set(0.4, 0.42, 0.22);
    trans.add(variator);
    const clutchBell = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 18), darkMetalMat);
    clutchBell.rotation.x = Math.PI / 2;
    clutchBell.position.set(0.92, 0.42, 0.22);
    trans.add(clutchBell);
  } else {
    const clutchCover = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), engineAluMat);
    clutchCover.rotation.x = Math.PI / 2;
    clutchCover.position.set(0.12, 0.46, 0.21);
    trans.add(clutchCover);
    const chainTop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.032, 0.04), chromeMat);
    chainTop.position.set(0.56, 0.48, 0.18);
    trans.add(chainTop);
    const chainBot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.032, 0.04), chromeMat);
    chainBot.position.set(0.56, 0.36, 0.18);
    trans.add(chainBot);
    const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18), chromeMat);
    sprocket.rotation.x = Math.PI / 2;
    sprocket.position.set(rearX, wheelY, 0.18);
    trans.add(sprocket);
  }

  // Rear Suspension
  const rearSusp = subGroups.rear_suspension;
  const springMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.32,
    metalness: 0.65,
  });
  if (bikeType === 'sport') {
    const mono = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 14), springMat);
    mono.position.set(0.46, 0.66, 0);
    mono.rotation.z = 0.52;
    rearSusp.add(mono);
  } else {
    const zPositions = bikeType === 'matic' ? [0.22] : [-0.2, 0.2];
    zPositions.forEach((zOff) => {
      const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.44, 12), springMat);
      shock.position.set(0.84, 0.64, zOff);
      shock.rotation.z = 0.24;
      rearSusp.add(shock);
    });
  }

  // Electrical Core (Battery, ECU, Regulator)
  const elec = subGroups.electrical_core;
  const battery = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.16, 0.14),
    new THREE.MeshStandardMaterial({color: 0x0ea5e9, roughness: 0.38, metalness: 0.45}),
  );
  battery.position.set(bikeType === 'matic' ? -0.2 : 0.28, bikeType === 'matic' ? 0.5 : 0.78, 0);
  elec.add(battery);
  const ecu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.12), darkMetalMat);
  ecu.position.set(bikeType === 'matic' ? -0.38 : 0.1, 0.86, 0.12);
  elec.add(ecu);

  // Exhaust Pipe & Muffler
  const exhaust = subGroups.exhaust;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12), chromeMat);
  pipe.rotation.z = Math.PI / 2 - 0.1;
  pipe.position.set(0.42, 0.3, -0.24);
  exhaust.add(pipe);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.58, 16), darkMetalMat);
  muffler.rotation.z = Math.PI / 2 - 0.24;
  muffler.position.set(0.95, bikeType === 'sport' ? 0.58 : 0.46, -0.26);
  muffler.castShadow = true;
  exhaust.add(muffler);

  // Tag meshes with groupId for raycasting
  (Object.keys(subGroups) as Group3DId[]).forEach((groupId) => {
    const grp = subGroups[groupId];
    grp.userData.groupId = groupId;
    grp.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.userData.groupId = groupId;
        mesh.layers.enable(1);
        // Save base material clone reference for highlight tinting
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.userData.baseEmissive = mesh.material.emissive.getHex();
          mesh.userData.baseEmissiveIntensity = mesh.material.emissiveIntensity;
        }
      }
    });
    root.add(grp);
  });

  return {root, subGroups, bodyMaterials};
}

export function Motorcycle3DViewer({
  bikeType,
  bikeSpec,
  conditionState,
  parts,
  selectedPartId,
  highlightedFaultIds,
  onSelectPart,
  sceneMode: controlledSceneMode,
  onSceneModeChange,
}: Motorcycle3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [internalSceneMode, setInternalSceneMode] = useState<'bike' | 'engine'>('bike');
  const sceneMode = controlledSceneMode ?? internalSceneMode;
  const setSceneMode = (m: 'bike' | 'engine') => {
    setInternalSceneMode(m);
    onSceneModeChange?.(m);
  };

  const [exploded, setExploded] = useState(0);
  const [xrayMode, setXrayMode] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('threeQuarter');
  const [enginePlaying, setEnginePlaying] = useState(true);
  const [engineSpeed, setEngineSpeed] = useState(0.8);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef({
    sceneMode,
    exploded: 0,
    xrayMode: false,
    enginePlaying: true,
    engineSpeed: 0.8,
    bikeType,
    selectedPartId,
    highlightedFaultIds,
    conditionEffect: conditionState?.effect ?? 'normal',
    parts,
    onSelectPart,
  });
  stateRef.current = {
    sceneMode,
    exploded,
    xrayMode,
    enginePlaying,
    engineSpeed,
    bikeType,
    selectedPartId,
    highlightedFaultIds,
    conditionEffect: conditionState?.effect ?? 'normal',
    parts,
    onSelectPart,
  };

  const sceneApiRef = useRef<{
    setCameraPreset: (preset: CameraPreset) => void;
    requestRender: () => void;
    rebuildBike: (type: BikeType) => void;
    updateSceneMode: (mode: 'bike' | 'engine') => void;
    updateHighlights: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Peramban tidak mendukung WebGL 3D. Silakan gunakan mode Diagram 2D atau Cutaway.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b192c);
    scene.fog = new THREE.FogExp2(0x0b192c, 0.085);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      38,
      (container.clientWidth || 640) / (container.clientHeight || 480),
      0.1,
      50,
    );
    camera.position.set(...CAMERA_PRESETS.threeQuarter.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.threeQuarter.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.8;
    controls.maxDistance = 8;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    // Balanced 3-point warm/cool studio rig
    const hemiLight = new THREE.HemisphereLight(0x9bc4e2, 0x0b192c, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    keyLight.position.set(4, 6, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rimLight.position.set(-4, 3, -3.5);
    scene.add(rimLight);

    // Blueprint ground grid + contact shadow circle
    const grid = new THREE.GridHelper(12, 24, 0x38bdf8, 0x1e4068);
    (grid.material as THREE.Material).opacity = 0.35;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).polygonOffset = true;
    (grid.material as THREE.Material).polygonOffsetFactor = -1;
    (grid.material as THREE.Material).polygonOffsetUnits = -1;
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 32),
      new THREE.MeshBasicMaterial({color: 0x040b14, transparent: true, opacity: 0.48, depthWrite: false}),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    let assembly = buildMotorcycleAssembly(stateRef.current.bikeType);
    scene.add(assembly.root);

    const engineDiagram = buildEngine3DDiagram();
    engineDiagram.root.visible = stateRef.current.sceneMode === 'engine';
    assembly.root.visible = stateRef.current.sceneMode === 'bike';
    scene.add(engineDiagram.root);

    let crankAngle = 0;
    let currentExplode = 0;
    let cameraAnimating = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickTime = performance.now();

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const applyHighlights = () => {
      const {selectedPartId: selId, highlightedFaultIds: faultIds, parts: currentParts, xrayMode: xr} = stateRef.current;
      const selPart = currentParts.find((p) => p.id === selId);
      const faultGroups = new Set<Group3DId>();
      faultIds.forEach((fid) => {
        const p = currentParts.find((cp) => cp.id === fid);
        if (p) faultGroups.add(p.group3D);
      });

      assembly.bodyMaterials.forEach((mat) => {
        mat.transparent = xr;
        mat.opacity = xr ? 0.28 : 1;
        mat.depthWrite = !xr;
        mat.needsUpdate = true;
      });

      (Object.keys(assembly.subGroups) as Group3DId[]).forEach((groupId) => {
        const isSel = selPart?.group3D === groupId;
        const isFault = faultGroups.has(groupId);
        assembly.subGroups[groupId].traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            if (mesh.material instanceof THREE.MeshStandardMaterial) {
              if (isFault && isSel) {
                mesh.material.emissive.setHex(0xef4444);
                mesh.material.emissiveIntensity = 0.52;
              } else if (isFault) {
                mesh.material.emissive.setHex(0xf59e0b);
                mesh.material.emissiveIntensity = 0.38;
              } else if (isSel) {
                mesh.material.emissive.setHex(0x38bdf8);
                mesh.material.emissiveIntensity = 0.45;
              } else {
                mesh.material.emissive.setHex(mesh.userData.baseEmissive ?? 0x000000);
                mesh.material.emissiveIntensity = mesh.userData.baseEmissiveIntensity ?? 0;
              }
            }
          }
        });
      });

      engineDiagram.applyHighlights(selId, faultIds, xr);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTickTime) / 1000, 0.1);
        lastTickTime = now;

        let needsMore = false;

        // Smooth damped exploded view
        const targetExp = stateRef.current.exploded;
        if (Math.abs(currentExplode - targetExp) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExp, 7, delta);
          needsMore = true;
        } else {
          currentExplode = targetExp;
        }

        const effect = stateRef.current.conditionEffect;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);

        if (stateRef.current.sceneMode === 'engine') {
          engineDiagram.setExploded(currentExplode);
          if (stateRef.current.enginePlaying) {
            const misfireFactor =
              effect === 'spark_misfire'
                ? Math.sin(now * 0.023) > 0.35
                  ? 0.25
                  : 1.25
                : 1;
            crankAngle += delta * stateRef.current.engineSpeed * 5.2 * misfireFactor;
            engineDiagram.updateAnimation(crankAngle);
            needsMore = true;
          }
          if (effect === 'vibration') {
            engineDiagram.root.position.set(
              Math.sin(now * 0.05) * 0.015,
              0.15 + Math.cos(now * 0.06) * 0.012,
              0,
            );
            needsMore = true;
          } else {
            engineDiagram.root.position.set(0, 0.15, 0);
          }
        } else {
          (Object.keys(assembly.subGroups) as Group3DId[]).forEach((groupId) => {
            const [ox, oy, oz] = GROUP_EXPLODE_OFFSET[groupId];
            let jx = 0;
            let jy = 0;
            if (effect === 'vibration' && (groupId === 'engine_core' || groupId === 'transmission_box')) {
              jx = Math.sin(now * 0.055) * 0.018;
              jy = Math.cos(now * 0.067) * 0.014;
              needsMore = true;
            }
            assembly.subGroups[groupId].position.set(
              ox * currentExplode + jx,
              oy * currentExplode + jy,
              oz * currentExplode,
            );
          });

          if (effect === 'overheat' || effect === 'electrical_flicker' || effect === 'brake_fade') {
            const targetGroup: Group3DId =
              effect === 'overheat'
                ? 'engine_core'
                : effect === 'electrical_flicker'
                  ? 'headlight'
                  : 'front_wheel_brake';
            const glowHex = effect === 'overheat' ? 0xf97316 : effect === 'brake_fade' ? 0xef4444 : 0x38bdf8;
            const glowIntensity =
              effect === 'electrical_flicker'
                ? (Math.sin(now * 0.03) > 0 ? 0.95 : 0.05)
                : 0.25 + pulse * 0.7;
            assembly.subGroups[targetGroup].traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                const m = child as THREE.Mesh;
                if (m.material instanceof THREE.MeshStandardMaterial) {
                  m.material.emissive.setHex(glowHex);
                  m.material.emissiveIntensity = glowIntensity;
                }
              }
            });
            needsMore = true;
          }
        }

        // Smooth camera preset transition
        if (cameraAnimating) {
          camera.position.lerp(_targetCamPos, 1 - Math.exp(-7 * delta));
          controls.target.lerp(_targetLookAt, 1 - Math.exp(-7 * delta));
          if (
            camera.position.distanceTo(_targetCamPos) < 0.02 &&
            controls.target.distanceTo(_targetLookAt) < 0.02
          ) {
            cameraAnimating = false;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const setCameraPreset = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      _targetCamPos.set(...cfg.pos);
      _targetLookAt.set(...cfg.target);
      cameraAnimating = true;
      requestRender();
    };

    const updateSceneMode = (mode: 'bike' | 'engine') => {
      assembly.root.visible = mode === 'bike';
      engineDiagram.root.visible = mode === 'engine';
      if (mode === 'engine') {
        _targetCamPos.set(1.9, 2.0, 3.25);
        _targetLookAt.set(0.05, 1.15, 0);
      } else {
        _targetCamPos.set(...CAMERA_PRESETS.threeQuarter.pos);
        _targetLookAt.set(...CAMERA_PRESETS.threeQuarter.target);
      }
      cameraAnimating = true;
      applyHighlights();
      requestRender();
    };

    const rebuildBike = (type: BikeType) => {
      scene.remove(assembly.root);
      assembly.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      assembly = buildMotorcycleAssembly(type);
      assembly.root.visible = stateRef.current.sceneMode === 'bike';
      scene.add(assembly.root);
      applyHighlights();
      requestRender();
    };

    sceneApiRef.current = {
      setCameraPreset,
      requestRender,
      rebuildBike,
      updateSceneMode,
      updateHighlights: () => {
        applyHighlights();
        requestRender();
      },
    };

    controls.addEventListener('start', () => {
      cameraAnimating = false;
    });
    controls.addEventListener('change', requestRender);

    // Raycast click vs drag detection
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const activeTargets = stateRef.current.sceneMode === 'engine' ? engineDiagram.root.children : assembly.root.children;
      const hits = raycaster.intersectObjects(activeTargets, true);
      if (hits.length > 0) {
        if (stateRef.current.sceneMode === 'engine') {
          const enginePartId = hits[0].object.userData.enginePartId as string | undefined;
          if (enginePartId) stateRef.current.onSelectPart(enginePartId);
        } else {
          const hitGroupId = hits[0].object.userData.groupId as Group3DId | undefined;
          if (hitGroupId) {
            const {parts: curParts, highlightedFaultIds: hIds, onSelectPart: cb} = stateRef.current;
            const matchedFault = curParts.find((p) => p.group3D === hitGroupId && hIds.includes(p.id));
            const fallbackPart = curParts.find((p) => p.group3D === hitGroupId);
            const chosen = matchedFault ?? fallbackPart;
            if (chosen) cb(chosen.id);
          }
        }
      }
    };

    let lastMoveCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 70) return;
      lastMoveCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const activeTargets = stateRef.current.sceneMode === 'engine' ? engineDiagram.root.children : assembly.root.children;
      const hits = raycaster.intersectObjects(activeTargets, true);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Koneksi grafis 3D terputus sementara.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          setDockOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    applyHighlights();
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      assembly.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      engineDiagram.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild geometry when bike type changes
  const prevBikeRef = useRef(bikeType);
  useEffect(() => {
    if (prevBikeRef.current !== bikeType) {
      prevBikeRef.current = bikeType;
      sceneApiRef.current?.rebuildBike(bikeType);
    }
  }, [bikeType]);

  // Switch between full motorcycle and animated 3D engine cutaway
  useEffect(() => {
    sceneApiRef.current?.updateSceneMode(sceneMode);
  }, [sceneMode]);

  // Update highlights & exploded view cleanly
  useEffect(() => {
    sceneApiRef.current?.updateHighlights();
  }, [selectedPartId, highlightedFaultIds, xrayMode]);

  useEffect(() => {
    sceneApiRef.current?.updateHighlights();
    sceneApiRef.current?.requestRender();
  }, [exploded, enginePlaying, engineSpeed, conditionState?.effect]);

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneApiRef.current?.setCameraPreset(preset);
  };

  if (webglError) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[420px] rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#0b192c] p-8 text-center">
        <p className="text-sm text-[#f0f7ff] font-medium mb-2">{webglError}</p>
        <p className="text-xs text-[#9bc4e2]">
          Gunakan mode 2D X-Ray atau Cutaway untuk inspeksi komponen interaktif.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[440px] lg:min-h-[520px] rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#0b192c] overflow-hidden">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="w-full h-full min-h-[440px] lg:min-h-[520px]" />

      {/* Minimal top-left helper text & 3D sub-mode switcher (solid surface, no backdrop-blur) */}
      <div className="absolute top-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-10 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-md bg-[rgba(11,25,44,0.92)] border border-[rgba(148,197,255,0.2)]">
          <button
            onClick={() => setSceneMode('bike')}
            className={`px-3 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
              sceneMode === 'bike'
                ? 'bg-[#38bdf8] text-[#071525]'
                : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            Motor Utuh
          </button>
          <button
            onClick={() => setSceneMode('engine')}
            className={`px-3 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
              sceneMode === 'engine'
                ? 'bg-[#38bdf8] text-[#071525]'
                : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            Diagram Mesin 3D
          </button>
        </div>

        <div className="px-3 py-1.5 rounded-md bg-[rgba(11,25,44,0.88)] border border-[rgba(148,197,255,0.16)] text-[11px] text-[#9bc4e2]">
          {conditionState?.effect && conditionState.effect !== 'normal'
            ? `Kondisi: ${conditionState.statusLabel}`
            : bikeSpec
              ? `${bikeSpec.brand} ${bikeSpec.model} · Seret putar / klik komponen`
              : sceneMode === 'engine'
                ? 'Klik busi, piston, katup, noken as, atau kruk as'
                : 'Seret untuk putar · Gulir untuk zoom · Klik bagian motor'}
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(94%,820px)] flex flex-col items-center z-10">
        <button
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[rgba(16,36,62,0.94)] border border-b-0 border-[rgba(148,197,255,0.2)] text-[11px] font-medium text-[#9bc4e2] hover:text-[#f0f7ff] transition-colors"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Sembunyikan Kontrol (H)' : 'Tampilkan Kontrol 3D (H)'}
        </button>

        {dockOpen && (
          <div className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[rgba(16,36,62,0.94)] border border-[rgba(148,197,255,0.2)] shadow-xl">
            {/* Exploded View Slider */}
            <label className="flex items-center gap-2 text-xs text-[#f0f7ff] whitespace-nowrap">
              <span className="text-[#9bc4e2]">Pecah</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={exploded}
                onChange={(e) => setExploded(Number(e.target.value))}
                className="w-20 accent-[#38bdf8] cursor-pointer"
                aria-label="Pecah komponen 3D"
              />
              <span className="font-mono text-[11px] text-[#7dd3fc] tabular-nums w-8">
                {Math.round(exploded * 100)}%
              </span>
            </label>

            {sceneMode === 'engine' ? (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setEnginePlaying((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap"
                >
                  {enginePlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {enginePlaying ? 'Jeda' : 'Putar'}
                </button>
                <label className="flex items-center gap-2 text-xs text-[#f0f7ff] whitespace-nowrap">
                  <span className="text-[#9bc4e2]">RPM</span>
                  <input
                    type="range"
                    min={0.2}
                    max={2.2}
                    step={0.1}
                    value={engineSpeed}
                    onChange={(e) => setEngineSpeed(Number(e.target.value))}
                    className="w-20 accent-[#38bdf8] cursor-pointer"
                    aria-label="Kecepatan simulasi mesin"
                  />
                  <span className="font-mono text-[11px] text-[#7dd3fc] tabular-nums w-12">
                    {Math.round(engineSpeed * 1000)} rpm
                  </span>
                </label>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => handlePreset(key)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      activePreset === key
                        ? 'bg-[#38bdf8] text-[#071525]'
                        : 'text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#1e3d66]'
                    }`}
                  >
                    {CAMERA_PRESETS[key].label}
                  </button>
                ))}
              </div>
            )}

            {/* X-Ray & Reset */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setXrayMode((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                  xrayMode
                    ? 'border-[#38bdf8] bg-[#38bdf8]/20 text-[#7dd3fc]'
                    : 'border-[rgba(148,197,255,0.2)] text-[#9bc4e2] hover:text-[#f0f7ff]'
                }`}
              >
                <Eye className="w-3 h-3" />
                X-Ray
              </button>
              <button
                onClick={() => {
                  setExploded(0);
                  setXrayMode(false);
                  if (sceneMode === 'engine') {
                    setEngineSpeed(0.8);
                    setEnginePlaying(true);
                    sceneApiRef.current?.updateSceneMode('engine');
                  } else {
                    handlePreset('threeQuarter');
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-[rgba(148,197,255,0.2)] text-[#9bc4e2] hover:text-[#f0f7ff] transition-colors whitespace-nowrap shrink-0"
                title="Reset kamera dan tampilan"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
