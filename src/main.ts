import './ui/styles.css';
import { AudioEngine } from './audio/AudioEngine';
import {
  GameMode,
  LAB_UPGRADES,
  OPERATIVE_SKINS,
  OperativeId,
  getSkinById,
  labCost,
} from './data/skins';
import {
  SaveProfile,
  countUnlockedSkins,
  isSkinUnlocked,
  loadProfile,
  saveProfile,
} from './data/storage';
import { CombatEngine3D, HudSnapshot, RogueliteUpgradeId } from './game/CombatEngine3D';

const audio = new AudioEngine();
let profile: SaveProfile = loadProfile();
audio.configure(profile.musicEnabled, profile.sfxEnabled);

let selectedMode: GameMode = 'arcade';
let activeDrawer: 'none' | 'hangar' | 'lab' = 'none';
let previewSkinId: OperativeId = profile.selectedSkin;
let lastHud: HudSnapshot = {
  phase: 'showcase',
  score: 0,
  wave: 1,
  kills: 0,
  combo: 1,
  maxCombo: 1,
  fever: false,
  hp: 120,
  maxHp: 120,
  dashReadyRatio: 1,
  shieldReadyRatio: 1,
  shieldActive: false,
  bladeReadyRatio: 1,
  empCharge: 0.35,
  bossName: null,
  bossHpRatio: 0,
  bannerText: null,
  creditsEarned: 0,
  pendingUpgrades: [],
};

const canvasWrap = document.getElementById('canvas-wrap')!;
const uiRoot = document.getElementById('ui-root')!;

const engine = new CombatEngine3D(
  canvasWrap,
  profile,
  audio,
  (snap) => {
    const prevPhase = lastHud.phase;
    lastHud = snap;
    if (prevPhase !== snap.phase || snap.phase === 'playing') {
      render();
    }
  },
  (finalSnap) => {
    profile = {
      ...profile,
      bestScore: Math.max(profile.bestScore, finalSnap.score),
      bestWave: Math.max(profile.bestWave, finalSnap.wave),
      totalKills: profile.totalKills + finalSnap.kills,
      credits: profile.credits + finalSnap.creditsEarned,
    };
    saveProfile(profile);
    render();
  }
);

// 360° Interactive Turntable Drag on Menu / Hangar!
let draggingCanvas = false;
let lastDragX = 0;
canvasWrap.addEventListener('pointerdown', (e) => {
  if (engine.phase !== 'showcase') return;
  draggingCanvas = true;
  lastDragX = e.clientX;
});
window.addEventListener('pointermove', (e) => {
  if (!draggingCanvas) return;
  engine.rotateShowcase(e.clientX - lastDragX);
  lastDragX = e.clientX;
});
window.addEventListener('pointerup', () => {
  draggingCanvas = false;
});

// Keyboard Controls (Desktop / Web)
const keys = new Set<string>();
function syncKeyboard() {
  let mx = 0;
  let mz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  engine.moveInputX = mx;
  engine.moveInputZ = mz;
}

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  syncKeyboard();
  if (engine.phase === 'playing') {
    if (e.code === 'Space') {
      e.preventDefault();
      engine.triggerDash();
    } else if (e.code === 'KeyQ') {
      engine.triggerKinesisShield();
    } else if (e.code === 'KeyF') {
      engine.triggerCyberBlade();
    } else if (e.code === 'KeyE' || e.code === 'ShiftLeft') {
      engine.triggerEmpUltimate();
    } else if (e.code === 'KeyC') {
      toggleCameraMode();
    } else if (e.code === 'Escape') {
      engine.togglePause();
    }
  } else if (engine.phase === 'paused' && e.code === 'Escape') {
    engine.togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  syncKeyboard();
});

function toggleCameraMode() {
  profile = {
    ...profile,
    cameraMode: profile.cameraMode === 'shoulder' ? 'tactical' : 'shoulder',
  };
  saveProfile(profile);
  engine.updateProfile(profile);
  render();
}

function updateAndSave(next: SaveProfile) {
  profile = next;
  saveProfile(profile);
  audio.configure(profile.musicEnabled, profile.sfxEnabled);
  engine.updateProfile(profile);
  render();
}

function isFr() {
  return profile.lang === 'fr';
}

// Virtual Joystick State (persistent across fast HUD re-renders)
let joyActiveId: number | null = null;
let joyCenterX = 0;
let joyCenterY = 0;
let joyKnobX = 0;
let joyKnobY = 0;

function bindJoystick(zone: HTMLElement | null, knob: HTMLElement | null) {
  if (!zone || !knob) return;
  knob.style.transform = `translate(${joyKnobX}px, ${joyKnobY}px)`;

  zone.onpointerdown = (e) => {
    e.preventDefault();
    joyActiveId = e.pointerId;
    const rect = zone.getBoundingClientRect();
    joyCenterX = rect.left + rect.width / 2;
    joyCenterY = rect.top + rect.height / 2;
    zone.setPointerCapture(e.pointerId);
    handleJoyMove(e.clientX, e.clientY);
  };
  zone.onpointermove = (e) => {
    if (joyActiveId !== e.pointerId) return;
    handleJoyMove(e.clientX, e.clientY);
  };
  const resetJoy = (e: PointerEvent) => {
    if (joyActiveId !== e.pointerId) return;
    joyActiveId = null;
    joyKnobX = 0;
    joyKnobY = 0;
    engine.moveInputX = 0;
    engine.moveInputZ = 0;
    const k = document.getElementById('joy-knob');
    if (k) k.style.transform = 'translate(0px, 0px)';
  };
  zone.onpointerup = resetJoy;
  zone.onpointercancel = resetJoy;
}

function handleJoyMove(cx: number, cy: number) {
  const maxR = 44;
  const dx = cx - joyCenterX;
  const dy = cy - joyCenterY;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(maxR, dist);
  const angle = Math.atan2(dy, dx);
  joyKnobX = Math.cos(angle) * clamped;
  joyKnobY = Math.sin(angle) * clamped;
  engine.moveInputX = joyKnobX / maxR;
  engine.moveInputZ = joyKnobY / maxR;
  const k = document.getElementById('joy-knob');
  if (k) k.style.transform = `translate(${joyKnobX}px, ${joyKnobY}px)`;
}

function renderShowcaseMenu(): string {
  const skin = getSkinById(profile.selectedSkin);
  const fr = isFr();
  return `
    <div class="menu-shell">
      <div class="top-bar interactive">
        <div class="pill-row">
          <span class="pill">CHRONO MERC 3D • v3.0</span>
          <span class="pill gold">💎 ${profile.credits}</span>
          <span class="pill">🏆 ${profile.bestScore}</span>
        </div>
        <div class="pill-row">
          <button class="icon-btn" id="btn-music">${profile.musicEnabled ? '🎵' : '🔇'}</button>
          <button class="icon-btn" id="btn-cam">${profile.cameraMode === 'shoulder' ? '🎥 3e Pers' : '🎥 Tactique'}</button>
          <button class="icon-btn" id="btn-lang">${fr ? 'EN' : 'FR'}</button>
        </div>
      </div>

      <div class="menu-main">
        <div class="hero-panel interactive">
          <div>
            <div class="game-sub">${fr ? 'ACTION 3D CYBERPUNK • iOS & ANDROID' : '3D CYBERPUNK ACTION • iOS & ANDROID'}</div>
            <h1 class="game-title">CHRONO MERC 3D</h1>
          </div>

          <div class="operative-badge">
            <h3>${skin.codeName} — ${fr ? skin.titleFr : skin.titleEn}</h3>
            <p>${fr ? skin.descFr : skin.descEn}</p>
            <div class="operative-perk">⚡ ${fr ? skin.perkFr : skin.perkEn}</div>
          </div>

          <div class="mode-row">
            <button class="mode-btn ${selectedMode === 'arcade' ? 'active' : ''}" data-mode="arcade">
              ${fr ? '⚔️ Arcade 3D' : '⚔️ 3D Arcade'}
            </button>
            <button class="mode-btn ${selectedMode === 'boss_rush' ? 'active' : ''}" data-mode="boss_rush">
              🔥 Boss Rush
            </button>
            <button class="mode-btn ${selectedMode === 'daily' ? 'active' : ''}" data-mode="daily">
              ${fr ? '📅 Défi Jour' : '📅 Daily Op'}
            </button>
          </div>

          <button class="cta-play" id="btn-play">
            ${fr ? 'DÉPLOYER EN 3D →' : 'DEPLOY IN 3D →'}
          </button>

          <div class="sub-actions">
            <button class="sub-btn" id="btn-hangar">
              🦾 ${fr ? 'Opérateurs 3D' : '3D Operatives'} (${countUnlockedSkins(profile)}/${OPERATIVE_SKINS.length})
            </button>
            <button class="sub-btn" id="btn-lab">
              🔬 ${fr ? 'Labo Cyber' : 'Cyber Lab'}
            </button>
          </div>
          <div class="controls-legend">
            ${
              fr
                ? 'Mobile : Joystick + Pouvoirs • Clavier : WASD, Espace (Dash), Q (Bouclier), F (Lame), E (EMP)'
                : 'Mobile: Joystick + Abilities • PC: WASD, Space (Dash), Q (Shield), F (Blade), E (EMP)'
            }
          </div>
        </div>

        <div class="rotate-hint">
          🔄 ${fr ? 'Glisse sur le perso 3D pour le faire tourner à 360°' : 'Drag 3D character to spin 360°'}
        </div>
      </div>
    </div>
    ${activeDrawer === 'hangar' ? renderHangarDrawer() : ''}
    ${activeDrawer === 'lab' ? renderLabDrawer() : ''}
  `;
}

function renderHangarDrawer(): string {
  const fr = isFr();
  return `
    <div class="drawer-right interactive">
      <div class="drawer-header">
        <h2>🦾 ${fr ? 'OPÉRATEURS 3D' : '3D OPERATIVES'}</h2>
        <button class="icon-btn" id="btn-close-drawer">✕</button>
      </div>
      <div class="pill gold" style="align-self:flex-start">💎 ${profile.credits} Q-Credits</div>
      ${OPERATIVE_SKINS.map((s) => {
        const unlocked = isSkinUnlocked(profile, s);
        const equipped = profile.selectedSkin === s.id;
        const canBuy = profile.credits >= s.creditCost;
        return `
          <div class="card-item ${previewSkinId === s.id ? 'selected' : ''}" data-preview-skin="${s.id}">
            <div class="card-row">
              <span class="card-title" style="color:#${s.glowColor.toString(16).padStart(6, '0')}">${s.codeName}</span>
              ${
                unlocked
                  ? `<button class="mini-cta" data-equip-skin="${s.id}" ${equipped ? 'disabled' : ''}>
                      ${equipped ? (fr ? 'ÉQUIPÉ' : 'EQUIPPED') : fr ? 'ÉQUIPER' : 'EQUIP'}
                    </button>`
                  : `<button class="mini-cta gold" data-buy-skin="${s.id}" ${canBuy ? '' : 'disabled'}>
                      💎 ${s.creditCost}
                    </button>`
              }
            </div>
            <div class="card-desc">${fr ? s.descFr : s.descEn}</div>
            <div class="operative-perk">⚡ ${fr ? s.perkFr : s.perkEn}</div>
            ${
              !unlocked
                ? `<div class="card-desc">${fr ? `Ou atteint le score ${s.unlockScore}` : `Or reach score ${s.unlockScore}`}</div>`
                : ''
            }
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderLabDrawer(): string {
  const fr = isFr();
  return `
    <div class="drawer-right interactive">
      <div class="drawer-header">
        <h2>🔬 ${fr ? 'LABO CYBERNÉTIQUE' : 'CYBER LAB'}</h2>
        <button class="icon-btn" id="btn-close-drawer">✕</button>
      </div>
      <div class="pill gold" style="align-self:flex-start">💎 ${profile.credits} Q-Credits</div>
      ${LAB_UPGRADES.map((u) => {
        const lvl = profile.labLevels[u.id] ?? 0;
        const maxed = lvl >= u.maxLevel;
        const cost = labCost(u, lvl);
        const canBuy = !maxed && profile.credits >= cost;
        return `
          <div class="card-item">
            <div class="card-row">
              <span class="card-title">${u.icon} ${fr ? u.titleFr : u.titleEn} (LV ${lvl}/${u.maxLevel})</span>
              <button class="mini-cta gold" data-buy-lab="${u.id}" ${canBuy ? '' : 'disabled'}>
                ${maxed ? 'MAX' : `💎 ${cost}`}
              </button>
            </div>
            <div class="card-desc">${fr ? u.descFr : u.descEn}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderCombatHud(): string {
  const h = lastHud;
  const fr = isFr();
  const hpPct = Math.max(0, Math.min(100, (h.hp / Math.max(1, h.maxHp)) * 100));

  return `
    <div class="hud-layer">
      <div>
        <div class="hud-top">
          <div class="hud-score-box">
            <div class="hud-score">${h.score}</div>
            <div class="hud-meta">
              <span class="tag-chip">${fr ? 'VAGUE' : 'WAVE'} ${h.wave}</span>
              ${h.combo > 1 ? `<span class="tag-chip">x${h.combo}</span>` : ''}
              ${h.fever ? `<span class="tag-chip fever">🔥 FEVER x2</span>` : ''}
            </div>
          </div>

          <div style="display:flex;align-items:flex-start;gap:8px" class="interactive">
            <div class="hud-hp-wrap">
              <div class="hp-header">
                <span>${getSkinById(profile.selectedSkin).codeName}</span>
                <span>${h.hp} / ${h.maxHp} PV</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill hp" style="width:${hpPct}%"></div>
              </div>
            </div>
            <button class="icon-btn" id="btn-hud-cam" title="Camera">🎥</button>
            <button class="icon-btn" id="btn-pause">⏸</button>
          </div>
        </div>

        ${
          h.bossName
            ? `
          <div class="boss-bar">
            <div class="hp-header">
              <span style="color:#ff2a54;font-family:Orbitron,sans-serif">☠️ ${h.bossName}</span>
              <span>${Math.round(h.bossHpRatio * 100)}%</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill boss" style="width:${Math.round(h.bossHpRatio * 100)}%"></div>
            </div>
          </div>`
            : ''
        }
      </div>

      ${h.bannerText ? `<div class="banner-toast">${h.bannerText}</div>` : ''}

      <div class="hud-controls">
        <div class="joystick-zone interactive" id="joy-zone">
          <div class="joystick-knob" id="joy-knob"></div>
        </div>

        <div class="ability-cluster interactive">
          <button class="ability-btn ${h.shieldReadyRatio >= 1 ? 'ready' : ''}" id="btn-shield">
            <span class="ab-icon">🛡️</span>
            <span>${h.shieldActive ? 'ON' : h.shieldReadyRatio >= 1 ? 'SHIELD' : `${Math.round(h.shieldReadyRatio * 100)}%`}</span>
          </button>
          <button class="ability-btn gold ${h.empCharge >= 1 ? 'ready' : ''}" id="btn-emp">
            <span class="ab-icon">💥</span>
            <span>${h.empCharge >= 1 ? 'NOVA' : `${Math.round(h.empCharge * 100)}%`}</span>
          </button>
          <button class="ability-btn pink ${h.bladeReadyRatio >= 1 ? 'ready' : ''}" id="btn-blade">
            <span class="ab-icon">⚔️</span>
            <span>${h.bladeReadyRatio >= 1 ? 'BLADE' : `${Math.round(h.bladeReadyRatio * 100)}%`}</span>
          </button>
          <button class="ability-btn pink ${h.dashReadyRatio >= 1 ? 'ready' : ''}" id="btn-dash">
            <span class="ab-icon">💨</span>
            <span>${h.dashReadyRatio >= 1 ? 'DASH' : `${Math.round(h.dashReadyRatio * 100)}%`}</span>
          </button>
        </div>
      </div>
    </div>

    ${h.phase === 'upgrade' ? renderUpgradeModal() : ''}
    ${h.phase === 'paused' ? renderPauseModal() : ''}
    ${h.phase === 'gameover' ? renderGameOverModal() : ''}
  `;
}

function renderUpgradeModal(): string {
  const fr = isFr();
  return `
    <div class="center-modal interactive">
      <div class="modal-box">
        <div class="game-sub">${fr ? `VAGUE ${lastHud.wave} NETTOYÉE !` : `WAVE ${lastHud.wave} CLEARED!`}</div>
        <h2>${fr ? 'AMÉLIORATION TACTIQUE' : 'TACTICAL UPGRADE'}</h2>
        ${lastHud.pendingUpgrades
          .map(
            (u) => `
          <div class="card-item" data-upgrade="${u.id}" style="text-align:left;border-color:${u.color}">
            <div class="card-title" style="color:${u.color}">${u.icon} ${fr ? u.titleFr : u.titleEn}</div>
            <div class="card-desc">${fr ? u.descFr : u.descEn}</div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function renderPauseModal(): string {
  const fr = isFr();
  return `
    <div class="center-modal interactive">
      <div class="modal-box">
        <h2>${fr ? 'MISSION EN PAUSE' : 'MISSION PAUSED'}</h2>
        <button class="cta-play" id="btn-resume">${fr ? 'REPRENDRE' : 'RESUME'}</button>
        <button class="sub-btn" id="btn-restart">${fr ? 'RECOMMENCER' : 'RESTART'}</button>
        <button class="sub-btn" id="btn-quit">${fr ? 'RETOUR AU HANGAR 3D' : 'BACK TO 3D HANGAR'}</button>
      </div>
    </div>
  `;
}

function renderGameOverModal(): string {
  const fr = isFr();
  return `
    <div class="center-modal interactive">
      <div class="modal-box" style="border-color:#ff2a54">
        <h2 style="color:#ff2a54">${fr ? 'OPÉRATEUR À TERRE' : 'OPERATIVE DOWN'}</h2>
        <div class="hud-score" style="font-size:2.3rem">${lastHud.score}</div>
        <div class="stat-line"><span>${fr ? 'Vague atteinte' : 'Wave reached'}</span><strong>${lastHud.wave}</strong></div>
        <div class="stat-line"><span>${fr ? 'Ennemis éliminés' : 'Enemies eliminated'}</span><strong>${lastHud.kills}</strong></div>
        <div class="stat-line"><span>${fr ? 'Combo max' : 'Peak combo'}</span><strong>x${lastHud.maxCombo}</strong></div>
        <div class="stat-line"><span>${fr ? 'Q-Crédits gagnés' : 'Q-Credits earned'}</span><strong style="color:#ffd60a">+${lastHud.creditsEarned} 💎</strong></div>
        <button class="cta-play" id="btn-restart">${fr ? 'REJOUER' : 'PLAY AGAIN'}</button>
        <button class="sub-btn" id="btn-quit">${fr ? 'HANGAR & LABO 3D' : '3D HANGAR & LAB'}</button>
      </div>
    </div>
  `;
}

function render(): void {
  uiRoot.innerHTML =
    lastHud.phase === 'showcase' ? renderShowcaseMenu() : renderCombatHud();
  wireUiEvents();
}

function wireUiEvents(): void {
  document.getElementById('btn-music')?.addEventListener('click', () => {
    updateAndSave({ ...profile, musicEnabled: !profile.musicEnabled });
  });
  document.getElementById('btn-cam')?.addEventListener('click', toggleCameraMode);
  document.getElementById('btn-hud-cam')?.addEventListener('click', toggleCameraMode);
  document.getElementById('btn-lang')?.addEventListener('click', () => {
    updateAndSave({ ...profile, lang: profile.lang === 'fr' ? 'en' : 'fr' });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      selectedMode = b.dataset.mode as GameMode;
      render();
    });
  });

  document.getElementById('btn-play')?.addEventListener('click', () => {
    activeDrawer = 'none';
    audio.playSfx('dash', 0.55);
    engine.startMission(selectedMode);
  });

  document.getElementById('btn-hangar')?.addEventListener('click', () => {
    activeDrawer = 'hangar';
    previewSkinId = profile.selectedSkin;
    render();
  });

  document.getElementById('btn-lab')?.addEventListener('click', () => {
    activeDrawer = 'lab';
    render();
  });

  document.getElementById('btn-close-drawer')?.addEventListener('click', () => {
    activeDrawer = 'none';
    engine.updateProfile(profile);
    render();
  });

  // Clicking any skin card previews the 3D human character LIVE on the turntable!
  document.querySelectorAll<HTMLElement>('[data-preview-skin]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      const id = card.dataset.previewSkin as OperativeId;
      previewSkinId = id;
      engine.updateProfile({ ...profile, selectedSkin: id });
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-equip-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.equipSkin as OperativeId;
      previewSkinId = id;
      audio.playSfx('pickup', 0.55);
      updateAndSave({ ...profile, selectedSkin: id });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-buy-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buySkin as OperativeId;
      const skin = getSkinById(id);
      if (profile.credits < skin.creditCost) return;
      audio.playSfx('upgrade', 0.65);
      previewSkinId = id;
      updateAndSave({
        ...profile,
        credits: profile.credits - skin.creditCost,
        purchasedSkins: Array.from(new Set([...profile.purchasedSkins, id])),
        selectedSkin: id,
      });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-buy-lab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyLab as (typeof LAB_UPGRADES)[number]['id'];
      const u = LAB_UPGRADES.find((x) => x.id === id);
      if (!u) return;
      const lvl = profile.labLevels[id] ?? 0;
      const cost = labCost(u, lvl);
      if (lvl >= u.maxLevel || profile.credits < cost) return;
      audio.playSfx('upgrade', 0.65);
      updateAndSave({
        ...profile,
        credits: profile.credits - cost,
        labLevels: { ...profile.labLevels, [id]: lvl + 1 },
      });
    });
  });

  // Combat HUD controls
  bindJoystick(
    document.getElementById('joy-zone'),
    document.getElementById('joy-knob')
  );
  document.getElementById('btn-dash')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.triggerDash();
  });
  document.getElementById('btn-shield')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.triggerKinesisShield();
  });
  document.getElementById('btn-blade')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.triggerCyberBlade();
  });
  document.getElementById('btn-emp')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    engine.triggerEmpUltimate();
  });
  document.getElementById('btn-pause')?.addEventListener('click', () => engine.togglePause());
  document.getElementById('btn-resume')?.addEventListener('click', () => engine.togglePause());
  document.getElementById('btn-restart')?.addEventListener('click', () => {
    engine.startMission(selectedMode);
  });
  document.getElementById('btn-quit')?.addEventListener('click', () => {
    activeDrawer = 'none';
    engine.returnToShowcase();
  });

  document.querySelectorAll<HTMLElement>('[data-upgrade]').forEach((card) => {
    card.addEventListener('click', () => {
      engine.chooseUpgrade(card.dataset.upgrade as RogueliteUpgradeId);
    });
  });
}

render();
