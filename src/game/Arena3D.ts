import * as THREE from 'three';

export interface CoverBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface ArenaHandles {
  group: THREE.Group;
  covers: CoverBox[];
  rainPoints: THREE.Points;
  beaconRings: THREE.Mesh[];
  arenaHalfSize: number;
}

export function buildCyberpunkArena(): ArenaHandles {
  const group = new THREE.Group();
  const arenaHalfSize = 18;
  const covers: CoverBox[] = [];
  const beaconRings: THREE.Mesh[] = [];

  // Procedural cyber-tile floor texture (wet reflective dark concrete + neon grid)
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 512;
  texCanvas.height = 512;
  const ctx = texCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0a0f1f';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle metallic panels
    ctx.fillStyle = '#0e162c';
    ctx.fillRect(8, 8, 240, 240);
    ctx.fillRect(264, 264, 240, 240);
    // Crisp cyan grid lines
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.24)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 508, 508);
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.09)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
  }
  const floorTex = new THREE.CanvasTexture(texCanvas);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(12, 12);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaHalfSize * 2, arenaHalfSize * 2),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.32,
      metalness: 0.55,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Center holographic pedestal ring (looks sick in both menu showcase and combat!)
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const centerRing = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.18, 48), ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.02;
  group.add(centerRing);
  beaconRings.push(centerRing);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.32, 64),
    new THREE.MeshStandardMaterial({
      color: 0xff2e93,
      emissive: 0xff2e93,
      emissiveIntensity: 1.4,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.015;
  group.add(outerRing);
  beaconRings.push(outerRing);

  // Perimeter low neon-trimmed rooftop parapet walls
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x161f38,
    roughness: 0.5,
    metalness: 0.6,
  });
  const neonStripCyan = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00f5ff,
    emissiveIntensity: 2.2,
  });
  const neonStripPink = new THREE.MeshStandardMaterial({
    color: 0xff2e93,
    emissive: 0xff2e93,
    emissiveIntensity: 2.2,
  });

  const sides: Array<[number, number, number, number]> = [
    [0, -arenaHalfSize, arenaHalfSize * 2 + 1, 0.8],
    [0, arenaHalfSize, arenaHalfSize * 2 + 1, 0.8],
    [-arenaHalfSize, 0, 0.8, arenaHalfSize * 2 + 1],
    [arenaHalfSize, 0, 0.8, arenaHalfSize * 2 + 1],
  ];
  for (const [x, z, w, d] of sides) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.0, d), wallMat);
    wall.position.set(x, 0.5, z);
    wall.receiveShadow = true;
    group.add(wall);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), neonStripCyan);
    trim.position.set(x, 1.04, z);
    group.add(trim);
  }

  // 8 Tactical 3D Cover Pillars & Cyber Crates (symmetric around center!)
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x1a2540,
    roughness: 0.42,
    metalness: 0.65,
  });
  const coverLayout: Array<{ x: number; z: number; w: number; d: number; h: number; pink?: boolean }> = [
    { x: -7.5, z: -7.5, w: 2.4, d: 2.4, h: 2.5 },
    { x: 7.5, z: -7.5, w: 2.4, d: 2.4, h: 2.5, pink: true },
    { x: -7.5, z: 7.5, w: 2.4, d: 2.4, h: 2.5, pink: true },
    { x: 7.5, z: 7.5, w: 2.4, d: 2.4, h: 2.5 },
    { x: 0, z: -11.5, w: 4.2, d: 1.5, h: 1.55 },
    { x: 0, z: 11.5, w: 4.2, d: 1.5, h: 1.55, pink: true },
    { x: -11.5, z: 0, w: 1.5, d: 4.2, h: 1.55, pink: true },
    { x: 11.5, z: 0, w: 1.5, d: 4.2, h: 1.55 },
  ];

  for (const c of coverLayout) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), coverMat);
    mesh.position.set(c.x, c.h * 0.5, c.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(c.w + 0.08, 0.11, c.d + 0.08),
      c.pink ? neonStripPink : neonStripCyan
    );
    strip.position.set(c.x, c.h - 0.15, c.z);
    group.add(strip);

    covers.push({
      x: c.x,
      z: c.z,
      halfW: c.w * 0.5,
      halfD: c.d * 0.5,
      height: c.h,
    });
  }

  // Towering Cyberpunk Megacity Skyline with procedural lit neon windows!
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 256;
  winCanvas.height = 512;
  const wctx = winCanvas.getContext('2d');
  if (wctx) {
    wctx.fillStyle = '#0d1428';
    wctx.fillRect(0, 0, 256, 512);
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 10; col++) {
        const seed = (row * 17 + col * 31) % 11;
        if (seed < 4) {
          wctx.fillStyle =
            seed === 0
              ? 'rgba(0, 245, 255, 0.85)'
              : seed === 1
                ? 'rgba(255, 214, 10, 0.75)'
                : seed === 2
                  ? 'rgba(255, 46, 147, 0.72)'
                  : 'rgba(148, 197, 255, 0.6)';
          wctx.fillRect(10 + col * 24, 8 + row * 16, 14, 8);
        }
      }
    }
  }
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.wrapS = THREE.RepeatWrapping;
  winTex.wrapT = THREE.RepeatWrapping;

  const bldgMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissiveMap: winTex,
    emissive: 0x88ccff,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    metalness: 0.45,
  });
  const signColors = [0x00f5ff, 0xff2e93, 0xff9f1c, 0x8b5cf6];
  const signMats = signColors.map(
    (col) =>
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 2.0,
      })
  );

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const dist = 28 + (i % 4) * 7;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const bw = 4.5 + (i % 3) * 2.2;
    const bd = 4.5 + ((i + 1) % 3) * 2.0;
    const bh = 16 + ((i * 7) % 26);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMat);
    tower.position.set(bx, bh * 0.5 - 10, bz);
    group.add(tower);

    // Neon skyscraper billboard stripe
    const stripeMat = signMats[i % signMats.length];
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.18, 0.55, bd + 0.18),
      stripeMat
    );
    stripe.position.set(bx, bh * 0.65 - 8, bz);
    group.add(stripe);

    const topBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.6, 0.4, bd * 0.6),
      signMats[(i + 2) % signMats.length]
    );
    topBeacon.position.set(bx, bh - 10 + 0.25, bz);
    group.add(topBeacon);
  }

  // Atmospheric falling cyber rain / embers
  const rainCount = 340;
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 46;
    rainPositions[i * 3 + 1] = Math.random() * 20;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0x67e8f9,
      size: 0.16,
      transparent: true,
      opacity: 0.55,
    })
  );
  group.add(rainPoints);

  return { group, covers, rainPoints, beaconRings, arenaHalfSize };
}
