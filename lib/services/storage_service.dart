import 'package:shared_preferences/shared_preferences.dart';
import '../models/game_models.dart';

class StorageService {
  static const _kBestEndless = 'neon_best_endless';
  static const _kBestDaily = 'neon_best_daily';
  static const _kBestBoss = 'neon_best_boss';
  static const _kBestWave = 'neon_best_wave';
  static const _kTotalKills = 'neon_total_kills';
  static const _kGamesPlayed = 'neon_games_played';
  static const _kCredits = 'neon_credits_v2';
  static const _kSelectedSkin = 'neon_selected_skin';
  static const _kPurchasedSkins = 'neon_purchased_skins_v2';
  static const _kLanguage = 'neon_language';
  static const _kMusic = 'neon_music_v2';
  static const _kSfx = 'neon_sfx_v2';
  static const _kHaptics = 'neon_haptics';
  static const _kReducedMotion = 'neon_reduced_motion';
  static const _kAchievements = 'neon_achievements';

  Future<PlayerProfileData> load() async {
    final prefs = await SharedPreferences.getInstance();
    final skinIndex = prefs.getInt(_kSelectedSkin) ?? 0;
    final langStr = prefs.getString(_kLanguage) ?? 'fr';
    final achList = prefs.getStringList(_kAchievements) ?? <String>[];
    final purchasedIdx = prefs.getStringList(_kPurchasedSkins) ?? <String>['0'];

    final purchasedSkins = <ShipSkinId>{ShipSkinId.cyberCyan};
    for (final raw in purchasedIdx) {
      final idx = int.tryParse(raw);
      if (idx != null && idx >= 0 && idx < ShipSkinId.values.length) {
        purchasedSkins.add(ShipSkinId.values[idx]);
      }
    }

    final labLevels = <LabUpgradeType, int>{};
    for (final type in LabUpgradeType.values) {
      final lvl = prefs.getInt('neon_lab_${type.name}') ?? 0;
      if (lvl > 0) labLevels[type] = lvl;
    }

    return PlayerProfileData(
      bestScoreEndless: prefs.getInt(_kBestEndless) ?? 0,
      bestScoreDaily: prefs.getInt(_kBestDaily) ?? 0,
      bestScoreBossRush: prefs.getInt(_kBestBoss) ?? 0,
      bestWave: prefs.getInt(_kBestWave) ?? 0,
      totalKills: prefs.getInt(_kTotalKills) ?? 0,
      gamesPlayed: prefs.getInt(_kGamesPlayed) ?? 0,
      credits: prefs.getInt(_kCredits) ?? 250,
      selectedSkin: ShipSkinId.values[
          skinIndex.clamp(0, ShipSkinId.values.length - 1)],
      purchasedSkins: purchasedSkins,
      labLevels: labLevels,
      language: langStr == 'en' ? AppLanguage.en : AppLanguage.fr,
      musicEnabled: prefs.getBool(_kMusic) ?? true,
      sfxEnabled: prefs.getBool(_kSfx) ?? true,
      hapticsEnabled: prefs.getBool(_kHaptics) ?? true,
      reducedMotion: prefs.getBool(_kReducedMotion) ?? false,
      unlockedAchievements: achList.toSet(),
    );
  }

  Future<void> save(PlayerProfileData data) async {
    final prefs = await SharedPreferences.getInstance();
    final futures = <Future<bool>>[
      prefs.setInt(_kBestEndless, data.bestScoreEndless),
      prefs.setInt(_kBestDaily, data.bestScoreDaily),
      prefs.setInt(_kBestBoss, data.bestScoreBossRush),
      prefs.setInt(_kBestWave, data.bestWave),
      prefs.setInt(_kTotalKills, data.totalKills),
      prefs.setInt(_kGamesPlayed, data.gamesPlayed),
      prefs.setInt(_kCredits, data.credits),
      prefs.setInt(_kSelectedSkin, data.selectedSkin.index),
      prefs.setStringList(
        _kPurchasedSkins,
        data.purchasedSkins.map((e) => '${e.index}').toList(),
      ),
      prefs.setString(
        _kLanguage,
        data.language == AppLanguage.en ? 'en' : 'fr',
      ),
      prefs.setBool(_kMusic, data.musicEnabled),
      prefs.setBool(_kSfx, data.sfxEnabled),
      prefs.setBool(_kHaptics, data.hapticsEnabled),
      prefs.setBool(_kReducedMotion, data.reducedMotion),
      prefs.setStringList(
        _kAchievements,
        data.unlockedAchievements.toList(),
      ),
    ];
    for (final type in LabUpgradeType.values) {
      futures.add(prefs.setInt('neon_lab_${type.name}', data.labLevel(type)));
    }
    await Future.wait(futures);
  }
}
