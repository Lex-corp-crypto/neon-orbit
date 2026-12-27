import * as THREE from 'three';
import { OperativeSkin } from '../data/skins';
import { WeaponFinish, WeaponId } from '../data/weapons';
import { BuiltWeapon, buildWeapon3D } from './WeaponModels';

export type FighterPoseState =
  | 'idle'
  | 'run'
  | 'air'
  | 'light_1'
  | 'light_2'
  | 'light_3'
  | 'heavy'
  | 'special'
  | 'block'
  | 'stun'
  | 'ko'
  | 'victory';

export interface ArticulatedFighter {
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
  weaponMount: THREE.Group;
  offhandMount: THREE.Group;
  equippedWeapon: BuiltWeapon;
  kinesisShield: THREE.Group;
  blockAura: THREE.Mesh;
  cloakPanels: THREE.Group[];
  haloRing: THREE.Mesh | null;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  isChromatic: boolean;
  isWeaponChromatic: boolean;
  animPhase: number;
  weaponId: WeaponId;
}

function matStandard(
  color: number,
  roughness = 0.48,
  metalness = 0.45,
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

export function createFighter3D(
  skin: OperativeSkin,
  weaponId: WeaponId,
  weaponFinish: WeaponFinish,
  scale = 1.0,
  isBoss = false
): ArticulatedFighter {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];

  const armorMain = matStandard(skin.armorPrimary, 0.38, 0.62);
  const armorDark = matStandard(skin.armorSecondary, 0.52, 0.48);
  const chromeMat = matStandard(skin.bionicChrome, 0.14, 0.95);
  const skinMat = matStandard(skin.skinTone, 0.68, 0.04);
  const hairMat = matStandard(skin.hairColor, 0.72, 0.08);
  const cloakMat = new THREE.MeshStandardMaterial({
    color: skin.cloakColor,
    roughness: 0.85,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const glowMat = matStandard(skin.glowColor, 0.18, 0.1, skin.glowColor, 2.3);
  const accentGlowMat = matStandard(skin.accentColor, 0.2, 0.2, skin.accentColor, 1.8);

  emissiveMaterials.push(glowMat);
  hitFlashMaterials.push(armorMain, armorDark, chromeMat);

  // Hips / Pelvis
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);

  addPart(hips, new THREE.BoxGeometry(0.42, 0.20, 0.26), armorDark, 0, 0, 0);
  addPart(hips, new THREE.BoxGeometry(0.46, 0.09, 0.30), matStandard(0x1f1c19, 0.75, 0.2), 0, 0.07, 0);
  addPart(hips, new THREE.BoxGeometry(0.11, 0.07, 0.05), glowMat, 0, 0.07, 0.16);
  addPart(hips, new THREE.BoxGeometry(0.08, 0.11, 0.08), armorDark, -0.22, 0.05, 0.06);
  addPart(hips, new THREE.BoxGeometry(0.08, 0.11, 0.08), armorDark, 0.22, 0.05, 0.06);

  // Legs (articulated thighs + knee armor + combat boots)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.06, 0);
    hips.add(hip);
    addPart(hip, new THREE.CapsuleGeometry(0.105, 0.30, 6, 10), armorDark, 0, -0.22, 0);
    addPart(hip, new THREE.BoxGeometry(0.06, 0.18, 0.15), armorMain, side * 0.1, -0.22, 0.01);
    addPart(hip, new THREE.BoxGeometry(0.14, 0.13, 0.11), armorMain, 0, -0.45, 0.07);
    addPart(hip, new THREE.BoxGeometry(0.08, 0.03, 0.04), glowMat, 0, -0.45, 0.13);

    const shin = new THREE.Group();
    shin.position.set(0, -0.46, 0);
    hip.add(shin);
    addPart(shin, new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), armorMain, 0, -0.21, 0);
    addPart(shin, new THREE.BoxGeometry(0.15, 0.14, 0.28), matStandard(0x12151e, 0.45, 0.45), 0, -0.41, 0.05);
    addPart(shin, new THREE.BoxGeometry(0.16, 0.028, 0.29), glowMat, 0, -0.47, 0.05);
    return { hip, shin };
  };
  const leftL = buildLeg(1);
  const rightL = buildLeg(-1);

  // Sculpted Torso + Cable Diagonal Bandolier + Back Reactor
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);

  addPart(torso, new THREE.CylinderGeometry(0.20, 0.18, 0.26, 10), armorDark, 0, 0.14, 0);
  addPart(torso, new THREE.BoxGeometry(0.55, 0.37, 0.31), armorMain, 0, 0.40, 0);
  addPart(torso, new THREE.BoxGeometry(0.22, 0.20, 0.08), armorMain, -0.13, 0.44, 0.14, 0.08, 0.1, 0);
  addPart(torso, new THREE.BoxGeometry(0.22, 0.20, 0.08), armorMain, 0.13, 0.44, 0.14, 0.08, -0.1, 0);
  addPart(torso, new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), glowMat, 0, 0.43, 0.17, Math.PI / 2, 0, 0);
  addPart(torso, new THREE.BoxGeometry(0.08, 0.56, 0.33), matStandard(0x28231e, 0.8, 0.15), 0, 0.36, 0.01, 0, 0, 0.58);
  for (let i = -1; i <= 1; i++) {
    addPart(torso, new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), accentGlowMat, -i * 0.09, 0.36 + i * 0.11, 0.18, 0, 0, 0.58);
  }
  addPart(torso, new THREE.CylinderGeometry(0.14, 0.17, 0.09, 10), armorDark, 0, 0.61, 0);
  addPart(torso, new THREE.BoxGeometry(0.32, 0.34, 0.15), armorDark, 0, 0.40, -0.20);
  addPart(torso, new THREE.BoxGeometry(0.06, 0.20, 0.04), glowMat, -0.09, 0.42, -0.28);
  addPart(torso, new THREE.BoxGeometry(0.06, 0.20, 0.04), glowMat, 0.09, 0.42, -0.28);

  if (isBoss) {
    // Boss imposing shoulder missile/reactor pods
    addPart(torso, new THREE.BoxGeometry(0.22, 0.24, 0.28), armorDark, -0.44, 0.65, -0.02);
    addPart(torso, new THREE.BoxGeometry(0.22, 0.24, 0.28), armorDark, 0.44, 0.65, -0.02);
    addPart(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), glowMat, -0.44, 0.65, 0.14, Math.PI / 2, 0, 0);
    addPart(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), glowMat, 0.44, 0.65, 0.14, Math.PI / 2, 0, 0);
  }

  // Flowing Tactical Poncho / Cape
  const cloakPanels: THREE.Group[] = [];
  addPart(torso, new THREE.CylinderGeometry(0.29, 0.34, 0.16, 10, 1, true, 0.7, Math.PI * 1.45), cloakMat, 0.05, 0.54, -0.02);
  for (let i = 0; i < 3; i++) {
    const panelPivot = new THREE.Group();
    panelPivot.position.set(-0.16 + i * 0.16, 0.52, -0.22);
    torso.add(panelPivot);
    const width = i === 1 ? 0.32 : 0.22;
    const height = i === 1 ? 0.86 : 0.74;
    addPart(panelPivot, new THREE.BoxGeometry(width, height, 0.025), cloakMat, 0, -height * 0.5, -0.02, 0.14, 0, (i - 1) * 0.06);
    addPart(panelPivot, new THREE.BoxGeometry(width, 0.03, 0.03), glowMat, 0, -height + 0.02, -0.02);
    cloakPanels.push(panelPivot);
  }

  let haloRing: THREE.Mesh | null = null;
  if (skin.headStyle === 'omega_crown' || isBoss) {
    haloRing = addPart(torso, new THREE.TorusGeometry(0.46, 0.026, 8, 28), glowMat, 0, 0.68, -0.24);
  }

  // Head + Glowing Bionic Left Eye (+x)
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  addPart(head, new THREE.CylinderGeometry(0.085, 0.10, 0.11, 8), skinMat, 0, 0.02, 0);
  addPart(head, new THREE.SphereGeometry(0.165, 14, 12), skinMat, 0, 0.18, 0);
  addPart(head, new THREE.BoxGeometry(0.18, 0.12, 0.18), skinMat, 0, 0.10, 0.03);
  addPart(head, new THREE.BoxGeometry(0.20, 0.035, 0.06), skinMat, 0, 0.215, 0.14);
  addPart(head, new THREE.BoxGeometry(0.04, 0.022, 0.02), matStandard(0x161922, 0.4, 0.1), -0.055, 0.185, 0.155);

  // Glowing bionic left eye + lens flare star
  addPart(head, new THREE.SphereGeometry(0.032, 8, 8), glowMat, 0.055, 0.185, 0.152);
  addPart(head, new THREE.BoxGeometry(0.18, 0.014, 0.014), glowMat, 0.055, 0.185, 0.174, 0, 0, 0, false);
  addPart(head, new THREE.BoxGeometry(0.014, 0.14, 0.014), glowMat, 0.055, 0.185, 0.174, 0, 0, 0, false);
  addPart(head, new THREE.BoxGeometry(0.06, 0.11, 0.05), chromeMat, 0.105, 0.16, 0.11);

  if (skin.headStyle === 'cable_hair' || skin.headStyle === 'omega_crown') {
    addPart(head, new THREE.BoxGeometry(0.28, 0.11, 0.30), hairMat, 0, 0.30, -0.02, -0.14, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.31, 0.14, 0.20), hairMat, 0, 0.23, -0.09);
    addPart(head, new THREE.BoxGeometry(0.24, 0.07, 0.12), hairMat, 0.01, 0.32, 0.09, -0.25, 0, 0.08);
    addPart(head, new THREE.BoxGeometry(0.185, 0.065, 0.14), matStandard(0x524946, 0.9, 0.0), 0, 0.075, 0.055);
  } else if (skin.headStyle === 'ronin_visor') {
    addPart(head, new THREE.BoxGeometry(0.30, 0.13, 0.31), hairMat, 0, 0.29, -0.03, -0.1, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.28, 0.065, 0.10), glowMat, 0, 0.19, 0.13);
    addPart(head, new THREE.BoxGeometry(0.22, 0.10, 0.14), armorMain, 0, 0.09, 0.09);
  } else if (skin.headStyle === 'valkyrie_helm') {
    addPart(head, new THREE.SphereGeometry(0.19, 14, 12), armorMain, 0, 0.19, -0.01);
    addPart(head, new THREE.BoxGeometry(0.29, 0.09, 0.13), glowMat, 0, 0.19, 0.12);
    addPart(head, new THREE.BoxGeometry(0.03, 0.16, 0.22), chromeMat, -0.19, 0.24, -0.04, -0.3, 0, 0.2);
    addPart(head, new THREE.BoxGeometry(0.03, 0.16, 0.22), chromeMat, 0.19, 0.24, -0.04, -0.3, 0, -0.2);
  } else if (skin.headStyle === 'phantom_hood') {
    addPart(head, new THREE.ConeGeometry(0.25, 0.36, 8), cloakMat, 0, 0.26, -0.04, -0.22, 0, 0);
    addPart(head, new THREE.BoxGeometry(0.22, 0.11, 0.15), armorDark, 0, 0.09, 0.08);
  }

  // LEFT ARM (+x): CHROME BIONIC ARM
  const leftArm = new THREE.Group();
  leftArm.position.set(0.34, 0.50, 0);
  torso.add(leftArm);
  addPart(leftArm, new THREE.SphereGeometry(0.14, 10, 10), chromeMat, 0.03, 0.02, 0);
  addPart(leftArm, new THREE.BoxGeometry(0.16, 0.04, 0.18), glowMat, 0.04, 0.10, 0);
  addPart(leftArm, new THREE.CapsuleGeometry(0.084, 0.24, 6, 10), chromeMat, 0, -0.18, 0);
  addPart(leftArm, new THREE.BoxGeometry(0.032, 0.22, 0.032), glowMat, 0.075, -0.18, 0.04);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.36, 0);
  leftArm.add(leftForearm);
  addPart(leftForearm, new THREE.CapsuleGeometry(0.078, 0.24, 6, 10), chromeMat, 0, -0.15, 0);
  addPart(leftForearm, new THREE.TorusGeometry(0.084, 0.016, 6, 14), glowMat, 0, -0.10, 0, Math.PI / 2, 0, 0);
  addPart(leftForearm, new THREE.TorusGeometry(0.080, 0.016, 6, 14), glowMat, 0, -0.22, 0, Math.PI / 2, 0, 0);
  addPart(leftForearm, new THREE.BoxGeometry(0.10, 0.11, 0.11), chromeMat, 0, -0.33, 0.02);

  const offhandMount = new THREE.Group();
  offhandMount.position.set(0, -0.30, 0.14);
  leftForearm.add(offhandMount);

  // RIGHT ARM (-x): PRIMARY WEAPON ARM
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

  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.30, 0.14);
  rightForearm.add(weaponMount);

  // Attach chosen 3D weapon + offhand + slash arc
  const equippedWeapon = buildWeapon3D(weaponId, weaponFinish, skin.glowColor);
  weaponMount.add(equippedWeapon.primaryGroup);
  if (equippedWeapon.offhandGroup) {
    offhandMount.add(equippedWeapon.offhandGroup);
  }
  equippedWeapon.slashArc.position.set(0, 1.25, 0.35);
  root.add(equippedWeapon.slashArc);

  // 3D Kinesis Energy Shield (in FRONT of chest!)
  const kinesisShield = new THREE.Group();
  kinesisShield.position.set(0, 1.24, 0.22);
  root.add(kinesisShield);
  const shieldGeo = new THREE.CylinderGeometry(1.12, 1.12, 1.48, 14, 4, true, -Math.PI * 0.34, Math.PI * 0.68);
  kinesisShield.add(
    new THREE.Mesh(
      shieldGeo,
      new THREE.MeshStandardMaterial({
        color: skin.glowColor,
        emissive: skin.glowColor,
        emissiveIntensity: 1.5,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    ),
    new THREE.Mesh(
      shieldGeo,
      new THREE.MeshBasicMaterial({
        color: skin.glowColor,
        wireframe: true,
        transparent: true,
        opacity: 0.62,
      })
    )
  );
  kinesisShield.visible = false;

  // Compact Block Guard Dome
  const blockAura = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.18, 1),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
  );
  blockAura.position.set(0, 1.12, 0);
  blockAura.visible = false;
  root.add(blockAura);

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
    weaponMount,
    offhandMount,
    equippedWeapon,
    kinesisShield,
    blockAura,
    cloakPanels,
    haloRing,
    emissiveMaterials,
    hitFlashMaterials,
    isChromatic: Boolean(skin.isChromatic),
    isWeaponChromatic: Boolean(weaponFinish.isChromatic),
    animPhase: Math.random() * Math.PI * 2,
    weaponId,
  };
}

const _tmpHue = new THREE.Color();

export function animateFighter3D(
  f: ArticulatedFighter,
  dt: number,
  time: number,
  opts: {
    pose: FighterPoseState;
    poseProgress: number; // 0..1
    speedRatio: number;
    shieldActive: boolean;
    hitFlash: number;
    tumbleAngle?: number;
  }
): void {
  if (f.isChromatic) {
    _tmpHue.setHSL((time * 0.25) % 1, 0.95, 0.56);
    for (const m of f.emissiveMaterials) {
      m.color.copy(_tmpHue);
      m.emissive.copy(_tmpHue);
    }
  }
  if (f.isWeaponChromatic) {
    _tmpHue.setHSL(((time * 0.35) + 0.3) % 1, 0.95, 0.56);
    for (const m of f.equippedWeapon.glowMaterials) {
      m.color.copy(_tmpHue);
      m.emissive.copy(_tmpHue);
    }
  }

  for (const m of f.hitFlashMaterials) {
    if (opts.hitFlash > 0.05) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = opts.hitFlash * 1.4;
    } else {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
  }

  f.kinesisShield.visible = opts.shieldActive;
  f.blockAura.visible = opts.pose === 'block';
  if (f.blockAura.visible) f.blockAura.rotation.y = time * 2.5;

  // Reset root tilt unless KO ragdoll tumble
  if (opts.pose === 'ko') {
    const tumble = opts.tumbleAngle ?? 1.4;
    f.hips.rotation.x = tumble;
    f.hips.rotation.z = tumble * 0.55;
    f.hips.position.y = 0.55;
    f.leftArm.rotation.set(-0.4, 0, 0.9);
    f.rightArm.rotation.set(-0.4, 0, -0.9);
    f.leftLeg.rotation.x = 0.5;
    f.rightLeg.rotation.x = -0.5;
    f.equippedWeapon.slashArc.visible = false;
    return;
  } else {
    f.hips.rotation.x = THREE.MathUtils.lerp(f.hips.rotation.x, 0, dt * 12);
    f.hips.rotation.z = THREE.MathUtils.lerp(f.hips.rotation.z, 0, dt * 12);
  }

  // Leg locomotion
  f.animPhase += dt * (2.6 + opts.speedRatio * 10);
  if (opts.pose === 'air') {
    f.leftLeg.rotation.x = -0.45;
    f.leftShin.rotation.x = 0.75;
    f.rightLeg.rotation.x = 0.25;
    f.rightShin.rotation.x = 0.4;
    f.hips.position.y = 0.98;
  } else if (opts.speedRatio > 0.08 && opts.pose !== 'victory') {
    const stride = Math.sin(f.animPhase) * 0.78 * Math.min(1.2, opts.speedRatio);
    f.leftLeg.rotation.x = stride;
    f.rightLeg.rotation.x = -stride;
    f.leftShin.rotation.x = Math.max(0, -Math.cos(f.animPhase)) * 0.9 * opts.speedRatio;
    f.rightShin.rotation.x = Math.max(0, Math.cos(f.animPhase)) * 0.9 * opts.speedRatio;
    f.hips.position.y = 0.96 + Math.abs(Math.sin(f.animPhase)) * 0.08 * opts.speedRatio;
  } else {
    const breath = Math.sin(time * 2.8);
    f.leftLeg.rotation.x = THREE.MathUtils.lerp(f.leftLeg.rotation.x, -0.12, dt * 10);
    f.rightLeg.rotation.x = THREE.MathUtils.lerp(f.rightLeg.rotation.x, 0.12, dt * 10);
    f.leftShin.rotation.x = THREE.MathUtils.lerp(f.leftShin.rotation.x, 0.14, dt * 10);
    f.rightShin.rotation.x = THREE.MathUtils.lerp(f.rightShin.rotation.x, 0.1, dt * 10);
    f.hips.position.y = 0.97 + breath * 0.02;
  }

  // Upper body & Weapon Combat Poses!
  const p = opts.poseProgress;
  const swing = Math.sin(p * Math.PI);
  const isRanged =
    f.weaponId === 'chrono_rifle' ||
    f.weaponId === 'nova_bow' ||
    f.weaponId === 'vortex_cannon';

  f.equippedWeapon.slashArc.visible = false;
  f.torso.rotation.x = 0.06;
  f.torso.rotation.y = 0;

  if (opts.pose === 'light_1' || opts.pose === 'light_2' || opts.pose === 'light_3') {
    if (isRanged) {
      f.rightArm.rotation.set(-1.35 - swing * 0.3, 0.12, 0);
      f.leftArm.rotation.set(-1.15, -0.45, 0);
    } else if (f.weaponId === 'volt_spear') {
      // Forward lightning thrust!
      f.rightArm.rotation.set(-1.55, 0, 0);
      f.rightForearm.rotation.x = -0.15;
      f.torso.rotation.y = -0.4 + swing * 0.8;
      f.weaponMount.position.z = 0.14 + swing * 0.75;
      f.equippedWeapon.slashArc.visible = p > 0.15 && p < 0.85;
      f.equippedWeapon.slashArc.scale.set(0.6, 1.5, 1);
    } else {
      const dir = opts.pose === 'light_2' ? -1 : 1;
      f.rightArm.rotation.set(-1.35, dir * (-1.1 + swing * 2.3), 0.35 * dir);
      f.leftArm.rotation.set(-1.1, -dir * (-0.8 + swing * 1.7), -0.25 * dir);
      f.torso.rotation.y = dir * (-0.45 + swing * 0.95);
      f.equippedWeapon.slashArc.visible = p > 0.12 && p < 0.85;
      f.equippedWeapon.slashArc.rotation.z = dir * (-0.9 + p * 2.1);
      f.equippedWeapon.slashArc.scale.setScalar(1.0);
    }
  } else if (opts.pose === 'heavy') {
    if (isRanged) {
      f.rightArm.rotation.set(-1.55 - swing * 0.45, 0.1, 0);
      f.leftArm.rotation.set(-1.35, -0.45, 0);
      f.torso.rotation.x = -0.12 * swing;
    } else {
      // Dramatic overhead slam (Hammer / Katana heavy cleave!)
      const overhead = p < 0.38 ? -2.9 * (p / 0.38) : -2.9 + ((p - 0.38) / 0.62) * 3.1;
      f.rightArm.rotation.set(overhead, 0.1, 0);
      f.leftArm.rotation.set(overhead * 0.85, -0.35, 0);
      f.torso.rotation.x = p < 0.38 ? -0.28 : 0.45 * swing;
      f.equippedWeapon.slashArc.visible = p > 0.38 && p < 0.9;
      f.equippedWeapon.slashArc.scale.setScalar(1.45);
      f.equippedWeapon.slashArc.rotation.z = p * 3.2;
    }
  } else if (opts.pose === 'special') {
    f.torso.rotation.y = p * Math.PI * 2;
    f.rightArm.rotation.set(-1.55, 0.8, 0.4);
    f.leftArm.rotation.set(-1.55, -0.8, -0.4);
    f.equippedWeapon.slashArc.visible = !isRanged;
    f.equippedWeapon.slashArc.scale.setScalar(1.7);
    f.equippedWeapon.slashArc.rotation.z = time * 18;
  } else if (opts.pose === 'block') {
    f.rightArm.rotation.set(-1.35, 0.72, 0.55);
    f.leftArm.rotation.set(-1.45, -0.65, -0.45);
    f.torso.rotation.x = 0.12;
  } else if (opts.pose === 'stun') {
    f.torso.rotation.x = -0.35;
    f.rightArm.rotation.set(-0.4, -0.5, -0.5);
    f.leftArm.rotation.set(-0.4, 0.5, 0.5);
  } else if (opts.pose === 'victory') {
    f.rightArm.rotation.set(-2.65, -0.15, -0.3);
    f.leftArm.rotation.set(-0.6, 0.25, 0.35);
    f.torso.rotation.y = Math.sin(time * 2) * 0.22;
  } else {
    // Combat ready stance!
    f.weaponMount.position.z = 0.14;
    if (isRanged) {
      f.rightArm.rotation.set(-1.32, 0.15, 0);
      f.leftArm.rotation.set(-1.12, -0.42, 0);
      f.rightForearm.rotation.x = -0.22;
      f.leftForearm.rotation.x = -0.48;
    } else {
      f.rightArm.rotation.set(-0.85, -0.35, -0.22);
      f.leftArm.rotation.set(-0.95, 0.25, 0.22);
      f.rightForearm.rotation.x = -0.45;
      f.leftForearm.rotation.x = -0.45;
    }
  }

  // Flowing poncho wave + Halo rotation
  for (let i = 0; i < f.cloakPanels.length; i++) {
    const pan = f.cloakPanels[i];
    const billow = 0.16 + opts.speedRatio * 0.42 + (opts.pose === 'air' ? 0.45 : 0);
    pan.rotation.x = billow + Math.sin(time * (4.5 + opts.speedRatio * 6) + i * 0.9) * (0.08 + opts.speedRatio * 0.1);
  }
  if (f.haloRing) {
    f.haloRing.rotation.z = time * 1.4;
    f.haloRing.rotation.y = Math.sin(time * 1.1) * 0.35;
  }
}
