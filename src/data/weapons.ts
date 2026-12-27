export type WeaponId =
  | 'plasma_katana'
  | 'dual_blades'
  | 'gravity_hammer'
  | 'volt_spear'
  | 'chrono_rifle'
  | 'nova_bow'
  | 'quantum_boomerang'
  | 'vortex_cannon';

export type WeaponFinishId = 'standard' | 'crimson' | 'solar' | 'void' | 'prism';

export interface WeaponFinish {
  id: WeaponFinishId;
  nameFr: string;
  nameEn: string;
  metalColor: number;
  glowColor: number;
  cost: number;
  isChromatic?: boolean;
}

export const WEAPON_FINISHES: WeaponFinish[] = [
  { id: 'standard', nameFr: 'Titane Cyber', nameEn: 'Cyber Titanium', metalColor: 0xcbd5e1, glowColor: 0x00f5ff, cost: 0 },
  { id: 'crimson', nameFr: 'Forge Écarlate', nameEn: 'Crimson Forge', metalColor: 0x2a1219, glowColor: 0xff2244, cost: 350 },
  { id: 'solar', nameFr: 'Or Solaire', nameEn: 'Solar Gold', metalColor: 0xf4c430, glowColor: 0xff9f1c, cost: 650 },
  { id: 'void', nameFr: 'Obsidienne Néant', nameEn: 'Void Obsidian', metalColor: 0x1a1030, glowColor: 0xc77dff, cost: 950 },
  { id: 'prism', nameFr: 'Prisme Quantique', nameEn: 'Quantum Prism', metalColor: 0xe2e8f0, glowColor: 0x00ff88, cost: 1600, isChromatic: true },
];

export type WeaponCategory = 'melee' | 'ranged' | 'hybrid';

export interface WeaponDef {
  id: WeaponId;
  category: WeaponCategory;
  icon: string;
  nameFr: string;
  nameEn: string;
  descFr: string;
  descEn: string;
  specialNameFr: string;
  specialNameEn: string;
  specialDescFr: string;
  specialDescEn: string;
  unlockCost: number;
  unlockLevel: number;
  damageLight: number;
  damageHeavy: number;
  knockbackLight: number;
  knockbackHeavy: number;
  reach: number;
  attackCooldown: number;
  heavyCooldown: number;
  specialCooldown: number;
  weight: number; // affects movement speed slightly (0.88 heavy .. 1.08 agile)
  critChance: number;
  defaultColor: number;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'plasma_katana',
    category: 'melee',
    icon: '⚔️',
    nameFr: 'Katana Plasma',
    nameEn: 'Plasma Katana',
    descFr: 'Équilibré et tranchant : combos rapides à 3 coups et contre-attaques chirurgicales.',
    descEn: 'Balanced razor blade: fluid 3-hit combos and lethal counter-slashes.',
    specialNameFr: 'Iaido Éclair',
    specialNameEn: 'Flash Iaido',
    specialDescFr: 'Traversée foudroyante qui tranche tout sur sa ligne.',
    specialDescEn: 'Blinding dash-slash cutting through everything ahead.',
    unlockCost: 0,
    unlockLevel: 1,
    damageLight: 14,
    damageHeavy: 28,
    knockbackLight: 7.5,
    knockbackHeavy: 15.5,
    reach: 2.9,
    attackCooldown: 0.30,
    heavyCooldown: 0.72,
    specialCooldown: 4.5,
    weight: 1.02,
    critChance: 0.16,
    defaultColor: 0x00f5ff,
  },
  {
    id: 'dual_blades',
    category: 'melee',
    icon: '🗡️',
    nameFr: 'Lames Doubles',
    nameEn: 'Twin Cyber-Blades',
    descFr: 'Ultra-rapides et agiles : enchaînements frénétiques et pression continue.',
    descEn: 'Blistering speed and agility: relentless multi-hit pressure.',
    specialNameFr: 'Cyclone Lacérant',
    specialNameEn: 'Razor Cyclone',
    specialDescFr: 'Tourbillon 360° qui découpe ennemis et projectiles.',
    specialDescEn: '360° whirlwind slicing foes and incoming projectiles.',
    unlockCost: 260,
    unlockLevel: 1,
    damageLight: 10,
    damageHeavy: 22,
    knockbackLight: 5.5,
    knockbackHeavy: 11.5,
    reach: 2.35,
    attackCooldown: 0.20,
    heavyCooldown: 0.56,
    specialCooldown: 4.2,
    weight: 1.08,
    critChance: 0.22,
    defaultColor: 0xff2e93,
  },
  {
    id: 'gravity_hammer',
    category: 'melee',
    icon: '🔨',
    nameFr: 'Marteau Gravité',
    nameEn: 'Gravity Hammer',
    descFr: 'Arme lourde dévastatrice : brise les gardes et éjecte hors de l’arène !',
    descEn: 'Crushing heavy weapon: shatters blocks and launches enemies off edges!',
    specialNameFr: 'Onde Sismique',
    specialNameEn: 'Seismic Slam',
    specialDescFr: 'Frappe au sol créant une onde qui propulse en l’air.',
    specialDescEn: 'Ground slam unleashing an upward shockwave.',
    unlockCost: 420,
    unlockLevel: 2,
    damageLight: 22,
    damageHeavy: 42,
    knockbackLight: 14.0,
    knockbackHeavy: 24.5,
    reach: 3.1,
    attackCooldown: 0.56,
    heavyCooldown: 1.05,
    specialCooldown: 5.5,
    weight: 0.89,
    critChance: 0.14,
    defaultColor: 0xff7a00,
  },
  {
    id: 'volt_spear',
    category: 'melee',
    icon: '🔱',
    nameFr: 'Lance Éclair',
    nameEn: 'Volt Spear',
    descFr: 'Portée exceptionnelle : garde les adversaires à distance avec des estocades précises.',
    descEn: 'Superior reach: controls space with piercing lightning thrusts.',
    specialNameFr: 'Javelot Foudre',
    specialNameEn: 'Thunder Javelin',
    specialDescFr: 'Lance un javelot foudroyant ultra-rapide qui explose à l’impact.',
    specialDescEn: 'Hurls a high-velocity lightning spear that blasts on impact.',
    unlockCost: 580,
    unlockLevel: 3,
    damageLight: 15,
    damageHeavy: 30,
    knockbackLight: 9.5,
    knockbackHeavy: 16.5,
    reach: 3.85,
    attackCooldown: 0.36,
    heavyCooldown: 0.78,
    specialCooldown: 4.8,
    weight: 1.0,
    critChance: 0.18,
    defaultColor: 0x38bdf8,
  },
  {
    id: 'chrono_rifle',
    category: 'ranged',
    icon: '🔫',
    nameFr: 'Fusil Chrono-Pulse',
    nameEn: 'Chrono-Pulse Rifle',
    descFr: 'Fusil plasma lourd style Cable : tirs rafales + canon lourd explosif.',
    descEn: 'Heavy Cable-style plasma rifle: rapid bursts + heavy knockback slug.',
    specialNameFr: 'Bouclier Kinésis',
    specialNameEn: 'Kinesis Reflector',
    specialDescFr: 'Active un bouclier 3D qui renvoie tous les tirs ennemis ×2.',
    specialDescEn: 'Projects a 3D forcefield that deflects shots back at 2x power.',
    unlockCost: 0,
    unlockLevel: 1,
    damageLight: 12,
    damageHeavy: 26,
    knockbackLight: 5.2,
    knockbackHeavy: 14.5,
    reach: 16.0,
    attackCooldown: 0.24,
    heavyCooldown: 0.82,
    specialCooldown: 6.0,
    weight: 0.98,
    critChance: 0.15,
    defaultColor: 0x00f5ff,
  },
  {
    id: 'nova_bow',
    category: 'ranged',
    icon: '🏹',
    nameFr: 'Arc Énergétique',
    nameEn: 'Nova Energy Bow',
    descFr: 'Flèches plasma rapides à très fort taux critique et tir triple perforant.',
    descEn: 'High-velocity plasma arrows with deadly crits and triple spread shot.',
    specialNameFr: 'Salve Stellaire',
    specialNameEn: 'Starfall Volley',
    specialDescFr: 'Tire un éventail de 5 flèches explosives à haute vélocité.',
    specialDescEn: 'Fires a 5-arrow fan of explosive high-speed plasma bolts.',
    unlockCost: 720,
    unlockLevel: 3,
    damageLight: 16,
    damageHeavy: 33,
    knockbackLight: 7.0,
    knockbackHeavy: 15.0,
    reach: 18.0,
    attackCooldown: 0.38,
    heavyCooldown: 0.88,
    specialCooldown: 5.2,
    weight: 1.05,
    critChance: 0.28,
    defaultColor: 0xffd60a,
  },
  {
    id: 'quantum_boomerang',
    category: 'hybrid',
    icon: '🪃',
    nameFr: 'Boomerang Quantique',
    nameEn: 'Quantum Boomerang',
    descFr: 'Rebondit sur les obstacles et revient en frappant à l’aller comme au retour !',
    descEn: 'Ricochets off walls and returns, hitting enemies coming and going!',
    specialNameFr: 'Disque Orbital',
    specialNameEn: 'Hyper Orbit Disc',
    specialDescFr: 'Lance 3 boomerangs géants qui cisaillent toute l’arène.',
    specialDescEn: 'Launches 3 giant ricocheting energy discs across the arena.',
    unlockCost: 900,
    unlockLevel: 4,
    damageLight: 14,
    damageHeavy: 24,
    knockbackLight: 8.0,
    knockbackHeavy: 14.0,
    reach: 13.0,
    attackCooldown: 0.44,
    heavyCooldown: 0.86,
    specialCooldown: 5.4,
    weight: 1.04,
    critChance: 0.18,
    defaultColor: 0x00ff88,
  },
  {
    id: 'vortex_cannon',
    category: 'hybrid',
    icon: '🌀',
    nameFr: 'Canon Graviton',
    nameEn: 'Vortex Graviton Cannon',
    descFr: 'Arme expérimentale chaotique : sphères explosives et singularité gravitationnelle !',
    descEn: 'Experimental chaos weapon: explosive orbs & black-hole singularity pull!',
    specialNameFr: 'Singularité 3D',
    specialNameEn: '3D Singularity',
    specialDescFr: 'Crée un trou noir qui aspire les combattants puis les éjecte violemment !',
    specialDescEn: 'Spawns a vortex that pulls fighters inward then blasts them flying!',
    unlockCost: 1350,
    unlockLevel: 5,
    damageLight: 17,
    damageHeavy: 32,
    knockbackLight: 10.5,
    knockbackHeavy: 20.0,
    reach: 14.0,
    attackCooldown: 0.52,
    heavyCooldown: 1.05,
    specialCooldown: 6.5,
    weight: 0.92,
    critChance: 0.16,
    defaultColor: 0xc084fc,
  },
];

export function getWeapon(id: WeaponId): WeaponDef {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export function getWeaponFinish(id: WeaponFinishId): WeaponFinish {
  return WEAPON_FINISHES.find((f) => f.id === id) ?? WEAPON_FINISHES[0];
}
