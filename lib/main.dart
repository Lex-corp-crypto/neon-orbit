import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'game/game_engine.dart';
import 'models/game_models.dart';
import 'screens/home_screen.dart';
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
    if (mounted) {
      setState(() => _profile = loaded);
    }
  }

  Future<void> _updateProfile(PlayerProfileData updated) async {
    setState(() => _profile = updated);
    await _storage.save(updated);
  }

  Future<bool> _handleRunComplete(RunSummary summary) async {
    final prevBest = _profile.bestScoreForMode(summary.mode);
    final isNewRecord = summary.score > prevBest;
    final newKills = _profile.totalKills + summary.kills;
    final unlocked = Set<String>.from(_profile.unlockedAchievements);

    if (newKills >= 25) unlocked.add('first_blood');
    if (summary.maxCombo >= 8) unlocked.add('combo_master');
    if (summary.wave >= 6 || summary.bossesDefeated >= 1) {
      unlocked.add('wave_5');
    }
    if (summary.score >= 3000) unlocked.add('score_3000');
    if (summary.score >= 10000) unlocked.add('score_10000');
    if (summary.usedNova) unlocked.add('nova_blast');
    if (summary.mode == GameMode.daily) unlocked.add('daily_runner');
    if (summary.mode == GameMode.bossRush && summary.bossesDefeated >= 1) {
      unlocked.add('boss_rush_clear');
    }

    final updated = _profile.copyWith(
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
      unlockedAchievements: unlocked,
    );

    await _updateProfile(updated);
    return isNewRecord;
  }

  @override
  Widget build(BuildContext context) {
    final skin = ShipSkin.byId(_profile.selectedSkin);
    return MaterialApp(
      title: 'Neon Orbit',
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
      ),
    );
  }
}
