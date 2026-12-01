"use strict";

// Practice controls share the real battlefield and wave simulation.
const SANDBOX_ACTIVE_ENEMY_LIMIT = 120;
const SANDBOX_QUEUE_LIMIT = 200;
const sandboxPanel = document.getElementById("sandboxPanel");
const sandboxSpawnForm = document.getElementById("sandboxSpawnForm");
const sandboxEnemy = document.getElementById("sandboxEnemy");
const sandboxCount = document.getElementById("sandboxCount");
const sandboxSpacing = document.getElementById("sandboxSpacing");
const sandboxWave = document.getElementById("sandboxWave");
const sandboxRelic = document.getElementById("sandboxRelic");
const sandboxSpawnButton = document.getElementById("sandboxSpawnButton");
const sandboxWaveButton = document.getElementById("sandboxWaveButton");
const sandboxClearButton = document.getElementById("sandboxClearButton");
const sandboxStatus = document.getElementById("sandboxStatus");
const sandboxOnRoad = document.getElementById("sandboxOnRoad");
const sandboxQueued = document.getElementById("sandboxQueued");
const sandboxBreaches = document.getElementById("sandboxBreaches");

function fillSandboxPicker(select, entries, category) {
  const groups = new Map();
  for (const [key, item] of Object.entries(entries)) {
    const label = category(key, item);
    if (!groups.has(label)) {
      const group = document.createElement("optgroup");
      group.label = label;
      groups.set(label, group);
      select.appendChild(group);
    }
    groups.get(label).appendChild(new Option(item.name, key));
  }
}

fillSandboxPicker(sandboxEnemy, enemyTypes, monsterThreatLabel);
fillSandboxPicker(sandboxRelic, merchantRelics, (_key, relic) => {
  const tier = relic.tier || "common";
  return tier[0].toUpperCase() + tier.slice(1);
});

function resetSandboxControls() {
  sandboxPanel.open = true;
  sandboxPanel.querySelector(".sandbox-extras").open = false;
  sandboxEnemy.value = "goblin";
  sandboxCount.value = 10;
  sandboxSpacing.value = "0.35";
  sandboxWave.value = 1;
  sandboxRelic.selectedIndex = 0;
  sandboxPanel.closest(".command-panel").scrollTop = 0;
}

function sandboxCanEdit() {
  return state.sandbox && !state.menuOpen && !state.monsterIndexOpen && !state.storeOpen;
}

function updateSandboxStatus() {
  const ready = sandboxCanEdit();
  const queued = state.spawnQueue.length;
  const onRoad = state.enemies.length;
  sandboxWave.disabled = state.waveActive;
  sandboxWaveButton.disabled = !ready || state.waveActive;
  sandboxSpawnButton.disabled = !ready || queued >= SANDBOX_QUEUE_LIMIT;
  sandboxClearButton.disabled = !ready || state.wave === 0;

  const status = queued >= SANDBOX_QUEUE_LIMIT ? "The queue is full. Wait for enemies to enter or clear the test." : state.sandbox.status;
  for (const [element, value] of [[sandboxStatus, status], [sandboxOnRoad, onRoad], [sandboxQueued, queued], [sandboxBreaches, state.sandbox.breaches]]) {
    if (element.textContent !== String(value)) element.textContent = value;
  }
}

function sendSandboxEnemies(event) {
  event.preventDefault();
  if (!sandboxCanEdit() || !sandboxSpawnForm.reportValidity()) return;
  if (!state.waveActive && !sandboxWave.reportValidity()) return;
  const type = sandboxEnemy.value;
  const gap = Number(sandboxSpacing.value);
  const count = Math.min(sandboxCount.valueAsNumber, SANDBOX_QUEUE_LIMIT - state.spawnQueue.length);
  if (!Object.hasOwn(enemyTypes, type) || !Number.isFinite(gap) || gap <= 0 || count <= 0) return;

  if (!state.waveActive) {
    state.wave = sandboxWave.valueAsNumber;
    state.sandbox.breaches = 0;
    state.waveActive = true;
  }
  if (!state.spawnQueue.length) state.spawnTimer = 0;
  for (let index = 0; index < count; index++) state.spawnQueue.push({ type, gap });
  state.sandbox.status = `Test running at wave ${state.wave}. Add enemies or clear the road.`;
  updateUI();
}

function runSandboxWave() {
  if (!sandboxCanEdit() || state.waveActive || !sandboxWave.reportValidity()) return;
  const waveNumber = sandboxWave.valueAsNumber;
  const wave = getWaveDefinition(waveNumber, "campaign");
  if (!wave) return;
  const event = getWaveEvent(waveNumber, "campaign");
  state.sandbox.breaches = 0;
  state.sandbox.status = `Wave ${waveNumber} • ${wave.name}${event ? ` • ${event.name}` : ""}`;
  beginWave(waveNumber, wave, event);
}

function finishSandboxTest() {
  state.sandbox.status = "Test complete. Change the wave or send another group.";
  updateUI();
}

function clearSandboxEnemies() {
  if (!sandboxCanEdit()) return;
  state.spawnQueue = [];
  state.spawnTimer = 0;
  state.waveActive = false;
  state.wave = 0;
  state.activeEvent = null;
  state.enemies = [];
  state.projectiles = [];
  for (const tower of state.towers) {
    tower.freezeTimer = 0;
    tower.cooldown = 0;
    if (tower.necronomicon) {
      tower.bookCooldown = 0;
      tower.bookCast = 0;
    }
    if (tower.type === "vampire") {
      tower.bloodDrainTarget = null;
      tower.bloodDrainTargets = [];
      tower.bloodDrainTimer = 0;
    }
  }
  dismissVampireMinions();
  state.particles = [];
  for (const unit of state.knights) {
    unit.target = null;
    if (unit.engagedEnemies) unit.engagedEnemies = [];
  }
  state.sandbox.breaches = 0;
  state.sandbox.status = "Road cleared. Your defenses are ready for another test.";
  updateUI();
}

sandboxSpawnForm.addEventListener("submit", sendSandboxEnemies);
sandboxWaveButton.addEventListener("click", runSandboxWave);
sandboxClearButton.addEventListener("click", clearSandboxEnemies);
document.getElementById("sandboxRelicButton").addEventListener("click", () => {
  const type = sandboxRelic.value;
  if (!sandboxCanEdit() || !Object.hasOwn(merchantRelics, type)) return;
  state.inventory.push(type);
  showAnnouncement(`${merchantRelics[type].name} added to the satchel`);
  updateUI();
});
document.getElementById("sandboxResetButton").addEventListener("click", () => {
  if (sandboxCanEdit()) beginGameMode("sandbox");
});
