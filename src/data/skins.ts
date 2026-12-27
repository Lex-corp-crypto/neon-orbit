export type Lang = 'fr' | 'en';
export type GameMode = 'arcade' | 'boss_rush' | 'daily';

export type OperativeId = 'kronos' | 'ronin' | 'valkyrie' | 'phantom' | 'omega';

export interface OperativeSkin {
  id: OperativeId;
  codeName: string;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  perkFr: string;
  perkEn: string;
  unlockScore: number;
  creditCost: number;
  headStyle: 'cable_hair' | 'ronin_visor' | 'valkyrie_helm' | 'phantom_hood' | 'omega_crown';
  skinTone: number;
  hairColor: number;
  armorPrimary: number;
  armorSecondary: number;
  bionicChrome: number;
  cloakColor: number;
  glowColor: number;
  accentColor: number;
  weaponGlow: number;
  isChromatic?: boolean;
  stats: {
    damageMult: number;
    fireRateMult: number;
    speedMult: number;
    dashCdMult: number;
    shieldDurMult: number;
    creditMult: number;
    bonusHp: number;
  };
}

export const OPERATIVE_SKINS: OperativeSkin[] = [
  {
    id: 'kronos',
    codeName: 'KRONOS-09',
    titleFr: 'Cyber-Mercenaire (Style Cable)',
    titleEn: 'Cyber-Mercenary (Cable Style)',
    descFr: 'Œil cybernétique cyan, bras bionique en chrome, poncho tactique & fusil Chrono-Pulse.',
    descEn: 'Glowing cyan cyber-eye, chrome bionic arm, tactical shoulder poncho & Chrono-Pulse rifle.',
    perkFr: 'Bouclier Kinésis +25 % durée',
    perkEn: 'Kinesis Shield +25% duration',
    unlockScore: 0,
    creditCost: 0,
    headStyle: 'cable_hair',
    skinTone: 0xd9a78b,
    hairColor: 0xb8c4d4,
    armorPrimary: 0x3f526e,
    armorSecondary: 0x243044,
    bionicChrome: 0xe6f0ff,
    cloakColor: 0x6b5f4f,
    glowColor: 0x00f5ff,
    accentColor: 0xff9f1c,
    weaponGlow: 0x00f5ff,
    stats: {
      damageMult: 1.0,
      fireRateMult: 1.0,
      speedMult: 1.0,
      dashCdMult: 1.0,
      shieldDurMult: 1.25,
      creditMult: 1.0,
      bonusHp: 0,
    },
  },
  {
    id: 'ronin',
    codeName: 'RONIN-X',
    titleFr: 'Cyber-Samouraï Écarlate',
    titleEn: 'Crimson Cyber-Samurai',
    descFr: 'Visière tactique rouge sang, manteau blindé noir-carmin & lame bionique surchargée.',
    descEn: 'Crimson cyber-visor, armored obsidian-red coat & overcharged bionic blade.',
    perkFr: '+18 % Dégâts Fusil & Lame',
    perkEn: '+18% Rifle & Blade Damage',
    unlockScore: 2000,
    creditCost: 450,
    headStyle: 'ronin_visor',
    skinTone: 0xd5a488,
    hairColor: 0x151822,
    armorPrimary: 0x18131b,
    armorSecondary: 0x3a0f1d,
    bionicChrome: 0x303645,
    cloakColor: 0x8f1128,
    glowColor: 0xff2244,
    accentColor: 0xff7a00,
    weaponGlow: 0xff2244,
    stats: {
      damageMult: 1.18,
      fireRateMult: 1.04,
      speedMult: 1.04,
      dashCdMult: 0.95,
      shieldDurMult: 1.0,
      creditMult: 1.0,
      bonusHp: 0,
    },
  },
  {
    id: 'valkyrie',
    codeName: 'VALKYRIE-7',
    titleFr: 'Exo-Commando Solaire',
    titleEn: 'Solar Exo-Commando',
    descFr: 'Exo-armure titane blanc & or, visière ambre HUD, propulseurs dorsaux & canon rail.',
    descEn: 'White-gold titanium exo-suit, amber HUD visor, twin thrusters & solar railgun.',
    perkFr: '+25 % Q-Crédits & +10 % Vitesse',
    perkEn: '+25% Q-Credits & +10% Speed',
    unlockScore: 5000,
    creditCost: 1100,
    headStyle: 'valkyrie_helm',
    skinTone: 0xc9967a,
    hairColor: 0x222634,
    armorPrimary: 0xe6ecf5,
    armorSecondary: 0x2c3548,
    bionicChrome: 0xffd166,
    cloakColor: 0xb87d14,
    glowColor: 0xffbe0b,
    accentColor: 0x00f5ff,
    weaponGlow: 0xffbe0b,
    stats: {
      damageMult: 1.08,
      fireRateMult: 1.06,
      speedMult: 1.1,
      dashCdMult: 0.92,
      shieldDurMult: 1.0,
      creditMult: 1.25,
      bonusHp: 10,
    },
  },
  {
    id: 'phantom',
    codeName: 'PHANTOM-ZERO',
    titleFr: 'Assassin du Néant',
    titleEn: 'Void Cyber-Assassin',
    descFr: 'Capuche tactique carbone, œil bionique violet néon, cape spectrale & phase-dash rapide.',
    descEn: 'Carbon stealth hood, neon-violet cyber-eye, spectral cloak & rapid phase-dash.',
    perkFr: '-25 % Recharge Dash & +15 % Cadence',
    perkEn: '-25% Dash Cooldown & +15% Fire Rate',
    unlockScore: 9000,
    creditCost: 2000,
    headStyle: 'phantom_hood',
    skinTone: 0xc69478,
    hairColor: 0x101018,
    armorPrimary: 0x131124,
    armorSecondary: 0x261742,
    bionicChrome: 0x9d4edd,
    cloakColor: 0x2a144a,
    glowColor: 0xc77dff,
    accentColor: 0x00f5ff,
    weaponGlow: 0xc77dff,
    stats: {
      damageMult: 1.08,
      fireRateMult: 1.15,
      speedMult: 1.12,
      dashCdMult: 0.75,
      shieldDurMult: 1.0,
      creditMult: 1.1,
      bonusHp: 0,
    },
  },
  {
    id: 'omega',
    codeName: 'OMEGA-PRIME',
    titleFr: 'Chronomancien Légendaire',
    titleEn: 'Legendary Chronomancer',
    descFr: 'Armure quantique dorée chromatique, anneau chrono flottant & bras bionique surpuissant.',
    descEn: 'Chromatic gold-cyan quantum armor, floating chrono halo & apex plasma cannon.',
    perkFr: '+18 % Tout & +30 PV Max',
    perkEn: '+18% All Stats & +30 Max HP',
    unlockScore: 15000,
    creditCost: 3500,
    headStyle: 'omega_crown',
    skinTone: 0xd4a185,
    hairColor: 0xf0f6ff,
    armorPrimary: 0x1a1d2e,
    armorSecondary: 0xd4af37,
    bionicChrome: 0x00f5ff,
    cloakColor: 0x1c2541,
    glowColor: 0x00f5ff,
    accentColor: 0xff2e93,
    weaponGlow: 0xffd60a,
    isChromatic: true,
    stats: {
      damageMult: 1.18,
      fireRateMult: 1.18,
      speedMult: 1.12,
      dashCdMult: 0.82,
      shieldDurMult: 1.25,
      creditMult: 1.25,
      bonusHp: 30,
    },
  },
];

export interface LabUpgrade {
  id: 'armor' | 'rifle' | 'chrono' | 'kinesis' | 'credits';
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  icon: string;
  maxLevel: number;
  baseCost: number;
}

export const LAB_UPGRADES: LabUpgrade[] = [
  {
    id: 'armor',
    titleFr: 'Blindage Exo-Titane',
    titleEn: 'Exo-Titanium Armor',
    descFr: '+20 PV max par niveau.',
    descEn: '+20 max HP per level.',
    icon: '❤️',
    maxLevel: 5,
    baseCost: 200,
  },
  {
    id: 'rifle',
    titleFr: 'Bobines Chrono-Pulse',
    titleEn: 'Chrono-Pulse Coils',
    descFr: '+12 % dégâts de tir & lame par niveau.',
    descEn: '+12% rifle & blade damage per level.',
    icon: '⚡',
    maxLevel: 5,
    baseCost: 220,
  },
  {
    id: 'chrono',
    titleFr: 'Accélérateur Chrono-Dash',
    titleEn: 'Chrono-Dash Accelerator',
    descFr: '-10 % recharge du Dash par niveau.',
    descEn: '-10% Dash cooldown per level.',
    icon: '💨',
    maxLevel: 4,
    baseCost: 200,
  },
  {
    id: 'kinesis',
    titleFr: 'Émetteur Bouclier Kinésis',
    titleEn: 'Kinesis Shield Emitter',
    descFr: '+20 % durée & renvoi de projectiles.',
    descEn: '+20% shield duration & reflect power.',
    icon: '🛡️',
    maxLevel: 4,
    baseCost: 210,
  },
  {
    id: 'credits',
    titleFr: 'Extracteur Q-Crédits',
    titleEn: 'Q-Credit Extractor',
    descFr: '+15 % Q-Crédits après chaque mission.',
    descEn: '+15% Q-Credits earned per mission.',
    icon: '💎',
    maxLevel: 4,
    baseCost: 240,
  },
];

export function labCost(u: LabUpgrade, level: number): number {
  return Math.round(u.baseCost * Math.pow(1.6, level));
}

export function getSkinById(id: OperativeId): OperativeSkin {
  return OPERATIVE_SKINS.find((s) => s.id === id) ?? OPERATIVE_SKINS[0];
}
