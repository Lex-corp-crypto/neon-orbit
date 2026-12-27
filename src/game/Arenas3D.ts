import * as THREE from 'three';
import { ArenaDef, ArenaId, getArenaDef } from '../data/arenas';

export interface PlatformBox {
  id: string;
  x: number;
  y: number; // top surface Y
  z: number;
  halfW: number;
  halfD: number;
  thickness: number;
  mesh: THREE.Mesh;
  moving?: {
    axis: 'x' | 'z';
    origin: number;
    amp: number;
    speed: number;
    phase: number;
    vx: number;
    vz: number;
  };
  destructible?: {
    state: 'solid' | 'cracking' | 'fallen';
    timer: number;
    baseY: number;
    mat: THREE.MeshStandardMaterial;
  };
}

export interface WallPillar {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface HazardPulse {
  type: 'reactor_wave' | 'abyss_geyser';
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  active: boolean;
  warning: boolean;
  timer: number;
  mesh: THREE.Mesh;
}

export interface BuiltArena3D {
  def: ArenaDef;
  group: THREE.Group;
  platforms: PlatformBox[];
  pillars: WallPillar[];
  hazards: HazardPulse[];
  ambiencePoints: THREE.Points | null;
  searchlights: THREE.Group[];
  boundHalfSize: number;
  hasWalls: boolean;
  reactorTimer: number;
  collapseTimer: number;
}

function makeFloorTexture(baseHex: string, gridRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(8, 8, 240, 240);
    ctx.fillRect(264, 264, 240, 240);
    ctx.strokeStyle = gridRgba;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 508);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 8);
  return t;
}

function makeSkyscraperTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c1224';
    ctx.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 32; r++) {
      for (let col = 0; col < 10; col++) {
        const s = (r * 17 + col * 31) % 11;
        if (s < 4) {
          ctx.fillStyle =
            s === 0
              ? 'rgba(0,245,255,0.85)'
              : s === 1
                ? 'rgba(255,159,28,0.75)'
                : s === 2
                  ? 'rgba(255,46,147,0.72)'
                  : 'rgba(148,197,255,0.6)';
          ctx.fillRect(10 + col * 24, 8 + r * 16, 14, 8);
        }
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildArena3D(arenaId: ArenaId, particleBudget = 240): BuiltArena3D {
  const def = getArenaDef(arenaId);
  const group = new THREE.Group();
  const platforms: PlatformBox[] = [];
  const pillars: WallPillar[] = [];
  const hazards: HazardPulse[] = [];
  const searchlights: THREE.Group[] = [];
  let ambiencePoints: THREE.Points | null = null;
  let boundHalfSize = 14.5;
  let hasWalls = false;

  const neonMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    emissive: def.accentColor,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const secNeonMat = new THREE.MeshStandardMaterial({
    color: def.secondaryColor,
    emissive: def.secondaryColor,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const addPlatform = (
    id: string,
    x: number,
    topY: number,
    z: number,
    w: number,
    d: number,
    thickness: number,
    mat: THREE.MeshStandardMaterial,
    trimMat?: THREE.Material
  ): PlatformBox => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
    mesh.position.set(x, topY - thickness * 0.5, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
    if (trimMat) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.10, d + 0.08), trimMat);
      trim.position.set(0, thickness * 0.5 - 0.04, 0);
      mesh.add(trim);
    }
    const p: PlatformBox = {
      id,
      x,
      y: topY,
      z,
      halfW: w * 0.5,
      halfD: d * 0.5,
      thickness,
      mesh,
    };
    platforms.push(p);
    return p;
  };

  if (arenaId === 'void') {
    boundHalfSize = 11.5;
    hasWalls = false;
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeFloorTexture('#0c0a1d', 'rgba(139, 92, 246, 0.34)'),
      roughness: 0.30,
      metalness: 0.65,
    });
    // Floating monolith island with dangerous drop edges!
    addPlatform('void_main', 0, 0, 0, 21, 21, 1.4, floorMat, neonMat);

    // 2 small elevated edge shards
    addPlatform('void_west', -7.5, 1.4, 0, 3.6, 5.5, 0.45, floorMat, secNeonMat);
    addPlatform('void_east', 7.5, 1.4, 0, 3.6, 5.5, 0.45, floorMat, secNeonMat);

    // Glowing cosmic ring & floating obelisks outside the void edge
    const voidRing = new THREE.Mesh(new THREE.RingGeometry(13.8, 14.3, 64), neonMat);
    voidRing.rotation.x = -Math.PI / 2;
    voidRing.position.y = -2.5;
    group.add(voidRing);

    const obeliskMat = new THREE.MeshStandardMaterial({ color: 0x15112c, roughness: 0.4, metalness: 0.7 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const dist = 19 + (i % 2) * 5;
      const ob = new THREE.Mesh(new THREE.OctahedronGeometry(1.8 + (i % 3) * 0.7, 0), obeliskMat);
      ob.position.set(Math.cos(a) * dist, 1.5 + Math.sin(i * 2) * 3.5, Math.sin(a) * dist);
      ob.scale.set(0.65, 2.4, 0.65);
      group.add(ob);
    }
  } else if (arenaId === 'neon_district') {
    boundHalfSize = 15.5;
    hasWalls = true;
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeFloorTexture('#0a1022', 'rgba(0, 245, 255, 0.28)'),
      roughness: 0.30,
      metalness: 0.60,
    });
    addPlatform('neon_floor', 0, 0, 0, 31, 31, 1.0, floorMat);

    // 2 Elevated jumpable cyberpunk sky-platforms!
    const platMat = new THREE.MeshStandardMaterial({ color: 0x16223d, roughness: 0.35, metalness: 0.75 });
    addPlatform('neon_high_n', 0, 2.1, -7.8, 9.0, 3.8, 0.42, platMat, neonMat);
    addPlatform('neon_high_s', 0, 2.1, 7.8, 9.0, 3.8, 0.42, platMat, secNeonMat);

    // Perimeter parapet walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x151e34, roughness: 0.5, metalness: 0.6 });
    const walls: Array<[number, number, number, number]> = [
      [0, -15.5, 31.6, 0.8],
      [0, 15.5, 31.6, 0.8],
      [-15.5, 0, 0.8, 31.6],
      [15.5, 0, 0.8, 31.6],
    ];
    for (const [wx, wz, ww, wd] of walls) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, 1.3, wd), wallMat);
      m.position.set(wx, 0.65, wz);
      group.add(m);
      const t = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.12, wd), neonMat);
      t.position.set(wx, 1.32, wz);
      group.add(t);
    }

    // 4 Tactical cover pillars
    const pilCoords: Array<[number, number]> = [[-8.5, -5.5], [8.5, -5.5], [-8.5, 5.5], [8.5, 5.5]];
    for (const [px, pz] of pilCoords) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.6, 2.1), platMat);
      p.position.set(px, 1.3, pz);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);
      const s = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.2), secNeonMat);
      s.position.set(px, 2.45, pz);
      group.add(s);
      pillars.push({ x: px, z: pz, halfW: 1.05, halfD: 1.05, height: 2.6 });
    }

    // 24 Illuminated skyscrapers skyline!
    const winTex = makeSkyscraperTexture();
    const bldgMat = new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: 0x88ccff,
      emissiveIntensity: 0.55,
      roughness: 0.55,
      metalness: 0.45,
    });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dist = 26 + (i % 3) * 6;
      const h = 16 + ((i * 7) % 24);
      const b = new THREE.Mesh(new THREE.BoxGeometry(4.8, h, 4.8), bldgMat);
      b.position.set(Math.cos(a) * dist, h * 0.5 - 10, Math.sin(a) * dist);
      group.add(b);
    }
  } else if (arenaId === 'reactor') {
    boundHalfSize = 13.0;
    hasWalls = false;
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeFloorTexture('#1a100a', 'rgba(255, 122, 0, 0.34)'),
      roughness: 0.35,
      metalness: 0.72,
    });
    // Central octagonal-style industrial deck
    addPlatform('reactor_main', 0, 0, 0, 22, 22, 1.2, floorMat, neonMat);

    // 2 MOVING INDUSTRIAL PLATFORMS hovering outside the flanks!
    const movMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.3, metalness: 0.8 });
    const leftPlat = addPlatform('reactor_mov_l', -13.4, 1.3, 0, 4.2, 5.2, 0.45, movMat, secNeonMat);
    leftPlat.moving = { axis: 'z', origin: 0, amp: 6.2, speed: 1.4, phase: 0, vx: 0, vz: 0 };

    const rightPlat = addPlatform('reactor_mov_r', 13.4, 1.3, 0, 4.2, 5.2, 0.45, movMat, secNeonMat);
    rightPlat.moving = { axis: 'z', origin: 0, amp: 6.2, speed: 1.4, phase: Math.PI, vx: 0, vz: 0 };

    // Central Pulsing Reactor Core (solid pillar + shockwave emitter!)
    const corePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.55, 4.5, 14),
      new THREE.MeshStandardMaterial({ color: 0x241712, roughness: 0.3, metalness: 0.85 })
    );
    corePillar.position.set(0, 2.25, 0);
    corePillar.castShadow = true;
    group.add(corePillar);
    const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 1.1, 14), neonMat);
    coreGlow.position.set(0, 1.8, 0);
    group.add(coreGlow);
    pillars.push({ x: 0, z: 0, halfW: 1.5, halfD: 1.5, height: 4.5 });

    // Expanding shockwave ring hazard!
    const waveMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.0, 40),
      new THREE.MeshBasicMaterial({ color: 0xff7a00, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    waveMesh.rotation.x = -Math.PI / 2;
    waveMesh.position.y = 0.16;
    waveMesh.visible = false;
    group.add(waveMesh);
    hazards.push({
      type: 'reactor_wave',
      x: 0,
      z: 0,
      radius: 1.6,
      maxRadius: 12.2,
      active: false,
      warning: false,
      timer: 4.0,
      mesh: waveMesh,
    });
  } else if (arenaId === 'collapse') {
    boundHalfSize = 12.0;
    hasWalls = false;
    // 5x5 Grid of DESTRUCTIBLE TILES suspended over a crimson chasm!
    const tileSize = 4.2;
    const gap = 0.16;
    const step = tileSize + gap;
    for (let gx = -2; gx <= 2; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        const isCenter = gx === 0 && gz === 0;
        const mat = new THREE.MeshStandardMaterial({
          color: isCenter ? 0x2d1822 : 0x1e131a,
          roughness: 0.42,
          metalness: 0.65,
        });
        const tile = addPlatform(
          `tile_${gx}_${gz}`,
          gx * step,
          0,
          gz * step,
          tileSize,
          tileSize,
          0.75,
          mat,
          isCenter ? secNeonMat : neonMat
        );
        if (!isCenter) {
          tile.destructible = { state: 'solid', timer: 0, baseY: -0.375, mat };
        }
      }
    }
  } else if (arenaId === 'abyss') {
    boundHalfSize = 12.2;
    hasWalls = false;
    const floorMat = new THREE.MeshStandardMaterial({
      map: makeFloorTexture('#070511', 'rgba(199, 125, 255, 0.25)'),
      roughness: 0.35,
      metalness: 0.68,
    });
    addPlatform('abyss_main', 0, 0, 0, 23, 23, 1.2, floorMat, neonMat);

    // 2 Rotating Overhead Searchlight Cones!
    for (let i = 0; i < 2; i++) {
      const rig = new THREE.Group();
      rig.position.set(0, 12, 0);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 15, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xc77dff : 0x00ff88,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.set(4.5 * (i === 0 ? 1 : -1), -6.5, 0);
      beam.rotation.z = i === 0 ? 0.35 : -0.35;
      rig.add(beam);
      group.add(rig);
      searchlights.push(rig);
    }

    // 3 Periodic Energy Geyser Traps launching fighters sky-high!
    const geyserSpots: Array<[number, number]> = [[-5.5, -4.5], [5.5, 4.5], [0, -6.5]];
    for (let i = 0; i < geyserSpots.length; i++) {
      const [gx, gz] = geyserSpots[i];
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.7, 0.2, 16),
        new THREE.MeshBasicMaterial({
          color: 0xc77dff,
          transparent: true,
          opacity: 0.72,
        })
      );
      col.position.set(gx, 0.1, gz);
      group.add(col);
      hazards.push({
        type: 'abyss_geyser',
        x: gx,
        z: gz,
        radius: 1.85,
        maxRadius: 1.85,
        active: false,
        warning: false,
        timer: 2.5 + i * 2.1,
        mesh: col,
      });
    }
  }

  // Ambient floating neon dust / rain particles
  if (particleBudget > 0) {
    const pos = new Float32Array(particleBudget * 3);
    for (let i = 0; i < particleBudget; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 42;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    ambiencePoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: def.accentColor,
        size: arenaId === 'neon_district' ? 0.14 : 0.19,
        transparent: true,
        opacity: 0.55,
      })
    );
    group.add(ambiencePoints);
  }

  return {
    def,
    group,
    platforms,
    pillars,
    hazards,
    ambiencePoints,
    searchlights,
    boundHalfSize,
    hasWalls,
    reactorTimer: 4.5,
    collapseTimer: 4.2,
  };
}

export function getSupportPlatformAt(
  arena: BuiltArena3D,
  x: number,
  y: number,
  z: number,
  radius = 0.45
): PlatformBox | null {
  let best: PlatformBox | null = null;
  for (const p of arena.platforms) {
    if (p.destructible && p.destructible.state === 'fallen') continue;
    const withinX = Math.abs(x - p.x) <= p.halfW + radius * 0.4;
    const withinZ = Math.abs(z - p.z) <= p.halfD + radius * 0.4;
    if (withinX && withinZ && y >= p.y - 0.55) {
      if (!best || p.y > best.y) {
        best = p;
      }
    }
  }
  return best;
}

export function crackCollapseTileAt(arena: BuiltArena3D, x: number, z: number): boolean {
  if (arena.def.id !== 'collapse') return false;
  for (const p of arena.platforms) {
    if (!p.destructible || p.destructible.state !== 'solid') continue;
    if (Math.abs(x - p.x) <= p.halfW && Math.abs(z - p.z) <= p.halfD) {
      p.destructible.state = 'cracking';
      p.destructible.timer = 1.65;
      p.destructible.mat.emissive.setHex(0xff2a54);
      p.destructible.mat.emissiveIntensity = 1.6;
      return true;
    }
  }
  return false;
}

export function resetArenaHazards(arena: BuiltArena3D): void {
  for (const p of arena.platforms) {
    if (p.destructible) {
      p.destructible.state = 'solid';
      p.destructible.timer = 0;
      p.mesh.position.y = p.destructible.baseY;
      p.mesh.visible = true;
      p.destructible.mat.emissive.setHex(0x000000);
      p.destructible.mat.emissiveIntensity = 0;
    }
  }
  arena.collapseTimer = 4.2;
}

export function updateArena3D(
  arena: BuiltArena3D,
  dt: number,
  time: number,
  chaosMult = 1.0
): void {
  // Moving platforms
  for (const p of arena.platforms) {
    if (p.moving) {
      const m = p.moving;
      const prev = m.axis === 'x' ? p.x : p.z;
      const next = m.origin + Math.sin(time * m.speed * chaosMult + m.phase) * m.amp;
      if (m.axis === 'x') {
        p.x = next;
        m.vx = (next - prev) / Math.max(0.001, dt);
        m.vz = 0;
        p.mesh.position.x = next;
      } else {
        p.z = next;
        m.vz = (next - prev) / Math.max(0.001, dt);
        m.vx = 0;
        p.mesh.position.z = next;
      }
    }

    // Destructible tiles (THE COLLAPSE)
    if (p.destructible) {
      const d = p.destructible;
      if (d.state === 'cracking') {
        d.timer -= dt * chaosMult;
        p.mesh.position.y = d.baseY + Math.sin(time * 45) * 0.08;
        if (d.timer <= 0) {
          d.state = 'fallen';
          d.timer = 7.5; // Respawns after 7.5s so matches stay playable!
        }
      } else if (d.state === 'fallen') {
        p.mesh.position.y -= dt * 16;
        if (p.mesh.position.y < -14) p.mesh.visible = false;
        d.timer -= dt;
        if (d.timer <= 0) {
          d.state = 'solid';
          p.mesh.visible = true;
          p.mesh.position.y = d.baseY;
          d.mat.emissive.setHex(0x000000);
          d.mat.emissiveIntensity = 0;
        }
      }
    }
  }

  // Periodic outer tile cracking in THE COLLAPSE
  if (arena.def.id === 'collapse') {
    arena.collapseTimer -= dt * chaosMult;
    if (arena.collapseTimer <= 0) {
      arena.collapseTimer = 3.4;
      const solids = arena.platforms.filter((p) => p.destructible?.state === 'solid');
      if (solids.length > 9) {
        const pick = solids[Math.floor(Math.random() * solids.length)];
        crackCollapseTileAt(arena, pick.x, pick.z);
      }
    }
  }

  // Reactor shockwaves & Abyss geysers
  for (const h of arena.hazards) {
    if (h.type === 'reactor_wave') {
      if (!h.active) {
        h.timer -= dt * chaosMult;
        if (h.timer <= 0) {
          h.active = true;
          h.radius = 1.6;
          h.mesh.visible = true;
        }
      } else {
        h.radius += dt * 7.4 * chaosMult;
        h.mesh.scale.setScalar(h.radius);
        if (h.radius >= h.maxRadius) {
          h.active = false;
          h.mesh.visible = false;
          h.timer = 4.6;
        }
      }
    } else if (h.type === 'abyss_geyser') {
      h.timer -= dt * chaosMult;
      if (!h.warning && !h.active && h.timer <= 1.2) {
        h.warning = true;
        (h.mesh.material as THREE.MeshBasicMaterial).color.setHex(0xff2e93);
      }
      if (!h.active && h.timer <= 0) {
        h.active = true;
        h.warning = false;
        h.timer = 1.05;
        h.mesh.scale.set(1, 36, 1);
        h.mesh.position.y = 3.6;
        (h.mesh.material as THREE.MeshBasicMaterial).color.setHex(0xc77dff);
      } else if (h.active && h.timer <= 0) {
        h.active = false;
        h.timer = 4.2;
        h.mesh.scale.set(1, 1, 1);
        h.mesh.position.y = 0.1;
      }
    }
  }

  for (let i = 0; i < arena.searchlights.length; i++) {
    arena.searchlights[i].rotation.y += dt * (i === 0 ? 0.55 : -0.45);
  }

  // Ambient rain / void embers
  if (arena.ambiencePoints) {
    const pos = arena.ambiencePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vy = arena.def.id === 'void' || arena.def.id === 'abyss' ? 1.8 : -11.0;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) + vy * dt;
      if (y < 0) y = 18;
      if (y > 18) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }
}
