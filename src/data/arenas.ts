export type ArenaId = 'void' | 'reactor' | 'collapse' | 'neon_district' | 'abyss';

export interface ArenaDef {
  id: ArenaId;
  icon: string;
  nameFr: string;
  nameEn: string;
  taglineFr: string;
  taglineEn: string;
  hazardFr: string;
  hazardEn: string;
  hasRingOut: boolean;
  unlockCost: number;
  accentHex: string;
  bgColor: number;
  fogColor: number;
  fogDensity: number;
  accentColor: number;
  secondaryColor: number;
}

export const ARENAS: ArenaDef[] = [
  {
    id: 'void',
    icon: '🌌',
    nameFr: 'THE VOID',
    nameEn: 'THE VOID',
    taglineFr: 'Plateforme flottante suspendue dans le néant — aucun mur de sécurité.',
    taglineEn: 'Floating monolith over the cosmic void — zero safety walls.',
    hazardFr: '⚠️ RING-OUT MORTEL : éjecte ton adversaire dans le vide !',
    hazardEn: '⚠️ LETHAL RING-OUT: knock opponents straight off the edge!',
    hasRingOut: true,
    unlockCost: 0,
    accentHex: '#8B5CF6',
    bgColor: 0x050410,
    fogColor: 0x070516,
    fogDensity: 0.015,
    accentColor: 0x8b5cf6,
    secondaryColor: 0x00f5ff,
  },
  {
    id: 'neon_district',
    icon: '🌆',
    nameFr: 'THE NEON DISTRICT',
    nameEn: 'THE NEON DISTRICT',
    taglineFr: 'Toit cyberpunk surélevé avec passerelles de saut, couverture et pluie néon.',
    taglineEn: 'Elevated cyberpunk rooftop with jumpable sky-bridges, cover & neon rain.',
    hazardFr: '🏙️ PLATEFORMES HAUTES & PILIERS : contrôle la hauteur !',
    hazardEn: '🏙️ HIGH PLATFORMS & COVER: master vertical aerial combat!',
    hasRingOut: false,
    unlockCost: 0,
    accentHex: '#00F5FF',
    bgColor: 0x060b1c,
    fogColor: 0x070d20,
    fogDensity: 0.016,
    accentColor: 0x00f5ff,
    secondaryColor: 0xff2e93,
  },
  {
    id: 'reactor',
    icon: '☢️',
    nameFr: 'THE REACTOR',
    nameEn: 'THE REACTOR',
    taglineFr: 'Usine énergétique futuriste avec plateformes mobiles et cœur instable.',
    taglineEn: 'Futuristic industrial core with moving platforms & plasma surges.',
    hazardFr: '⚡ ONDES DU RÉACTEUR : saute par-dessus les pulsations énergétiques !',
    hazardEn: '⚡ REACTOR SURGES: leap over expanding plasma shockwaves!',
    hasRingOut: true,
    unlockCost: 350,
    accentHex: '#FF7A00',
    bgColor: 0x100805,
    fogColor: 0x150a06,
    fogDensity: 0.017,
    accentColor: 0xff7a00,
    secondaryColor: 0x00f5ff,
  },
  {
    id: 'collapse',
    icon: '🧱',
    nameFr: 'THE COLLAPSE',
    nameEn: 'THE COLLAPSE',
    taglineFr: 'Plateforme instable en dalles destructibles au-dessus du gouffre.',
    taglineEn: 'Unstable grid of destructible floor tiles suspended over the chasm.',
    hazardFr: '💥 SOL DESTRUCTIBLE : les coups lourds fissurent et font tomber les dalles !',
    hazardEn: '💥 CRUMBLING FLOOR: heavy impacts crack & drop tiles into the void!',
    hasRingOut: true,
    unlockCost: 600,
    accentHex: '#FF2A54',
    bgColor: 0x11050b,
    fogColor: 0x16070f,
    fogDensity: 0.016,
    accentColor: 0xff2a54,
    secondaryColor: 0xffd60a,
  },
  {
    id: 'abyss',
    icon: '🌑',
    nameFr: 'THE ABYSS',
    nameEn: 'THE ABYSS',
    taglineFr: 'Sanctuaire obscur balayé par des projecteurs et geysers violets.',
    taglineEn: 'Shadowy deep-fog sanctum swept by spotlights & violent energy geysers.',
    hazardFr: '🔮 GEYSERS & BROUILLARD : projections verticales imprévisibles !',
    hazardEn: '🔮 ENERGY GEYSERS & FOG: unpredictable vertical launches!',
    hasRingOut: true,
    unlockCost: 850,
    accentHex: '#C77DFF',
    bgColor: 0x030308,
    fogColor: 0x060412,
    fogDensity: 0.028,
    accentColor: 0xc77dff,
    secondaryColor: 0x00ff88,
  },
];

export function getArenaDef(id: ArenaId): ArenaDef {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0];
}
