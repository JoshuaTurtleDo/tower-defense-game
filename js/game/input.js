"use strict";

// Mouse, camera, keyboard, and interface event bindings.

document.querySelectorAll(".tower-card").forEach(card => {
  card.addEventListener("click", () => {
    state.selectedTower = null;
    state.selectedTreeId = null;
    state.selectedRelic = null;
    state.selectedBuild = state.selectedBuild === card.dataset.tower ? null : card.dataset.tower;
    showBuildPanel();
    updateUI();
  });
});

canvas.addEventListener("pointerdown", event => {
  // Desktop keeps right-drag orbiting; touch uses a natural one-finger drag.
  // A short touch is still allowed through as a tower-placement tap.
  if (event.button !== 2 && event.pointerType !== "touch") return;
  if (cameraDrag.active) return;
  cameraDrag.active = true;
  cameraDrag.dragged = false;
  cameraDrag.suppressClick = false;
  cameraDrag.pointerId = event.pointerId;
  cameraDrag.startX = cameraDrag.lastX = event.clientX;
  cameraDrag.startY = cameraDrag.lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
  canvas.style.cursor = "grabbing";
});

canvas.addEventListener("pointermove", event => {
  if (cameraDrag.active && event.pointerId === cameraDrag.pointerId) {
    const deltaX = event.clientX - cameraDrag.lastX;
    const deltaY = event.clientY - cameraDrag.lastY;
    if (!cameraDrag.dragged && Math.hypot(event.clientX - cameraDrag.startX, event.clientY - cameraDrag.startY) > 5) {
      cameraDrag.dragged = true;
      hoverCell = null;
    }
    if (cameraDrag.dragged) graphics3D.orbitBy(deltaX * gameSettings.cameraSensitivity, deltaY * gameSettings.cameraSensitivity);
    cameraDrag.lastX = event.clientX;
    cameraDrag.lastY = event.clientY;
    return;
  }
  hoverCell = graphics3D.pickGrid(event.clientX, event.clientY);
  if (!hoverCell) return;
  const hoveredTree = graphics3D.pickTree(event.clientX, event.clientY);
  canvas.style.cursor = hoveredTree ? (state.selectedBuild ? "not-allowed" : "pointer") : state.selectedBuild ? (canPlace(hoverCell.col, hoverCell.row) ? "crosshair" : "not-allowed") : "default";
});

function finishCameraDrag(event, cancelled = false) {
  if (!cameraDrag.active || event.pointerId !== cameraDrag.pointerId) return;
  cameraDrag.suppressClick = !cancelled && cameraDrag.dragged;
  cameraDrag.active = false;
  cameraDrag.pointerId = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  hoverCell = graphics3D.pickGrid(event.clientX, event.clientY);
  const hoveredTree = graphics3D.pickTree(event.clientX, event.clientY);
  canvas.style.cursor = hoveredTree ? (state.selectedBuild ? "not-allowed" : "pointer") : state.selectedBuild && hoverCell ? (canPlace(hoverCell.col, hoverCell.row) ? "crosshair" : "not-allowed") : "default";
}

canvas.addEventListener("pointerup", event => finishCameraDrag(event));
canvas.addEventListener("pointercancel", event => finishCameraDrag(event, true));
canvas.addEventListener("pointerleave", () => { if (!cameraDrag.active) hoverCell = null; });
canvas.addEventListener("contextmenu", event => event.preventDefault());
canvas.addEventListener("wheel", event => {
  event.preventDefault();
  const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE
    ? event.deltaY * 16
    : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
      ? event.deltaY * canvas.clientHeight
      : event.deltaY;
  graphics3D.zoomBy(delta);
}, { passive: false });

canvas.addEventListener("click", event => {
  if (cameraDrag.suppressClick) {
    cameraDrag.suppressClick = false;
    return;
  }
  const picked = graphics3D.pickGrid(event.clientX, event.clientY);
  const treeId = graphics3D.pickTree(event.clientX, event.clientY);
  if (treeId) {
    const tree = state.trees.find(item => item.id === treeId);
    if (tree) {
      showTreePanel(tree);
      updateUI();
      return;
    }
  }
  if (!picked) return;
  const { col, row } = picked;
  if (state.selectedBuild) placeTower(col, row);
  else {
    const tower = state.towers.find(t => t.col === col && t.row === row);
    if (tower) showInspectPanel(tower);
    else { state.selectedTower = null; state.selectedTreeId = null; showBuildPanel(); }
  }
});
document.getElementById("startWaveButton").addEventListener("click", startWave);
document.getElementById("upgradeButton").addEventListener("click", upgradeTower);
document.getElementById("frostUpgradeButton").addEventListener("click", chooseFrostPath);
document.getElementById("graveUpgradeButton").addEventListener("click", chooseGravestonePath);
document.getElementById("evolvedBoomersUpgradeButton").addEventListener("click", upgradeEvolvedBoomers);
document.getElementById("slingUpgradeButton").addEventListener("click", chooseSlingshooterPath);
document.getElementById("elfUpgradeButton").addEventListener("click", () => chooseArcherPath("elves"));
document.getElementById("huntressUpgradeButton").addEventListener("click", upgradeElfHuntress);
document.getElementById("stoneThrowUpgradeButton").addEventListener("click", chooseStoneThrowPath);
document.getElementById("zeusBowUpgradeButton").addEventListener("click", chooseZeusBowPath);
document.getElementById("goldenCannonUpgradeButton").addEventListener("click", () => chooseCannonPath("golden"));
document.getElementById("nightspawnUpgradeButton").addEventListener("click", chooseNightspawnPath);
document.getElementById("twinLaserUpgradeButton").addEventListener("click", chooseTwinLaserPath);
document.getElementById("massiveBeamUpgradeButton").addEventListener("click", chooseMassiveBeamPath);
document.getElementById("swordthrowerUpgradeButton").addEventListener("click", chooseSwordthrowerPath);
document.getElementById("skeletonKnightUpgradeButton").addEventListener("click", chooseSkeletonKnightPath);
document.getElementById("necronomiconUpgradeButton").addEventListener("click", upgradeNecronomicon);
document.getElementById("hireWorkerButton").addEventListener("click", hireWorker);
document.getElementById("treasureCoveUpgradeButton").addEventListener("click", upgradeTreasureCove);
document.getElementById("sellButton").addEventListener("click", sellTower);
document.getElementById("closeMerchantStoreButton").addEventListener("click", closeMerchantStore);
document.getElementById("digUpTreeButton").addEventListener("click", digUpTree);
document.getElementById("backButton").addEventListener("click", () => { state.selectedTower = null; showBuildPanel(); });
document.getElementById("treeBackButton").addEventListener("click", () => { state.selectedTreeId = null; showBuildPanel(); updateUI(); });
document.getElementById("restartButton").addEventListener("click", () => resetGame(activeGameMode));
document.getElementById("zoomOutButton").addEventListener("click", () => graphics3D.zoomBy(180));
document.getElementById("zoomInButton").addEventListener("click", () => graphics3D.zoomBy(-180));
document.getElementById("cameraResetButton").addEventListener("click", () => graphics3D.resetCamera());
document.getElementById("monsterIndexButton").addEventListener("click", openMonsterIndex);
document.getElementById("closeMonsterIndexButton").addEventListener("click", closeMonsterIndex);
document.getElementById("menuButton").addEventListener("click", openMainMenu);
document.getElementById("passiveTreeMenuButton").addEventListener("click", () => openPassiveTree("menu"));
document.getElementById("passiveTreeResultButton").addEventListener("click", () => openPassiveTree("result"));
document.getElementById("closePassiveTreeButton").addEventListener("click", closePassiveTree);
const passiveTreeStage = document.getElementById("passiveTreeStage");
passiveTreeStage.addEventListener("wheel", event => {
  // Keep tree scrolling contained here; the battlefield's wheel handler only
  // belongs to the canvas and must never zoom while the tree is open.
  event.stopPropagation();
  const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
  const before = passiveTreeStage.scrollTop;
  passiveTreeStage.scrollTop = Math.max(0, Math.min(passiveTreeStage.scrollHeight - passiveTreeStage.clientHeight, before + delta));
  if (passiveTreeStage.scrollTop !== before) event.preventDefault();
}, { passive: false });
document.getElementById("continueGameButton").addEventListener("click", resumeGame);
document.getElementById("playMenuButton").addEventListener("click", () => showMenuView("play"));
document.getElementById("settingsMenuButton").addEventListener("click", () => showMenuView("settings"));
document.querySelectorAll("[data-menu-view='home']").forEach(button => button.addEventListener("click", () => showMenuView("home")));
document.getElementById("campaignModeButton").addEventListener("click", () => beginGameMode("campaign"));
document.getElementById("endlessModeButton").addEventListener("click", () => beginGameMode("endless"));
document.getElementById("sandboxModeButton").addEventListener("click", () => beginGameMode("sandbox"));
document.getElementById("shadowsSettingButton").addEventListener("click", () => { gameSettings.shadows = !gameSettings.shadows; applyGameSettings(); });
document.getElementById("healthBarsSettingButton").addEventListener("click", () => { gameSettings.healthBars = !gameSettings.healthBars; applyGameSettings(); });
document.getElementById("cameraSpeedSettingButton").addEventListener("click", () => { gameSettings.cameraSensitivity = gameSettings.cameraSensitivity > 1 ? 1 : 1.55; applyGameSettings(); });
document.getElementById("pauseButton").addEventListener("click", () => {
  state.paused = !state.paused;
  document.getElementById("pauseButton").textContent = state.paused ? "▶" : "Ⅱ";
  document.getElementById("pauseOverlay").classList.toggle("hidden", !state.paused);
});
function cycleGameSpeed() {
  state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1;
  document.getElementById("speedButton").textContent = `${state.speed}×`;
}

document.getElementById("speedButton").addEventListener("click", cycleGameSpeed);

function isSpaceHotkey(event) {
  // `code` is the most reliable value, but some browser/WebView versions only
  // populate `key` (and older ones report the legacy "Spacebar" value).
  return event.code === "Space" || event.key === " " || event.key === "Spacebar" || event.key === "Space";
}

window.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (state.passiveTreeOpen) {
      closePassiveTree();
      return;
    }
    if (state.monsterIndexOpen) {
      closeMonsterIndex();
      return;
    }
    state.selectedBuild = null;
    state.selectedTower = null;
    state.selectedTreeId = null;
    state.selectedRelic = null;
    showBuildPanel();
    updateUI();
  }
  if (isSpaceHotkey(event) && !event.repeat) {
    if (event.target.closest?.("#sandboxPanel")) return;
    event.preventDefault();
    if (!state.menuOpen && !state.storeOpen && !state.monsterIndexOpen) cycleGameSpeed();
  }
});
