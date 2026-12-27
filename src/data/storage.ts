import { LabUpgrade, Lang, OPERATIVE_SKINS, OperativeId, OperativeSkin } from './skins';

export interface SaveProfile {
  credits: number;
  bestScore: number;
  bestWave: number;
  totalKills: number;
  selectedSkin: OperativeId;
  purchasedSkins: OperativeId[];
  labLevels: Record<LabUpgrade['id'], number>;
  lang: Lang;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  cameraMode: 'shoulder' | 'tactical';
}

const STORAGE_KEY = 'chrono_merc_3d_save_v3';

export function defaultProfile(): SaveProfile {
  return {
    credits: 300,
    bestScore: 0,
    bestWave: 0,
    totalKills: 0,
    selectedSkin: 'kronos',
    purchasedSkins: ['kronos'],
    labLevels: {
      armor: 0,
      rifle: 0,
      chrono: 0,
      kinesis: 0,
      credits: 0,
    },
    lang: 'fr',
    musicEnabled: true,
    sfxEnabled: true,
    cameraMode: 'shoulder',
  };
}

export function loadProfile(): SaveProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProfile();
    const parsed = JSON.parse(raw) as Partial<SaveProfile>;
    const def = defaultProfile();
    return {
      ...def,
      ...parsed,
      labLevels: { ...def.labLevels, ...(parsed.labLevels ?? {}) },
      purchasedSkins: Array.from(
        new Set<OperativeId>(['kronos', ...(parsed.purchasedSkins ?? [])])
      ),
    };
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(p: SaveProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore private-mode storage restrictions
  }
}

export function isSkinUnlocked(profile: SaveProfile, skin: OperativeSkin): boolean {
  return (
    skin.id === 'kronos' ||
    profile.purchasedSkins.includes(skin.id) ||
    profile.bestScore >= skin.unlockScore
  );
}

export function countUnlockedSkins(profile: SaveProfile): number {
  return OPERATIVE_SKINS.filter((s) => isSkinUnlocked(profile, s)).length;
}
