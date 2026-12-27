import './ui/styles.css';
import { DynamicOstEngine } from './audio/DynamicOstEngine';
import { ARENAS, ArenaId, getArenaDef } from './data/arenas';
import {
  ACHIEVEMENTS,
  FightMode,
  GraphicsQuality,
  PlayerSave,
  RewardBreakdown,
  applyMatchOutcome,
  getRankInfo,
  loadPlayerSave,
  persistPlayerSave,
  xpForNextLevel,
} from './data/progression';
import { OPERATIVE_SKINS, OperativeId, getSkinById } from './data/skins';
import {
  WEAPONS,
  WEAPON_FINISHES,
  WeaponFinishId,
  WeaponId,
  getWeapon,
} from './data/weapons';
import { ArenaFighterEngine, ArenaHudSnapshot } from './game/ArenaFighterEngine';

const audio = new DynamicOstEngine();
let save: PlayerSave = loadPlayerSave();
audio.configure(save.musicEnabled, save.sfxEnabled);

let selectedMode: FightMode = 'duel';
let activeDrawer: 'none' | 'weapons' | 'fighters' | 'arenas' | 'progress' | 'settings' = 'none';
let lastRewards: RewardBreakdown | null = null;
let hud: ArenaHudSnapshot = {
  screen: 'showcase',
  mode: 'duel',
  arenaId: save.selectedArena,
  roundNumber: 1,
  tournamentStage: 1,
  survivalWave: 1,
  timerSec: 99,
  p1: null,
  opponent: null,
  calloutText: null,
  calloutColor: '#00F5FF',
  trainingDummyAggro: false,
  lastDamageDealt: 0,
  winnerName: null,
  p1WonMatch: false,
  matchStats: { kos: 0, ringOuts: 0, clashes: 0, perfectParries: 0 },
};

const canvasWrap = document.getElementById('canvas-wrap')!;
const uiRoot = document.getElementById('ui-root')!;

const engine = new ArenaFighterEngine(
  canvasWrap,
  save,
  audio,
  (snap) => {
    const prevScreen = hud.screen;
    hud = snap;
    if (prevScreen !== snap.screen || snap.screen === 'fighting' || snap.screen === 'intro' || snap.screen === 'round_over') {
      render();
    }
  },
  (outcome) => {
    const res = applyMatchOutcome(save, outcome);
    save = res.nextSave;
    lastRewards = res.rewards;
    persistPlayerSave(save);
    engine.syncSave(save);
    render();
  }
);

// Unlock audio on first pointer interaction (mobile/browser policy)
let audioBooted = false;
window.addEventListener(
  'pointerdown',
  () => {
    if (!audioBooted) {
      audioBooted = true;
      if (engine.screen === 'showcase') audio.setState('menu');
    }
  },
  { passive: true }
);

// 360° Turntable Drag on Showcase
let draggingShowcase = false;
let lastPointerX = 0;
canvasWrap.addEventListener('pointerdown', (e) => {
  if (engine.screen !== 'showcase') return;
  draggingShowcase = true;
  lastPointerX = e.clientX;
});
window.addEventListener('pointermove', (e) => {
  if (!draggingShowcase) return;
  engine.rotateShowcase(e.clientX - lastPointerX);
  lastPointerX = e.clientX;
});
window.addEventListener('pointerup', () => {
  draggingShowcase = false;
});

// Keyboard Controls (P1 + Local 2P P2!)
const keysDown = new Set<string>();
function syncKeyVectors() {
  let x1 = 0, z1 = 0;
  if (keysDown.has('KeyA')) x1 -= 1;
  if (keysDown.has('KeyD')) x1 += 1;
  if (keysDown.has('KeyW')) z1 -= 1;
  if (keysDown.has('KeyS')) z1 += 1;
  if (engine.mode !== 'local_2p') {
    if (keysDown.has('ArrowLeft')) x1 -= 1;
    if (keysDown.has('ArrowRight')) x1 += 1;
    if (keysDown.has('ArrowUp')) z1 -= 1;
    if (keysDown.has('ArrowDown')) z1 += 1;
  }
  engine.p1Input.moveX = Math.max(-1, Math.min(1, x1));
  engine.p1Input.moveZ = Math.max(-1, Math.min(1, z1));
  engine.p1Input.blocking = keysDown.has('KeyQ') || keysDown.has('KeyH');

  if (engine.mode === 'local_2p') {
    let x2 = 0, z2 = 0;
    if (keysDown.has('ArrowLeft')) x2 -= 1;
    if (keysDown.has('ArrowRight')) x2 += 1;
    if (keysDown.has('ArrowUp')) z2 -= 1;
    if (keysDown.has('ArrowDown')) z2 += 1;
    engine.p2Input.moveX = x2;
    engine.p2Input.moveZ = z2;
    engine.p2Input.blocking = keysDown.has('KeyL');
  }
}

window.addEventListener('keydown', (e) => {
  if (keysDown.has(e.code)) return;
  keysDown.add(e.code);
  syncKeyVectors();

  if (engine.screen === 'fighting') {
    if (e.code === 'KeyF' || e.code === 'KeyJ') {
      if (e.code === 'KeyJ' && engine.mode === 'local_2p') engine.actionLight('p2');
      else engine.actionLight('p1');
    } else if (e.code === 'KeyG' || e.code === 'KeyK') {
      if (e.code === 'KeyK' && engine.mode === 'local_2p') engine.actionHeavy('p2');
      else engine.actionHeavy('p1');
    } else if (e.code === 'KeyE') {
      engine.actionSpecial('p1');
    } else if (e.code === 'Space') {
      e.preventDefault();
      engine.actionJump('p1');
    } else if (e.code === 'ShiftLeft') {
      engine.actionDash('p1');
    } else if (e.code === 'Enter' && engine.mode === 'local_2p') {
      engine.actionSpecial('p2');
    } else if (e.code === 'ShiftRight' && engine.mode === 'local_2p') {
      engine.actionDash('p2');
    } else if (e.code === 'KeyU' && engine.mode === 'local_2p') {
      engine.actionJump('p2');
    } else if (e.code === 'Escape') {
      engine.togglePause();
    }
  } else if (engine.screen === 'paused' && e.code === 'Escape') {
    engine.togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  syncKeyVectors();
});

// Persistent Mobile Virtual Joystick
let joyPid: number | null = null;
let joyCx = 0;
let joyCy = 0;
let joyDx = 0;
let joyDy = 0;

function bindJoystick(pad: HTMLElement | null, thumb: HTMLElement | null) {
  if (!pad || !thumb) return;
  thumb.style.transform = `translate(${joyDx}px, ${joyDy}px)`;

  pad.onpointerdown = (e) => {
    e.preventDefault();
    joyPid = e.pointerId;
    const r = pad.getBoundingClientRect();
    joyCx = r.left + r.width / 2;
    joyCy = r.top + r.height / 2;
    pad.setPointerCapture(e.pointerId);
    moveJoy(e.clientX, e.clientY);
  };
  pad.onpointermove = (e) => {
    if (joyPid !== e.pointerId) return;
    moveJoy(e.clientX, e.clientY);
  };
  const endJoy = (e: PointerEvent) => {
    if (joyPid !== e.pointerId) return;
    joyPid = null;
    joyDx = 0;
    joyDy = 0;
    engine.p1Input.moveX = 0;
    engine.p1Input.moveZ = 0;
    const t = document.getElementById('joy-thumb');
    if (t) t.style.transform = 'translate(0px, 0px)';
  };
  pad.onpointerup = endJoy;
  pad.onpointercancel = endJoy;
}

function moveJoy(cx: number, cy: number) {
  const maxR = 42;
  const dx = cx - joyCx;
  const dy = cy - joyCy;
  const d = Math.hypot(dx, dy);
  const clamped = Math.min(maxR, d);
  const a = Math.atan2(dy, dx);
  joyDx = Math.cos(a) * clamped;
  joyDy = Math.sin(a) * clamped;
  engine.p1Input.moveX = joyDx / maxR;
  engine.p1Input.moveZ = joyDy / maxR;
  const t = document.getElementById('joy-thumb');
  if (t) t.style.transform = `translate(${joyDx}px, ${joyDy}px)`;
}

function fr(): boolean {
  return save.lang === 'fr';
}

function updateSave(next: PlayerSave) {
  save = next;
  persistPlayerSave(save);
  audio.configure(save.musicEnabled, save.sfxEnabled);
  engine.syncSave(save);
  render();
}

function renderMenu(): string {
  const isFr = fr();
  const rank = getRankInfo(save.level, save.lang);
  const skin = getSkinById(save.selectedSkin);
  const weapon = getWeapon(save.selectedWeapon);
  const arena = getArenaDef(save.selectedArena);
  const claimableMissions = save.dailyMissions.filter((m) => !m.claimed && m.progress >= m.target).length;

  const modes: Array<[FightMode, string]> = [
    ['duel', isFr ? '⚔️ Duel 1v1' : '⚔️ Quick Duel'],
    ['tournament', isFr ? '👑 Tournoi' : '👑 Tournament'],
    ['survival', isFr ? '🔥 Survie' : '🔥 Survival'],
    ['chaos', isFr ? '🌪️ Chaos' : '🌪️ Chaos'],
    ['boss', isFr ? '☠️ Boss' : '☠️ Boss'],
    ['local_2p', isFr ? '👥 Local 2J' : '👥 Local 2P'],
    ['training', isFr ? '🎯 Training' : '🎯 Training'],
  ];

  return `
    <div class="menu-shell">
      <div class="top-bar interactive">
        <div class="pill-group">
          <span class="pill cyan">${rank.icon} LV.${save.level} ${rank.name}</span>
          <span class="pill gold">💎 ${save.credits}</span>
          ${save.stats.winStreak >= 2 ? `<span class="pill" style="color:#ff7a00;border-color:#ff7a00">🔥 Série ${save.stats.winStreak}</span>` : ''}
        </div>
        <div class="pill-group">
          <button class="icon-btn" id="btn-progress">🏆 ${isFr ? 'Missions' : 'Progress'}${claimableMissions > 0 ? ` (${claimableMissions}!)` : ''}</button>
          <button class="icon-btn" id="btn-settings">⚙️</button>
        </div>
      </div>

      <div class="menu-body">
        <div class="left-dock interactive">
          <div>
            <div class="brand-eyebrow">${isFr ? 'ARENA FIGHTING 3D • PHYSIQUE & ARMES' : '3D ARENA FIGHTER • PHYSICS & WEAPONS'}</div>
            <h1 class="brand-title">NEON ORBIT</h1>
          </div>

          <div class="loadout-summary">
            <button class="loadout-chip" id="chip-fighter">
              <small>${isFr ? 'Combattant' : 'Fighter'}</small>
              <strong>🦾 ${skin.codeName}</strong>
            </button>
            <button class="loadout-chip" id="chip-weapon">
              <small>${isFr ? 'Arme' : 'Weapon'}</small>
              <strong>${weapon.icon} ${isFr ? weapon.nameFr : weapon.nameEn}</strong>
            </button>
            <button class="loadout-chip" id="chip-arena">
              <small>${isFr ? 'Arène' : 'Arena'}</small>
              <strong>${arena.icon} ${arena.nameFr}</strong>
            </button>
          </div>

          <div class="modes-grid">
            ${modes
              .map(
                ([m, label]) => `
              <button class="mode-pill ${selectedMode === m ? 'active' : ''}" data-mode="${m}">${label}</button>`
              )
              .join('')}
          </div>

          <button class="play-cta" id="btn-start">
            ${isFr ? 'LANCER LE COMBAT 3D →' : 'ENTER 3D ARENA →'}
          </button>

          <div class="nav-tabs">
            <button class="tab-btn" id="tab-weapons">⚔️ ${isFr ? 'Armes' : 'Weapons'} (${save.unlockedWeapons.length}/${WEAPONS.length})</button>
            <button class="tab-btn" id="tab-fighters">🦾 Skins (${save.unlockedSkins.length}/${OPERATIVE_SKINS.length})</button>
            <button class="tab-btn" id="tab-arenas">🌌 ${isFr ? 'Arènes' : 'Arenas'} (${save.unlockedArenas.length}/${ARENAS.length})</button>
            <button class="tab-btn" id="tab-progress">📊 ${isFr ? 'Rangs' : 'Ranks'}</button>
          </div>
        </div>

        <div class="right-hint">
          <div>🔄 ${isFr ? 'Glisse sur le combattant 3D pour le faire pivoter à 360°' : 'Drag 3D fighter to rotate 360°'}</div>
          <div style="margin-top:4px;color:#00f5ff">${isFr ? arena.hazardFr : arena.hazardEn}</div>
        </div>
      </div>
    </div>
    ${renderDrawer()}
  `;
}

function renderDrawer(): string {
  if (activeDrawer === 'none') return '';
  const isFr = fr();

  if (activeDrawer === 'weapons') {
    return `
      <div class="drawer interactive">
        <div class="drawer-top">
          <h2>⚔️ ${isFr ? 'ARSENAL (8 ARMES)' : 'ARSENAL (8 WEAPONS)'}</h2>
          <button class="icon-btn" id="btn-close-drawer">✕</button>
        </div>
        <div class="pill gold" style="align-self:flex-start">💎 ${save.credits} Q-Credits</div>

        <div class="item-desc" style="font-weight:800;color:#cbd5e1">${isFr ? 'FINITION D’ARME :' : 'WEAPON SKIN:'}</div>
        <div class="finish-row">
          ${WEAPON_FINISHES.map((fin) => {
            const owned = save.unlockedFinishes.includes(fin.id);
            const active = save.selectedWeaponFinish === fin.id;
            return `<button class="mini-btn ${active ? 'green' : owned ? '' : 'gold'}" data-finish="${fin.id}">
              ${isFr ? fin.nameFr : fin.nameEn}${owned ? (active ? ' ✓' : '') : ` 💎${fin.cost}`}
            </button>`;
          }).join('')}
        </div>

        ${WEAPONS.map((w) => {
          const owned = save.unlockedWeapons.includes(w.id);
          const equipped = save.selectedWeapon === w.id;
          const canBuy = save.credits >= w.unlockCost;
          return `
            <div class="item-card ${equipped ? 'selected' : ''}" data-select-weapon="${w.id}">
              <div class="row-between">
                <span class="item-title" style="color:#${w.defaultColor.toString(16).padStart(6, '0')}">${w.icon} ${isFr ? w.nameFr : w.nameEn}</span>
                ${
                  owned
                    ? `<button class="mini-btn" data-equip-weapon="${w.id}" ${equipped ? 'disabled' : ''}>${equipped ? (isFr ? 'ÉQUIPÉE' : 'EQUIPPED') : isFr ? 'ÉQUIPER' : 'EQUIP'}</button>`
                    : `<button class="mini-btn gold" data-buy-weapon="${w.id}" ${canBuy ? '' : 'disabled'}>💎 ${w.unlockCost}</button>`
                }
              </div>
              <div class="item-desc">${isFr ? w.descFr : w.descEn}</div>
              <div class="stat-bars">
                <span>💥 DMG ${w.damageLight}/${w.damageHeavy}</span>
                <span>📏 ${w.reach.toFixed(1)}m</span>
                <span>⚡ ${isFr ? w.specialNameFr : w.specialNameEn}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (activeDrawer === 'fighters') {
    return `
      <div class="drawer interactive">
        <div class="drawer-top">
          <h2>🦾 ${isFr ? 'COMBATTANTS 3D' : '3D FIGHTERS'}</h2>
          <button class="icon-btn" id="btn-close-drawer">✕</button>
        </div>
        <div class="pill gold" style="align-self:flex-start">💎 ${save.credits} Q-Credits</div>
        ${OPERATIVE_SKINS.map((s) => {
          const owned = save.unlockedSkins.includes(s.id);
          const equipped = save.selectedSkin === s.id;
          const canBuy = save.credits >= s.creditCost;
          return `
            <div class="item-card ${equipped ? 'selected' : ''}">
              <div class="row-between">
                <span class="item-title" style="color:#${s.glowColor.toString(16).padStart(6, '0')}">${s.codeName}</span>
                ${
                  owned
                    ? `<button class="mini-btn" data-equip-skin="${s.id}" ${equipped ? 'disabled' : ''}>${equipped ? (isFr ? 'ÉQUIPÉ' : 'EQUIPPED') : isFr ? 'ÉQUIPER' : 'EQUIP'}</button>`
                    : `<button class="mini-btn gold" data-buy-skin="${s.id}" ${canBuy ? '' : 'disabled'}>💎 ${s.creditCost}</button>`
                }
              </div>
              <div class="item-desc">${isFr ? s.descFr : s.descEn}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (activeDrawer === 'arenas') {
    return `
      <div class="drawer interactive">
        <div class="drawer-top">
          <h2>🌌 ${isFr ? '5 ARÈNES 3D' : '5 3D ARENAS'}</h2>
          <button class="icon-btn" id="btn-close-drawer">✕</button>
        </div>
        <div class="pill gold" style="align-self:flex-start">💎 ${save.credits} Q-Credits</div>
        ${ARENAS.map((a) => {
          const owned = save.unlockedArenas.includes(a.id);
          const equipped = save.selectedArena === a.id;
          const canBuy = save.credits >= a.unlockCost;
          return `
            <div class="item-card ${equipped ? 'selected' : ''}">
              <div class="row-between">
                <span class="item-title" style="color:${a.accentHex}">${a.icon} ${a.nameFr}</span>
                ${
                  owned
                    ? `<button class="mini-btn" data-equip-arena="${a.id}" ${equipped ? 'disabled' : ''}>${equipped ? (isFr ? 'ACTIVE' : 'ACTIVE') : isFr ? 'CHOISIR' : 'SELECT'}</button>`
                    : `<button class="mini-btn gold" data-buy-arena="${a.id}" ${canBuy ? '' : 'disabled'}>💎 ${a.unlockCost}</button>`
                }
              </div>
              <div class="item-desc">${isFr ? a.taglineFr : a.taglineEn}</div>
              <div class="stat-bars" style="color:${a.accentHex}">${isFr ? a.hazardFr : a.hazardEn}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  if (activeDrawer === 'progress') {
    const rank = getRankInfo(save.level, save.lang);
    const nextXp = xpForNextLevel(save.level);
    return `
      <div class="drawer interactive">
        <div class="drawer-top">
          <h2>🏆 ${isFr ? 'PROGRESSION & MISSIONS' : 'PROGRESSION & MISSIONS'}</h2>
          <button class="icon-btn" id="btn-close-drawer">✕</button>
        </div>

        <div class="item-card">
          <div class="row-between">
            <span class="item-title" style="color:${rank.color}">${rank.icon} ${rank.name} — LV.${save.level}</span>
            <span class="item-desc">${save.xp} / ${nextXp} XP</span>
          </div>
          <div class="hp-track"><div class="hp-fill p1" style="width:${Math.min(100, (save.xp / nextXp) * 100)}%"></div></div>
          <div class="stat-bars" style="margin-top:6px;flex-wrap:wrap">
            <span>🏆 ${save.stats.wins}V/${save.stats.matchesPlayed}M</span>
            <span>💥 ${save.stats.kos} K.O.</span>
            <span>🌌 ${save.stats.ringOuts} Ring-Outs</span>
            <span>⚔️ ${save.stats.clashes} Clashes</span>
            <span>🛡️ ${save.stats.perfectParries} Parades</span>
          </div>
        </div>

        <div class="item-desc" style="font-weight:800;color:#00f5ff">${isFr ? 'MISSIONS DU JOUR' : 'DAILY MISSIONS'}</div>
        ${save.dailyMissions
          .map((m) => {
            const done = m.progress >= m.target;
            return `
            <div class="item-card">
              <div class="row-between">
                <span class="item-title" style="font-size:0.78rem">${isFr ? m.titleFr : m.titleEn}</span>
                ${
                  m.claimed
                    ? `<span class="item-desc" style="color:#00ff88">✓</span>`
                    : `<button class="mini-btn green" data-claim-mission="${m.id}" ${done ? '' : 'disabled'}>💎+${m.rewardCredits}</button>`
                }
              </div>
              <div class="item-desc">${m.progress}/${m.target} • +${m.rewardXp} XP</div>
            </div>`;
          })
          .join('')}

        <div class="item-desc" style="font-weight:800;color:#ffd60a">${isFr ? 'SUCCÈS' : 'ACHIEVEMENTS'} (${save.unlockedAchievements.length}/${ACHIEVEMENTS.length})</div>
        ${ACHIEVEMENTS.map((a) => {
          const ok = save.unlockedAchievements.includes(a.id);
          return `
            <div class="item-card ${ok ? 'selected' : ''}">
              <div class="row-between">
                <span class="item-title" style="font-size:0.78rem">${ok ? a.icon : '🔒'} ${isFr ? a.titleFr : a.titleEn}</span>
                <span class="item-desc" style="color:#ffd60a">+${a.rewardCredits}💎</span>
              </div>
              <div class="item-desc">${isFr ? a.descFr : a.descEn}</div>
            </div>`;
        }).join('')}
      </div>
    `;
  }

  // Settings drawer
  return `
    <div class="drawer interactive">
      <div class="drawer-top">
        <h2>⚙️ ${isFr ? 'OPTIONS & PERFORMANCE' : 'SETTINGS & PERFORMANCE'}</h2>
        <button class="icon-btn" id="btn-close-drawer">✕</button>
      </div>
      <div class="item-card">
        <div class="row-between">
          <span class="item-title">🎵 ${isFr ? 'Musique OST Dynamique' : 'Dynamic OST Music'}</span>
          <button class="mini-btn" id="opt-music">${save.musicEnabled ? 'ON' : 'OFF'}</button>
        </div>
      </div>
      <div class="item-card">
        <div class="row-between">
          <span class="item-title">🔊 ${isFr ? 'Effets Sonores (SFX)' : 'Combat SFX'}</span>
          <button class="mini-btn" id="opt-sfx">${save.sfxEnabled ? 'ON' : 'OFF'}</button>
        </div>
      </div>
      <div class="item-card">
        <div class="row-between">
          <span class="item-title">🌍 ${isFr ? 'Langue' : 'Language'}</span>
          <button class="mini-btn" id="opt-lang">${isFr ? 'Français' : 'English'}</button>
        </div>
      </div>
      <div class="item-card">
        <span class="item-title">📱 ${isFr ? 'Qualité Graphique 3D' : '3D Graphics Quality'}</span>
        <div class="finish-row" style="margin-top:6px">
          ${(['low', 'medium', 'high'] as GraphicsQuality[])
            .map(
              (q) =>
                `<button class="mini-btn ${save.quality === q ? 'green' : ''}" data-quality="${q}">${q.toUpperCase()}</button>`
            )
            .join('')}
        </div>
        <div class="item-desc">${isFr ? 'Adapte ombres, résolution et particules pour 60 FPS fluides sur mobile.' : 'Tunes shadows, DPR & particles for locked 60 FPS on mobile.'}</div>
      </div>
    </div>
  `;
}

function renderFightHud(): string {
  const isFr = fr();
  const p1 = hud.p1;
  const opp = hud.opponent;
  const p1Pct = p1 ? Math.max(0, Math.min(100, (p1.hp / Math.max(1, p1.maxHp)) * 100)) : 0;
  const oppPct = opp ? Math.max(0, Math.min(100, (opp.hp / Math.max(1, opp.maxHp)) * 100)) : 0;

  return `
    <div class="fight-hud">
      <div>
        <div class="vs-topbar">
          <div class="fighter-bar p1">
            <div class="bar-meta">
              <span>${p1?.weaponIcon ?? ''} ${p1?.name ?? 'P1'}</span>
              <span>${p1?.hp ?? 0}/${p1?.maxHp ?? 120}</span>
            </div>
            <div class="hp-track"><div class="hp-fill p1" style="width:${p1Pct}%"></div></div>
            <div class="round-pips">
              ${hud.mode === 'duel' || hud.mode === 'local_2p' ? `<span class="pip ${(p1?.roundsWon ?? 0) >= 1 ? 'won' : ''}"></span><span class="pip ${(p1?.roundsWon ?? 0) >= 2 ? 'won' : ''}"></span>` : ''}
              ${(p1?.combo ?? 0) >= 2 ? `<span class="pill gold" style="padding:1px 7px;font-size:0.65rem">⚡ ${p1?.combo} HITS</span>` : ''}
            </div>
          </div>

          <div class="center-clock interactive">
            <div class="clock-num">${hud.mode === 'training' ? '∞' : hud.timerSec}</div>
            <div class="clock-sub">
              ${
                hud.mode === 'tournament'
                  ? `STAGE ${hud.tournamentStage}/4`
                  : hud.mode === 'survival'
                    ? `WAVE ${hud.survivalWave}`
                    : `R${hud.roundNumber}`
              }
            </div>
            <button class="icon-btn" id="btn-pause" style="margin-top:4px;padding:3px 12px;font-size:0.82rem;letter-spacing:1px">II</button>
          </div>

          <div class="fighter-bar p2">
            <div class="bar-meta">
              <span>${opp?.hp ?? 0}/${opp?.maxHp ?? 120}</span>
              <span>${opp?.name ?? 'CPU'} ${opp?.weaponIcon ?? ''}</span>
            </div>
            <div class="hp-track"><div class="hp-fill p2" style="width:${oppPct}%"></div></div>
            <div class="round-pips" style="justify-content:flex-end">
              ${hud.mode === 'duel' || hud.mode === 'local_2p' ? `<span class="pip ${(opp?.roundsWon ?? 0) >= 1 ? 'won' : ''}"></span><span class="pip ${(opp?.roundsWon ?? 0) >= 2 ? 'won' : ''}"></span>` : ''}
            </div>
          </div>
        </div>

        ${
          hud.mode === 'training'
            ? `
          <div class="training-strip interactive">
            <span class="pill cyan" style="padding:3px 8px">DMG: ${hud.lastDamageDealt}</span>
            <button class="mini-btn" id="btn-toggle-aggro">IA: ${hud.trainingDummyAggro ? (isFr ? 'Riposte' : 'Fight') : (isFr ? 'Passif' : 'Passive')}</button>
            ${WEAPONS.map(
              (w) => `<button class="icon-btn" data-train-wep="${w.id}" style="padding:4px 7px">${w.icon}</button>`
            ).join('')}
          </div>`
            : ''
        }
      </div>

      ${hud.calloutText ? `<div class="callout-banner" style="border-color:${hud.calloutColor};color:${hud.calloutColor}">${hud.calloutText}</div>` : ''}

      <div>
        <div class="controls-bar">
          <div class="joystick-pad interactive" id="joy-pad">
            <div class="joystick-thumb" id="joy-thumb"></div>
          </div>

          <div class="action-pad interactive">
            <button class="act-btn block ${p1?.isBlocking ? 'active' : ''}" id="act-block">
              <span class="act-ico">🛡️</span><span>BLK</span>
            </button>
            <button class="act-btn" id="act-jump">
              <span class="act-ico">⬆️</span><span>JMP</span>
            </button>
            <button class="act-btn special ${(p1?.specialReadyRatio ?? 0) >= 1 ? 'ready' : ''}" id="act-special">
              <span class="act-ico">⚡</span><span>${(p1?.specialReadyRatio ?? 0) >= 1 ? 'SPC' : `${Math.round((p1?.specialReadyRatio ?? 0) * 100)}%`}</span>
            </button>
            <button class="act-btn dash ${(p1?.dashReadyRatio ?? 0) >= 1 ? 'ready' : ''}" id="act-dash">
              <span class="act-ico">💨</span><span>DSH</span>
            </button>
            <button class="act-btn primary" id="act-light">
              <span class="act-ico">⚔️</span><span>ATK</span>
            </button>
            <button class="act-btn heavy" id="act-heavy">
              <span class="act-ico">💥</span><span>${(p1?.heavyReadyRatio ?? 0) >= 1 ? 'HVY' : `${Math.round((p1?.heavyReadyRatio ?? 0) * 100)}%`}</span>
            </button>
          </div>
        </div>
        <div class="kb-legend" style="margin-top:6px">
          ${
            hud.mode === 'local_2p'
              ? 'P1: WASD + F(Atk) G(Hvy) Q(Blk) E(Spc) Space(Jmp) ShiftL(Dash)  |  P2: Arrows + J(Atk) K(Hvy) L(Blk) Enter(Spc) U(Jmp) ShiftR(Dash)'
              : isFr
                ? 'Clavier : WASD/Flèches • F(Léger) • G(Lourd) • Q(Parade) • Espace(Saut) • Shift(Dash) • E(Spécial)'
                : 'Keyboard: WASD/Arrows • F(Light) • G(Heavy) • Q(Block) • Space(Jump) • Shift(Dash) • E(Special)'
          }
        </div>
      </div>
    </div>

    ${hud.screen === 'paused' ? renderPauseModal() : ''}
    ${hud.screen === 'match_over' ? renderResultsModal() : ''}
  `;
}

function renderPauseModal(): string {
  const isFr = fr();
  return `
    <div class="modal-backdrop interactive">
      <div class="modal-card">
        <h2 style="color:var(--cyan)">${isFr ? 'COMBAT EN PAUSE' : 'MATCH PAUSED'}</h2>
        <button class="play-cta" id="btn-resume">${isFr ? 'REPRENDRE' : 'RESUME'}</button>
        <button class="tab-btn" id="btn-rematch">${isFr ? 'RECOMMENCER' : 'REMATCH'}</button>
        <button class="tab-btn" id="btn-menu">${isFr ? 'MENU PRINCIPAL' : 'MAIN MENU'}</button>
      </div>
    </div>
  `;
}

function renderResultsModal(): string {
  const isFr = fr();
  const won = hud.p1WonMatch;
  const r = lastRewards;
  return `
    <div class="modal-backdrop interactive">
      <div class="modal-card" style="border-color:${won ? '#00ff88' : '#ff2a54'}">
        <h2 style="color:${won ? '#00ff88' : '#ff2a54'}">
          ${won ? (isFr ? '🏆 VICTOIRE !' : '🏆 VICTORY!') : isFr ? '☠️ DÉFAITE' : '☠️ DEFEAT'}
        </h2>
        <div class="item-desc">${isFr ? 'Vainqueur :' : 'Winner:'} <strong>${hud.winnerName ?? ''}</strong></div>

        <div class="stat-row"><span>K.O.</span><strong>${hud.matchStats.kos}</strong></div>
        <div class="stat-row"><span>Ring-Outs</span><strong>${hud.matchStats.ringOuts}</strong></div>
        <div class="stat-row"><span>Clashes / Parades</span><strong>${hud.matchStats.clashes} / ${hud.matchStats.perfectParries}</strong></div>
        ${
          r
            ? `
          <div class="stat-row"><span>XP</span><strong style="color:#00f5ff">+${r.xpGained} XP ${r.leveledUp ? `🎉 LV.${r.newLevel}!` : ''}</strong></div>
          <div class="stat-row"><span>Q-Crédits</span><strong style="color:#ffd60a">+${r.creditsGained} 💎</strong></div>
          ${r.newlyUnlockedAchievements.length > 0 ? `<div class="pill gold">🏆 ${r.newlyUnlockedAchievements.map((a) => (isFr ? a.titleFr : a.titleEn)).join(' • ')}</div>` : ''}
        `
            : ''
        }

        <button class="play-cta" id="btn-rematch">${isFr ? 'REVANCHE IMMÉDIATE →' : 'REMATCH NOW →'}</button>
        <button class="tab-btn" id="btn-menu">${isFr ? 'ARSENAL & MENU' : 'ARSENAL & MENU'}</button>
      </div>
    </div>
  `;
}

function render(): void {
  uiRoot.innerHTML = hud.screen === 'showcase' ? renderMenu() : renderFightHud();
  wireEvents();
}

function wireEvents(): void {
  const click = () => audio.playSfx('ui_click', 0.45);

  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      click();
      selectedMode = b.dataset.mode as FightMode;
      render();
    });
  });

  document.getElementById('btn-start')?.addEventListener('click', () => {
    click();
    activeDrawer = 'none';
    lastRewards = null;
    engine.startMode(selectedMode);
  });

  const openDrawer = (d: typeof activeDrawer) => {
    click();
    activeDrawer = d;
    render();
  };
  document.getElementById('tab-weapons')?.addEventListener('click', () => openDrawer('weapons'));
  document.getElementById('chip-weapon')?.addEventListener('click', () => openDrawer('weapons'));
  document.getElementById('tab-fighters')?.addEventListener('click', () => openDrawer('fighters'));
  document.getElementById('chip-fighter')?.addEventListener('click', () => openDrawer('fighters'));
  document.getElementById('tab-arenas')?.addEventListener('click', () => openDrawer('arenas'));
  document.getElementById('chip-arena')?.addEventListener('click', () => openDrawer('arenas'));
  document.getElementById('tab-progress')?.addEventListener('click', () => openDrawer('progress'));
  document.getElementById('btn-progress')?.addEventListener('click', () => openDrawer('progress'));
  document.getElementById('btn-settings')?.addEventListener('click', () => openDrawer('settings'));
  document.getElementById('btn-close-drawer')?.addEventListener('click', () => openDrawer('none'));

  // Weapons equip & unlock
  document.querySelectorAll<HTMLButtonElement>('[data-equip-weapon]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      click();
      updateSave({ ...save, selectedWeapon: b.dataset.equipWeapon as WeaponId });
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-buy-weapon]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = b.dataset.buyWeapon as WeaponId;
      const w = getWeapon(id);
      if (save.credits < w.unlockCost) return;
      audio.playSfx('parry', 0.65);
      updateSave({
        ...save,
        credits: save.credits - w.unlockCost,
        unlockedWeapons: Array.from(new Set([...save.unlockedWeapons, id])),
        selectedWeapon: id,
      });
    });
  });

  // Weapon Finish skins
  document.querySelectorAll<HTMLButtonElement>('[data-finish]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.finish as WeaponFinishId;
      const fin = WEAPON_FINISHES.find((f) => f.id === id);
      if (!fin) return;
      if (save.unlockedFinishes.includes(id)) {
        click();
        updateSave({ ...save, selectedWeaponFinish: id });
      } else if (save.credits >= fin.cost) {
        audio.playSfx('parry', 0.65);
        updateSave({
          ...save,
          credits: save.credits - fin.cost,
          unlockedFinishes: Array.from(new Set([...save.unlockedFinishes, id])),
          selectedWeaponFinish: id,
        });
      }
    });
  });

  // Fighter Skins equip & unlock
  document.querySelectorAll<HTMLButtonElement>('[data-equip-skin]').forEach((b) => {
    b.addEventListener('click', () => {
      click();
      updateSave({ ...save, selectedSkin: b.dataset.equipSkin as OperativeId });
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-buy-skin]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.buySkin as OperativeId;
      const s = getSkinById(id);
      if (save.credits < s.creditCost) return;
      audio.playSfx('parry', 0.65);
      updateSave({
        ...save,
        credits: save.credits - s.creditCost,
        unlockedSkins: Array.from(new Set([...save.unlockedSkins, id])),
        selectedSkin: id,
      });
    });
  });

  // Arenas equip & unlock
  document.querySelectorAll<HTMLButtonElement>('[data-equip-arena]').forEach((b) => {
    b.addEventListener('click', () => {
      click();
      updateSave({ ...save, selectedArena: b.dataset.equipArena as ArenaId });
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-buy-arena]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.buyArena as ArenaId;
      const a = getArenaDef(id);
      if (save.credits < a.unlockCost) return;
      audio.playSfx('parry', 0.65);
      updateSave({
        ...save,
        credits: save.credits - a.unlockCost,
        unlockedArenas: Array.from(new Set([...save.unlockedArenas, id])),
        selectedArena: id,
      });
    });
  });

  // Claim Daily Mission rewards
  document.querySelectorAll<HTMLButtonElement>('[data-claim-mission]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.claimMission!;
      const mission = save.dailyMissions.find((m) => m.id === id);
      if (!mission || mission.claimed || mission.progress < mission.target) return;
      audio.playSfx('parry', 0.7);
      let xp = save.xp + mission.rewardXp;
      let level = save.level;
      let credits = save.credits + mission.rewardCredits;
      while (xp >= xpForNextLevel(level)) {
        xp -= xpForNextLevel(level);
        level += 1;
        credits += 100;
      }
      updateSave({
        ...save,
        xp,
        level,
        credits,
        dailyMissions: save.dailyMissions.map((m) =>
          m.id === id ? { ...m, claimed: true } : m
        ),
      });
    });
  });

  // Settings
  document.getElementById('opt-music')?.addEventListener('click', () => {
    updateSave({ ...save, musicEnabled: !save.musicEnabled });
  });
  document.getElementById('opt-sfx')?.addEventListener('click', () => {
    updateSave({ ...save, sfxEnabled: !save.sfxEnabled });
  });
  document.getElementById('opt-lang')?.addEventListener('click', () => {
    updateSave({ ...save, lang: save.lang === 'fr' ? 'en' : 'fr' });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach((b) => {
    b.addEventListener('click', () => {
      click();
      updateSave({ ...save, quality: b.dataset.quality as GraphicsQuality });
    });
  });

  // Fighting HUD Controls
  bindJoystick(document.getElementById('joy-pad'), document.getElementById('joy-thumb'));

  document.getElementById('act-light')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.actionLight('p1');
  });
  document.getElementById('act-heavy')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.actionHeavy('p1');
  });
  document.getElementById('act-special')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.actionSpecial('p1');
  });
  document.getElementById('act-jump')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.actionJump('p1');
  });
  document.getElementById('act-dash')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.actionDash('p1');
  });

  const blkBtn = document.getElementById('act-block');
  if (blkBtn) {
    blkBtn.onpointerdown = (e) => {
      e.preventDefault();
      engine.p1Input.blocking = true;
    };
    const endBlk = () => {
      engine.p1Input.blocking = false;
    };
    blkBtn.onpointerup = endBlk;
    blkBtn.onpointercancel = endBlk;
    blkBtn.onpointerleave = endBlk;
  }

  document.getElementById('btn-pause')?.addEventListener('click', () => engine.togglePause());
  document.getElementById('btn-resume')?.addEventListener('click', () => engine.togglePause());
  document.getElementById('btn-rematch')?.addEventListener('click', () => {
    lastRewards = null;
    engine.startMode(selectedMode);
  });
  document.getElementById('btn-menu')?.addEventListener('click', () => {
    activeDrawer = 'none';
    engine.returnToMenu();
  });

  // Training quick weapon & AI toggles
  document.getElementById('btn-toggle-aggro')?.addEventListener('click', () => {
    engine.toggleTrainingAggro();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-train-wep]').forEach((b) => {
    b.addEventListener('click', () => {
      engine.switchTrainingWeapon(b.dataset.trainWep as WeaponId);
    });
  });
}

render();
