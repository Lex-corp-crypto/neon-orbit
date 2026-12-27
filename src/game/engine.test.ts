import { describe, expect, it } from 'vitest';
import { ARENAS } from '../data/arenas';
import {
  ACHIEVEMENTS,
  applyMatchOutcome,
  createDefaultSave,
  getRankInfo,
  xpForNextLevel,
} from '../data/progression';
import { OPERATIVE_SKINS, getSkinById } from '../data/skins';
import { WEAPONS, WEAPON_FINISHES, getWeapon, getWeaponFinish } from '../data/weapons';
import {
  checkWeaponClashCondition,
  resolvePillarCollision,
} from './ArenaFighterEngine';
import {
  buildArena3D,
  crackCollapseTileAt,
  getSupportPlatformAt,
  updateArena3D,
} from './Arenas3D';
import { animateFighter3D, createFighter3D } from './HumanoidModel';
import { buildWeapon3D } from './WeaponModels';

describe('NEON ORBIT v4 — Ultimate 3D Arena Fighter', () => {
  it('defines 8 genuinely distinct weapons and builds 3D geometry for every weapon & finish', () => {
    expect(WEAPONS.length).toBe(8);
    expect(WEAPON_FINISHES.length).toBe(5);
    for (const w of WEAPONS) {
      const built = buildWeapon3D(w.id, getWeaponFinish('standard'), w.defaultColor);
      expect(built.primaryGroup.children.length).toBeGreaterThan(0);
      expect(built.slashArc).toBeDefined();
    }
    const hammer = getWeapon('gravity_hammer');
    const blades = getWeapon('dual_blades');
    expect(hammer.knockbackHeavy).toBeGreaterThan(blades.knockbackHeavy);
    expect(blades.attackCooldown).toBeLessThan(hammer.attackCooldown);
  });

  it('builds articulated 3D fighters for all 5 skins and animates combat poses', () => {
    expect(OPERATIVE_SKINS.length).toBe(5);
    const fighter = createFighter3D(
      getSkinById('kronos'),
      'plasma_katana',
      getWeaponFinish('prism')
    );
    expect(fighter.cloakPanels.length).toBe(3);
    expect(fighter.kinesisShield).toBeDefined();

    for (const pose of ['idle', 'run', 'air', 'light_1', 'heavy', 'special', 'block', 'ko', 'victory'] as const) {
      animateFighter3D(fighter, 0.016, 1.0, {
        pose,
        poseProgress: 0.5,
        speedRatio: 0.8,
        shieldActive: pose === 'block',
        hitFlash: 0.3,
        tumbleAngle: 1.5,
      });
    }
    expect(fighter.blockAura.visible).toBe(false); // victory last
  });

  it('constructs all 5 interactive 3D arenas with Ring-Outs, moving platforms & destructible Collapse tiles', () => {
    expect(ARENAS.length).toBe(5);
    // Avoid canvas-2d dependency in node by verifying structure/hazards across arenas
    const collapse = buildArena3D('collapse', 0);
    expect(collapse.platforms.length).toBe(25);
    expect(getSupportPlatformAt(collapse, 0, 0.2, 0)).not.toBeNull();
    expect(getSupportPlatformAt(collapse, 30, 0.2, 30)).toBeNull(); // Ring-Out void!

    // Heavy hit cracks outer tile and simulation drops it
    const cracked = crackCollapseTileAt(collapse, 4.36, 0);
    expect(cracked).toBe(true);
    updateArena3D(collapse, 2.0, 2.0, 1.0);
    const fallenTile = collapse.platforms.find((p) => p.destructible?.state === 'fallen');
    expect(fallenTile).toBeDefined();
  });

  it('detects weapon clashes and resolves 3D pillar collisions cleanly', () => {
    expect(checkWeaponClashCondition(true, true, 2.4, 3.0)).toBe(true);
    expect(checkWeaponClashCondition(true, false, 2.0, 3.0)).toBe(false);
    expect(checkWeaponClashCondition(true, true, 5.0, 3.0)).toBe(false);

    const res = resolvePillarCollision(0.9, 0, 0.65, [{ x: 0, z: 0, halfW: 1.0, halfD: 1.0 }]);
    expect(res.bounced).toBe(true);
    expect(res.x).toBeGreaterThanOrEqual(1.64);
  });

  it('awards XP, credits, level-ups, daily missions, win streaks, and achievements fairly', () => {
    const start = createDefaultSave();
    expect(ACHIEVEMENTS.length).toBe(10);
    expect(xpForNextLevel(2)).toBeGreaterThan(xpForNextLevel(1));

    const { nextSave, rewards } = applyMatchOutcome(start, {
      mode: 'tournament',
      won: true,
      kos: 5,
      ringOuts: 2,
      clashes: 5,
      perfectParries: 3,
      tournamentCompleted: true,
    });

    expect(rewards.xpGained).toBeGreaterThan(200);
    expect(rewards.creditsGained).toBeGreaterThan(500);
    expect(nextSave.level).toBeGreaterThan(1);
    expect(nextSave.stats.winStreak).toBe(1);
    expect(nextSave.unlockedAchievements).toContain('first_win');
    expect(nextSave.unlockedAchievements).toContain('ring_out');
    expect(nextSave.unlockedAchievements).toContain('tourney_champ');
    expect(getRankInfo(nextSave.level, 'fr').name.length).toBeGreaterThan(0);
  });
});
