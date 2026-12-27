import { ArenaId } from './arenas';
import { Lang, OperativeId } from './skins';
import { WeaponFinishId, WeaponId } from './weapons';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type FightMode =
  | 'duel'
  | 'tournament'
  | 'survival'
  | 'chaos'
  | 'boss'
  | 'local_2p'
  | 'training';

export interface DailyMission {
  id: string;
  titleFr: string;
  titleEn: string;
  target: number;
  progress: number;
  rewardCredits: number;
  rewardXp: number;
  claimed: boolean;
}

export interface AchievementDef {
  id: string;
  icon: string;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
  rewardCredits: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_win', icon: '🏆', titleFr: 'Premier Sang', titleEn: 'First Victory', descFr: 'Remporte ton premier combat.', descEn: 'Win your first arena match.', rewardCredits: 150 },
  { id: 'ring_out', icon: '🌌', titleFr: 'Hors Limites', titleEn: 'Ring-Out Master', descFr: 'Éjecte un adversaire dans le vide.', descEn: 'Knock an opponent into the abyss.', rewardCredits: 200 },
  { id: 'clash_king', icon: '⚔️', titleFr: 'Choc d’Acier', titleEn: 'Steel Clash', descFr: 'Déclenche 5 clashes d’armes.', descEn: 'Trigger 5 weapon clashes.', rewardCredits: 220 },
  { id: 'parry_god', icon: '🛡️', titleFr: 'Parade Parfaite', titleEn: 'Perfect Parry', descFr: 'Réussis 3 parades parfaites.', descEn: 'Land 3 perfect parries.', rewardCredits: 250 },
  { id: 'streak_3', icon: '🔥', titleFr: 'Série Infernale', titleEn: 'Hot Streak', descFr: 'Enchaîne 3 victoires consécutives.', descEn: 'Reach a 3-win streak.', rewardCredits: 300 },
  { id: 'tourney_champ', icon: '👑', titleFr: 'Champion de l’Orbite', titleEn: 'Orbit Champion', descFr: 'Remporte un Tournoi complet (4 rounds).', descEn: 'Win a full 4-round Tournament.', rewardCredits: 500 },
  { id: 'boss_slayer', icon: '☠️', titleFr: 'Tueur de Warlord', titleEn: 'Warlord Slayer', descFr: 'Vaincs un Boss en Défi Boss.', descEn: 'Defeat a Warlord in Boss Challenge.', rewardCredits: 400 },
  { id: 'arsenal_4', icon: '🔫', titleFr: 'Maître d’Armes', titleEn: 'Arms Master', descFr: 'Débloque 4 armes différentes.', descEn: 'Unlock 4 distinct weapons.', rewardCredits: 350 },
  { id: 'arena_explorer', icon: '🌆', titleFr: 'Voyageur Dimensionnel', titleEn: 'Arena Explorer', descFr: 'Débloque 4 arènes.', descEn: 'Unlock 4 arenas.', rewardCredits: 350 },
  { id: 'level_5', icon: '⚡', titleFr: 'Cyber-Vétéran', titleEn: 'Cyber Veteran', descFr: 'Atteins le Niveau 5.', descEn: 'Reach Player Level 5.', rewardCredits: 450 },
];

export interface CombatStats {
  matchesPlayed: number;
  wins: number;
  kos: number;
  ringOuts: number;
  clashes: number;
  perfectParries: number;
  winStreak: number;
  bestWinStreak: number;
  tournamentsWon: number;
  bossesDefeated: number;
  bestSurvivalWave: number;
}

export interface PlayerSave {
  xp: number;
  level: number;
  credits: number;
  selectedSkin: OperativeId;
  unlockedSkins: OperativeId[];
  selectedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  selectedWeaponFinish: WeaponFinishId;
  unlockedFinishes: WeaponFinishId[];
  selectedArena: ArenaId;
  unlockedArenas: ArenaId[];
  unlockedAchievements: string[];
  dailyDate: string;
  dailyMissions: DailyMission[];
  stats: CombatStats;
  lang: Lang;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  quality: GraphicsQuality;
  p2Weapon: WeaponId;
  p2Skin: OperativeId;
}

const SAVE_KEY = 'neon_orbit_arena_v4_save';

export function todayStamp(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function xpForNextLevel(level: number): number {
  return 180 + (level - 1) * 140;
}

export function getRankInfo(level: number, lang: Lang): { name: string; color: string; icon: string } {
  const fr = lang === 'fr';
  if (level >= 15) return { name: fr ? 'LÉGENDE APEX' : 'APEX LEGEND', color: '#FFD60A', icon: '👑' };
  if (level >= 11) return { name: fr ? 'WARLORD NÉON' : 'NEON WARLORD', color: '#FF2E93', icon: '🔥' };
  if (level >= 8) return { name: fr ? 'CHEVALIER CYBER' : 'CYBER KNIGHT', color: '#C084FC', icon: '⚔️' };
  if (level >= 5) return { name: fr ? 'DUELLISTE ÉLITE' : 'ELITE DUELIST', color: '#00F5FF', icon: '⚡' };
  if (level >= 3) return { name: fr ? 'COMBATTANT' : 'STRIKER', color: '#00FF88', icon: '🎯' };
  return { name: fr ? 'RECRUE' : 'RECRUIT', color: '#94A3B8', icon: '🛡️' };
}

export function generateDailyMissions(): DailyMission[] {
  return [
    {
      id: 'm_kos',
      titleFr: 'Inflige 5 K.O. en combat',
      titleEn: 'Score 5 K.O.s in battle',
      target: 5,
      progress: 0,
      rewardCredits: 220,
      rewardXp: 140,
      claimed: false,
    },
    {
      id: 'm_clash',
      titleFr: 'Provoque 3 clashes ou parades parfaites',
      titleEn: 'Trigger 3 clashes or perfect parries',
      target: 3,
      progress: 0,
      rewardCredits: 260,
      rewardXp: 160,
      claimed: false,
    },
    {
      id: 'm_wins',
      titleFr: 'Remporte 2 matchs dans n’importe quel mode',
      titleEn: 'Win 2 matches in any mode',
      target: 2,
      progress: 0,
      rewardCredits: 320,
      rewardXp: 200,
      claimed: false,
    },
  ];
}

export function createDefaultSave(): PlayerSave {
  return {
    xp: 0,
    level: 1,
    credits: 350,
    selectedSkin: 'kronos',
    unlockedSkins: ['kronos'],
    selectedWeapon: 'plasma_katana',
    unlockedWeapons: ['plasma_katana', 'chrono_rifle'],
    selectedWeaponFinish: 'standard',
    unlockedFinishes: ['standard'],
    selectedArena: 'void',
    unlockedArenas: ['void', 'neon_district'],
    unlockedAchievements: [],
    dailyDate: todayStamp(),
    dailyMissions: generateDailyMissions(),
    stats: {
      matchesPlayed: 0,
      wins: 0,
      kos: 0,
      ringOuts: 0,
      clashes: 0,
      perfectParries: 0,
      winStreak: 0,
      bestWinStreak: 0,
      tournamentsWon: 0,
      bossesDefeated: 0,
      bestSurvivalWave: 0,
    },
    lang: 'fr',
    musicEnabled: true,
    sfxEnabled: true,
    quality: 'high',
    p2Weapon: 'dual_blades',
    p2Skin: 'ronin',
  };
}

export function loadPlayerSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const def = createDefaultSave();
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const merged: PlayerSave = {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats ?? {}) },
      unlockedSkins: Array.from(new Set<OperativeId>(['kronos', ...(parsed.unlockedSkins ?? [])])),
      unlockedWeapons: Array.from(new Set<WeaponId>(['plasma_katana', 'chrono_rifle', ...(parsed.unlockedWeapons ?? [])])),
      unlockedFinishes: Array.from(new Set<WeaponFinishId>(['standard', ...(parsed.unlockedFinishes ?? [])])),
      unlockedArenas: Array.from(new Set<ArenaId>(['void', 'neon_district', ...(parsed.unlockedArenas ?? [])])),
    };
    if (merged.dailyDate !== todayStamp()) {
      merged.dailyDate = todayStamp();
      merged.dailyMissions = generateDailyMissions();
    }
    return merged;
  } catch {
    return createDefaultSave();
  }
}

export function persistPlayerSave(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore restricted environments
  }
}

export interface MatchOutcomeInput {
  mode: FightMode;
  won: boolean;
  kos: number;
  ringOuts: number;
  clashes: number;
  perfectParries: number;
  survivalWave?: number;
  tournamentCompleted?: boolean;
  bossDefeated?: boolean;
}

export interface RewardBreakdown {
  xpGained: number;
  creditsGained: number;
  leveledUp: boolean;
  newLevel: number;
  newlyUnlockedAchievements: AchievementDef[];
}

export function applyMatchOutcome(
  save: PlayerSave,
  outcome: MatchOutcomeInput
): { nextSave: PlayerSave; rewards: RewardBreakdown } {
  const next: PlayerSave = {
    ...save,
    stats: { ...save.stats },
    dailyMissions: save.dailyMissions.map((m) => ({ ...m })),
    unlockedAchievements: [...save.unlockedAchievements],
  };

  next.stats.matchesPlayed += 1;
  next.stats.kos += outcome.kos;
  next.stats.ringOuts += outcome.ringOuts;
  next.stats.clashes += outcome.clashes;
  next.stats.perfectParries += outcome.perfectParries;

  if (outcome.won) {
    next.stats.wins += 1;
    next.stats.winStreak += 1;
    next.stats.bestWinStreak = Math.max(next.stats.bestWinStreak, next.stats.winStreak);
  } else if (outcome.mode !== 'training') {
    next.stats.winStreak = 0;
  }
  if (outcome.survivalWave && outcome.survivalWave > next.stats.bestSurvivalWave) {
    next.stats.bestSurvivalWave = outcome.survivalWave;
  }
  if (outcome.tournamentCompleted) next.stats.tournamentsWon += 1;
  if (outcome.bossDefeated) next.stats.bossesDefeated += 1;

  // Update Daily Missions
  for (const m of next.dailyMissions) {
    if (m.claimed) continue;
    if (m.id === 'm_kos') m.progress = Math.min(m.target, m.progress + outcome.kos);
    if (m.id === 'm_clash') {
      m.progress = Math.min(m.target, m.progress + outcome.clashes + outcome.perfectParries);
    }
    if (m.id === 'm_wins' && outcome.won) m.progress = Math.min(m.target, m.progress + 1);
  }

  // Rewards (fair, rewarding skill & action — zero pay-to-win!)
  const streakBonus = outcome.won ? Math.min(100, next.stats.winStreak * 20) : 0;
  let creditsGained =
    (outcome.won ? 120 : 45) +
    outcome.kos * 28 +
    outcome.ringOuts * 35 +
    outcome.clashes * 12 +
    outcome.perfectParries * 22 +
    streakBonus +
    (outcome.tournamentCompleted ? 250 : 0) +
    (outcome.bossDefeated ? 180 : 0);

  let xpGained =
    (outcome.won ? 95 : 40) +
    outcome.kos * 22 +
    outcome.ringOuts * 25 +
    outcome.perfectParries * 18 +
    (outcome.tournamentCompleted ? 180 : 0) +
    (outcome.bossDefeated ? 140 : 0);

  if (outcome.mode === 'training') {
    creditsGained = Math.min(40, outcome.kos * 10);
    xpGained = Math.min(35, outcome.kos * 8);
  }

  // Apply XP & Level Up
  const prevLevel = next.level;
  next.xp += xpGained;
  while (next.xp >= xpForNextLevel(next.level)) {
    next.xp -= xpForNextLevel(next.level);
    next.level += 1;
    creditsGained += 100; // Level up bonus!
  }

  // Evaluate Achievements
  const newlyUnlocked: AchievementDef[] = [];
  const checkAch = (id: string, condition: boolean) => {
    if (condition && !next.unlockedAchievements.includes(id)) {
      next.unlockedAchievements.push(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        newlyUnlocked.push(def);
        creditsGained += def.rewardCredits;
      }
    }
  };

  checkAch('first_win', next.stats.wins >= 1);
  checkAch('ring_out', next.stats.ringOuts >= 1);
  checkAch('clash_king', next.stats.clashes >= 5);
  checkAch('parry_god', next.stats.perfectParries >= 3);
  checkAch('streak_3', next.stats.bestWinStreak >= 3);
  checkAch('tourney_champ', next.stats.tournamentsWon >= 1);
  checkAch('boss_slayer', next.stats.bossesDefeated >= 1);
  checkAch('arsenal_4', next.unlockedWeapons.length >= 4);
  checkAch('arena_explorer', next.unlockedArenas.length >= 4);
  checkAch('level_5', next.level >= 5);

  next.credits += creditsGained;

  return {
    nextSave: next,
    rewards: {
      xpGained,
      creditsGained,
      leveledUp: next.level > prevLevel,
      newLevel: next.level,
      newlyUnlockedAchievements: newlyUnlocked,
    },
  };
}
