import * as THREE from 'three';
import { OperativeSkin } from '../data/skins';

export type EnemyArchetype =
  | 'trooper'
  | 'striker'
  | 'enforcer'
  | 'boss_vex'
  | 'boss_reaper'
  | 'boss_overlord';

export interface ArticulatedHumanoid {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  leftShin: THREE.Group;
  rightLeg: THREE.Group;
  rightShin: THREE.Group;
  leftArm: THREE.Group;
  leftForearm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  weaponGroup: THREE.Group;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  muzzleLight: THREE.PointLight | null;
  bladeMesh: THREE.Mesh | null;
  kinesisShield: THREE.Group | null;
  cloakPanels: THREE.Group[];
  haloRing: THREE.Mesh | null;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  isChromatic: boolean;
  animPhase: number;
}

function matStandard(
  color: number,
  roughness = 0.55,
  metalness = 0.25,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function addPart(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createHeroHumanoid(
  skin: OperativeSkin,
  withMuzzleLight = true
): ArticulatedHumanoid {
  const root = new THREE.Group();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];

  const armorMain = matStandard(skin.armorPrimary, 0.42, 0.55);
  const armorDark = matStandard(skin.armorSecondary, 0.55, 0.45);
  const chromeMat = matStandard(skin.bionicChrome, 0.16, 0.94);
  const skinMat = matStandard(skin.skinTone, 0.68, 0.04);
  const hairMat = matStandard(skin.hairColor, 0.72, 0.08);
  const cloakMat = new THREE.MeshStandardMaterial({
    color: skin.cloakColor,
    roughness: 0.88,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const glowMat = matStandard(
    skin.glowColor,
    0.2,
    0.1,
    skin.glowColor,
    2.4
  );
  const accentGlowMat = matStandard(
    skin.accentColor,
    0.2,
    0.2,
    skin.accentColor,
    1.8
  );
  const weaponBodyMat = matStandard(0x1b202b, 0.32, 0.82);
  const weaponRailMat = matStandard(0x8e9bb0, 0.2, 0.92);
  const weaponGlowMat = matStandard(
    skin.weaponGlow,
    0.15,
    0.1,
    skin.weaponGlow,
    2.8
  );

  emissiveMaterials.push(glowMat, weaponGlowMat);
  hitFlashMaterials.push(armorMain, armorDark, chromeMat);

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);

  addPart(hips, new THREE.BoxGeometry(0.42, 0.2, 0.26), armorDark, 0, 0, 0);
  // Tactical utility belt & glowing buckle
  addPart(hips, new THREE.BoxGeometry(0.46, 0.09, 0.30), matStandard(0x1f1c19, 0.75, 0.2), 0, 0.07, 0);
  addPart(hips, new THREE.BoxGeometry(0.11, 0.07, 0.05), glowMat, 0, 0.07, 0.16);
  // Belt pouches
  addPart(hips, new THREE.BoxGeometry(0.08, 0.11, 0.08), armorDark, -0.22, 0.05, 0.06);
  addPart(hips, new THREE.BoxGeometry(0.08, 0.11, 0.08), armorDark, 0.22, 0.05, 0.06);

  // Legs (articulated thighs + shins + heavy combat boots)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.06, 0);
    hips.add(hip);

    // Muscular thigh
    addPart(hip, new THREE.CapsuleGeometry(0.105, 0.30, 6, 10), armorDark, 0, -0.22, 0);
    // Thigh armor strap / holster
    addPart(hip, new THREE.BoxGeometry(0.06, 0.18, 0.15), armorMain, side * 0.1, -0.22, 0.01);
    // Knee pad
    addPart(hip, new THREE.BoxGeometry(0.14, 0.13, 0.11), armorMain, 0, -0.45, 0.07);
    addPart(hip, new THREE.BoxGeometry(0.08, 0.03, 0.04), glowMat, 0, -0.45, 0.13);

    const shin = new THREE.Group();
    shin.position.set(0, -0.46, 0);
    hip.add(shin);

    // Armored shin guard
    addPart(shin, new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), armorMain, 0, -0.21, 0);
    // Heavy combat boot
    addPart(shin, new THREE.BoxGeometry(0.15, 0.14, 0.28), matStandard(0x12151e, 0.5, 0.4), 0, -0.41, 0.05);
    // Neon boot sole accent
    addPart(shin, new THREE.BoxGeometry(0.16, 0.028, 0.29), glowMat, 0, -0.47, 0.05);

    return { hip, shin };
  };

  const leftL = buildLeg(-1);
  const rightL = buildLeg(1);

  // Torso (broad heroic chest + tactical vest + Cable diagonal bandolier + back reactor)
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);

  // Abdomen
  addPart(torso, new THREE.CylinderGeometry(0.20, 0.18, 0.26, 10), armorDark, 0, 0.14, 0);
  // Broad sculpted chest
  addPart(torso, new THREE.BoxGeometry(0.54, 0.36, 0.30), armorMain, 0, 0.40, 0);
  // Pectoral armor plates
  addPart(torso, new THREE.BoxGeometry(0.22, 0.20, 0.08), armorMain, -0.13, 0.44, 0.14, 0.08, -0.1, 0);
  addPart(torso, new THREE.BoxGeometry(0.22, 0.20, 0.08), armorMain, 0.13, 0.44, 0.14, 0.08, 0.1, 0);
  // Glowing sternum chrono-core
  addPart(torso, new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8), glowMat, 0, 0.43, 0.17, Math.PI / 2, 0, 0);
  // Cable-style diagonal chest bandolier strap + ammo canisters!
  addPart(torso, new THREE.BoxGeometry(0.08, 0.56, 0.33), matStandard(0x28231e, 0.8, 0.15), 0, 0.36, 0.01, 0, 0, -0.58);
  for (let i = -1; i <= 1; i++) {
    addPart(
      torso,
      new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6),
      accentGlowMat,
      i * 0.09,
      0.36 + i * 0.11,
      0.18,
      0,
      0,
      -0.58
    );
  }
  // Armored collar
  addPart(torso, new THREE.CylinderGeometry(0.14, 0.17, 0.09, 10), armorDark, 0, 0.61, 0);
  // Back cyber-reactor pack with twin glowing vents
  addPart(torso, new THREE.BoxGeometry(0.32, 0.34, 0.15), armorDark, 0, 0.40, -0.20);
  addPart(torso, new THREE.BoxGeometry(0.06, 0.20, 0.04), glowMat, -0.09, 0.42, -0.28);
  addPart(torso, new THREE.BoxGeometry(0.06, 0.20, 0.04), glowMat, 0.09, 0.42, -0.28);

  // Flowing Tactical Shoulder Poncho / Cloak (Cable Deadpool 2 signature!)
  const cloakPanels: THREE.Group[] = [];
  // Shoulder mantle draped over left shoulder
  addPart(torso, new THREE.CylinderGeometry(0.29, 0.34, 0.16, 10, 1, true, 0.7, Math.PI * 1.45), cloakMat, -0.05, 0.54, -0.02);

  for (let i = 0; i < 3; i++) {
    const panelPivot = new THREE.Group();
    panelPivot.position.set(-0.18 + i * 0.16, 0.52, -0.22);
    torso.add(panelPivot);
    const width = i === 1 ? 0.32 : 0.22;
    const height = i === 1 ? 0.88 : 0.76;
    addPart(
      panelPivot,
      new THREE.BoxGeometry(width, height, 0.025),
      cloakMat,
      0,
      -height * 0.5,
      -0.02,
      0.14,
      0,
      (i - 1) * 0.06
    );
    // Subtle glowing hem trim on cape
    addPart(
      panelPivot,
      new THREE.BoxGeometry(width, 0.03, 0.03),
      glowMat,
      0,
      -height + 0.02,
      -0.02
    );
    cloakPanels.push(panelPivot);
  }

  // Optional floating Chrono-Halo ring for Legendary OMEGA-PRIME
  let haloRing: THREE.Mesh | null = null;
  if (skin.headStyle === 'omega_crown') {
    haloRing = addPart(
      torso,
      new THREE.TorusGeometry(0.46, 0.026, 8, 28),
      glowMat,
      0,
      0.66,
      -0.24
    );
  }

  // Head (Detailed sculpted face + hair/helmet + GLOWING BIONIC LEFT EYE!)
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  // Neck
  addPart(head, new THREE.CylinderGeometry(0.085, 0.10, 0.11, 8), skinMat, 0, 0.02, 0);
  // Sculpted head + strong jawline
  addPart(head, new THREE.SphereGeometry(0.165, 14, 12), skinMat, 0, 0.18, 0);
  addPart(head, new THREE.BoxGeometry(0.18, 0.12, 0.18), skinMat, 0, 0.10, 0.03);

  // Right eye (organic) & brow ridge (-x = hero's right when facing +z)
  addPart(head, new THREE.BoxGeometry(0.20, 0.035, 0.06), skinMat, 0, 0.215, 0.14);
  addPart(head, new THREE.BoxGeometry(0.04, 0.022, 0.02), matStandard(0x161922, 0.4, 0.1), -0.055, 0.185, 0.155);

  // LEFT EYE (+x = hero's left): ICONIC GLOWING CYBERNETIC EYE + LENS FLARE STAR (Cable!)
  addPart(head, new THREE.SphereGeometry(0.032, 8, 8), glowMat, 0.055, 0.185, 0.152);
  // Optical star flare beams on bionic eye!
  addPart(head, new THREE.BoxGeometry(0.18, 0.014, 0.014), glowMat, 0.055, 0.185, 0.174, 0, 0, 0, false);
  addPart(head, new THREE.BoxGeometry(0.014, 0.14, 0.014), glowMat, 0.055, 0.185, 0.174, 0, 0, 0, false);
  // Metallic techno-organic implant plate around left cheek/temple
  addPart(head, new THREE.BoxGeometry(0.06, 0.11, 0.05), chromeMat, 0.105, 0.16, 0.11);

  if (skin.headStyle === 'cable_hair' || skin.headStyle === 'omega_crown') {
    // Swept silver-grey military hair (Cable Deadpool 2 style!)
    addPart(head, new THREE.BoxGeometry(0.28, 0.11, 0.30), hairMat, 0, 0.30, -0.02, -0.14, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.31, 0.14, 0.20), hairMat, 0, 0.23, -0.09);
    // Front swept hair crest
    addPart(head, new THREE.BoxGeometry(0.24, 0.07, 0.12), hairMat, 0.01, 0.32, 0.09, -0.25, 0, 0.08);
    // Grizzled jaw stubble
    addPart(head, new THREE.BoxGeometry(0.185, 0.065, 0.14), matStandard(0x524946, 0.9, 0.0), 0, 0.075, 0.055);
  } else if (skin.headStyle === 'ronin_visor') {
    // Swept dark hair + crimson cyber visor + armored jaw mask
    addPart(head, new THREE.BoxGeometry(0.30, 0.13, 0.31), hairMat, 0, 0.29, -0.03, -0.1, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.28, 0.065, 0.10), glowMat, 0, 0.19, 0.13);
    addPart(head, new THREE.BoxGeometry(0.22, 0.10, 0.14), armorMain, 0, 0.09, 0.09);
  } else if (skin.headStyle === 'valkyrie_helm') {
    // Sleek exo-commando helmet + amber panoramic visor + aero fins
    addPart(head, new THREE.SphereGeometry(0.19, 14, 12), armorMain, 0, 0.19, -0.01);
    addPart(head, new THREE.BoxGeometry(0.29, 0.09, 0.13), glowMat, 0, 0.19, 0.12);
    addPart(head, new THREE.BoxGeometry(0.03, 0.16, 0.22), chromeMat, -0.19, 0.24, -0.04, -0.3, 0, 0.2);
    addPart(head, new THREE.BoxGeometry(0.03, 0.16, 0.22), chromeMat, 0.19, 0.24, -0.04, -0.3, 0, -0.2);
  } else if (skin.headStyle === 'phantom_hood') {
    // Carbon stealth hood + dark respirator
    addPart(head, new THREE.ConeGeometry(0.25, 0.36, 8), cloakMat, 0, 0.26, -0.04, -0.22, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.22, 0.11, 0.15), armorDark, 0, 0.09, 0.08);
  }

  // LEFT ARM (+x = hero's left): FULL CHROME BIONIC CYBERNETIC ARM (Cable's iconic metal arm!)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.34, 0.50, 0);
  torso.add(leftArm);

  // Heavy chrome shoulder pauldron
  addPart(leftArm, new THREE.SphereGeometry(0.14, 10, 10), chromeMat, 0.03, 0.02, 0);
  addPart(leftArm, new THREE.BoxGeometry(0.16, 0.04, 0.18), glowMat, 0.04, 0.10, 0);
  // Mechanical chrome bicep + glowing conduit strip
  addPart(leftArm, new THREE.CapsuleGeometry(0.084, 0.24, 6, 10), chromeMat, 0, -0.18, 0);
  addPart(leftArm, new THREE.BoxGeometry(0.032, 0.22, 0.032), glowMat, 0.075, -0.18, 0.04);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.36, 0);
  leftArm.add(leftForearm);

  addPart(leftForearm, new THREE.CapsuleGeometry(0.078, 0.24, 6, 10), chromeMat, 0, -0.15, 0);
  // Glowing techno-organic forearm rings
  addPart(leftForearm, new THREE.TorusGeometry(0.084, 0.016, 6, 14), glowMat, 0, -0.10, 0, Math.PI / 2, 0, 0);
  addPart(leftForearm, new THREE.TorusGeometry(0.080, 0.016, 6, 14), glowMat, 0, -0.22, 0, Math.PI / 2, 0, 0);
  // Chrome cyber hand
  addPart(leftForearm, new THREE.BoxGeometry(0.10, 0.11, 0.11), chromeMat, 0, -0.33, 0.02);

  // Retractable Cyber-Blade mounted on bionic forearm!
  const bladeMesh = addPart(
    leftForearm,
    new THREE.BoxGeometry(0.045, 0.10, 1.35),
    glowMat,
    0.06,
    -0.28,
    0.72,
    0,
    0,
    0,
    false
  );
  bladeMesh.visible = false;

  // RIGHT ARM (-x = hero's right): Tactical armored gun arm
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.34, 0.50, 0);
  torso.add(rightArm);

  addPart(rightArm, new THREE.BoxGeometry(0.18, 0.16, 0.22), armorMain, -0.03, 0.02, 0);
  addPart(rightArm, new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), armorDark, 0, -0.18, 0);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.36, 0);
  rightArm.add(rightForearm);

  addPart(rightForearm, new THREE.CapsuleGeometry(0.074, 0.24, 6, 10), armorMain, 0, -0.15, 0);
  addPart(rightForearm, new THREE.BoxGeometry(0.10, 0.10, 0.11), matStandard(0x14171f, 0.7, 0.2), 0, -0.32, 0.02);

  // MASSIVE MODULAR CHRONO-PULSE RIFLE (Cable's iconic BFG!)
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.0, -0.30, 0.18);
  rightForearm.add(weaponGroup);

  // Main receiver
  addPart(weaponGroup, new THREE.BoxGeometry(0.12, 0.19, 0.78), weaponBodyMat, 0, 0.02, 0.22);
  // Twin chrome upper/lower barrel rails
  addPart(weaponGroup, new THREE.BoxGeometry(0.07, 0.055, 0.92), weaponRailMat, 0, 0.09, 0.38);
  addPart(weaponGroup, new THREE.BoxGeometry(0.08, 0.06, 0.72), weaponRailMat, 0, -0.05, 0.32);
  // Glowing plasma energy core coils inside rifle!
  addPart(weaponGroup, new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), weaponGlowMat, 0, 0.02, 0.42, Math.PI / 2, 0, 0);
  // Tactical reflex scope + red/cyan dot
  addPart(weaponGroup, new THREE.BoxGeometry(0.07, 0.075, 0.22), weaponBodyMat, 0, 0.155, 0.14);
  addPart(weaponGroup, new THREE.BoxGeometry(0.05, 0.04, 0.02), accentGlowMat, 0, 0.155, 0.255);
  // Drum plasma magazine
  addPart(weaponGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), armorDark, 0, -0.11, 0.12, 0, 0, Math.PI / 2);
  addPart(weaponGroup, new THREE.TorusGeometry(0.082, 0.012, 6, 14), weaponGlowMat, 0, -0.11, 0.12, 0, Math.PI / 2, 0);
  // Stock
  addPart(weaponGroup, new THREE.BoxGeometry(0.09, 0.14, 0.28), weaponBodyMat, 0, -0.01, -0.24);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.03, 0.90);
  weaponGroup.add(muzzlePoint);

  // Muzzle flash star mesh + dynamic point light
  const muzzleFlash = addPart(
    weaponGroup,
    new THREE.OctahedronGeometry(0.22, 0),
    matStandard(skin.weaponGlow, 0.1, 0, skin.weaponGlow, 4.5),
    0,
    0.03,
    0.94,
    0,
    0,
    0,
    false
  );
  muzzleFlash.visible = false;

  let muzzleLight: THREE.PointLight | null = null;
  if (withMuzzleLight) {
    muzzleLight = new THREE.PointLight(skin.weaponGlow, 0, 9);
    muzzleLight.position.set(0, 0.05, 0.98);
    weaponGroup.add(muzzleLight);
  }

  // 3D HOLOGRAPHIC KINESIS SHIELD (Cable's iconic energy forcefield in FRONT of hero!)
  const kinesisShield = new THREE.Group();
  kinesisShield.position.set(0, 1.24, 0.15);
  root.add(kinesisShield);

  const shieldArcGeo = new THREE.CylinderGeometry(
    1.12,
    1.12,
    1.48,
    14,
    4,
    true,
    -Math.PI * 0.34,
    Math.PI * 0.68
  );
  const shieldFillMat = new THREE.MeshStandardMaterial({
    color: skin.glowColor,
    emissive: skin.glowColor,
    emissiveIntensity: 1.5,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shieldWireMat = new THREE.MeshBasicMaterial({
    color: skin.glowColor,
    wireframe: true,
    transparent: true,
    opacity: 0.62,
  });
  const shieldFill = new THREE.Mesh(shieldArcGeo, shieldFillMat);
  const shieldWire = new THREE.Mesh(shieldArcGeo, shieldWireMat);
  kinesisShield.add(shieldFill, shieldWire);
  kinesisShield.visible = false;

  // Pose right/left arms into badass combat ready stance
  rightArm.rotation.x = -1.25;
  rightArm.rotation.y = 0.15;
  rightForearm.rotation.x = -0.25;
  leftArm.rotation.x = -1.05;
  leftArm.rotation.y = -0.45;
  leftForearm.rotation.x = -0.55;

  return {
    root,
    hips,
    torso,
    head,
    leftLeg: leftL.hip,
    leftShin: leftL.shin,
    rightLeg: rightL.hip,
    rightShin: rightL.shin,
    leftArm,
    leftForearm,
    rightArm,
    rightForearm,
    weaponGroup,
    muzzlePoint,
    muzzleFlash,
    muzzleLight,
    bladeMesh,
    kinesisShield,
    cloakPanels,
    haloRing,
    emissiveMaterials,
    hitFlashMaterials,
    isChromatic: Boolean(skin.isChromatic),
    animPhase: 0,
  };
}

export function createEnemyHumanoid(archetype: EnemyArchetype): ArticulatedHumanoid {
  const isBoss =
    archetype === 'boss_vex' ||
    archetype === 'boss_reaper' ||
    archetype === 'boss_overlord';

  const palette = {
    trooper: { primary: 0x222733, secondary: 0x13161f, glow: 0xff6b00, scale: 0.96 },
    striker: { primary: 0x1e1118, secondary: 0x3b0b18, glow: 0xff1e42, scale: 0.98 },
    enforcer: { primary: 0x241d38, secondary: 0x130e24, glow: 0xb5179e, scale: 1.24 },
    boss_vex: { primary: 0x2c141c, secondary: 0x14090d, glow: 0xff2a54, scale: 1.95 },
    boss_reaper: { primary: 0x160f29, secondary: 0x0a0614, glow: 0xc77dff, scale: 2.05 },
    boss_overlord: { primary: 0x1a2238, secondary: 0xd4af37, glow: 0x00f5ff, scale: 2.25 },
  }[archetype];

  const root = new THREE.Group();
  root.scale.setScalar(palette.scale);

  const armorMain = matStandard(palette.primary, 0.42, 0.62);
  const armorDark = matStandard(palette.secondary, 0.55, 0.45);
  const glowMat = matStandard(palette.glow, 0.2, 0.1, palette.glow, 2.6);
  const hitFlashMaterials = [armorMain, armorDark];
  const emissiveMaterials = [glowMat];

  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);
  addPart(hips, new THREE.BoxGeometry(0.42, 0.20, 0.26), armorDark, 0, 0, 0);

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.06, 0);
    hips.add(hip);
    addPart(hip, new THREE.CapsuleGeometry(0.10, 0.30, 5, 8), armorDark, 0, -0.22, 0);
    const shin = new THREE.Group();
    shin.position.set(0, -0.45, 0);
    hip.add(shin);
    addPart(shin, new THREE.CapsuleGeometry(0.088, 0.28, 5, 8), armorMain, 0, -0.21, 0);
    addPart(shin, new THREE.BoxGeometry(0.15, 0.14, 0.26), armorDark, 0, -0.40, 0.04);
    return { hip, shin };
  };
  const leftL = makeLeg(-1);
  const rightL = makeLeg(1);

  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);
  const chestWidth = archetype === 'enforcer' || isBoss ? 0.64 : 0.50;
  addPart(torso, new THREE.BoxGeometry(chestWidth, 0.42, 0.32), armorMain, 0, 0.36, 0);
  addPart(torso, new THREE.BoxGeometry(0.16, 0.14, 0.05), glowMat, 0, 0.40, 0.17);

  // Boss twin shoulder rocket/laser pods!
  let haloRing: THREE.Mesh | null = null;
  if (isBoss) {
    addPart(torso, new THREE.BoxGeometry(0.22, 0.24, 0.28), armorDark, -0.42, 0.64, -0.02);
    addPart(torso, new THREE.BoxGeometry(0.22, 0.24, 0.28), armorDark, 0.42, 0.64, -0.02);
    addPart(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), glowMat, -0.42, 0.64, 0.14, Math.PI / 2, 0, 0);
    addPart(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), glowMat, 0.42, 0.64, 0.14, Math.PI / 2, 0, 0);
    if (archetype === 'boss_overlord') {
      haloRing = addPart(torso, new THREE.TorusGeometry(0.55, 0.035, 8, 24), glowMat, 0, 0.72, -0.22);
    }
  }

  // Head + glowing combat helmet visor
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0);
  torso.add(head);
  addPart(head, new THREE.SphereGeometry(0.17, 10, 10), armorMain, 0, 0.18, 0);
  addPart(head, new THREE.BoxGeometry(0.27, 0.075, 0.11), glowMat, 0, 0.19, 0.12);
  if (isBoss) {
    // Warlord horns / crest
    addPart(head, new THREE.ConeGeometry(0.05, 0.24, 5), glowMat, -0.14, 0.34, 0, 0, 0, 0.35);
    addPart(head, new THREE.ConeGeometry(0.05, 0.24, 5), glowMat, 0.14, 0.34, 0, 0, 0, -0.35);
  }

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-(chestWidth * 0.5 + 0.10), 0.48, 0);
  torso.add(leftArm);
  addPart(leftArm, new THREE.CapsuleGeometry(0.08, 0.24, 5, 8), armorMain, 0, -0.18, 0);
  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.35, 0);
  leftArm.add(leftForearm);
  addPart(leftForearm, new THREE.CapsuleGeometry(0.075, 0.24, 5, 8), armorDark, 0, -0.15, 0);

  const rightArm = new THREE.Group();
  rightArm.position.set(chestWidth * 0.5 + 0.10, 0.48, 0);
  torso.add(rightArm);
  addPart(rightArm, new THREE.CapsuleGeometry(0.08, 0.24, 5, 8), armorMain, 0, -0.18, 0);
  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.35, 0);
  rightArm.add(rightForearm);
  addPart(rightForearm, new THREE.CapsuleGeometry(0.075, 0.24, 5, 8), armorDark, 0, -0.15, 0);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0, -0.28, 0.18);
  rightForearm.add(weaponGroup);

  let bladeMesh: THREE.Mesh | null = null;
  if (archetype === 'striker' || archetype === 'boss_reaper') {
    // Glowing dual cyber-swords!
    bladeMesh = addPart(weaponGroup, new THREE.BoxGeometry(0.04, 0.08, 1.05), glowMat, 0, 0, 0.52);
    addPart(leftForearm, new THREE.BoxGeometry(0.04, 0.08, 1.05), glowMat, 0, -0.26, 0.52);
    rightArm.rotation.x = -0.9;
    leftArm.rotation.x = -0.9;
  } else {
    // Plasma rifle or heavy minigun
    const barrelLen = archetype === 'enforcer' || isBoss ? 0.95 : 0.65;
    addPart(weaponGroup, new THREE.BoxGeometry(0.11, 0.15, barrelLen), armorDark, 0, 0, barrelLen * 0.35);
    addPart(weaponGroup, new THREE.CylinderGeometry(0.03, 0.03, barrelLen * 0.85, 6), glowMat, 0, 0.03, barrelLen * 0.42, Math.PI / 2, 0, 0);
    rightArm.rotation.x = -1.25;
    leftArm.rotation.x = -1.0;
    leftArm.rotation.y = 0.4;
  }

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.02, 0.78);
  weaponGroup.add(muzzlePoint);

  const muzzleFlash = addPart(
    weaponGroup,
    new THREE.OctahedronGeometry(0.16, 0),
    glowMat,
    0,
    0.02,
    0.82,
    0,
    0,
    0,
    false
  );
  muzzleFlash.visible = false;

  return {
    root,
    hips,
    torso,
    head,
    leftLeg: leftL.hip,
    leftShin: leftL.shin,
    rightLeg: rightL.hip,
    rightShin: rightL.shin,
    leftArm,
    leftForearm,
    rightArm,
    rightForearm,
    weaponGroup,
    muzzlePoint,
    muzzleFlash,
    muzzleLight: null,
    bladeMesh,
    kinesisShield: null,
    cloakPanels: [],
    haloRing,
    emissiveMaterials,
    hitFlashMaterials,
    isChromatic: false,
    animPhase: Math.random() * Math.PI * 2,
  };
}

const _tmpColor = new THREE.Color();

export function animateHumanoid(
  h: ArticulatedHumanoid,
  dt: number,
  speedRatio: number,
  time: number,
  options?: {
    recoil?: number;
    slashProgress?: number;
    shieldActive?: boolean;
    isDashing?: boolean;
    hitFlash?: number;
  }
): void {
  const recoil = options?.recoil ?? 0;
  const slash = options?.slashProgress ?? 0;
  const shieldActive = options?.shieldActive ?? false;
  const isDashing = options?.isDashing ?? false;
  const hitFlash = options?.hitFlash ?? 0;

  // Chromatic living glow on OMEGA-PRIME
  if (h.isChromatic) {
    _tmpColor.setHSL((time * 0.25) % 1, 0.95, 0.56);
    for (const m of h.emissiveMaterials) {
      m.color.copy(_tmpColor);
      m.emissive.copy(_tmpColor);
    }
  }

  // Hit flash reaction
  for (const m of h.hitFlashMaterials) {
    if (hitFlash > 0.05) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = hitFlash * 1.4;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }

  // Running / idle breathing animation
  const runRate = 2.4 + speedRatio * 9.5;
  h.animPhase += dt * runRate;

  if (speedRatio > 0.08) {
    const stride = Math.sin(h.animPhase) * 0.72 * Math.min(1.2, speedRatio);
    h.leftLeg.rotation.x = stride;
    h.rightLeg.rotation.x = -stride;
    h.leftShin.rotation.x = Math.max(0, -Math.cos(h.animPhase)) * 0.85 * speedRatio;
    h.rightShin.rotation.x = Math.max(0, Math.cos(h.animPhase)) * 0.85 * speedRatio;
    h.hips.position.y = 0.96 + Math.abs(Math.sin(h.animPhase)) * 0.07 * speedRatio;
    h.torso.rotation.x = 0.14 * speedRatio + (isDashing ? 0.35 : 0);
    h.torso.rotation.y = Math.sin(h.animPhase) * 0.09 * speedRatio;
  } else {
    // Heroic breathing idle stance
    const breath = Math.sin(time * 2.6);
    h.leftLeg.rotation.x = THREE.MathUtils.lerp(h.leftLeg.rotation.x, -0.08, dt * 8);
    h.rightLeg.rotation.x = THREE.MathUtils.lerp(h.rightLeg.rotation.x, 0.08, dt * 8);
    h.leftShin.rotation.x = THREE.MathUtils.lerp(h.leftShin.rotation.x, 0.12, dt * 8);
    h.rightShin.rotation.x = THREE.MathUtils.lerp(h.rightShin.rotation.x, 0.08, dt * 8);
    h.hips.position.y = 0.97 + breath * 0.018;
    h.torso.rotation.x = 0.04 + breath * 0.02;
    h.torso.rotation.y = Math.sin(time * 1.3) * 0.04;
  }

  // Weapon recoil & aim stance
  h.rightArm.rotation.x = -1.32 - recoil * 0.38;
  h.weaponGroup.position.z = 0.18 - recoil * 0.14;

  // Bionic left arm: Kinesis Shield OR Melee Cyber-Slash OR Rifle Support!
  if (h.bladeMesh) {
    h.bladeMesh.visible = slash > 0.01;
  }
  if (slash > 0.01) {
    const swing = Math.sin(slash * Math.PI);
    h.leftArm.rotation.x = -1.55;
    h.leftArm.rotation.y = 0.85 - swing * 2.25;
    h.leftForearm.rotation.x = -0.15;
    h.torso.rotation.y = 0.45 - swing * 0.95;
  } else if (shieldActive) {
    h.leftArm.rotation.x = -1.55;
    h.leftArm.rotation.y = -0.08;
    h.leftForearm.rotation.x = -0.1;
  } else {
    h.leftArm.rotation.x = -1.12 - recoil * 0.25;
    h.leftArm.rotation.y = -0.42;
    h.leftForearm.rotation.x = -0.52;
  }

  if (h.kinesisShield) {
    h.kinesisShield.visible = shieldActive;
    if (shieldActive) {
      const pulse = 1 + Math.sin(time * 18) * 0.03;
      h.kinesisShield.scale.set(pulse, 1, pulse);
    }
  }

  // Dynamic wind & sprint cloth animation on the Cable tactical poncho/cape!
  for (let i = 0; i < h.cloakPanels.length; i++) {
    const p = h.cloakPanels[i];
    const billow = 0.16 + speedRatio * 0.42 + (isDashing ? 0.55 : 0);
    p.rotation.x = billow + Math.sin(time * (4.5 + speedRatio * 6) + i * 0.9) * (0.08 + speedRatio * 0.12);
  }

  if (h.haloRing) {
    h.haloRing.rotation.z = time * 1.4;
    h.haloRing.rotation.y = Math.sin(time * 1.1) * 0.35;
  }
}
