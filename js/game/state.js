"use strict";

// Renderer setup, mutable match state, resets, wave starts, and enemy spawning.

const graphics3D = new ThreeGraphics(canvas, {
  W, H, CELL, COLS, ROWS, pathPoints, pathCells, towerTypes, enemyTypes, treeLayout: TREE_LAYOUT
});

let activeGameMode = "campaign";
const prefersTouchControls = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const gameSettings = { shadows: !prefersTouchControls, healthBars: true, cameraSensitivity: 1 };


let state;
let lastTime = performance.now();
let hoverCell = null;
let announcementTimer = 0;
const cameraDrag = {
  active: false,
  dragged: false,
  suppressClick: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0
};

function freshState() {
  return {
    gameMode: activeGameMode,
    gameStarted: true,
    menuOpen: false,
    gold: activeGameMode === "sandbox" ? Infinity : 250,
    sandbox: activeGameMode === "sandbox" ? { breaches: 0, status: "Choose a wave to set enemy strength." } : null,
    lives: 20,
    wave: 0,
    enemies: [],
    towers: [],
    knights: [],
    projectiles: [],
    particles: [],
    trees: TREE_LAYOUT.map(tree => ({ ...tree })),
    placementCounts: {},
    selectedBuild: null,
    selectedTower: null,
    selectedTreeId: null,
    inventory: [],
    selectedRelic: null,
    merchantEncounterCount: 0,
    merchantRelicsPurchased: 0,
    merchantStoreOffering: [],
    merchantStoreStock: [],
    merchantStorePending: false,
    merchantStoreGateType: null,
    bossDefeatedThisWave: false,
    storeOpen: false,
    monsterIndexOpen: false,
    waveActive: false,
    activeEvent: null,
    eventOrder: shuffledEventOrder(),
    spawnQueue: [],
    spawnTimer: 0,
    paused: false,
    speed: 1,
    totalKills: 0,
    totalDamageDealt: 0,
    waveStartLives: 20,
    wavesWithoutLifeLoss: 0,
    passiveRewards: null,
    passiveRewardsAwarded: false,
    passiveTreeOpen: false,
    goldIncomeRemainder: 0,
    ended: false,
    elapsed: 0
  };
}

function resetGame(mode = activeGameMode) {
  activeGameMode = mode;
  state = freshState();
  document.getElementById("modal").classList.add("hidden");
  document.getElementById("merchantStoreModal").classList.add("hidden");
  document.getElementById("monsterIndexModal").classList.add("hidden");
  document.getElementById("passiveTreeModal").classList.add("hidden");
  document.getElementById("passiveRewardSummary").classList.add("hidden");
  document.getElementById("mainMenu").classList.add("hidden");
  document.getElementById("pauseOverlay").classList.add("hidden");
  document.getElementById("pauseButton").textContent = "Ⅱ";
  document.getElementById("speedButton").textContent = "1×";
  if (state.sandbox) resetSandboxControls();
  showBuildPanel();
  renderInventory();
  updateUI();
}

function awardGold(baseAmount) {
  const scaledAmount = baseAmount * GOLD_INCOME_RATE + state.goldIncomeRemainder;
  const payout = Math.floor(scaledAmount + 1e-9);
  state.goldIncomeRemainder = scaledAmount - payout;
  state.gold += payout;
  return payout;
}

function startWave() {
  if (state.sandbox) return;
  const waveNumber = state.wave + 1;
  const wave = getWaveDefinition(waveNumber);
  if (state.waveActive || state.ended || state.menuOpen || !wave) return;
  beginWave(waveNumber, wave, getWaveEvent(waveNumber));
}

function beginWave(waveNumber, wave, event) {
  state.waveActive = true;
  state.waveStartLives = state.lives;
  state.merchantStorePending = false;
  state.bossDefeatedThisWave = false;
  state.merchantStoreGateType = event?.bossType || null;
  if (event) state.merchantEncounterCount++;
  state.activeEvent = event;
  state.spawnQueue = event
    ? combineWaveAndEvent(wave.units, event.units)
    : wave.units.map(unit => ({ ...unit }));
  state.spawnTimer = .35;
  state.wave = waveNumber;
  showAnnouncement(event ? `Wave ${state.wave} — Event: ${event.name}!` : `Wave ${state.wave} — ${wave.name}`);
  updateUI();
}

function spawnEnemy(type, options = {}) {
  if (state.sandbox && state.enemies.length >= SANDBOX_ACTIVE_ENEMY_LIMIT) return null;
  const base = enemyTypes[type];
  if (!state.sandbox) discoverMonster(type);
  const bossMinion = Boolean(options.bossMinion);
  const scale = 1 + Math.max(0, state.wave - 1) * .11;
  const minionHealthScale = bossMinion ? base.bossSummonHealthScale || .02 : 1;
  const minionDamageScale = bossMinion ? base.bossSummonDamageScale || .05 : 1;
  const bossSummonsUnlocked = state.wave >= BOSS_SUMMON_UNLOCK_WAVE;
  const enemy = {
    type,
    x: pathPoints[0].x,
    y: pathPoints[0].y,
    pathIndex: 1,
    hp: base.hp * scale * minionHealthScale,
    maxHp: base.hp * scale * minionHealthScale,
    speed: base.speed * (1 + Math.max(0, state.wave - 1) * .012),
    reward: bossMinion ? 0 : base.reward,
    damage: base.damage * minionDamageScale,
    damageMultiplier: minionDamageScale,
    isBoss: !bossMinion && Boolean(base.boss),
    isMiniBoss: !bossMinion && Boolean(base.miniBoss),
    isBossMinion: bossMinion,
    barracksProvoked: false,
    ignoresBarracks: Boolean(base.ignoresBarracks),
    physicalResistance: base.physicalResistance,
    magicResistance: base.magicResistance,
    meleeCooldown: .4 + Math.random() * .4,
    attackSwing: 0,
    fireBreathCooldown: !bossMinion && type === "dragon" ? 1.1 : 0,
    fireBreathTimer: 0,
    snowballCooldown: !bossMinion && type === "yeti" ? base.snowballInterval : 0,
    snowballThrowTimer: 0,
    summonCooldown: !bossMinion && type === "covenwitch" ? 3.5 : 0,
    summonsRemaining: !bossMinion && type === "covenwitch" ? 6 : 0,
    rangedCooldown: !bossMinion && type === "covenwitch" ? 1.2 : 0,
    bossSummonTimer: !bossMinion && bossSummonsUnlocked && (base.boss || base.miniBoss) ? base.bossSummonInterval : 0,
    bossSummonsMade: 0,
    theftTimer: !bossMinion && base.theftInterval ? base.theftInterval : 0,
    theftRemainder: 0,
    theftPulse: 0,
    blocked: false,
    moving: true,
    combatAngle: 0,
    thrown: false,
    throwArc: 0,
    throwSpin: 0,
    slowTimer: 0,
    slowStrength: 0,
    stunTimer: 0,
    burnEffects: [],
    shockTimer: 0,
    fearTimer: 0,
    fearCooldown: 0,
    fearTargetIndex: 0,
    fearResumeIndex: 1,
    possessionTimer: 0,
    possessionOwner: null,
    possessionTarget: null,
    possessionAttackCooldown: 0,
    batFormTimer: 0,
    lastDamageTakenMultiplier: 1,
    facing: 1,
    phase: Math.random() * Math.PI * 2,
    dead: false,
    reached: false,
    hitFlash: 0
  };
  state.enemies.push(enemy);
  return enemy;
}
