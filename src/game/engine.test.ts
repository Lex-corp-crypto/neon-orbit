import { describe, expect, it } from 'vitest';
import { LAB_UPGRADES, OPERATIVE_SKINS, getSkinById, labCost } from '../data/skins';
import { defaultProfile, isSkinUnlocked } from '../data/storage';
import { computeMissionCredits, resolveCircleCoverCollision } from './CombatEngine3D';
import { animateHumanoid, createEnemyHumanoid, createHeroHumanoid } from './HumanoidModel';

describe('Chrono Merc 3D core systems', () => {
  it('defines 5 distinct 3D humanoid operative skins including Cable-style KRONOS-09', () => {
    expect(OPERATIVE_SKINS.length).toBe(5);
    const kronos = getSkinById('kronos');
    expect(kronos.headStyle).toBe('cable_hair');
    expect(kronos.stats.shieldDurMult).toBeGreaterThan(1);

    const omega = getSkinById('omega');
    expect(omega.isChromatic).toBe(true);
  });

  it('builds articulated 3D hero with cloak, bionic blade, kinesis shield, and rifle', () => {
    const hero = createHeroHumanoid(getSkinById('kronos'), false);
    expect(hero.cloakPanels.length).toBe(3);
    expect(hero.bladeMesh).not.toBeNull();
    expect(hero.kinesisShield).not.toBeNull();
    expect(hero.muzzlePoint).toBeDefined();

    // Verify procedural animation updates joints without throwing
    animateHumanoid(hero, 0.016, 1.0, 1.2, {
      recoil: 0.5,
      slashProgress: 0.4,
      shieldActive: true,
      isDashing: true,
    });
    expect(hero.kinesisShield?.visible).toBe(true);
  });

  it('builds articulated 3D humanoid enemies and colossal Warlord bosses', () => {
    const trooper = createEnemyHumanoid('trooper');
    const striker = createEnemyHumanoid('striker');
    const boss = createEnemyHumanoid('boss_overlord');

    expect(trooper.root.scale.x).toBeLessThan(1.1);
    expect(striker.bladeMesh).not.toBeNull();
    expect(boss.root.scale.x).toBeGreaterThan(2.0);
    expect(boss.haloRing).not.toBeNull();
  });

  it('resolves 3D cover pillar collisions and clamps inside arena perimeter', () => {
    const covers = [{ x: 0, z: 0, halfW: 2, halfD: 2, height: 2.5 }];
    const pushed = resolveCircleCoverCollision(1.9, 0, 0.65, covers, 18);
    expect(pushed.x).toBeGreaterThanOrEqual(2.6);

    const clamped = resolveCircleCoverCollision(99, -99, 0.65, [], 18);
    expect(clamped.x).toBeLessThan(18);
    expect(clamped.z).toBeGreaterThan(-18);
  });

  it('calculates Q-Credits rewards, skin unlocks, and scaling Lab upgrade costs', () => {
    const p = defaultProfile();
    expect(isSkinUnlocked(p, getSkinById('kronos'))).toBe(true);
    expect(isSkinUnlocked(p, getSkinById('ronin'))).toBe(false);

    const credits = computeMissionCredits(3000, 30, 1, 50, 1.25);
    expect(credits).toBeGreaterThan(400);

    const armor = LAB_UPGRADES[0];
    expect(labCost(armor, 1)).toBeGreaterThan(labCost(armor, 0));
  });
});
