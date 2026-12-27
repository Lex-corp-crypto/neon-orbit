import * as THREE from 'three';
import { WeaponFinish, WeaponId } from '../data/weapons';

export interface BuiltWeapon {
  primaryGroup: THREE.Group;
  offhandGroup: THREE.Group | null;
  muzzlePoint: THREE.Object3D;
  glowMaterials: THREE.MeshStandardMaterial[];
  slashArc: THREE.Mesh;
}

function stdMat(
  color: number,
  roughness = 0.35,
  metalness = 0.78,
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

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}

export function buildWeapon3D(
  weaponId: WeaponId,
  finish: WeaponFinish,
  fallbackGlow: number
): BuiltWeapon {
  const primaryGroup = new THREE.Group();
  let offhandGroup: THREE.Group | null = null;
  const glowColor = finish.id === 'standard' ? fallbackGlow : finish.glowColor;

  const metalMat = stdMat(finish.metalColor, 0.22, 0.90);
  const darkMat = stdMat(0x161b26, 0.45, 0.65);
  const glowMat = stdMat(glowColor, 0.16, 0.2, glowColor, 2.5);
  const glowMaterials = [glowMat];

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, 1.0);
  primaryGroup.add(muzzlePoint);

  switch (weaponId) {
    case 'plasma_katana': {
      // Sleek cyber-katana hilt + guard + long glowing plasma edge
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.03, 0.032, 0.38, 8), darkMat, 0, 0, -0.05, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.14, 0.06, 0.04), metalMat, 0, 0, 0.14);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.025, 0.06, 1.38), metalMat, 0, 0.01, 0.84);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.018, 0.026, 1.44), glowMat, 0, 0.048, 0.86);
      muzzlePoint.position.set(0, 0.02, 1.5);
      break;
    }

    case 'dual_blades': {
      // Main-hand & off-hand curved neon cyber-daggers / wakizashi
      const makeBlade = (g: THREE.Group) => {
        addMesh(g, new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), darkMat, 0, 0, -0.02, Math.PI / 2, 0, 0);
        addMesh(g, new THREE.BoxGeometry(0.024, 0.065, 0.92), metalMat, 0, 0.01, 0.56);
        addMesh(g, new THREE.BoxGeometry(0.02, 0.025, 0.98), glowMat, 0, 0.05, 0.58);
      };
      makeBlade(primaryGroup);
      offhandGroup = new THREE.Group();
      makeBlade(offhandGroup);
      muzzlePoint.position.set(0, 0, 1.05);
      break;
    }

    case 'gravity_hammer': {
      // Massive heavy war-hammer with glowing gravity core & side thrusters
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.042, 0.042, 1.45, 8), darkMat, 0, 0, 0.55, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.56, 0.36, 0.42), metalMat, 0, 0, 1.24);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.60, 0.12, 0.14), glowMat, 0, 0, 1.24);
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.14, 0.14, 0.62, 10), glowMat, 0, 0, 1.24, 0, 0, Math.PI / 2);
      muzzlePoint.position.set(0, 0, 1.45);
      break;
    }

    case 'volt_spear': {
      // Long sleek electric glaive / spear with forked glowing tip
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.032, 0.032, 2.05, 8), darkMat, 0, 0, 0.72, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.ConeGeometry(0.08, 0.55, 6), glowMat, 0, 0, 1.98, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.24, 0.04, 0.22), metalMat, 0, 0, 1.66);
      addMesh(primaryGroup, new THREE.TorusGeometry(0.09, 0.016, 6, 12), glowMat, 0, 0, 1.55);
      muzzlePoint.position.set(0, 0, 2.2);
      break;
    }

    case 'chrono_rifle': {
      // Heavy futuristic Cable-style Chrono-Pulse rifle!
      addMesh(primaryGroup, new THREE.BoxGeometry(0.12, 0.19, 0.80), darkMat, 0, 0.02, 0.24);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.075, 0.055, 0.94), metalMat, 0, 0.095, 0.38);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.08, 0.055, 0.74), metalMat, 0, -0.05, 0.34);
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.036, 0.036, 0.65, 8), glowMat, 0, 0.02, 0.42, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.07, 0.075, 0.22), darkMat, 0, 0.16, 0.16);
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), darkMat, 0, -0.11, 0.12, 0, 0, Math.PI / 2);
      muzzlePoint.position.set(0, 0.03, 0.94);
      break;
    }

    case 'nova_bow': {
      // Sleek curved cyber-compound energy bow + glowing bowstring & arrow!
      addMesh(primaryGroup, new THREE.TorusGeometry(0.68, 0.036, 8, 20, Math.PI * 0.95), metalMat, 0, 0, 0.15, 0, Math.PI / 2, -Math.PI * 0.475);
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.01, 0.01, 1.30, 6), glowMat, 0, 0, 0.12);
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.016, 0.016, 0.85, 6), glowMat, 0, 0, 0.42, Math.PI / 2, 0, 0);
      muzzlePoint.position.set(0, 0, 0.86);
      break;
    }

    case 'quantum_boomerang': {
      // Razor V-wing glowing boomerang disc
      addMesh(primaryGroup, new THREE.BoxGeometry(0.68, 0.04, 0.14), metalMat, 0.16, 0, 0.28, 0, -0.55, 0);
      addMesh(primaryGroup, new THREE.BoxGeometry(0.68, 0.04, 0.14), metalMat, -0.16, 0, 0.28, 0, 0.55, 0);
      addMesh(primaryGroup, new THREE.TorusGeometry(0.28, 0.024, 6, 16), glowMat, 0, 0, 0.26, Math.PI / 2, 0, 0);
      muzzlePoint.position.set(0, 0, 0.65);
      break;
    }

    case 'vortex_cannon': {
      // Experimental heavy graviton cannon with floating purple singularity rings
      addMesh(primaryGroup, new THREE.CylinderGeometry(0.13, 0.10, 0.86, 10), darkMat, 0, 0.02, 0.34, Math.PI / 2, 0, 0);
      addMesh(primaryGroup, new THREE.TorusGeometry(0.16, 0.024, 8, 16), glowMat, 0, 0.02, 0.52);
      addMesh(primaryGroup, new THREE.TorusGeometry(0.20, 0.024, 8, 16), glowMat, 0, 0.02, 0.74);
      addMesh(primaryGroup, new THREE.SphereGeometry(0.11, 10, 10), glowMat, 0, 0.02, 0.84);
      muzzlePoint.position.set(0, 0.02, 0.96);
      break;
    }
  }

  // Sweeping luminous slash-arc attached to weapon for crisp melee visual feedback!
  const arcGeo = new THREE.RingGeometry(0.85, 2.05, 22, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const slashArc = new THREE.Mesh(
    arcGeo,
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.visible = false;

  return {
    primaryGroup,
    offhandGroup,
    muzzlePoint,
    glowMaterials,
    slashArc,
  };
}
