import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'game/game_engine.dart';
import 'models/game_models.dart';
import 'screens/home_screen.dart';
import 'services/audio_service.dart';
import 'services/storage_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
  ]);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const NeonOrbitApp());
}

class NeonOrbitApp extends StatefulWidget {
  const NeonOrbitApp({super.key});

  @override
  State<NeonOrbitApp> createState() => _NeonOrbitAppState();
}

class _NeonOrbitAppState extends State<NeonOrbitApp> {
  final StorageService _storage = StorageService();
  PlayerProfileData _profile = const PlayerProfileData();

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    final loaded = await _storage.load();
    AudioService.instance.configure(
      music: loaded.musicEnabled,
      sfx: loaded.sfxEnabled,
    );
    if (mounted) {
      setState(() => _profile = loaded);
    }
  }

  Future<void> _updateProfile(PlayerProfileData updated) async {
    setState(() => _profile = updated);
    await _storage.save(updated);
  }

  Future<bool> _handleBuySkin(ShipSkin skin) async {
    if (_profile.isSkinUnlocked(skin)) return false;
    if (_profile.credits < skin.creditCost) return false;
    final nextPurchased = Set<ShipSkinId>.from(_profile.purchasedSkins)
      ..add(skin.id);
    var updated = _profile.copyWith(
      credits: _profile.credits - skin.creditCost,
      purchasedSkins: nextPurchased,
      selectedSkin: skin.id,
    );
    updated = _grantMilestoneAchievements(updated);
    await _updateProfile(updated);
    return true;
  }

  Future<bool> _handleBuyLabUpgrade(LabUpgradeDef upgrade) async {
    final current = _profile.labLevel(upgrade.type);
    if (current >= upgrade.maxLevel) return false;
    final cost = upgrade.costForNextLevel(current);
    if (_profile.credits < cost) return false;
    final nextLabs = Map<LabUpgradeType, int>.from(_profile.labLevels);
    nextLabs[upgrade.type] = current + 1;
    var updated = _profile.copyWith(
      credits: _profile.credits - cost,
      labLevels: nextLabs,
    );
    updated = _grantMilestoneAchievements(updated);
    await _updateProfile(updated);
    return true;
  }

  PlayerProfileData _grantMilestoneAchievements(PlayerProfileData data) {
    final unlocked = Set<String>.from(data.unlockedAchievements);
    int bonus = 0;

    void grant(String id) {
      if (!unlocked.contains(id)) {
        unlocked.add(id);
        final def = AchievementDef.all.firstWhere((a) => a.id == id);
        bonus += def.rewardCredits;
      }
    }

    if (data.unlockedSkinsCount >= 3) grant('skin_collector');
    if (data.totalLabUpgrades >= 3) grant('lab_engineer');

    if (bonus == 0) return data;
    return data.copyWith(
      credits: data.credits + bonus,
      unlockedAchievements: unlocked,
    );
  }

  Future<bool> _handleRunComplete(RunSummary summary) async {
    final prevBest = _profile.bestScoreForMode(summary.mode);
    final isNewRecord = summary.score > prevBest;
    final newKills = _profile.totalKills + summary.kills;
    final unlocked = Set<String>.from(_profile.unlockedAchievements);
    int achievementBonus = 0;

    void unlock(String id) {
      if (!unlocked.contains(id)) {
        unlocked.add(id);
        final def = AchievementDef.all.firstWhere((a) => a.id == id);
        achievementBonus += def.rewardCredits;
      }
    }

    if (newKills >= 25) unlock('first_blood');
    if (summary.triggeredFever) unlock('fever_mode');
    if (summary.maxCombo >= 10) unlock('combo_master');
    if (summary.wave >= 6 || summary.bossesDefeated >= 1) unlock('wave_5');
    if (summary.score >= 3000) unlock('score_3000');
    if (summary.score >= 10000) unlock('score_10000');
    if (summary.score >= 25000) unlock('score_25000');
    if (summary.usedNova) unlock('nova_blast');
    if (summary.mode == GameMode.daily) unlock('daily_runner');
    if (summary.mode == GameMode.bossRush && summary.bossesDefeated >= 1) {
      unlock('boss_rush_clear');
    }

    var updated = _profile.copyWith(
      bestScoreEndless: summary.mode == GameMode.endless
          ? max(_profile.bestScoreEndless, summary.score)
          : _profile.bestScoreEndless,
      bestScoreDaily: summary.mode == GameMode.daily
          ? max(_profile.bestScoreDaily, summary.score)
          : _profile.bestScoreDaily,
      bestScoreBossRush: summary.mode == GameMode.bossRush
          ? max(_profile.bestScoreBossRush, summary.score)
          : _profile.bestScoreBossRush,
      bestWave: max(_profile.bestWave, summary.wave),
      totalKills: newKills,
      gamesPlayed: _profile.gamesPlayed + 1,
      credits: _profile.credits + summary.creditsEarned + achievementBonus,
      unlockedAchievements: unlocked,
    );
    updated = _grantMilestoneAchievements(updated);

    await _updateProfile(updated);
    return isNewRecord;
  }

  @override
  Widget build(BuildContext context) {
    final skin = ShipSkin.byId(_profile.selectedSkin);
    return MaterialApp(
      title: 'Neon Orbit v2.0',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: skin.bgTop,
        colorScheme: ColorScheme.dark(
          primary: skin.primary,
          secondary: skin.accent,
          surface: const Color(0xFF0E1533),
        ),
      ),
      home: HomeScreen(
        profile: _profile,
        onUpdateProfile: _updateProfile,
        onRunComplete: _handleRunComplete,
        onBuySkin: _handleBuySkin,
        onBuyLabUpgrade: _handleBuyLabUpgrade,
      ),
    );
  }
}
