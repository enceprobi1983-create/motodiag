import * as THREE from 'three';

export interface Engine3DController {
  root: THREE.Group;
  updateAnimation: (crankAngle: number) => void;
  applyHighlights: (selectedPartId: string | null, faultIds: string[], xray: boolean) => void;
  setExploded: (amount: number) => void;
  dispose: () => void;
}

const PART_MESH_GROUPS = ['busi', 'piston', 'katup', 'noken_as', 'rantai_keteng', 'kruk_as'] as const;
type EnginePartId = (typeof PART_MESH_GROUPS)[number];

export function buildEngine3DDiagram(): Engine3DController {
  const root = new THREE.Group();
  root.position.set(0, 0.15, 0);

  const partGroups: Record<EnginePartId, THREE.Group> = {
    busi: new THREE.Group(),
    piston: new THREE.Group(),
    katup: new THREE.Group(),
    noken_as: new THREE.Group(),
    rantai_keteng: new THREE.Group(),
    kruk_as: new THREE.Group(),
  };

  // Materials
  const glassCylinderMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const blockFinMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e9c,
    roughness: 0.45,
    metalness: 0.72,
  });

  const headMat = new THREE.MeshStandardMaterial({
    color: 0x2a5378,
    roughness: 0.42,
    metalness: 0.68,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const aluMat = new THREE.MeshStandardMaterial({
    color: 0xcfe8fa,
    roughness: 0.28,
    metalness: 0.88,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x8bb6d9,
    roughness: 0.3,
    metalness: 0.85,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e354d,
    roughness: 0.5,
    metalness: 0.7,
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.32,
    metalness: 0.82,
  });

  const sparkCoreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.2,
    roughness: 0.1,
    metalness: 0.1,
  });

  const chainMat = new THREE.MeshStandardMaterial({
    color: 0xd4a346,
    roughness: 0.38,
    metalness: 0.78,
  });

  // Base Crankcase Cradle (static background reference)
  const cradle = new THREE.Group();
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.96), darkSteelMat);
  basePlate.position.set(0, -0.02, 0);
  basePlate.receiveShadow = true;
  cradle.add(basePlate);

  // Translucent Cylinder Sleeve + Cooling Fins (cutaway look)
  const cylinderSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.05, 32, 1, true),
    glassCylinderMat,
  );
  cylinderSleeve.position.set(0, 1.02, 0);
  cylinderSleeve.renderOrder = 2;
  cradle.add(cylinderSleeve);

  // Half cooling fins on the back (-Z) so front cutaway view stays clear
  for (let i = 0; i < 6; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.032, 0.48), blockFinMat);
    fin.position.set(0, 0.68 + i * 0.13, -0.34);
    cradle.add(fin);
  }

  // Translucent Cylinder Head Housing
  const headDome = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.88), headMat);
  headDome.position.set(0, 1.82, 0);
  headDome.renderOrder = 2;
  cradle.add(headDome);

  // Intake & Exhaust stub ports
  const intakePort = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.42, 16), steelMat);
  intakePort.rotation.z = Math.PI / 2 - 0.25;
  intakePort.position.set(-0.72, 1.72, 0);
  cradle.add(intakePort);

  const exhaustPort = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.42, 16), darkSteelMat);
  exhaustPort.rotation.z = -(Math.PI / 2 - 0.25);
  exhaustPort.position.set(0.72, 1.72, 0);
  cradle.add(exhaustPort);

  root.add(cradle);

  // 1. Crankshaft & Flywheel (kruk_as)
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0, 0.46, 0);

  const mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.28, 20), steelMat);
  mainShaft.rotation.x = Math.PI / 2;
  crankPivot.add(mainShaft);

  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 32), darkSteelMat);
  flywheel.rotation.x = Math.PI / 2;
  flywheel.position.z = -0.38;
  crankPivot.add(flywheel);

  const webFront = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.08), steelMat);
  webFront.position.set(0, 0.08, 0.16);
  crankPivot.add(webFront);

  const webBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.08), steelMat);
  webBack.position.set(0, 0.08, -0.16);
  crankPivot.add(webBack);

  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 16), ringMat);
  crankPin.rotation.x = Math.PI / 2;
  const crankRadius = 0.24;
  crankPin.position.set(0, crankRadius, 0);
  crankPivot.add(crankPin);

  partGroups.kruk_as.add(crankPivot);
  root.add(partGroups.kruk_as);

  // 2. Piston & Connecting Rod (piston)
  const pistonAssembly = new THREE.Group();
  const pistonHead = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.32, 28), aluMat);
  pistonAssembly.add(pistonHead);

  // Compression & oil rings
  [0.11, 0.05, -0.01].forEach((ry) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.012, 8, 32), ringMat);
    r.rotation.x = Math.PI / 2;
    r.position.y = ry;
    pistonAssembly.add(r);
  });

  const wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.44, 14), steelMat);
  wristPin.rotation.x = Math.PI / 2;
  wristPin.position.y = -0.08;
  pistonAssembly.add(wristPin);

  const conRodLength = 0.72;
  const conRod = new THREE.Mesh(new THREE.BoxGeometry(0.09, conRodLength, 0.09), steelMat);
  partGroups.piston.add(pistonAssembly);
  partGroups.piston.add(conRod);
  root.add(partGroups.piston);

  // Combustion chamber glow disc (visualizes power stroke!)
  const combustionGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  combustionGlow.position.set(0, 1.48, 0);
  root.add(combustionGlow);

  // 3. Spark Plug (busi)
  const sparkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 16), aluMat);
  sparkBody.position.set(0, 2.15, 0);
  partGroups.busi.add(sparkBody);

  const sparkHex = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 6), steelMat);
  sparkHex.position.set(0, 2.02, 0);
  partGroups.busi.add(sparkHex);

  const sparkTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), sparkCoreMat);
  sparkTip.position.set(0, 1.66, 0);
  partGroups.busi.add(sparkTip);

  const sparkArcLight = new THREE.PointLight(0x38bdf8, 0, 2.2);
  sparkArcLight.position.set(0, 1.56, 0.15);
  partGroups.busi.add(sparkArcLight);
  root.add(partGroups.busi);

  // 4. Intake & Exhaust Valves (katup)
  const intakeValve = new THREE.Group();
  const inStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), aluMat);
  inStem.position.y = 0.22;
  const inDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.13, 0.05, 16), steelMat);
  intakeValve.add(inStem, inDisc);
  intakeValve.position.set(-0.24, 1.56, 0);
  intakeValve.rotation.z = 0.28;

  const exhaustValve = new THREE.Group();
  const exStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 10), aluMat);
  exStem.position.y = 0.22;
  const exDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 0.05, 16), ringMat);
  exhaustValve.add(exStem, exDisc);
  exhaustValve.position.set(0.24, 1.56, 0);
  exhaustValve.rotation.z = -0.28;

  partGroups.katup.add(intakeValve, exhaustValve);
  root.add(partGroups.katup);

  // 5. Camshaft (noken_as)
  const camPivot = new THREE.Group();
  camPivot.position.set(0, 2.04, 0.02);

  const camShaftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.96, 16), steelMat);
  camShaftBar.rotation.z = Math.PI / 2;
  camPivot.add(camShaftBar);

  // Two cam lobes
  const lobeIn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.19, 0.11), ringMat);
  lobeIn.position.set(-0.22, 0.05, 0);
  const lobeEx = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.19, 0.11), ringMat);
  lobeEx.position.set(0.22, -0.05, 0);
  camPivot.add(lobeIn, lobeEx);

  partGroups.noken_as.add(camPivot);
  root.add(partGroups.noken_as);

  // 6. Timing Chain & Sprockets (rantai_keteng)
  const camSprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 20), chainMat);
  camSprocket.rotation.x = Math.PI / 2;
  camSprocket.position.set(0.56, 2.04, 0.02);

  const crankSprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16), chainMat);
  crankSprocket.rotation.x = Math.PI / 2;
  crankSprocket.position.set(0.56, 0.46, 0.02);

  const chainLeft = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.58, 0.045), chainMat);
  chainLeft.position.set(0.42, 1.25, 0.02);
  chainLeft.rotation.z = -0.055;

  const chainRight = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.58, 0.045), chainMat);
  chainRight.position.set(0.7, 1.25, 0.02);
  chainRight.rotation.z = 0.055;

  partGroups.rantai_keteng.add(camSprocket, crankSprocket, chainLeft, chainRight);
  root.add(partGroups.rantai_keteng);

  // Tag clickable engine sub-parts for raycasting (layer 1)
  PART_MESH_GROUPS.forEach((partId) => {
    const grp = partGroups[partId];
    grp.userData.enginePartId = partId;
    grp.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.userData.enginePartId = partId;
        mesh.layers.enable(1);
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.userData.baseEmissive = mesh.material.emissive.getHex();
          mesh.userData.baseEmissiveIntensity = mesh.material.emissiveIntensity;
        }
      }
    });
  });

  const explodeOffsets: Record<EnginePartId, [number, number, number]> = {
    busi: [0, 0.55, 0],
    noken_as: [0, 0.42, -0.35],
    katup: [0, 0.25, 0.35],
    piston: [-0.45, 0.1, 0],
    rantai_keteng: [0.6, 0, 0.15],
    kruk_as: [0, -0.25, 0],
  };

  // 4-stroke cycle kinematics
  const updateAnimation = (crankAngle: number) => {
    // 0 .. 4π represents one full 4-stroke cycle
    const cycle = ((crankAngle % (Math.PI * 4)) + Math.PI * 4) % (Math.PI * 4);

    // Crankshaft rotates 1:1
    crankPivot.rotation.z = -crankAngle;

    // Crank pin world-relative coordinates in engine root
    const pinX = Math.sin(crankAngle) * crankRadius;
    const pinY = 0.46 + Math.cos(crankAngle) * crankRadius;

    // Piston moves strictly vertically along X=0
    const dx = pinX;
    const verticalTerm = Math.sqrt(Math.max(0.01, conRodLength * conRodLength - dx * dx));
    const wristY = pinY + verticalTerm;
    pistonAssembly.position.set(0, wristY + 0.08, 0);

    // Connecting rod midpoint & tilt angle
    const midX = pinX * 0.5;
    const midY = (pinY + wristY) * 0.5;
    conRod.position.set(midX, midY, 0);
    conRod.rotation.z = Math.atan2(pinX, wristY - pinY);

    // Camshaft & sprockets rotate at half crankshaft speed (1:2)
    camPivot.rotation.z = -crankAngle * 0.5;
    camSprocket.rotation.y = crankAngle * 0.5;
    crankSprocket.rotation.y = crankAngle;

    // Intake valve opens during Intake stroke (0 -> π)
    const inLift = cycle < Math.PI ? Math.sin(cycle) * 0.11 : 0;
    intakeValve.position.set(-0.24 + Math.sin(0.28) * inLift, 1.56 - Math.cos(0.28) * inLift, 0);

    // Exhaust valve opens during Exhaust stroke (3π -> 4π)
    const exLift = cycle > Math.PI * 3 ? Math.sin(cycle - Math.PI * 3) * 0.11 : 0;
    exhaustValve.position.set(0.24 - Math.sin(0.28) * exLift, 1.56 - Math.cos(0.28) * exLift, 0);

    // Spark plug fires near TDC compression (cycle ~ 2π)
    const distToSpark = Math.abs(cycle - Math.PI * 2);
    const sparkStrength = distToSpark < 0.28 ? 1 - distToSpark / 0.28 : 0;
    sparkCoreMat.emissiveIntensity = 0.2 + sparkStrength * 4.2;
    sparkArcLight.intensity = sparkStrength * 4.5;

    // Combustion expansion flash just after spark (2π -> 2.75π)
    const combMat = combustionGlow.material as THREE.MeshBasicMaterial;
    if (cycle >= Math.PI * 2 && cycle < Math.PI * 2.8) {
      const t = (cycle - Math.PI * 2) / (Math.PI * 0.8);
      combMat.opacity = (1 - t) * 0.58;
      combustionGlow.position.y = wristY + 0.28;
    } else {
      combMat.opacity = 0;
    }
  };

  const applyHighlights = (selectedPartId: string | null, faultIds: string[], xray: boolean) => {
    glassCylinderMat.opacity = xray ? 0.1 : 0.2;
    headMat.opacity = xray ? 0.22 : 0.52;

    PART_MESH_GROUPS.forEach((partId) => {
      const isSel = selectedPartId === partId;
      const isFault = faultIds.includes(partId);
      partGroups[partId].traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material instanceof THREE.MeshStandardMaterial && mesh.material !== sparkCoreMat) {
            if (isFault && isSel) {
              mesh.material.emissive.setHex(0xef4444);
              mesh.material.emissiveIntensity = 0.55;
            } else if (isFault) {
              mesh.material.emissive.setHex(0xf59e0b);
              mesh.material.emissiveIntensity = 0.36;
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
  };

  const setExploded = (amount: number) => {
    PART_MESH_GROUPS.forEach((partId) => {
      const [ox, oy, oz] = explodeOffsets[partId];
      partGroups[partId].position.set(ox * amount, oy * amount, oz * amount);
    });
  };

  const dispose = () => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  };

  updateAnimation(0);

  return {root, updateAnimation, applyHighlights, setExploded, dispose};
}
