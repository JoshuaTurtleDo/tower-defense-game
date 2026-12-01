"use strict";

const path = require("node:path");
const { app, BrowserWindow, Menu } = require("electron");

if (require("electron-squirrel-startup")) app.quit();

const isSmokeTest = process.argv.includes("--smoke-test");
let mainWindow = null;
let smokeTestTimer = null;

function finishSmokeTest(code, details) {
  if (smokeTestTimer) clearTimeout(smokeTestTimer);
  if (details) console.log(JSON.stringify(details));
  app.exit(code);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1050,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#1c281e",
    icon: path.join(__dirname, "assets", "stonewatch-keep.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  Menu.setApplicationMenu(null);
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", event => event.preventDefault());
  mainWindow.webContents.on("before-input-event", (event, input) => {
    const toggleFullscreen = input.type === "keyDown" &&
      (input.key === "F11" || (input.alt && input.key === "Enter"));
    if (!toggleFullscreen) return;
    event.preventDefault();
    mainWindow.setFullScreen(!mainWindow.isFullScreen());
  });

  if (isSmokeTest) {
    smokeTestTimer = setTimeout(() => finishSmokeTest(1, { ok: false, error: "Game smoke test timed out." }), 60000);
    mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription) => {
      finishSmokeTest(1, { ok: false, errorCode, errorDescription });
    });
    mainWindow.webContents.on("render-process-gone", (_event, details) => {
      finishSmokeTest(1, { ok: false, error: "Renderer stopped unexpectedly.", details });
    });
    mainWindow.webContents.once("did-finish-load", async () => {
      try {
        const result = await mainWindow.webContents.executeJavaScript(`({
          title: document.title,
          hasCanvas: document.querySelector("#gameCanvas") instanceof HTMLCanvasElement,
          hasThree: typeof window.THREE === "object",
          hasGraphics: typeof window.ThreeGraphics === "function",
          nonGlowingGraphics: (() => {
            graphics3D.render(state, hoverCell, canPlace, towerStats);
            let decorativeLights = 0;
            let activeDecorativeLights = 0;
            let emissiveMaterials = 0;
            let untoneMappedEffects = 0;
            graphics3D.scene.traverse(object => {
              if (object.isPointLight && !object.userData.environmentLight) {
                decorativeLights++;
                if (object.visible && object.intensity > 0) activeDecorativeLights++;
              }
              if (!object.isMesh) return;
              const materials = Array.isArray(object.material) ? object.material : [object.material];
              materials.forEach(material => {
                if (material?.emissive && material.emissiveIntensity > 0 && material.emissive.getHex() !== 0) emissiveMaterials++;
                if (material?.isMeshBasicMaterial && material.toneMapped === false) untoneMappedEffects++;
              });
            });
            return graphics3D.decorativeGlowEnabled === false && decorativeLights > 0 && activeDecorativeLights === 0 && emissiveMaterials === 0 && untoneMappedEffects === 0;
          })(),
          hasWheelZoom: typeof window.ThreeGraphics?.prototype?.zoomBy === "function",
          hasCameraReset: Boolean(document.querySelector("#cameraResetButton")),
          speedHotkey: (() => {
            resetGame();
            const speedButton = document.getElementById("speedButton");
            const pressSpace = (key, code = "") => window.dispatchEvent(new KeyboardEvent("keydown", { code, key, bubbles: true }));
            pressSpace(" ");
            const reachesTwo = state.speed === 2 && speedButton.textContent === "2×" && !state.waveActive;
            pressSpace("Spacebar");
            const reachesThree = state.speed === 3 && speedButton.textContent === "3×";
            pressSpace("Unidentified", "Space");
            const returnsToOne = state.speed === 1 && speedButton.textContent === "1×";
            speedButton.click();
            const buttonSharesCycle = state.speed === 2 && speedButton.textContent === "2×";
            resetGame();
            state.gameStarted = false;
            openMainMenu();
            return reachesTwo && reachesThree && returnsToOne && buttonSharesCycle;
          })(),
          towerCards: document.querySelectorAll(".tower-card").length,
          menuModes: (() => {
            try {
              const initialMenuVisible = state.menuOpen && !document.getElementById("mainMenu").classList.contains("hidden") && Boolean(document.getElementById("playMenuButton")) && Boolean(document.getElementById("settingsMenuButton"));
              showMenuView("play");
              const modeChoicesVisible = !document.getElementById("playModeMenu").classList.contains("hidden") && Boolean(document.getElementById("campaignModeButton")) && Boolean(document.getElementById("endlessModeButton"));

              beginGameMode("endless");
              const endlessStarted = state.gameMode === "endless" && state.gameStarted && !state.menuOpen && document.getElementById("mainMenu").classList.contains("hidden");
              const wave41 = getWaveDefinition(41, "endless");
              const growingArmy = wave41.units.length > waves[0].units.length;
              const loopedBosses = [[50, "dragon"], [60, "horseman"], [70, "cyclops"], [80, "yeti"]].every(([waveNumber, bossType]) => {
                const units = getWaveDefinition(waveNumber, "endless").units;
                return units.some(unit => unit.type === bossType) && !units.some(unit => unit.type === "merchant");
              });
              const loopedThemes = [42, 48, 54, 60, 66, 72].every(waveNumber => {
                const event = getWaveEvent(waveNumber, "endless");
                return event?.bossType === getWaveEvent(waveNumber - 36, "endless").bossType && event.units.filter(unit => unit.type === "merchant").length === 1;
              });
              state.wave = 40;
              startWave();
              const continuesAfterForty = state.waveActive && state.wave === 41 && state.spawnQueue.length === wave41.units.length;

              resetGame("campaign");
              state.wave = 40;
              startWave();
              const campaignStopsAtForty = !state.waveActive && state.wave === 40;

              resetGame("campaign");
              spawnEnemy("goblin");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const settingsControlsExist = Boolean(document.getElementById("shadowsSettingButton")) && Boolean(document.getElementById("healthBarsSettingButton")) && Boolean(document.getElementById("cameraSpeedSettingButton"));
              gameSettings.healthBars = false;
              applyGameSettings();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const healthBarsToggle = graphics3D.enemyBars.get(state.enemies[0])?.visible === false;
              gameSettings.healthBars = true;
              gameSettings.shadows = true;
              gameSettings.cameraSensitivity = 1;
              applyGameSettings();
              resetGame("campaign");

              return initialMenuVisible && modeChoicesVisible && endlessStarted && growingArmy && loopedBosses && loopedThemes && continuesAfterForty && campaignStopsAtForty && settingsControlsExist && healthBarsToggle;
            } catch (error) {
              return "Menu and modes error: " + (error.stack || error.message);
            }
          })(),
          cannonDefense: (() => {
            try {
              resetGame();
              state.selectedBuild = "cannon";
              placeTower(1, 1);
              const cannon = state.towers[0];
              const placed = cannon?.type === "cannon" && state.gold === 50 && placementCost("cannon") === 220;
              const stats = towerStats(cannon);
              for (const offset of [0, CELL * .9, CELL * 1.1]) {
                spawnEnemy("ogre");
                const enemy = state.enemies[state.enemies.length - 1];
                Object.assign(enemy, { x: 400 + offset, y: 400, hp: 1000, maxHp: 1000, physicalResistance: 0 });
              }
              fireProjectile(cannon, state.enemies[0], stats);
              const ball = state.projectiles[0];
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const visuals = graphics3D.towerMeshes.get(cannon)?.userData.cannonBarrel && graphics3D.projectileMeshes.has(ball);
              hitEnemy(ball, state.enemies[0]);
              const splashWorks = state.enemies[0].hp === 940 && state.enemies[1].hp === 940 && state.enemies[2].hp === 1000;
              showInspectPanel(cannon);
              const ui = document.querySelector('[data-tower="cannon"] .tower-emblem svg') && document.getElementById("specialStat").textContent.includes("1-tile");
              const baseRadius = stats.splash === CELL;
              state.gold = 9999;
              upgradeTower();
              const levelTwoRadius = Math.abs(towerStats(cannon).splash - CELL * 1.1) < .001;
              upgradeTower();
              const levelThreeRadius = Math.abs(towerStats(cannon).splash - CELL * 1.2) < .001;
              upgradeTower();
              const levelFourRadius = Math.abs(towerStats(cannon).splash - CELL * 1.3) < .001;
              const pathChoiceShown = cannon.level === 4 && document.getElementById("upgradeLabel").textContent === "Royal Mortar" && !document.getElementById("goldenCannonUpgradeButton").classList.contains("hidden");
              upgradeTower();
              const mortarStats = towerStats(cannon);
              const mortarUpgraded = cannon.specialization === "mortar" && mortarStats.damage === 800 && mortarStats.cooldown === 5 && mortarStats.splash === CELL * 2.5;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const mortarModel = graphics3D.towerMeshes.get(cannon)?.userData.mortar === true;
              state.projectiles = [];
              state.enemies = [];
              for (const offset of [0, CELL * 2.49, CELL * 2.51]) {
                spawnEnemy("ogre");
                Object.assign(state.enemies.at(-1), { x: 400 + offset, y: 400, hp: 2000, maxHp: 2000, physicalResistance: 0, speed: 0 });
              }
              fireProjectile(cannon, state.enemies[0], mortarStats);
              const shell = state.projectiles[0];
              state.enemies[0].dead = true;
              state.towers = [];
              state.menuOpen = false;
              state.paused = false;
              update(1.1);
              const inFlight = !shell.dead && shell.height > 3 && state.enemies[0].hp === 2000;
              update(1.1);
              const landed = shell.dead && state.enemies.length === 2 && state.enemies[0].hp === 1200 && state.enemies[1].hp === 2000;
              state.towers = [cannon];
              cannon.level = 4;
              cannon.specialization = null;
              state.selectedTower = cannon;
              const goldenPathCost = cannonPathCost(cannon, "golden");
              state.gold = goldenPathCost - 1;
              chooseCannonPath("golden");
              const guardsCost = cannon.level === 4;
              state.gold = goldenPathCost;
              showInspectPanel(cannon);
              document.getElementById("goldenCannonUpgradeButton").click();
              const goldenStats = towerStats(cannon);
              const goldenUpgraded = cannon.specialization === "golden" && state.gold === 0 && goldenStats.damage === 435 && goldenStats.cooldown === 1.6;
              chooseCannonPath("mortar");
              const permanent = cannon.specialization === "golden";
              fireProjectile(cannon, state.enemies[0], goldenStats);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const goldenModel = graphics3D.towerMeshes.get(cannon)?.userData.goldenCannon === true && state.projectiles.at(-1).variant === "goldenCannonball";
              const wizardRange = stats.range === 128 && stats.range === towerTypes.mage.range;
              const checks = { placed, visuals, ui, splashWorks, cannonball: ball.variant === "cannonball", baseDamage: stats.damage === 60, baseRadius, levelTwoRadius, levelThreeRadius, levelFourRadius, pathChoiceShown, wizardRange, mortarUpgraded, mortarModel, inFlight, landed, guardsCost, goldenUpgraded, permanent, goldenModel };
              return Object.values(checks).every(Boolean) || "Cannon mismatch: " + JSON.stringify({ checks, mortarHealth: state.enemies.map(enemy => enemy.hp), shellDead: shell.dead, shellHeight: shell.height });
            } catch (error) {
              return "Cannon error: " + (error.stack || error.message);
            }
          })(),
          sandboxMode: (() => {
            const profileBefore = JSON.stringify(passiveProfile);
            const discoveriesBefore = [...discoveredMonsters].join();
            try {
              openMainMenu();
              document.getElementById("playMenuButton").click();
              document.getElementById("sandboxModeButton").click();
              const started = state.gameMode === "sandbox" && !state.menuOpen && state.gold === Infinity &&
                !sandboxPanel.classList.contains("hidden") && document.getElementById("campaignWaveCard").classList.contains("hidden");
              const fullRoster = sandboxEnemy.options.length === Object.keys(enemyTypes).length &&
                sandboxRelic.options.length === Object.keys(merchantRelics).length;
              state.selectedBuild = "knight";
              placeTower(1, 1);
              upgradeTower();
              upgradeTower();
              upgradeTower();
              document.getElementById("skeletonKnightUpgradeButton").click();
              const tower = state.towers[0];
              const freeUpgrade = tower?.specialization === "skeleton" && state.gold === Infinity;

              sandboxWave.value = "10";
              sandboxEnemy.value = "dragon";
              sandboxCount.value = "2";
              sandboxSpacing.value = "0.8";
              sandboxSpawnForm.requestSubmit();
              update(.01);
              const first = state.enemies[0];
              const customSpawn = first?.type === "dragon" && state.wave === 10 && state.waveActive &&
                first.hp === enemyTypes.dragon.hp * (1 + 9 * .11) && state.spawnQueue.length === 1 &&
                state.spawnTimer === .8 && sandboxWave.disabled;
              sandboxEnemy.value = "skeleton";
              sandboxCount.value = "1";
              sandboxSpawnForm.requestSubmit();
              const mixedQueue = state.spawnQueue.map(unit => unit.type).join() === "dragon,skeleton";
              const end = pathPoints.at(-1);
              Object.assign(first, { x: end.x, y: end.y, pathIndex: pathPoints.length - 1 });
              update(.01);
              const bossBreach = state.sandbox.breaches === 1 && !state.ended && state.lives === 20 &&
                sandboxBreaches.textContent === "1" && state.spawnQueue.length === 2;

              sandboxClearButton.click();
              const cleared = !state.enemies.length && !state.spawnQueue.length && !state.waveActive &&
                state.sandbox.breaches === 0 && state.towers[0] === tower && !sandboxWave.disabled;
              sandboxWave.value = "40";
              sandboxWaveButton.click();
              const finalWave = state.wave === 40 && state.spawnQueue.some(unit => unit.type === "yeti");
              state.spawnQueue = [];
              update(.01);
              const noVictory = !state.ended && !state.waveActive && document.getElementById("modal").classList.contains("hidden") &&
                sandboxStatus.textContent.includes("Test complete");
              sandboxWave.value = "6";
              sandboxWaveButton.click();
              const eventBoss = getWaveEvent(6, "campaign").bossType;
              const themedReplay = state.activeEvent?.bossType === eventBoss &&
                state.spawnQueue.some(unit => unit.type === eventBoss) && state.spawnQueue.some(unit => unit.type === "merchant");
              queueMerchantStore();
              const noStore = !state.merchantStorePending && !state.storeOpen;
              sandboxRelic.value = "draculaCloak";
              document.getElementById("sandboxRelicButton").click();
              const anyRelic = state.inventory.includes("draculaCloak");
              spawnEnemy("thiefleader");
              update(5.01);
              const infiniteGold = state.gold === Infinity;
              const isolated = JSON.stringify(passiveProfile) === profileBefore && [...discoveredMonsters].join() === discoveriesBefore;
              document.getElementById("sandboxResetButton").click();
              const boardReset = state.gameMode === "sandbox" && state.towers.length === 0 && state.inventory.length === 0 && sandboxWave.value === "1";
              resetGame("campaign");
              const campaignRestored = state.gold === 250 && state.sandbox === null && sandboxPanel.classList.contains("hidden") &&
                !document.getElementById("campaignWaveCard").classList.contains("hidden");
              const checks = { started, fullRoster, freeUpgrade, customSpawn, mixedQueue, bossBreach, cleared, finalWave, noVictory, themedReplay, noStore, anyRelic, infiniteGold, isolated, boardReset, campaignRestored };
              return Object.values(checks).every(Boolean) || "Sandbox mismatch: " + JSON.stringify(checks);
            } catch (error) {
              return "Sandbox error: " + (error.stack || error.message);
            } finally {
              resetGame("campaign");
            }
          })(),
          knightDefense: (() => {
            try {
              resetGame();
              state.gold = 500;
              state.selectedBuild = "knight";
              const listed = Boolean(document.querySelector('[data-tower="knight"]')) && document.querySelector('[data-tower="knight"] .tower-cost').textContent === "150";
              placeTower(1, 1);
              const knight = state.towers[0];
              const placementWorks = knight?.type === "knight" && knight.spent === 150 && state.gold === 350 && placementCost("knight") === 165;
              spawnEnemy("goblin");
              spawnEnemy("ogre");
              const [goblin, ogre] = state.enemies;
              goblin.x = knight.x + 55;
              goblin.y = knight.y;
              goblin.speed = 0;
              ogre.x = knight.x + 32;
              ogre.y = knight.y;
              ogre.speed = 0;
              const goblinHp = goblin.hp;
              const ogreHp = ogre.hp;
              knight.cooldown = 0;
              update(.01);
              const nearestTargeted = goblin.hp === goblinHp && ogre.hp < ogreHp && knight.attackSwing > .4;
              ogre.dead = true;
              goblin.x = knight.x + 55;
              knight.cooldown = 0;
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const oneHitKill = goblin.dead && goblin.lastDamageType === "physical" && towerTypes.knight.damage === enemyTypes.goblin.hp + 20;
              const model = graphics3D.towerMeshes.get(knight);
              const animatedModel = Boolean(model?.userData.playerKnight && model.userData.knightSword && model.userData.knightHelmet && model.userData.knightShield && model.userData.playerKnight.userData.rightArm && model.scale.x === graphics3D.towerModelScale);
              const uprightSword = model?.userData.knightSword?.position?.y === -.25 && model.userData.knightSword.rotation.z === 0 && model.userData.knightBlade?.geometry?.type === "ExtrudeGeometry";
              const physicalInfo = document.getElementById("damageTypeStat").textContent === "Physical" && document.getElementById("specialStat").textContent.includes("nearest enemy");
              const checks = { listed, placementWorks, nearestTargeted, oneHitKill, animatedModel, uprightSword, physicalInfo, range: towerTypes.knight.range === CELL * 1.25, damage: towerStats(knight).damage === 68 };
              return Object.values(checks).every(Boolean) || "Knight defense mismatch: " + JSON.stringify(checks);
            } catch (error) {
              return "Knight defense error: " + (error.stack || error.message);
            }
          })(),
          knightPaths: (() => {
            try {
              resetGame();
              state.gold = 100000;
              state.selectedBuild = "knight";
              placeTower(1, 1);
              const runeblade = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              showInspectPanel(runeblade);
              const choiceUi = runeblade.level === SPECIALIZATION_CHOICE_LEVEL && document.getElementById("upgradeLabel").textContent === "Runeblade Knight" && !document.getElementById("swordthrowerUpgradeButton").classList.contains("hidden");
              upgradeTower();
              const runeStats = towerStats(runeblade);
              spawnEnemy("ogre");
              const runeTarget = state.enemies[0];
              runeTarget.x = runeblade.x + 48;
              runeTarget.y = runeblade.y;
              runeTarget.speed = 0;
              const runeHp = runeTarget.hp;
              runeblade.cooldown = 0;
              update(.01);
              const expectedRuneHit = runeStats.damage * (1 - runeTarget.physicalResistance) + runeStats.magicDamage * (1 - runeTarget.magicResistance);
              const combinedDamage = Math.abs(runeHp - runeTarget.hp - expectedRuneHit) < .01 && runeTarget.lastDamageType === "magic";
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const runeModel = graphics3D.towerMeshes.get(runeblade);
              const crystalSword = runeblade.specialization === "runeblade" && Math.abs(runeStats.magicDamage - runeStats.damage * .5) < .001 && runeModel?.userData.knightBlade?.material?.transparent === true && runeModel.userData.visualSpecialization === "runeblade";

              resetGame();
              state.gold = 100000;
              state.selectedBuild = "knight";
              placeTower(1, 1);
              const swordthrower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              showInspectPanel(swordthrower);
              const rangedChoiceUi = !document.getElementById("swordthrowerUpgradeButton").classList.contains("hidden");
              document.getElementById("swordthrowerUpgradeButton").click();
              const rangeStats = towerStats(swordthrower);
              spawnEnemy("ogre");
              const thrownTarget = state.enemies[0];
              thrownTarget.x = swordthrower.x + CELL * 2.4;
              thrownTarget.y = swordthrower.y;
              thrownTarget.speed = 0;
              const beforeThrow = thrownTarget.hp;
              swordthrower.cooldown = 0;
              update(.01);
              const spear = state.projectiles.find(projectile => projectile.variant === "knightSpear");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const thrownModel = graphics3D.towerMeshes.get(swordthrower);
              const longerSword = thrownModel?.userData.knightBlade?.geometry?.type === "ExtrudeGeometry" && thrownModel?.userData.knightBlade?.position.y === 0 && thrownModel?.userData.visualSpecialization === "swordthrower";
              const rangedAttack = swordthrower.specialization === "swordthrower" && rangeStats.range === CELL * 3 && rangeStats.projectileSpeed === 560 && Boolean(spear) && thrownTarget.hp === beforeThrow;
              const projectileHits = hitEnemy(spear, thrownTarget) === false && thrownTarget.hp < beforeThrow;

              resetGame();
              state.gold = 100000;
              state.selectedBuild = "knight";
              placeTower(1, 1);
              const skeleton = state.towers[0];
              chooseSkeletonKnightPath();
              const needsLevelFour = skeleton.level === 1 && skeleton.specialization === null;
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const skeletonButton = document.getElementById("skeletonKnightUpgradeButton");
              const pathPrice = upgradeCost(skeleton);
              const availableGold = state.gold;
              state.gold = pathPrice - 1;
              showInspectPanel(skeleton);
              chooseSkeletonKnightPath();
              const needsGold = skeleton.level === 4 && skeletonButton.disabled && state.gold === pathPrice - 1;
              state.gold = availableGold;
              showInspectPanel(skeleton);
              const thirdChoice = !skeletonButton.classList.contains("hidden") && !skeletonButton.disabled &&
                !document.getElementById("swordthrowerUpgradeButton").classList.contains("hidden") &&
                document.getElementById("upgradeLabel").textContent === "Runeblade Knight";
              const priorSpent = skeleton.spent;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const oldKnightModel = graphics3D.towerMeshes.get(skeleton);
              skeletonButton.click();
              const skeletonStats = towerStats(skeleton);
              const upgradePaid = skeleton.level === 5 && skeleton.specialization === "skeleton" && skeleton.spent === priorSpent + pathPrice && state.gold === availableGold - pathPrice;
              const sameDps = Math.abs(skeletonStats.damage / skeletonStats.cooldown - (runeStats.damage + runeStats.magicDamage) / runeStats.cooldown) < .001 && skeletonStats.cooldown > runeStats.cooldown;
              const splitDamage = Math.abs(skeletonStats.physicalDamage - skeletonStats.magicDamage) < .001 && Math.abs(skeletonStats.damage - skeletonStats.magicDamage * 2) < .001;
              spawnEnemy("ogre");
              spawnEnemy("goblin");
              const [skeletonTarget, fartherTarget] = state.enemies;
              Object.assign(skeletonTarget, { x: skeleton.x + 45, y: skeleton.y, speed: 0, hp: 10000, maxHp: 10000 });
              Object.assign(fartherTarget, { x: skeleton.x + 70, y: skeleton.y, speed: 0, hp: 10000, maxHp: 10000 });
              skeleton.cooldown = 0;
              update(.01);
              const expectedSkeletonHit = skeletonStats.physicalDamage * (1 - skeletonTarget.physicalResistance) + skeletonStats.magicDamage * (1 - skeletonTarget.magicResistance);
              const resistedHit = Math.abs(10000 - skeletonTarget.hp - expectedSkeletonHit) < .01 && skeletonTarget.lastDamageType === "magic" && fartherTarget.hp === 10000 && state.projectiles.length === 0;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const skeletonModel = graphics3D.towerMeshes.get(skeleton);
              const skeletonFigure = skeletonModel?.userData.playerKnight;
              const armorTypes = [];
              skeletonFigure?.traverse(object => { if (object.userData.armorPiece) armorTypes.push(object.userData.armorPiece); });
              const exposedSkeleton = skeletonModel !== oldKnightModel && skeletonFigure?.userData.skeletonKnight === true && !skeletonModel.userData.knightShield && armorTypes.length === 5 && armorTypes.filter(type => type === "forearm").length === 2 && armorTypes.filter(type => type === "boot").length === 2 && armorTypes.includes("helmet");
              const swordSize = skeletonModel.userData.knightBlade.geometry.boundingBox || (skeletonModel.userData.knightBlade.geometry.computeBoundingBox(), skeletonModel.userData.knightBlade.geometry.boundingBox);
              const greatsword = swordSize.max.y - swordSize.min.y > .9 && skeletonFigure.userData.hands.length === 2 && skeletonFigure.userData.hands.every(hand => hand.parent === skeletonModel.userData.knightSword);
              const skeletonInfo = document.getElementById("selectedName").textContent === "Skeleton Knight" && document.getElementById("damageTypeStat").textContent === "50% physical / 50% magic" && document.getElementById("specialStat").textContent.includes("Two-handed greatsword") && skeletonButton.classList.contains("hidden");
              skeleton.attackSwing = knightPaths.skeleton.swingDuration * .8;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const raisedTilt = skeletonFigure.userData.twoHandedRig.rotation.x;
              skeleton.attackSwing = knightPaths.skeleton.swingDuration * .4;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const twoHandedSwing = skeletonFigure.userData.twoHandedRig.rotation.x > raisedTilt + 1 && skeletonFigure.userData.arms.every(arm => {
                const grip = skeletonFigure.userData.torso.worldToLocal(arm.hand.getWorldPosition(new THREE.Vector3()));
                const wrist = new THREE.Vector3(0, .5, 0).applyMatrix4(arm.forearm.matrix);
                return grip.distanceTo(wrist) < .001;
              });
              skeleton.items.push("sword", "boots");
              const buffedSkeleton = towerStats(skeleton);
              const relicScaling = Math.abs(buffedSkeleton.damage / skeletonStats.damage - 1.25) < .001 && Math.abs(buffedSkeleton.magicDamage / skeletonStats.magicDamage - 1.25) < .001 && Math.abs(buffedSkeleton.cooldown / skeletonStats.cooldown - .82) < .001;
              const lockedGold = state.gold;
              chooseSkeletonKnightPath();
              chooseSwordthrowerPath();
              upgradeTower();
              const permanentChoice = state.gold === lockedGold && skeleton.specialization === "skeleton" && skeleton.level === 5;
              skeletonTarget.hp = 1;
              skeleton.cooldown = 0;
              const killsBefore = state.totalKills;
              update(.01);
              const singleKill = skeletonTarget.dead && state.totalKills === killsBefore + 1 && skeleton.kills === 1;
              sellTower();
              state.selectedBuild = "mine";
              placeTower(1, 1);
              const hiddenForMine = skeletonButton.classList.contains("hidden") && state.inventory.includes("sword") && state.inventory.includes("boots");
              const checks = { choiceUi, combinedDamage, crystalSword, rangedChoiceUi, rangedAttack, longerSword, projectileHits, needsLevelFour, needsGold, thirdChoice, upgradePaid, sameDps, splitDamage, resistedHit, exposedSkeleton, greatsword, skeletonInfo, twoHandedSwing, relicScaling, permanentChoice, singleKill, hiddenForMine };
              return Object.values(checks).every(Boolean) || "Knight path mismatch: " + JSON.stringify(checks);
            } catch (error) {
              return "Knight path error: " + (error.stack || error.message);
            }
          })(),
          necronomiconUpgrade: (() => {
            try {
              resetGame("campaign");
              const button = document.getElementById("necronomiconUpgradeButton");
              state.gold = 10000;
              state.selectedBuild = "knight";
              placeTower(1, 1);
              const knight = state.towers[0];
              upgradeNecronomicon();
              const locked = !knight.necronomicon && button.classList.contains("hidden");
              for (let level = 1; level < SPECIALIZATION_CHOICE_LEVEL; level++) upgradeTower();
              chooseSkeletonKnightPath();
              const swordStats = towerStats(knight);
              const available = !button.classList.contains("hidden") && !button.disabled;
              state.gold = necronomicon.cost - 1;
              showInspectPanel(knight);
              upgradeNecronomicon();
              const needsGold = button.disabled && !knight.necronomicon;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const oldModel = graphics3D.towerMeshes.get(knight);
              state.gold = necronomicon.cost;
              showInspectPanel(knight);
              const spent = knight.spent;
              button.click();
              upgradeNecronomicon();
              const stats = towerStats(knight);
              const purchased = knight.necronomicon && knight.level === 5 && state.gold === 0 && knight.spent === spent + necronomicon.cost && button.classList.contains("hidden");
              const swordRetained = swordStats.damage === stats.damage && swordStats.range === stats.range && swordStats.cooldown === stats.cooldown;
              const close = spawnEnemy("ogre");
              const far = spawnEnemy("skeleton");
              const placeEnemy = (enemy, distance, dy = 0) => Object.assign(enemy, { x: knight.x + distance, y: knight.y + dy, speed: 0, hp: 10000, maxHp: 10000 });
              placeEnemy(close, 55);
              placeEnemy(far, 150, 12);
              knight.cooldown = 0;
              update(.01);
              const spell = state.projectiles.find(projectile => projectile.variant === "necronomiconHex");
              const splitTargets = close.hp < 10000 && far.hp === 10000 && spell?.target === far && spell.damageType === "magic";
              const equalSwordDamage = spell?.damage === stats.damage && stats.bookDamage === stats.physicalDamage + stats.magicDamage;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const model = graphics3D.towerMeshes.get(knight);
              const figure = model?.userData.playerKnight;
              const twoItemsVisible = model !== oldModel && figure?.userData.spellbook?.parent === figure?.userData.bookRig &&
                figure.userData.hands[0].parent === figure.userData.bookRig && figure.userData.hands[1].parent === model.userData.knightSword;
              const greenProjectile = graphics3D.projectileMeshes.get(spell)?.userData.necronomiconHex === true;
              knight.cooldown = 99;
              knight.bookCooldown = 99;
              update(.4);
              const delayedImpact = far.hp === 10000 && far.necronomiconHexes?.length === 1;
              update(2.99);
              const tickDamage = stats.bookDamage * (1 - far.magicResistance) / 6;
              const fiveTicks = Math.abs(10000 - far.hp - 5 * tickDamage) < .01;
              update(.01);
              const sixTicks = Math.abs(10000 - far.hp - 6 * tickDamage) < .01 && !far.necronomiconHexes?.length && far.lastDamageType === "magic";
              state.enemies = [close];
              state.projectiles = [];
              knight.bookCooldown = knight.cooldown = 0;
              const hpBefore = close.hp;
              update(.01);
              const soloTarget = close.hp < hpBefore && state.projectiles.some(projectile => projectile.variant === "necronomiconHex" && projectile.target === close);
              state.enemies = [far];
              state.projectiles = [];
              knight.bookCooldown = knight.cooldown = 0;
              update(.01);
              const castsOutsideSwordRange = !far.necronomiconHexes?.length && state.projectiles.some(projectile => projectile.target === far);
              knight.items.push("sword");
              const buffed = towerStats(knight);
              const buffedDamageMatches = buffed.bookDamage === buffed.damage && buffed.damage > stats.damage;
              const checks = { locked, available, needsGold, purchased, swordRetained, splitTargets, equalSwordDamage, twoItemsVisible, greenProjectile, delayedImpact, fiveTicks, sixTicks, soloTarget, castsOutsideSwordRange, buffedDamageMatches };
              return Object.values(checks).every(Boolean) || "Necronomicon mismatch: " + JSON.stringify(checks);
            } catch (error) {
              return "Necronomicon error: " + (error.stack || error.message);
            } finally {
              resetGame("campaign");
            }
          })(),
          thiefLeader: (() => {
            try {
              resetGame();
              const order = [...state.eventOrder];
              const bosses = [6, 12, 18, 24, 30, 36].map(wave => getWaveEvent(wave).bossType);
              const lineup = new Set(bosses).size === 6 && bosses.includes("thiefleader") &&
                JSON.stringify(order) === JSON.stringify(state.eventOrder) &&
                getWaveEvent(42, "endless").bossType === bosses[0] && getWaveEvent(42, "campaign") === null && getWaveEvent(7) === null;
              const shuffleWorks = shuffledEventOrder(() => 0).join() !== shuffledEventOrder(() => .999).join();
              spawnEnemy("thiefleader");
              const leader = state.enemies[0];
              leader.speed = 0;
              const hpWorks = Math.abs(leader.hp - (850 + 1100 + 1350 + 1200 + 1800) / 5 * .7) < .001;
              state.gold = 1000;
              update(4.9);
              const waits = state.gold === 1000;
              update(.11);
              const firstTheft = state.gold === 990;
              state.gold = 500;
              update(5);
              const currentBalance = state.gold === 495;
              state.paused = true;
              update(10);
              const pauses = state.gold === 495;
              state.paused = false;
              leader.dead = true;
              update(10);
              const stopsAtDeath = state.gold === 495;
              spawnEnemy("thiefleader", { bossMinion: true });
              state.enemies[state.enemies.length - 1].speed = 0;
              update(6);
              const copiesDoNotSteal = state.gold === 495;
              spawnEnemy("thiefleader");
              const escaped = state.enemies[state.enemies.length - 1];
              escaped.reached = true;
              update(6);
              return lineup && shuffleWorks && hpWorks && waits && firstTheft && currentBalance && pauses && stopsAtDeath && copiesDoNotSteal && state.gold === 495;
            } catch (error) {
              return "Thief Leader error: " + (error.stack || error.message);
            }
          })(),
          supportCastle: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "castle";
              placeTower(6, 5);
              const firstCastle = state.towers[0];
              state.selectedBuild = "archer";
              placeTower(8, 6);
              const archer = state.towers[1];
              const oneAuraStats = towerStats(archer);

              state.selectedBuild = "castle";
              placeTower(7, 6);
              const twoAuraStats = towerStats(archer);
              state.selectedBuild = "mage";
              placeTower(1, 1);
              const distantMage = state.towers[3];
              const distantStats = towerStats(distantMage);

              showInspectPanel(firstCastle);
              const castleUi = document.getElementById("selectedName").textContent === "Tiny Castle" &&
                document.getElementById("damageStat").textContent.includes("+20%") &&
                document.getElementById("specialStat").textContent.includes("1 defense within 2 tiles");

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const castleModel = graphics3D.towerMeshes.get(firstCastle);
              const archerModel = graphics3D.towerMeshes.get(archer);
              const mageModel = graphics3D.towerMeshes.get(distantMage);
              const modelWorks = Boolean(castleModel?.userData.tinyCastle && castleModel.userData.castleAura && archerModel?.userData.castleBuffAura?.visible && !mageModel?.userData.castleBuffAura?.visible);
              const exactBuff = Math.abs(oneAuraStats.damage - 20.16) < .001 && oneAuraStats.range === 174 && Math.abs(oneAuraStats.cooldown - 1.125) < .001;
              const doesNotStack = Math.abs(twoAuraStats.damage - oneAuraStats.damage) < .001 && Math.abs(twoAuraStats.range - oneAuraStats.range) < .001 && Math.abs(twoAuraStats.cooldown - oneAuraStats.cooldown) < .001;
              const distantUnchanged = distantStats.damage === 35 && distantStats.range === 128 && distantStats.cooldown === 1.15;
              const supportRules = towerTypes.castle.cost === 600 && upgradeCost(firstCastle) === null && tinyCastleBuffedTowers(firstCastle).length === 1 && document.querySelector('[data-tower="castle"]');
              return exactBuff && doesNotStack && distantUnchanged && supportRules && castleUi && modelWorks;
            } catch (error) {
              return "Tiny Castle error: " + (error.stack || error.message);
            }
          })(),
          ufoDefense: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "ufo";
              placeTower(1, 1);
              const ufo = state.towers[0];
              const placementWorks = ufo?.type === "ufo" && ufo.spent === 700 && state.gold === 9299 && placementCost("ufo") === 770;
              const stats = towerStats(ufo);
              const rapidMagicStats = stats.damage === 24 && stats.range === 185 && stats.cooldown === .3 && towerTypes.ufo.damageType === "magic" && upgradeCost(ufo) === 980;

              spawnEnemy("goblin");
              const target = state.enemies[0];
              target.x = ufo.x + 100;
              target.y = ufo.y;
              target.speed = 0;
              target.hp = target.maxHp = 100;
              ufo.cooldown = 0;
              update(.01);
              const laser = state.projectiles.find(projectile => projectile.owner === ufo);
              const laserFired = laser?.variant === "ufoLaser" && laser.color === "#52ff78" && laser.damage === 24 && laser.damageType === "magic" && laser.speed === 1100;

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const ufoModel = graphics3D.towerMeshes.get(ufo);
              const laserModel = laser && graphics3D.projectileMeshes.get(laser);
              const visualsWork = Boolean(ufoModel?.userData.ufoBody && ufoModel.userData.ufoLights?.length === 10 && ufoModel.userData.ufoGlow && laserModel?.userData.ufoLaser);

              const hpBefore = target.hp;
              hitEnemy(laser, target);
              const laserDamages = target.hp === hpBefore - 24;
              showInspectPanel(ufo);
              const ufoUi = document.getElementById("selectedName").textContent === "Alien UFO" && document.getElementById("damageStat").textContent === "24" && document.getElementById("speedStat").textContent === "0.30s" && Boolean(document.querySelector('[data-tower="ufo"]'));
              return placementWorks && rapidMagicStats && laserFired && visualsWork && laserDamages && ufoUi;
            } catch (error) {
              return "Alien UFO error: " + (error.stack || error.message);
            }
          })(),
          ufoPaths: (() => {
            try {
              resetGame();
              state.gold = 99999;
              state.selectedBuild = "ufo";
              placeTower(1, 1);
              const twin = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const pathCost = upgradeCost(twin);
              chooseTwinLaserPath();
              spawnEnemy("goblin");
              const twinTarget = state.enemies[0];
              twinTarget.x = twin.x + 100;
              twinTarget.y = twin.y;
              twinTarget.speed = 0;
              twinTarget.hp = twinTarget.maxHp = 1000;
              twin.cooldown = 0;
              update(.01);
              const twinShots = state.projectiles.filter(projectile => projectile.owner === twin);
              const twinWorks = twin.level === 5 && twin.specialization === "twinlaser" && twinShots.some(projectile => projectile.variant === "ufoLaser" && projectile.color === "#52ff78") && twinShots.some(projectile => projectile.variant === "ufoLaserRed" && projectile.color === towerTypes.ufo.twinLaserColor);

              resetGame();
              state.gold = 99999;
              state.selectedBuild = "ufo";
              placeTower(1, 1);
              const massive = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseMassiveBeamPath();
              spawnEnemy("goblin");
              spawnEnemy("goblin");
              const massiveTarget = state.enemies[0];
              const splashTarget = state.enemies[1];
              massiveTarget.x = massive.x + 100;
              massiveTarget.y = massive.y;
              splashTarget.x = massiveTarget.x + 50;
              splashTarget.y = massiveTarget.y;
              massiveTarget.speed = splashTarget.speed = 0;
              massiveTarget.hp = massiveTarget.maxHp = 1000;
              splashTarget.hp = splashTarget.maxHp = 1000;
              massive.cooldown = 0;
              update(.01);
              const massiveProjectile = state.projectiles.find(projectile => projectile.owner === massive);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const massiveModel = massiveProjectile && graphics3D.projectileMeshes.get(massiveProjectile);
              const beforeSplash = splashTarget.hp;
              hitEnemy(massiveProjectile, massiveTarget);
              const massiveWorks = massive.level === 5 && massive.specialization === "massivebeam" && towerStats(massive).splash === towerTypes.ufo.massiveSplash && towerStats(massive).damage > 150 && massiveProjectile?.variant === "ufoMassiveLaser" && massiveModel?.userData.massiveLaser && splashTarget.hp < beforeSplash;
              showInspectPanel(massive);
              const ufoUi = document.getElementById("selectedName").textContent === "Massive-Beam UFO" && document.getElementById("specialStat").textContent.includes("105 area splash");
              return pathCost === 3649 && twinWorks && massiveWorks && ufoUi;
            } catch (error) {
              return "Alien UFO paths error: " + (error.stack || error.message);
            }
          })(),
          bossSummons: (() => {
            try {
              resetGame();
              state.wave = 10;
              spawnEnemy("dragon");
              const dragon = state.enemies[0];
              dragon.speed = 0;
              update(15.01);
              const dragonWaitsForWaveTwenty = state.enemies.filter(enemy => enemy.isBossMinion).length === 0 && dragon.bossSummonTimer === 0;

              resetGame();
              state.wave = 18;
              spawnEnemy("longship");
              const earlyEventBoss = state.enemies[0];
              earlyEventBoss.speed = 0;
              update(15.01);
              const earlyEventsWaitForWaveTwenty = state.enemies.filter(enemy => enemy.isBossMinion).length === 0 && earlyEventBoss.bossSummonTimer === 0;

              resetGame();
              state.wave = 20;
              spawnEnemy("horseman");
              const waveBoss = state.enemies[0];
              waveBoss.speed = 0;
              update(15.01);
              const waveBossMinions = state.enemies.filter(enemy => enemy.isBossMinion);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const waveBossMinionModel = graphics3D.enemyMeshes.get(waveBossMinions[0]);
              const waveBossModel = graphics3D.enemyMeshes.get(waveBoss);
              const waveBossWorks = waveBossMinions.length === 5 && waveBossMinions.every(minion => !minion.isBoss && !minion.isMiniBoss && minion.reward === 0 && Math.abs(minion.maxHp - waveBoss.maxHp * .02) < .001 && minion.damageMultiplier === .05) && waveBossMinionModel?.scale.x < waveBossModel?.scale.x;
              const finish = pathPoints[pathPoints.length - 1];
              const harmlessMinion = waveBossMinions[0];
              harmlessMinion.x = finish.x;
              harmlessMinion.y = finish.y;
              harmlessMinion.pathIndex = pathPoints.length - 1;
              harmlessMinion.speed = 100;
              const livesBeforeMinionEscape = state.lives;
              update(.01);
              const minionEscapeIsHarmless = harmlessMinion.reached && state.lives === livesBeforeMinionEscape && !state.ended;

              resetGame();
              state.wave = 24;
              spawnEnemy("covenwitch");
              const eventBoss = state.enemies[0];
              eventBoss.speed = 0;
              update(15.01);
              const eventMinions = state.enemies.filter(enemy => enemy.isBossMinion);
              const eventBossWorks = eventMinions.length === 5 && eventBoss.isMiniBoss && eventMinions.every(minion => Math.abs(minion.maxHp - eventBoss.maxHp * .02) < .001);
              return BOSS_SUMMON_UNLOCK_WAVE === 20 && enemyTypes.horseman.bossSummonInterval === 15 && enemyTypes.horseman.bossSummonCount === 5 && enemyTypes.horseman.bossSummonHealthScale === .02 && enemyTypes.horseman.bossSummonDamageScale === .05 && dragonWaitsForWaveTwenty && earlyEventsWaitForWaveTwenty && waveBossWorks && minionEscapeIsHarmless && eventBossWorks;
            } catch (error) {
              return "Boss summon error: " + (error.stack || error.message);
            }
          })(),
          bossBarracksRetaliation: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const barracks = state.towers[0];
              const troops = state.knights.filter(unit => unit.owner === barracks);
              spawnEnemy("dragon");
              const boss = state.enemies[0];
              boss.x = barracks.x;
              boss.y = barracks.y;
              troops.forEach(unit => {
                unit.x = boss.x;
                unit.y = boss.y;
                unit.target = boss;
                unit.attackCooldown = 99;
              });
              const startX = boss.x;
              const startY = boss.y;
              update(.05);
              const ignoresBeforeAttack = bossIgnoresBarracks(boss) && !boss.blocked && Math.hypot(boss.x - startX, boss.y - startY) > 0;

              troops.forEach(unit => {
                unit.x = boss.x;
                unit.y = boss.y;
                unit.target = boss;
                unit.attackCooldown = 99;
              });
              troops[0].attackCooldown = 0;
              const hpBeforeRetaliation = boss.hp;
              update(.01);
              const retaliatesAfterHit = boss.hp < hpBeforeRetaliation && boss.barracksProvoked && !bossIgnoresBarracks(boss) && boss.blocked;

              spawnEnemy("davyjones");
              const eventBoss = state.enemies.at(-1);
              const miniBossStartsUnprovoked = bossIgnoresBarracks(eventBoss);
              damageEnemy(eventBoss, 1, barracks, "physical", troops[0]);
              const miniBossCanBeProvoked = eventBoss.barracksProvoked && !bossIgnoresBarracks(eventBoss);
              return ignoresBeforeAttack && retaliatesAfterHit && miniBossStartsUnprovoked && miniBossCanBeProvoked;
            } catch (error) {
              return "Boss Barracks retaliation error: " + (error.stack || error.message);
            }
          })(),
          monsterIndex: (() => {
            const savedDiscoveries = localStorage.getItem(MONSTER_INDEX_STORAGE_KEY);
            try {
              localStorage.removeItem(MONSTER_INDEX_STORAGE_KEY);
              discoveredMonsters.clear();
              renderMonsterIndex();
              resetGame("campaign");
              const startsEmpty = document.getElementById("monsterIndexGrid").classList.contains("hidden") && !document.getElementById("monsterIndexEmpty").classList.contains("hidden");

              spawnEnemy("goblin");
              const discoveryRecorded = discoveredMonsters.has("goblin") && document.getElementById("monsterIndexCount").textContent === "1/" + Object.keys(enemyTypes).length;
              resetGame("campaign");
              const survivesNewBattle = discoveredMonsters.has("goblin");

              openMonsterIndex();
              const goblinCard = document.querySelector('[data-monster="goblin"]');
              const cardText = goblinCard?.textContent || "";
              const displaysStats = cardText.includes("Goblin") && cardText.includes("Base health") && cardText.includes("48") && cardText.includes("Physical resistance") && cardText.includes("Magic resistance");
              state.elapsed = 10;
              update(.5);
              const pausesSimulation = state.monsterIndexOpen && state.elapsed === 10 && !document.getElementById("monsterIndexModal").classList.contains("hidden");
              closeMonsterIndex();
              const closesCleanly = !state.monsterIndexOpen && document.getElementById("monsterIndexModal").classList.contains("hidden");
              const saved = JSON.parse(localStorage.getItem(MONSTER_INDEX_STORAGE_KEY) || "[]");
              const persistsToStorage = saved.includes("goblin");
              return startsEmpty && discoveryRecorded && survivesNewBattle && displaysStats && pausesSimulation && closesCleanly && persistsToStorage;
            } catch (error) {
              return "Monster Index error: " + (error.stack || error.message);
            } finally {
              if (savedDiscoveries === null) localStorage.removeItem(MONSTER_INDEX_STORAGE_KEY);
              else localStorage.setItem(MONSTER_INDEX_STORAGE_KEY, savedDiscoveries);
              discoveredMonsters.clear();
              try {
                const restored = JSON.parse(savedDiscoveries || "[]");
                if (Array.isArray(restored)) restored.filter(type => enemyTypes[type]).forEach(type => discoveredMonsters.add(type));
              } catch (_error) {}
              closeMonsterIndex();
              renderMonsterIndex();
              resetGame("campaign");
            }
          })(),
          treeObstacles: (() => {
            try {
              resetGame();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const tree = state.trees[0];
              const startingCount = state.trees.length;
              const renderedInitially = graphics3D.treeGroups.has(tree.id);
              const firstTreeIsOffSpawn = !pathSet.has(tree.col + "," + tree.row);
              const tileBlocked = !canPlace(tree.col, tree.row);
              showTreePanel(tree);
              state.gold = TREE_REMOVAL_COST - 1;
              updateUI();
              const unaffordableDisabled = document.getElementById("digUpTreeButton").disabled && !document.getElementById("treePanel").classList.contains("hidden");
              state.gold = TREE_REMOVAL_COST;
              digUpTree();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const removalWorks = state.gold === 0 && state.trees.length === startingCount - 1 && !graphics3D.treeGroups.has(tree.id) && canPlace(tree.col, tree.row);
              resetGame();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const resetRestoresForest = state.trees.length === startingCount && graphics3D.treeGroups.has(tree.id) && !canPlace(tree.col, tree.row);
              return startingCount === TREE_LAYOUT.length && renderedInitially && firstTreeIsOffSpawn && tileBlocked && unaffordableDisabled && removalWorks && resetRestoresForest;
            } catch (error) {
              return "Tree obstacle error: " + (error.stack || error.message);
            }
          })(),
          archerVolley: (() => {
            state.gold = 9999;
            state.selectedBuild = "archer";
            placeTower(1, 1);
            const archers = state.towers.find(tower => tower.type === "archer");
            spawnEnemy("ogre");
            const target = state.enemies[state.enemies.length - 1];
            target.x = archers.x + 135;
            target.y = archers.y;
            target.speed = 0;
            archers.cooldown = 0;
            for (let index = 0; index < 34; index++) update(.01);
            graphics3D.render(state, hoverCell, canPlace, towerStats);
            const archerModel = graphics3D.towerMeshes.get(archers);
            const hillRendered = Boolean(archerModel?.userData.archerHill) && archerModel.userData.archers.every(archer => archer.baseY === .28);
            return towerTypes.archer.damage === 16.8 && archers.volleyShotsRemaining === 0 && archers.archerShotTimers[2] > 0 && hillRendered;
          })(),
          archerPaths: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "archer";
              placeTower(1, 1);
              const rifleTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const unbranchedLevelFour = towerStats({ type: "archer", level: 4, specialization: null });
              upgradeTower();
              const rifleStats = towerStats(rifleTower);
              spawnEnemy("ogre");
              const rifleTarget = state.enemies[0];
              rifleTarget.x = rifleTower.x + 100;
              rifleTarget.y = rifleTower.y;
              rifleTarget.speed = 0;
              rifleTower.cooldown = 0;
              update(.01);
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const rifleProjectile = state.projectiles.find(projectile => projectile.variant === "rifle");
              const rifleModel = graphics3D.towerMeshes.get(rifleTower);
              const expectedRifleDamage = towerTypes.archer.damage * Math.pow(1.55, 4) * towerTypes.archer.rifleDamageMultiplier;
              const riflePathWorks = rifleTower.level === 5 && rifleTower.specialization === "riflemen" && Math.abs(rifleStats.damage - expectedRifleDamage) < .001 && rifleStats.cooldown > unbranchedLevelFour.cooldown && Boolean(rifleProjectile) && Boolean(rifleModel?.userData.rifleSquad) && rifleModel.userData.riflemen.length === 3;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "archer";
              placeTower(1, 1);
              const slingTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseSlingshooterPath();
              const slingStats = towerStats(slingTower);
              for (let index = 0; index < 2; index++) {
                spawnEnemy("ogre");
                const enemy = state.enemies[index];
                enemy.x = slingTower.x + 100 + index * 8;
                enemy.y = slingTower.y;
                enemy.speed = 0;
              }
              slingTower.cooldown = 0;
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const slingProjectile = state.projectiles.find(projectile => projectile.variant === "slingRock");
              const projectileRendered = Boolean(slingProjectile && graphics3D.projectileMeshes.get(slingProjectile)?.userData.rock);
              const startingHealth = state.enemies.map(enemy => enemy.hp);
              if (slingProjectile) hitEnemy(slingProjectile, slingProjectile.target);
              const areaDamaged = state.enemies.every((enemy, index) => enemy.hp < startingHealth[index]);
              const slingModel = graphics3D.towerMeshes.get(slingTower);
              const slingPathWorks = slingTower.level === 5 && slingTower.specialization === "slingshooters" && slingStats.damage === 120 && slingStats.splash === 72 && slingStats.cooldown > unbranchedLevelFour.cooldown && Boolean(slingModel?.userData.slingshot) && slingModel.userData.slingWorkers.length === 3 && projectileRendered && areaDamaged;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "archer";
              placeTower(1, 1);
              const elves = state.towers[0];
              const elfButton = document.getElementById("elfUpgradeButton");
              const lockedEarly = elfButton.classList.contains("hidden");
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const price = upgradeCost(elves);
              const elfChoice = !elfButton.classList.contains("hidden") && !elfButton.disabled &&
                document.getElementById("elfUpgradeCost").textContent === price + " gold" &&
                !document.getElementById("slingUpgradeButton").classList.contains("hidden") &&
                document.getElementById("upgradeLabel").textContent === "Riflemen Path";
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const ordinaryBows = graphics3D.towerMeshes.get(elves)?.userData.archers.map(archer => archer.bow.scale.y);
              const goldBefore = state.gold;
              elfButton.click();
              const elfStats = towerStats(elves);
              const ordinaryStats = towerStats({ ...elves, specialization: null });
              const elfUpgrade = elves.level === 5 && elves.specialization === "elves" && state.gold === goldBefore - price &&
                elfButton.classList.contains("hidden") && document.getElementById("selectedName").textContent === "Elf Archers";
              const rangeBonus = elfStats.range > ordinaryStats.range &&
                Math.abs(elfStats.range / ordinaryStats.range - elfArcherPath.rangeMultiplier) < .001 &&
                elfStats.damage === ordinaryStats.damage && elfStats.cooldown === ordinaryStats.cooldown;
              const elfTarget = spawnEnemy("ogre");
              Object.assign(elfTarget, { x: elves.x + ordinaryStats.range + 15, y: elves.y, speed: 0, hp: 10000, maxHp: 10000 });
              elves.cooldown = 0;
              for (let frame = 0; frame < 33; frame++) update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const arrows = state.projectiles.filter(projectile => projectile.variant === "elfArrow" && projectile.target === elfTarget);
              const elfVolley = arrows.length === 3 && arrows.every(arrow => arrow.damageType === "physical" && arrow.splash === 0);
              const trails = arrows.every(arrow => {
                const trail = graphics3D.projectileMeshes.get(arrow)?.userData.elfTrail;
                const tint = trail?.geometry.getAttribute("color");
                return arrow.color === elfArcherPath.trailColor && tint?.itemSize === 4 && tint.getW(0) > tint.getW(4);
              });
              const longbows = graphics3D.towerMeshes.get(elves)?.userData.archers;
              const biggerBows = longbows?.length === 3 && longbows.every((archer, index) => archer.bow.scale.y > ordinaryBows[index]);
              const huntressButton = document.getElementById("huntressUpgradeButton");
              const huntressOffered = !huntressButton.classList.contains("hidden") && !huntressButton.disabled;
              state.gold = elfHuntress.cost - 1;
              showInspectPanel(elves);
              upgradeElfHuntress();
              const huntressNeedsGold = huntressButton.disabled && elves.specialization === "elves";
              state.gold = elfHuntress.cost;
              showInspectPanel(elves);
              huntressButton.click();
              const huntressStats = towerStats(elves);
              const huntressPurchased = elves.specialization === "huntress" && elves.level === 5 && state.gold === 0 &&
                huntressButton.classList.contains("hidden") && document.getElementById("selectedName").textContent === "Elf Huntress" &&
                document.getElementById("damageTypeStat").textContent === "Magic";
              state.projectiles = [];
              state.enemies = [];
              const enemyAt = (offset, across = 0) => Object.assign(spawnEnemy("skeleton"), {
                x: elves.x + offset, y: elves.y + across, speed: 0, hp: 10000, maxHp: 10000
              });
              const aim = enemyAt(40);
              aim.pathIndex = 8;
              const byDistance = [165, 45, 85, 65, 145, 125, 105]
                .map(offset => enemyAt(offset)).sort((a, b) => a.x - b.x);
              elves.cooldown = 0;
              update(.01);
              const piercingArrow = state.projectiles[0];
              if (piercingArrow?.variant !== "huntressArrow") return "Huntress did not launch a piercing arrow";
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const huntressModel = graphics3D.towerMeshes.get(elves);
              let cloakRendered = false;
              huntressModel?.traverse(object => { if (object.userData.huntressCloak) cloakRendered = true; });
              const huntressRendered = huntressModel?.userData.archers.length === 1 && cloakRendered &&
                huntressModel.userData.archers[0].bow.scale.y > longbows[0].bow.scale.y &&
                graphics3D.projectileMeshes.get(piercingArrow)?.userData.huntressLeaves.length > 0;
              aim.y += 45;
              advanceHuntressArrow(piercingArrow, .10);
              const remainsStraight = !piercingArrow.dead && Math.abs(piercingArrow.y - elves.y) < .001 && aim.hp === 10000;
              advanceHuntressArrow(piercingArrow, .01);
              advanceHuntressArrow(piercingArrow, .40);
              const magicHit = huntressStats.damage * (1 - byDistance[0].magicResistance);
              const fiveDistinctHits = piercingArrow.dead && piercingArrow.pierced.size === 5 &&
                byDistance.every((enemy, index) => index < 5
                  ? enemy.lastDamageType === "magic" && Math.abs(10000 - enemy.hp - magicHit) < .01
                  : enemy.hp === 10000);
              const checks = { riflePathWorks, slingPathWorks, lockedEarly, elfChoice, elfUpgrade, rangeBonus, elfVolley, trails, biggerBows, huntressOffered, huntressNeedsGold, huntressPurchased, huntressRendered, remainsStraight, fiveDistinctHits };
              return Object.values(checks).every(Boolean) || "Archer path mismatch: " + JSON.stringify(checks);
            } catch (error) {
              return "Archer path error: " + (error.stack || error.message);
            }
          })(),
          ballistaPaths: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "ballista";
              placeTower(1, 1);
              const ballista = state.towers[0];
              const firstUpgradeDiscounted = towerTypes.ballista.upgradeCostMultiplier === .9 && upgradeCost(ballista) === 202;
              upgradeTower();
              const secondUpgradeCost = upgradeCost(ballista) === 312;
              upgradeTower();
              const thirdUpgradeCost = upgradeCost(ballista) === 484;
              upgradeTower();
              const finalUpgradeDiscounted = upgradeCost(ballista) === 751;
              const pathChoiceShown = document.getElementById("upgradeLabel").textContent === "Flame Bazooka" && !document.getElementById("zeusBowUpgradeButton").classList.contains("hidden");
              upgradeTower();
              spawnEnemy("ogre");
              const target = state.enemies[0];
              target.x = ballista.x + 120;
              target.y = ballista.y;
              target.speed = 0;
              target.physicalResistance = 0;
              target.hp = target.maxHp = 2000;
              const startingHealth = target.hp;
              ballista.cooldown = 0;
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const projectile = state.projectiles.find(item => item.variant === "flamingBolt");
              const projectileModel = projectile ? graphics3D.projectileMeshes.get(projectile) : null;
              if (projectile) hitEnemy(projectile, target);
              state.projectiles = [];
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const impactFire = state.particles.some(particle => particle.color === "#ff5b20") && state.particles.some(particle => particle.color === "#ffd35a");
              const directDamage = towerStats(ballista).damage;
              const directDamageCorrect = Math.abs(startingHealth - target.hp - directDamage) < .001;
              const burnVisual = graphics3D.enemyMeshes.get(target)?.userData.burnAura?.visible === true;
              const beforeBurn = target.hp;
              ballista.cooldown = 999;
              update(1);
              const burnDamageCorrect = Math.abs(beforeBurn - target.hp - directDamage * .25) < .001 && target.burnEffects.length === 1;
              const flameModel = graphics3D.towerMeshes.get(ballista);
              const flameWorks = ballista.level === 5 && ballista.specialization === "flameBazooka" && projectile?.damageType === "physical" && projectileModel?.userData.flamingBolt === true && projectileModel.userData.fireLight.intensity > 0 && flameModel?.userData.standardBallistaFrame === true && flameModel?.userData.flameBallista === true && flameModel.userData.ballistaFlames.length === 6 && !flameModel.userData.flameMuzzle && impactFire && directDamageCorrect && burnDamageCorrect && burnVisual;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "ballista";
              placeTower(1, 1);
              const zeus = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseZeusBowPath();
              spawnEnemy("ogre");
              const shocked = state.enemies[0];
              shocked.x = zeus.x + 120;
              shocked.y = zeus.y;
              shocked.speed = 0;
              shocked.physicalResistance = 0;
              shocked.hp = shocked.maxHp = 2000;
              zeus.cooldown = 0;
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const lightning = state.projectiles.find(item => item.variant === "lightningBolt");
              const lightningModel = lightning ? graphics3D.projectileMeshes.get(lightning) : null;
              const beforeLightning = shocked.hp;
              if (lightning) hitEnemy(lightning, shocked);
              state.projectiles = [];
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const triggeringHitNormal = Math.abs(beforeLightning - shocked.hp - towerStats(zeus).damage) < .001;
              const beforeExposedHit = shocked.hp;
              const helperOwner = { type: "archer", kills: 0 };
              damageEnemy(shocked, 100, helperOwner, "physical");
              const vulnerabilityWorks = Math.abs(beforeExposedHit - shocked.hp - 110) < .001;
              const zeusModel = graphics3D.towerMeshes.get(zeus);
              const shockVisual = graphics3D.enemyMeshes.get(shocked)?.userData.shockAura?.visible === true;
              const zeusDamage = towerTypes.ballista.zeusDamage * Math.pow(UPGRADE_COST_GROWTH, 2);
              const zeusWorks = zeus.level === 5 && zeus.specialization === "zeusBow" && Math.abs(towerStats(zeus).damage - zeusDamage) < .001 && shocked.shockTimer === towerTypes.ballista.shockDuration && shocked.stunTimer === towerTypes.ballista.shockStunDuration && triggeringHitNormal && vulnerabilityWorks && lightningModel?.userData.lightningBolt === true && zeusModel?.userData.zeusBow === true && shockVisual && document.getElementById("selectedName").textContent === "Zeus's Bow";

              return firstUpgradeDiscounted && secondUpgradeCost && thirdUpgradeCost && finalUpgradeDiscounted && pathChoiceShown && flameWorks && zeusWorks;
            } catch (error) {
              return "Ballista path error: " + (error.stack || error.message);
            }
          })(),
          vampireDrain: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "vampire";
              placeTower(1, 1);
              const vampire = state.towers[0];
              spawnEnemy("ogre");
              spawnEnemy("ogre");
              const victim = state.enemies[0];
              const bystander = state.enemies[1];
              victim.x = vampire.x + 95;
              victim.y = vampire.y;
              victim.pathIndex = 10;
              victim.speed = 0;
              bystander.x = vampire.x + 103;
              bystander.y = vampire.y + 5;
              bystander.pathIndex = 2;
              bystander.speed = 0;
              const victimHealth = victim.hp;
              const bystanderHealth = bystander.hp;
              vampire.cooldown = 0;
              update(.01);
              const bloodParticle = state.particles.find(particle => particle.kind === "bloodDrain");
              const inwardFlow = bloodParticle && (vampire.x - bloodParticle.x) * bloodParticle.vx + (vampire.y - bloodParticle.y) * bloodParticle.vy > 0;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const vampireModel = graphics3D.towerMeshes.get(vampire);
              const bloodMesh = bloodParticle ? graphics3D.particleMeshes.get(bloodParticle) : null;
              const cubicBloodDrops = bloodMesh?.geometry?.type === "BoxGeometry";
              const slickBackHair = vampireModel?.userData.vampireSlickHair?.children.length >= 5;
              return victim.hp < victimHealth && bystander.hp === bystanderHealth && victim.lastDamageType === "magic" && Math.abs(towerStats(vampire).damage - 72) < .001 && vampire.bloodDrainTimer > .8 && inwardFlow && cubicBloodDrops && slickBackHair && Boolean(vampireModel?.userData.vampireBody) && vampireModel.userData.vampireBloodOrb.visible;
            } catch (error) {
              return "Vampire drain error: " + (error.stack || error.message);
            }
          })(),
          vampirePaths: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "vampire";
              placeTower(1, 1);
              const bloodstorm = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              upgradeTower();
              for (let index = 0; index < 6; index++) {
                spawnEnemy("ogre");
                const enemy = state.enemies[index];
                enemy.x = bloodstorm.x + 82 + index * 7;
                enemy.y = bloodstorm.y;
                enemy.pathIndex = 12 - index;
                enemy.speed = 0;
                enemy.hp = enemy.maxHp = 5000;
              }
              const beforeStorm = state.enemies.map(enemy => enemy.hp);
              bloodstorm.cooldown = 0;
              update(.01);
              const damagedByStorm = state.enemies.filter((enemy, index) => enemy.hp < beforeStorm[index]).length;
              const bloodstormWorks = bloodstorm.level === 5 && bloodstorm.specialization === "bloodstorm" && towerStats(bloodstorm).drainCount === 5 && damagedByStorm === 5 && bloodstorm.bloodDrainTargets.length === 5;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "vampire";
              placeTower(1, 1);
              const nightspawn = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseNightspawnPath();
              spawnEnemy("goblin");
              const victim = state.enemies[0];
              victim.x = nightspawn.x + 85;
              victim.y = nightspawn.y;
              victim.pathIndex = 10;
              victim.speed = 0;
              victim.hp = 1;
              nightspawn.cooldown = 0;
              update(.01);
              const minion = state.knights[0];
              const raisedCorrectly = state.knights.length === 1 && minion?.unitType === "vampireMinion" && minion.hp === 300 && minion.maxHp === 300 && minion.alive && !minion.expired;

              spawnEnemy("ogre");
              const combatTarget = state.enemies[0];
              combatTarget.x = minion.x;
              combatTarget.y = minion.y;
              combatTarget.pathIndex = 10;
              combatTarget.speed = 0;
              combatTarget.hp = 500;
              combatTarget.maxHp = 500;
              combatTarget.physicalResistance = 0;
              minion.target = combatTarget;
              minion.attackCooldown = 0;
              updateKnights(.01);
              const exactDamage = combatTarget.hp === 410;
              combatTarget.hp = 1;
              minion.attackCooldown = 0;
              updateKnights(.01);
              const noRecursiveRaising = state.knights.length === 1;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const minionModel = graphics3D.knightMeshes.get(minion);
              const minionBar = graphics3D.knightBars.get(minion);
              const minionRendered = Boolean(minionModel?.userData.vampireMinion) && Boolean(minionBar?.userData.friendly);
              defeatKnight(minion);
              const deathIsPermanent = minion.expired && !minion.alive;
              const survivingMinion = raiseVampireMinion(nightspawn, { x: nightspawn.x + 20, y: nightspawn.y + 10 });
              state.enemies = [];
              state.spawnQueue = [];
              state.waveActive = true;
              update(.01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const clearedAfterWave = !state.knights.some(unit => unit.unitType === "vampireMinion") && !graphics3D.knightMeshes.has(survivingMinion) && nightspawn.minionsRaised === 0;
              const checks = { bloodstormWorks, nightspawnLevel: nightspawn.level === 5, nightspawnPath: nightspawn.specialization === "nightspawn", raisedCorrectly, exactDamage, noRecursiveRaising, minionRendered, deathIsPermanent, clearedAfterWave };
              return Object.values(checks).every(Boolean) || "Vampire path mismatch: " + JSON.stringify({ checks, bloodstormLevel: bloodstorm.level, bloodstormPath: bloodstorm.specialization, drainCount: towerStats(bloodstorm).drainCount, damagedByStorm, drainTargets: bloodstorm.bloodDrainTargets?.length });
            } catch (error) {
              return "Vampire path error: " + (error.stack || error.message);
            }
          })(),
          ghostFear: (() => {
            try {
            resetGame();
            state.gold = 9999;
            state.selectedBuild = "ghost";
            placeTower(1, 1);
            const ghost = state.towers.find(tower => tower.type === "ghost");
            const fearScales = [1, 2, 3].map(level => towerStats({ type: "ghost", level, specialization: null }).fearCount);
            for (let index = 0; index < 3; index++) {
              spawnEnemy(index === 0 ? "skeleton" : "goblin");
              const enemy = state.enemies[state.enemies.length - 1];
              enemy.x = 92 + index * 9;
              enemy.y = pathPoints[1].y;
              enemy.pathIndex = 2;
            }
            ghost.cooldown = 0;
            update(.01);
            const feared = state.enemies.length === 3 && state.enemies.filter(enemy => enemy.fearTimer > 1.9).length === 1;
            const fearedEnemy = state.enemies.find(enemy => enemy.fearTimer > 0);
            const attackPositions = state.enemies.map(enemy => enemy.x);
            update(.5);
            const reversed = fearedEnemy && fearedEnemy.x < attackPositions[state.enemies.indexOf(fearedEnemy)] && state.enemies.filter(enemy => enemy !== fearedEnemy).every(enemy => enemy.x >= attackPositions[state.enemies.indexOf(enemy)]);
            for (let index = 0; index < 160; index++) update(.01);
            const resumePositions = state.enemies.map(enemy => enemy.x);
            update(.2);
            const fearedIndex = state.enemies.indexOf(fearedEnemy);
            const resumed = fearedEnemy && fearedEnemy.fearTimer === 0 && fearedEnemy.x > resumePositions[fearedIndex];
            const cooldownActive = fearedEnemy && fearedEnemy.fearCooldown > 3.6 && fearedEnemy.fearCooldown <= 4;
            ghost.cooldown = 99;
            update(.01);
            const resistedRepeatFear = fearedEnemy && fearedEnemy.fearTimer === 0;
            fearEnemy(fearedEnemy, 2);
            graphics3D.render(state, hoverCell, canPlace, towerStats);
            const rendered = graphics3D.towerMeshes.has(ghost) && state.enemies.every(enemy => graphics3D.enemyMeshes.has(enemy));

            resetGame();
            state.gold = 9999;
            state.selectedBuild = "ghost";
            placeTower(1, 1);
            const bossGhost = state.towers.find(tower => tower.type === "ghost");
            spawnEnemy("dragon");
            const boss = state.enemies[0];
            boss.x = bossGhost.x + 80;
            boss.y = bossGhost.y;
            boss.speed = 0;
            bossGhost.cooldown = 0;
            update(.01);
            const bossFeared = boss.fearTimer > 1.9;
            for (let index = 0; index < 205; index++) update(.01);
            const bossCooldownActive = boss.fearCooldown > 7.9 && boss.fearCooldown <= 8;
            bossGhost.cooldown = 0;
            update(.01);
            const bossResisted = boss.fearTimer === 0;
            return fearScales.join(",") === "1,2,3" && feared && reversed && resumed && cooldownActive && resistedRepeatFear && ghost.enemiesFeared === 1 && rendered && bossFeared && bossCooldownActive && bossResisted;
            } catch (error) {
              return "Ghost render error: " + (error.stack || error.message);
            }
          })(),
          damageTypes: (() => {
            resetGame();
            spawnEnemy("ogre");
            const enemy = state.enemies[0];
            const testOwner = { type: "archer", kills: 0 };
            const startingHp = enemy.hp;
            damageEnemy(enemy, 100, testOwner, "physical");
            const physicalDamage = startingHp - enemy.hp;
            enemy.hp = startingHp;
            damageEnemy(enemy, 100, testOwner, "magic");
            const magicDamage = startingHp - enemy.hp;
            return Math.abs(physicalDamage - 60) < .001 && Math.abs(magicDamage - 95) < .001 &&
              magicDamage > physicalDamage && towerTypes.mage.damageType === "magic" && towerTypes.ogre.damageType === "physical";
          })(),
          combatBalance: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "mage";
              placeTower(1, 1);
              const wizard = state.towers[0];
              const wizardCostsScale = towerTypes.mage.cost === 130 && towerTypes.mage.upgradeCostMultiplier === .9 && upgradeCost(wizard) === 164;
              upgradeTower();
              const secondWizardUpgradeScales = wizard.level === 2 && upgradeCost(wizard) === 254;
              upgradeTower();
              const thirdWizardUpgradeScales = wizard.level === 3 && upgradeCost(wizard) === 394;
              upgradeTower();
              const finalWizardUpgradeScales = wizard.level === 4 && upgradeCost(wizard) === 610;
              chooseFrostPath();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const wizardModel = graphics3D.towerMeshes.get(wizard);
              const frostRobesRendered = wizard.specialization === "frost" && wizardModel?.userData.wizardRobePieces?.length >= 7 && wizardModel.userData.wizardRobePieces.every(piece => piece.material === graphics3D.mat.frostCloth);

              spawnEnemy("skeleton");
              const skeleton = state.enemies[0];
              const testOwner = { type: "archer", kills: 0 };
              skeleton.hp = 100;
              damageEnemy(skeleton, 40, testOwner, "physical");
              const physicalDamage = 100 - skeleton.hp;
              skeleton.hp = 100;
              damageEnemy(skeleton, 40, testOwner, "magic");
              const magicDamage = 100 - skeleton.hp;

              return towerTypes.ballista.damage === 120 && towerTypes.mage.damage === 35 && towerTypes.vampire.cost === 175 && wizardCostsScale && secondWizardUpgradeScales && thirdWizardUpgradeScales && finalWizardUpgradeScales && wizard.level === 5 && frostRobesRendered &&
                enemyTypes.skeleton.physicalResistance === 0 && enemyTypes.skeleton.magicResistance === .25 &&
                physicalDamage === 40 && magicDamage === 30;
            } catch (error) {
              return "Combat balance error: " + (error.stack || error.message);
            }
          })(),
          arcaneWizard: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "mage";
              placeTower(1, 1);
              const wizard = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const stats = towerStats(wizard);
              const expectedPrimaryDamage = towerTypes.mage.damage * Math.pow(1.55, 4) * towerTypes.mage.arcaneDamageMultiplier;

              spawnEnemy("ogre");
              spawnEnemy("ogre");
              spawnEnemy("ogre");
              const [primary, second, third] = state.enemies;
              primary.x = wizard.x + 70;
              primary.y = wizard.y;
              second.x = primary.x + 30;
              second.y = wizard.y;
              third.x = second.x + 30;
              third.y = wizard.y;
              for (const enemy of state.enemies) {
                enemy.hp = enemy.maxHp = 3000;
                enemy.speed = 0;
                enemy.magicResistance = 0;
                enemy.pathIndex = 2;
              }

              fireProjectile(wizard, primary, stats);
              const primaryProjectile = state.projectiles.find(projectile => projectile.owner === wizard && projectile.type === "mage");
              const primaryHpBefore = primary.hp;
              const primaryContinues = hitEnemy(primaryProjectile, primary);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const chainModel = graphics3D.projectileMeshes.get(primaryProjectile);
              const bounceDamage = expectedPrimaryDamage * towerTypes.mage.arcaneBounceDamageRatio;
              const primaryDamageWorks = wizard.specialization === "arcane" && Math.abs(stats.damage - expectedPrimaryDamage) < .001 && Math.abs(primaryHpBefore - primary.hp - expectedPrimaryDamage) < .001;
              const initialChainWorks = primaryContinues && primaryProjectile.variant === "arcaneBounce" && primaryProjectile.target === second &&
                primaryProjectile.bouncesRemaining === 5 && Math.abs(primaryProjectile.damage - bounceDamage) < .001 &&
                state.projectiles.length === 1 && !state.projectiles.some(projectile => projectile.variant === "arcaneOrb");
              const chainRenderedAsPyramid = Boolean(chainModel?.userData.core && chainModel.userData.shell && !chainModel.userData.arcaneOrb);

              const bounceTargets = [];
              const bounceDamageChecks = [];
              const continuationChecks = [];
              for (let bounce = 0; bounce < towerTypes.mage.arcaneBounceCount; bounce++) {
                const target = primaryProjectile.target;
                if (!target) break;
                bounceTargets.push(target);
                const hpBefore = target.hp;
                const continues = hitEnemy(primaryProjectile, target);
                bounceDamageChecks.push(Math.abs(hpBefore - target.hp - bounceDamage) < .001);
                continuationChecks.push(continues === (bounce < towerTypes.mage.arcaneBounceCount - 1));
              }
              const chainWorks = bounceTargets.length === 5 && bounceTargets[0] === second && bounceTargets[1] === third &&
                new Set(bounceTargets).size < bounceTargets.length && bounceDamageChecks.every(Boolean) && continuationChecks.every(Boolean);
              showInspectPanel(wizard);
              const uiExplainsChain = document.getElementById("specialStat").textContent.includes("5 half-tile chain hits at 20% each");
              const frostStats = towerStats({ type: "mage", level: 5, specialization: "frost", items: [] });

              return primaryDamageWorks && initialChainWorks && chainWorks && chainRenderedAsPyramid && uiExplainsChain &&
                towerTypes.mage.arcaneBounceRange === CELL * .5 && frostStats.splash === CELL &&
                towerTypes.mage.frostSlowStrength === .38 && towerTypes.mage.frostSlowDuration === 2.75;
            } catch (error) {
              return "Arcane Wizard error: " + (error.stack || error.message);
            }
          })(),
          placementScaling: (() => {
            try {
              resetGame();
              state.gold = 9999;
              const startingGold = state.gold;
              state.selectedBuild = "ogre";
              const firstCost = placementCost("ogre");
              placeTower(1, 1);
              const firstOgre = state.towers[0];
              const secondCost = placementCost("ogre");
              state.selectedBuild = "ogre";
              placeTower(3, 1);
              const secondOgre = state.towers[1];
              const thirdCost = placementCost("ogre");
              const displayedCost = document.querySelector('[data-tower="ogre"] .tower-cost').textContent;
              state.selectedTower = secondOgre;
              sellTower();

              return REPEAT_PLACEMENT_MULTIPLIER === 1.1 && towerTypes.ogre.damage === 200 && firstCost === 150 && secondCost === 165 && thirdCost === 182 &&
                firstOgre.spent === firstCost && secondOgre.spent === secondCost &&
                startingGold - firstOgre.spent - secondOgre.spent + Math.round(secondOgre.spent * .65) === state.gold &&
                placementCost("ogre") === thirdCost && displayedCost === String(thirdCost) && placementCost("mage") === towerTypes.mage.cost;
            } catch (error) {
              return "Placement scaling error: " + (error.stack || error.message);
            }
          })(),
          ogrePaths: (() => {
            try {
              resetGame();
              state.gold = 99999;
              state.selectedBuild = "ogre";
              placeTower(1, 1);
              const toggaTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              showInspectPanel(toggaTower);
              const pathChoiceUi = document.getElementById("upgradeLabel").textContent === "Togga's Strongest Warrior" && !document.getElementById("stoneThrowUpgradeButton").classList.contains("hidden") && document.getElementById("branchHint").textContent.includes("permanent final fighting style");
              upgradeTower();
              const togga = state.knights.find(unit => unit.owner === toggaTower && unit.unitType === "togga");
              const toggaStats = towerStats(toggaTower);
              const warriorCreated = toggaTower.level === 5 && toggaTower.specialization === "togga" && togga?.hp === 900 && togga.maxHp === 900 && toggaStats.damage === 1200 && toggaStats.cooldown === 3;

              state.waveActive = true;
              state.spawnQueue = [{ type: "goblin", gap: 999 }];
              state.spawnTimer = 999;
              for (let index = 0; index < 11; index++) {
                spawnEnemy("goblin");
                const enemy = state.enemies[index];
                enemy.x = togga.x + 17 + index * 1.2;
                enemy.y = togga.y + (index % 2 ? 3 : -3);
                enemy.speed = 0;
                enemy.hp = 2000;
                enemy.maxHp = 2000;
                enemy.physicalResistance = 0;
                enemy.meleeCooldown = 0;
              }
              update(.01);
              const pounded = state.enemies.filter(enemy => enemy.hp === 800);
              const crowdSnapshot = { engaged: togga.engagedEnemies.length, pounded: pounded.length, stunned: pounded.filter(enemy => enemy.stunTimer > .9).length, hp: togga.hp };
              const crowdControlWorks = togga.engagedEnemies.length === 10 && pounded.length === 6 && pounded.every(enemy => enemy.stunTimer > .9) && togga.hp < 900;

              togga.hp = 450;
              togga.x = toggaTower.x + 60;
              togga.y = toggaTower.y;
              updateToggaWarrior(togga, .01);
              const retreatsAtHalfHealth = togga.retreating && togga.retreatTimer === 6 && togga.moving;
              togga.x = toggaTower.x;
              togga.y = toggaTower.y;
              updateToggaWarrior(togga, 5.99);
              const waitsSixSeconds = togga.retreating;
              updateToggaWarrior(togga, .02);
              const returnsFullyRecovered = !togga.retreating && togga.hp === 900;

              defeatKnight(togga);
              updateToggaWarrior(togga, 14.99);
              const waitsFifteenSeconds = !togga.alive;
              updateToggaWarrior(togga, .02);
              const respawnsAtTile = togga.alive && togga.hp === 900 && togga.x === toggaTower.x && togga.y === toggaTower.y;
              togga.x += 50;
              state.waveActive = false;
              updateToggaWarrior(togga, 1);
              const returnsBetweenWaves = togga.x === toggaTower.x && togga.y === toggaTower.y;

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const toggaModel = graphics3D.knightMeshes.get(togga);
              const rallyModel = graphics3D.towerMeshes.get(toggaTower);
              showInspectPanel(toggaTower);
              const warriorRendered = toggaModel?.userData.toggaWarrior === true && Boolean(toggaModel.userData.toggaChest) && Boolean(toggaModel.userData.toggaHelmet) && Boolean(rallyModel?.userData.toggaRally);
              const warriorUi = document.getElementById("selectedName").textContent === "Togga's Strongest Warrior" && document.getElementById("damageStat").textContent === "1200" && document.getElementById("specialStat").textContent.includes("900 HP");

              resetGame();
              state.gold = 99999;
              state.selectedBuild = "ogre";
              placeTower(1, 1);
              const stoneTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseStoneThrowPath();
              const stoneStats = towerStats(stoneTower);
              spawnEnemy("ogre");
              spawnEnemy("ogre");
              const directTarget = state.enemies[0];
              const splashTarget = state.enemies[1];
              directTarget.x = stoneTower.x + 80;
              directTarget.y = stoneTower.y;
              splashTarget.x = directTarget.x + 60;
              splashTarget.y = directTarget.y;
              for (const enemy of state.enemies) {
                enemy.speed = 0;
                enemy.hp = 2000;
                enemy.maxHp = 2000;
                enemy.physicalResistance = 0;
              }
              stoneTower.cooldown = 0;
              update(.01);
              const rockProjectile = state.projectiles.find(projectile => projectile.variant === "ogreRock");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const stoneModel = graphics3D.towerMeshes.get(stoneTower);
              const projectileModel = graphics3D.projectileMeshes.get(rockProjectile);
              hitEnemy(rockProjectile, directTarget);
              rockProjectile.dead = true;
              const exactStoneDamage = directTarget.hp === 1040 && splashTarget.hp === 1400;
              const stoneRendered = stoneModel?.userData.stonePile?.visible === false && projectileModel?.userData.ogreRock === true;
              stoneTower.cooldown = 99;
              update(.91);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const rockRespawns = stoneModel.userData.stonePile.visible === true;
              showInspectPanel(stoneTower);
              const stoneUi = document.getElementById("selectedName").textContent === "StoneThrow Ogre" && document.getElementById("damageStat").textContent === "960" && document.getElementById("rangeStat").textContent === "1 tile" && document.getElementById("specialStat").textContent.includes("600 splash damage");
              const stonePathWorks = stoneTower.level === 5 && stoneTower.specialization === "stoneThrow" && stoneStats.damage === 960 && stoneStats.splashDamage === 600 && stoneStats.splash === CELL && stoneStats.cooldown === 3;

              const checks = { pathChoiceUi, warriorCreated, crowdControlWorks, retreatsAtHalfHealth, waitsSixSeconds, returnsFullyRecovered, waitsFifteenSeconds, respawnsAtTile, returnsBetweenWaves, warriorRendered, warriorUi, stonePathWorks, exactStoneDamage, stoneRendered, rockRespawns, stoneUi };
              const diagnostics = { crowdSnapshot, stoneTimer: stoneTower.stoneThrowTimer, pileVisible: stoneModel?.userData.stonePile?.visible };
              return Object.values(checks).every(Boolean) || "Ogre path mismatch: " + JSON.stringify({ checks, diagnostics });
            } catch (error) {
              return "Ogre paths error: " + (error.stack || error.message);
            }
          })(),
          barracksPaths: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const graveTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              chooseGravestonePath();
              const graveStartsEmpty = graveTower.level === 5 && graveTower.specialization === "graveyard" && state.knights.length === 0;
              update(3.99);
              const waitsFourSeconds = state.knights.length === 0;
              update(.02);
              const firstZombie = state.knights.length === 1 && state.knights[0].unitType === "zombie";
              for (let index = 0; index < 7; index++) update(4.01);
              const reachesEight = state.knights.length === 8 && state.knights.every(unit => unit.unitType === "zombie");
              update(8);
              const respectsMaximum = state.knights.length === 8;
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const graveRendered = Boolean(graphics3D.towerMeshes.get(graveTower)?.userData.gravestone);
              const zombieModelsCorrect = state.knights.every(unit => {
                const model = graphics3D.knightMeshes.get(unit);
                return model && Math.abs(model.scale.x - .47) < .001 && !model.userData.sword;
              });
              const evolvedButton = document.getElementById("evolvedBoomersUpgradeButton");
              const evolutionIsOffered = evolvedBoomersCost(graveTower) === 360 && !evolvedButton.classList.contains("hidden") && document.getElementById("evolvedBoomersUpgradeCost").textContent === "360 gold";
              const goldBeforeEvolution = state.gold;
              upgradeEvolvedBoomers();
              const evolutionPurchased = graveTower.evolvedBoomers && state.gold === goldBeforeEvolution - 360 && document.getElementById("selectedName").textContent === "Evolved Boomers" && document.getElementById("selectedLevel").textContent.includes("Level 5");
              const boomer = state.knights[0];
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const evolvedZombieVisual = graphics3D.knightMeshes.get(boomer)?.userData.boomerGlow?.visible === true;
              for (let index = 0; index < 3; index++) {
                spawnEnemy("ogre");
                const enemy = state.enemies[index];
                enemy.speed = 0;
                enemy.hp = enemy.maxHp = 1000;
                enemy.physicalResistance = 0;
                enemy.x = boomer.x + (index === 0 ? 18 : index === 1 ? 38 : 42);
                enemy.y = boomer.y;
              }
              const healthBeforeBoom = state.enemies.map(enemy => enemy.hp);
              defeatKnight(boomer);
              const explosionRadiusWorks = healthBeforeBoom[0] - state.enemies[0].hp === 150 && healthBeforeBoom[1] - state.enemies[1].hp === 150 && state.enemies[2].hp === healthBeforeBoom[2];
              const gooBlocks = state.particles.filter(particle => particle.kind === "gooDebris");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const gooVisualWorks = gooBlocks.length >= 34 && gooBlocks.every(particle => particle.groundDuration === 5) && graphics3D.particleMeshes.get(gooBlocks[0])?.geometry?.type === "BoxGeometry" && graphics3D.particleMeshes.get(gooBlocks[0])?.material?.isMeshBasicMaterial;
              gooBlocks.forEach(particle => {
                particle.settled = true;
                particle.height = particle.groundHeight;
                particle.vx = 0;
                particle.vy = 0;
                particle.groundTimer = 5;
                particle.life = 5;
              });
              update(4.9);
              const gooRemainsForFiveSeconds = state.particles.some(particle => particle.kind === "gooDebris");
              update(.11);
              const gooExpiresAfterFiveSeconds = !state.particles.some(particle => particle.kind === "gooDebris");
              const evolvedUi = document.getElementById("specialStat").textContent.includes("150 death damage") && document.getElementById("specialStat").textContent.includes("0.5-tile blast");

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const arenaTower = state.towers[0];
              upgradeTower();
              upgradeTower();
              upgradeTower();
              upgradeTower();
              const threeGladiators = arenaTower.level === 5 && arenaTower.specialization === "gladiators" && state.knights.length === 3 && state.knights.every(unit => unit.unitType === "gladiator" && unit.maxHp === 540);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const arenaRendered = Boolean(graphics3D.towerMeshes.get(arenaTower)?.userData.gladiatorCamp) && state.knights.every(unit => graphics3D.knightMeshes.has(unit));
              const gladiatorsHalfSize = state.knights.every(unit => Math.abs(graphics3D.knightMeshes.get(unit).scale.x - .57) < .001);
              return graveStartsEmpty && waitsFourSeconds && firstZombie && reachesEight && respectsMaximum && graveRendered && zombieModelsCorrect && evolutionIsOffered && evolutionPurchased && evolvedZombieVisual && explosionRadiusWorks && gooVisualWorks && gooRemainsForFiveSeconds && gooExpiresAfterFiveSeconds && evolvedUi && threeGladiators && arenaRendered && gladiatorsHalfSize;
            } catch (error) {
              return "Barracks path error: " + (error.stack || error.message);
            }
          })(),
          dragonFire: (() => {
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              upgradeTower();
              const units = [...state.knights];
              units.forEach((unit, index) => {
                unit.x = 96 + index * 5;
                unit.y = pathPoints[1].y;
                unit.hp = 500;
                unit.maxHp = 500;
                unit.attackCooldown = 10;
              });
              spawnEnemy("dragon");
              const dragon = state.enemies[0];
              dragon.x = 100;
              dragon.y = pathPoints[1].y;
              dragon.pathIndex = 2;
              dragon.speed = 0;
              dragon.fireBreathCooldown = 0;
              breatheDragonFire(dragon, units[0]);
              const balancedHealth = dragon.maxHp === 2160 && enemyTypes.dragon.hp === 2160;
              const exactAreaDamage = units.length === 3 && units.every(unit => unit.hp === 350);
              state.wave = 30;
              const damageBalance = Math.abs(enemyMeleeDamage({ type: "goblin" }) - 22.68) < .001 && enemyMeleeDamage({ type: "dragon" }) === 150 && enemyMeleeDamage({ type: "horseman" }) === 190 && enemyMeleeDamage({ type: "cyclops" }) === 240;
              const emittedFire = dragon.fireBreathTimer > .7 && state.particles.some(particle => particle.kind === "dragonFire");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const flameRendered = graphics3D.enemyMeshes.get(dragon)?.userData.fireBreath?.visible === true;
              const works = balancedHealth && exactAreaDamage && damageBalance && emittedFire && flameRendered;
              return works || "Dragon balance mismatch: hp=" + units.map(unit => unit.hp).join(",") + " damage=" + enemyMeleeDamage({ type: "dragon" }) + "/" + enemyMeleeDamage({ type: "horseman" }) + "/" + enemyMeleeDamage({ type: "cyclops" }) + " health=" + balancedHealth + " fire=" + emittedFire + " rendered=" + flameRendered;
            } catch (error) {
              return "Dragon fire error: " + (error.stack || error.message);
            }
          })(),
          bossRoster: (() => {
            try {
              const milestoneBosses = [waves[9], waves[19], waves[29], waves[39]].map(wave => wave.units.find(unit => enemyTypes[unit.type].boss)?.type);
              const rosterCorrect = milestoneBosses.join(",") === "dragon,horseman,cyclops,yeti";
              const healthOrdering = enemyTypes.dragon.hp === 2160 && enemyTypes.horseman.hp === 3240 && enemyTypes.cyclops.hp === 4860 && enemyTypes.yeti.hp === 7290;
              const oversized = ["dragon", "horseman", "cyclops", "yeti"].every(type => enemyTypes[type].modelScale > 1);

              resetGame();
              ["ogre", "dragon", "horseman", "cyclops", "yeti"].forEach((type, index) => {
                spawnEnemy(type);
                const enemy = state.enemies[index];
                enemy.x = 120 + index * 55;
                enemy.y = 120;
                enemy.speed = 0;
              });
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const [normalOgre, dragon, horseman, cyclops, yeti] = state.enemies;
              const normalScale = graphics3D.enemyMeshes.get(normalOgre).scale.x;
              const dragonScale = graphics3D.enemyMeshes.get(dragon).scale.x;
              const horsemanScale = graphics3D.enemyMeshes.get(horseman).scale.x;
              const cyclopsScale = graphics3D.enemyMeshes.get(cyclops).scale.x;
              const yetiScale = graphics3D.enemyMeshes.get(yeti).scale.x;
              const modelOrdering = normalScale < dragonScale && dragonScale < horsemanScale && horsemanScale < cyclopsScale && cyclopsScale < yetiScale;
              const horsemanModel = graphics3D.enemyMeshes.get(horseman);
              const horseShape = horsemanModel?.userData.horseSkull?.scale.z > horsemanModel?.userData.horseSkull?.scale.x * 1.5 && horsemanModel?.userData.horseHooves?.length === 4 && horsemanModel.userData.horseHooves.every(hoof => hoof.geometry.parameters.width <= .14) && horsemanModel?.userData.horseEyeHoles?.length === 2;
              const yetiModel = graphics3D.enemyMeshes.get(yeti);
              const distinctModels = horsemanModel?.userData.bossModel === "horseman" && Boolean(horsemanModel?.userData.phantomHorse) && horsemanModel?.userData.skeletonHorse === true && horseShape && horsemanModel?.userData.blueFlames?.length === 0 && Boolean(horsemanModel?.userData.halberd) && Boolean(horsemanModel?.userData.halberdBlade) && graphics3D.enemyMeshes.get(cyclops)?.userData.bossModel === "cyclops" && Boolean(graphics3D.enemyMeshes.get(cyclops)?.userData.cyclopsEye) && yetiModel?.userData.bossModel === "yeti" && yetiModel?.userData.yetiModel === true;
              const healthBarsGrow = graphics3D.enemyBars.get(dragon).scale.x < graphics3D.enemyBars.get(horseman).scale.x && graphics3D.enemyBars.get(horseman).scale.x < graphics3D.enemyBars.get(cyclops).scale.x && graphics3D.enemyBars.get(cyclops).scale.x < graphics3D.enemyBars.get(yeti).scale.x;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "ogre";
              placeTower(1, 1);
              const ogreTower = state.towers[0];
              spawnEnemy("horseman");
              const bossTarget = state.enemies[0];
              bossTarget.x = ogreTower.x + 80;
              bossTarget.y = ogreTower.y;
              bossTarget.pathIndex = 2;
              bossTarget.speed = 0;
              const bossHealth = bossTarget.hp;
              ogreTower.cooldown = 0;
              update(.01);
              const throwImmune = !bossTarget.thrown && bossTarget.hp < bossHealth;

              resetGame();
              state.wave = 20;
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const victim = state.knights[0];
              spawnEnemy("horseman");
              const attackingHorseman = state.enemies[0];
              attackingHorseman.x = victim.x;
              attackingHorseman.y = victim.y;
              attackingHorseman.pathIndex = 2;
              attackingHorseman.speed = 0;
              attackingHorseman.meleeCooldown = 0;
              victim.target = attackingHorseman;
              victim.attackCooldown = 10;
              damageEnemy(attackingHorseman, 1, state.towers[0], "physical", victim);
              update(.01);
              const halberdDealsDamage = !victim.alive && victim.hp === 0 && attackingHorseman.attackSwing > .4 && enemyMeleeDamage(attackingHorseman) === 190;
              update(.12);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const attackModel = graphics3D.enemyMeshes.get(attackingHorseman);
              const halberdSwings = attackModel?.userData.halberd && attackModel.userData.horsemanRightArm.rotation.x < -.7;
              return rosterCorrect && healthOrdering && oversized && modelOrdering && distinctModels && healthBarsGrow && throwImmune && halberdDealsDamage && halberdSwings;
            } catch (error) {
              return "Boss roster error: " + (error.stack || error.message);
            }
          })(),
          yetiBoss: (() => {
            try {
              resetGame();
              state.wave = 40;
              spawnEnemy("yeti");
              const summoningYeti = state.enemies[0];
              summoningYeti.speed = 0;
              update(15.01);
              const yetiMinions = state.enemies.filter(enemy => enemy.isBossMinion && enemy.type === "yeti");
              const followsBossRules = summoningYeti.isBoss && !summoningYeti.isMiniBoss && yetiMinions.length === 5 && yetiMinions.every(minion => minion.reward === 0 && Math.abs(minion.maxHp - summoningYeti.maxHp * .02) < .001 && minion.snowballCooldown === 0);

              resetGame();
              state.wave = 40;
              state.gold = 9999;
              state.selectedBuild = "mage";
              placeTower(1, 1);
              const defense = state.towers[0];
              defense.cooldown = 999;
              spawnEnemy("yeti");
              const yeti = state.enemies[0];
              yeti.x = defense.x - 60;
              yeti.y = defense.y;
              yeti.pathIndex = 2;
              yeti.speed = 0;
              yeti.snowballCooldown = 0;
              update(.01);
              const snowball = state.projectiles.find(projectile => projectile.variant === "yetiSnowball");
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const yetiModel = graphics3D.enemyMeshes.get(yeti);
              const snowballModel = snowball && graphics3D.projectileMeshes.get(snowball);
              const throwRendered = yetiModel?.userData.yetiModel === true && yetiModel.userData.bossModel === "yeti" && yetiModel.userData.yetiFrostAura && snowballModel?.userData.yetiSnowball === true;
              const targetsNearbyDefense = snowball?.target === defense && snowball.targetsTower && Math.abs(yeti.snowballCooldown - enemyTypes.yeti.snowballInterval) < .02;

              update(.2);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const freezesForEightSeconds = Math.abs(defense.freezeTimer - enemyTypes.yeti.defenseFreezeDuration) < .001 && graphics3D.towerMeshes.get(defense)?.userData.frozenAura?.visible === true && document.getElementById("specialStat").textContent.includes("Frozen solid");
              yeti.dead = true;
              state.projectiles = [];
              spawnEnemy("goblin");
              const target = state.enemies.at(-1);
              target.x = defense.x + 120;
              target.y = defense.y;
              target.speed = 0;
              defense.cooldown = 0;
              update(7.9);
              const disabledWhileFrozen = defense.freezeTimer > 0 && !state.projectiles.some(projectile => projectile.owner === defense);
              update(.11);
              const resumesAfterThaw = defense.freezeTimer === 0 && state.projectiles.some(projectile => projectile.owner === defense);

              const works = enemyTypes.yeti.hp === 7290 && enemyTypes.yeti.snowballRange === CELL && enemyTypes.yeti.snowballInterval === 5 && enemyTypes.yeti.defenseFreezeDuration === 8 && enemyMeleeDamage({ type: "yeti" }) === 300 && followsBossRules && throwRendered && targetsNearbyDefense && freezesForEightSeconds && disabledWhileFrozen && resumesAfterThaw;
              return works || "Yeti mismatch: rules=" + followsBossRules + " throw=" + throwRendered + " target=" + targetsNearbyDefense + " freeze=" + freezesForEightSeconds + " disabled=" + disabledWhileFrozen + " thaw=" + resumesAfterThaw + " timer=" + defense.freezeTimer + " projectiles=" + state.projectiles.length;
            } catch (error) {
              return "Yeti boss error: " + (error.stack || error.message);
            }
          })(),
          campaignWaves: (() => {
            try {
              const bossWaves = waves
                .map((wave, index) => wave.units.some(unit => enemyTypes[unit.type].boss) ? index + 1 : null)
                .filter(Boolean);
              const bossScheduleCorrect = waves.length === 40 && bossWaves.join(",") === "10,20,30,40";
              const finish = pathPoints[pathPoints.length - 1];

              resetGame();
              spawnEnemy("goblin");
              const normalEnemy = state.enemies[0];
              normalEnemy.x = finish.x;
              normalEnemy.y = finish.y;
              normalEnemy.pathIndex = pathPoints.length - 1;
              normalEnemy.speed = 100;
              update(.01);
              const normalEnemyCostsOneLife = state.lives === 19 && !state.ended;

              resetGame();
              spawnEnemy("dragon");
              const boss = state.enemies[0];
              boss.x = finish.x;
              boss.y = finish.y;
              boss.pathIndex = pathPoints.length - 1;
              boss.speed = 100;
              update(.01);
              const bossBreachEndsRun = state.ended && state.lives === 0;

              return bossScheduleCorrect && normalEnemyCostsOneLife && bossBreachEndsRun;
            } catch (error) {
              return "Campaign wave error: " + (error.stack || error.message);
            }
          })(),
          merchantEscort: (() => {
            try {
              const eventPairs = [6, 12, 18, 24, 30, 36].map(waveNumber => [waveNumber, getWaveEvent(waveNumber).bossType]);
              const scheduledWithEvents = eventPairs.every(([waveNumber, bossType]) => {
                const units = getWaveEvent(waveNumber).units;
                const bossIndex = units.findIndex(unit => unit.type === bossType);
                const merchantIndices = units.map((unit, index) => unit.type === "merchant" ? index : -1).filter(index => index >= 0);
                return merchantIndices.length === 1 && bossIndex >= 0 && merchantIndices[0] === bossIndex + 1;
              }) && waves.every(wave => !wave.units.some(unit => unit.type === "merchant"));

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const knight = state.knights[0];
              spawnEnemy("merchant");
              const merchant = state.enemies[0];
              merchant.x = pathPoints[1].x;
              merchant.y = pathPoints[1].y;
              merchant.pathIndex = 2;
              knight.x = merchant.x;
              knight.y = merchant.y;
              knight.target = merchant;
              const startX = merchant.x;
              update(.1);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const model = graphics3D.enemyMeshes.get(merchant);
              const bar = graphics3D.enemyBars.get(merchant);
              const ignoresBarracks = merchant.ignoresBarracks && knight.target !== merchant && !merchant.blocked && merchant.x > startX;
              const merchantBalance = merchant.maxHp === 624 && enemyTypes.merchant.hp === 624 && merchant.speed === 52.5 && enemyTypes.merchant.speed === 52.5;
              const detailedModel = model?.userData.merchantModel === true && Boolean(model.userData.merchantPack) && model.userData.merchantPouches?.length === 2 && Boolean(model.userData.merchantCoin) && Boolean(model.userData.merchantPotion);

              state.wave = 5;
              updateUI();
              const previewShowsMerchant = document.querySelector("#wavePreview .enemy-pip.merchant")?.textContent === "$1";
              return scheduledWithEvents && merchantBalance && ignoresBarracks && detailedModel && Number.isFinite(bar?.scale.x) && bar.scale.x > 0 && previewShowsMerchant;
            } catch (error) {
              return "Merchant escort error: " + (error.stack || error.message);
            }
          })(),
          merchantRelicStore: (() => {
            try {
              resetGame();
              state.gold = 2000;
              state.wave = 6;
              state.merchantEncounterCount = 1;
              state.merchantStoreGateType = "davyjones";
              spawnEnemy("davyjones");
              spawnEnemy("merchant");
              spawnEnemy("dragon");
              const eventBoss = state.enemies[0];
              const merchant = state.enemies[1];
              const unrelatedBoss = state.enemies[2];
              merchant.hp = 1;
              const testOwner = { type: "archer", kills: 0 };
              damageEnemy(merchant, 10, testOwner, "physical");
              const shopWaitsForBoss = state.merchantStorePending && !state.storeOpen && document.getElementById("merchantStoreModal").classList.contains("hidden");
              unrelatedBoss.hp = 1;
              damageEnemy(unrelatedBoss, 10, testOwner, "physical");
              const unrelatedBossDoesNotUnlock = state.merchantStorePending && !state.storeOpen;
              eventBoss.hp = 1;
              damageEnemy(eventBoss, 10, testOwner, "physical");
              const shopOpensAfterBoss = state.bossDefeatedThisWave && !state.merchantStorePending && state.storeOpen && !document.getElementById("merchantStoreModal").classList.contains("hidden") && document.querySelectorAll(".merchant-item-card").length === 5;
              const firstShopRelic = state.merchantStoreStock[0];
              buyMerchantRelic(firstShopRelic);
              const inventoryAfterFirstPurchase = state.inventory.length;
              const favourAfterFirstPurchase = state.merchantRelicsPurchased;
              buyMerchantRelic(state.merchantStoreOffering[1]);
              const purchasesWork = inventoryAfterFirstPurchase === 1 && state.inventory.length === 1 && favourAfterFirstPurchase === 1 && state.merchantStoreStock.length === 0 && document.querySelectorAll(".merchant-item-card:disabled").length === 5;
              closeMerchantStore();

              // Seed the satchel for the independent equipment checks below.
              state.inventory = ["sword", "amulet", "boots", "shield", "ring"];

              state.selectedBuild = "archer";
              placeTower(1, 1);
              const archer = state.towers[0];
              const baseStats = towerStats(archer);
              state.selectedRelic = "sword";
              const swordEquipped = equipSelectedRelic(archer);
              state.selectedRelic = "amulet";
              const amuletEquipped = equipSelectedRelic(archer);
              state.selectedRelic = "boots";
              const bootsEquipped = equipSelectedRelic(archer);
              const relicStats = towerStats(archer);
              state.selectedRelic = "shield";
              const fourthRejected = !equipSelectedRelic(archer) && archer.items.length === 3 && state.inventory.includes("shield");
              const threeSlotUi = document.getElementById("equippedRelicCount").textContent === "3 / 3" && document.querySelectorAll("#equippedRelics .filled").length === 3;
              const universalBonusesWork = Math.abs(relicStats.damage / baseStats.damage - 1.25) < .001 && Math.abs(relicStats.range / baseStats.range - 1.2) < .001 && Math.abs(relicStats.cooldown / baseStats.cooldown - .82) < .001;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const barracks = state.towers[0];
              state.inventory.push("shield");
              state.selectedRelic = "shield";
              const shieldEquipped = equipSelectedRelic(barracks);
              const shieldBoostsTroops = shieldEquipped && state.knights.every(unit => unit.maxHp === 94);

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "mine";
              placeTower(1, 1);
              const mine = state.towers[0];
              hireWorker();
              state.inventory.push("ring");
              state.selectedRelic = "ring";
              const ringEquipped = equipSelectedRelic(mine);
              const beforeProduction = state.gold;
              const firstRingPayout = payGoldMineRoundIncome();
              const firstRingRoundCarriesFraction = firstRingPayout === 22 && state.gold - beforeProduction === 22 && mine.goldMined === 22 && mine.incomeRemainder === .5;
              const secondRingPayout = payGoldMineRoundIncome();
              const ringBoostsMine = ringEquipped && firstRingRoundCarriesFraction && secondRingPayout === 23 && state.gold - beforeProduction === 45 && mine.goldMined === 45 && mine.incomeRemainder === 0 && Number.isInteger(state.gold);

              resetGame();
              spawnEnemy("dragon");
              const defeatedBoss = state.enemies[0];
              defeatedBoss.hp = 1;
              damageEnemy(defeatedBoss, 10, { type: "archer", kills: 0 }, "physical");
              spawnEnemy("merchant");
              const escapedMerchant = state.enemies[1];
              const finish = pathPoints[pathPoints.length - 1];
              escapedMerchant.x = finish.x;
              escapedMerchant.y = finish.y;
              escapedMerchant.pathIndex = pathPoints.length - 1;
              escapedMerchant.speed = 100;
              const livesBeforeMerchantEscape = state.lives;
              update(.01);
              const escapeGivesNoShop = escapedMerchant.reached && state.lives === livesBeforeMerchantEscape && !state.ended && !state.merchantStorePending && !state.storeOpen && document.getElementById("merchantStoreModal").classList.contains("hidden");

              return shopWaitsForBoss && unrelatedBossDoesNotUnlock && shopOpensAfterBoss && purchasesWork && swordEquipped && amuletEquipped && bootsEquipped && fourthRejected && threeSlotUi && universalBonusesWork && shieldBoostsTroops && ringBoostsMine && escapeGivesNoShop;
            } catch (error) {
              return "Merchant relic store error: " + (error.stack || error.message);
            }
          })(),
          relicTiers: (() => {
            try {
              const commonTypes = Object.keys(merchantRelics).filter(type => merchantRelics[type].tier === "common");
              const rareTypes = Object.keys(merchantRelics).filter(type => merchantRelics[type].tier === "rare");
              const epicTypes = Object.keys(merchantRelics).filter(type => merchantRelics[type].tier === "epic");

              resetGame();
              state.wave = 6;
              state.merchantEncounterCount = 1;
              state.gold = 99999;
              openMerchantStore();
              const firstMerchantCommonOnly = state.merchantStoreStock.length === 5 && document.querySelectorAll(".merchant-item-card").length === 5 && !state.merchantStoreStock.some(type => merchantRelics[type].tier !== "common");
              const favourStartsEmpty = document.getElementById("merchantFavourValue").textContent === "0 / 5" && document.getElementById("merchantFavourFill").style.width === "0%" && document.getElementById("merchantFavourTrack").getAttribute("aria-valuenow") === "0";
              closeMerchantStore();

              resetGame();
              state.wave = 12;
              state.merchantEncounterCount = 2;
              state.gold = 99999;
              openMerchantStore();
              const secondMerchantGuaranteesHigherTiers = state.merchantStoreStock.length === MAX_MERCHANT_RELICS && document.querySelectorAll(".merchant-item-card:not(.relic-tier-rare):not(.relic-tier-epic):not(.relic-tier-unique)").length === 1 && document.querySelectorAll(".merchant-item-card.relic-tier-rare").length === 3 && document.querySelectorAll(".merchant-item-card.relic-tier-epic").length === 1;
              buyMerchantRelic(state.merchantStoreStock[0]);
              const firstPurchaseBuildsFavour = document.getElementById("merchantFavourValue").textContent === "1 / 5" && document.getElementById("merchantFavourFill").style.width === "20%" && document.getElementById("merchantFavourTrack").getAttribute("aria-valuenow") === "1";
              closeMerchantStore();

              state.wave = 18;
              state.merchantEncounterCount = 3;
              openMerchantStore();
              const firstPurchaseImprovesFutureStock = state.merchantStoreStock.length === MAX_MERCHANT_RELICS && document.querySelectorAll(".merchant-item-card.relic-tier-rare").length === 3 && document.querySelectorAll(".merchant-item-card.relic-tier-epic").length === 2 && document.querySelectorAll(".merchant-item-card:not(.relic-tier-rare):not(.relic-tier-epic):not(.relic-tier-unique)").length === 0;
              buyMerchantRelic(state.merchantStoreStock[0]);
              const secondPurchaseBuildsFavour = document.getElementById("merchantFavourValue").textContent === "2 / 5" && document.getElementById("merchantFavourFill").style.width === "40%";
              closeMerchantStore();

              state.wave = 24;
              state.merchantEncounterCount = 4;
              openMerchantStore();
              const secondPurchaseContinuesProgression = state.merchantStoreStock.length === MAX_MERCHANT_RELICS && document.querySelectorAll(".merchant-item-card.relic-tier-rare").length === 2 && document.querySelectorAll(".merchant-item-card.relic-tier-epic").length === 3 && document.querySelectorAll(".merchant-item-card:not(.relic-tier-rare):not(.relic-tier-epic):not(.relic-tier-unique)").length === 0;
              closeMerchantStore();

              resetGame();
              state.gold = 99999;
              state.inventory.push("runeblade", "starforgedCore", "oracleEye");
              state.selectedBuild = "archer";
              placeTower(1, 1);
              const archer = state.towers[0];
              const baseStats = towerStats(archer);
              for (const type of ["runeblade", "starforgedCore", "oracleEye"]) {
                state.selectedRelic = type;
                equipSelectedRelic(archer);
              }
              const relicStats = towerStats(archer);
              const tierBonusesWork = Math.abs(relicStats.damage / baseStats.damage - 2.03) < .001 && Math.abs(relicStats.range / baseStats.range - 1.55) < .001 && Math.abs(relicStats.cooldown / baseStats.cooldown - .66) < .001;

              resetGame();
              state.gold = 99999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const barracks = state.towers[0];
              state.inventory.push("titanheart");
              state.selectedRelic = "titanheart";
              const titanheartEquipped = equipSelectedRelic(barracks);
              const titanheartWorks = titanheartEquipped && knightMaxHp(barracks) === 126 && Math.abs(towerStats(barracks).damage - 15.6) < .001;
              const covePoolIsCommonOnly = commonTypes.length === 5;
              return commonTypes.length === 5 && rareTypes.length === 8 && epicTypes.length === 8 && firstMerchantCommonOnly && favourStartsEmpty && secondMerchantGuaranteesHigherTiers && firstPurchaseBuildsFavour && firstPurchaseImprovesFutureStock && secondPurchaseBuildsFavour && secondPurchaseContinuesProgression && tierBonusesWork && titanheartWorks && covePoolIsCommonOnly;
            } catch (error) {
              return "Relic tier error: " + (error.stack || error.message);
            }
          })(),
          uniqueRelic: (() => {
            try {
              const uniqueTypes = Object.keys(merchantRelics).filter(type => merchantRelics[type].tier === "unique");

              resetGame();
              state.wave = 30;
              state.merchantEncounterCount = 5;
              state.merchantRelicsPurchased = 4;
              state.gold = 99999;
              openMerchantStore();
              const lockedBeforeFullFavour = !state.merchantStoreOffering.some(type => merchantRelics[type].tier === "unique") && document.querySelectorAll(".merchant-item-card.relic-tier-unique").length === 0;
              closeMerchantStore();

              resetGame();
              state.wave = 36;
              state.merchantEncounterCount = 6;
              state.merchantRelicsPurchased = MAX_MERCHANT_FAVOUR;
              state.gold = 99999;
              openMerchantStore();
              const uniqueOffering = state.merchantStoreOffering.filter(type => merchantRelics[type].tier === "unique");
              const unlockedAtFullFavour = state.merchantStoreOffering.length === MAX_MERCHANT_RELICS && uniqueOffering.length === 1 && document.querySelectorAll(".merchant-item-card.relic-tier-epic").length === 4 && document.querySelectorAll(".merchant-item-card.relic-tier-unique").length === 1 && document.getElementById("merchantFavourFill").style.width === "100%";
              closeMerchantStore();

              state.inventory.push("draculaCloak");
              state.selectedBuild = "vampire";
              placeTower(1, 1);
              const vampire = state.towers[0];
              vampire.level = 5;
              vampire.specialization = "bloodstorm";
              const maxedDamage = towerStats(vampire).damage;
              state.selectedRelic = "draculaCloak";
              const cloakEquipped = equipSelectedRelic(vampire);
              const draculaDamage = towerStats(vampire).damage;

              for (let index = 0; index < 6; index++) {
                spawnEnemy("ogre");
                const enemy = state.enemies[index];
                enemy.x = vampire.x + 50 + index * 16;
                enemy.y = vampire.y;
                enemy.pathIndex = 8 + index;
                enemy.speed = 0;
                enemy.hp = 10000;
                enemy.maxHp = 10000;
                enemy.physicalResistance = 0;
                enemy.magicResistance = 0;
              }
              vampire.cooldown = 0;
              update(.01);
              const bloodstormRetained = towerStats(vampire).drainCount === 5 && vampire.bloodDrainTargets.length === 5;
              const cursedEnemies = state.enemies.filter(enemy => enemy.batFormTimer > 0);
              const normalEnemy = state.enemies.find(enemy => enemy.batFormTimer <= 0);
              const cursedBefore = cursedEnemies[0].hp;
              const normalBefore = normalEnemy.hp;
              const testOwner = { type: "archer", kills: 0 };
              damageEnemy(cursedEnemies[0], 100, testOwner, "physical");
              damageEnemy(normalEnemy, 100, testOwner, "physical");
              const vulnerabilityWorks = cursedBefore - cursedEnemies[0].hp === 130 && normalBefore - normalEnemy.hp === 100 && cursedEnemies[0].lastDamageTakenMultiplier === DRACULA_BAT_DAMAGE_MULTIPLIER;

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const vampireModel = graphics3D.towerMeshes.get(vampire);
              const batModel = graphics3D.enemyMeshes.get(cursedEnemies[0]);
              const transformationRendered = vampireModel?.userData.draculaCape?.visible === true && vampireModel.userData.draculaAura?.visible === true && vampireModel.userData.vampireBody.scale.x > .95 && batModel?.userData.batForm?.visible === true && batModel.userData.enemyModelRoot?.visible === false;

              update(DRACULA_BAT_DURATION + .01);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const restoredAfterFiveSeconds = state.enemies.every(enemy => enemy.batFormTimer === 0) && batModel.userData.batForm.visible === false && batModel.userData.enemyModelRoot.visible === true;
              update(DRACULA_BAT_COOLDOWN - DRACULA_BAT_DURATION);
              const recastsEveryEightSeconds = state.enemies.filter(enemy => enemy.batFormTimer > 0).length === DRACULA_BAT_COUNT && vampire.enemiesBatCursed === DRACULA_BAT_COUNT * 2;

              vampire.specialization = "nightspawn";
              spawnEnemy("goblin");
              const nightspawnVictim = state.enemies.at(-1);
              nightspawnVictim.hp = 1;
              damageEnemy(nightspawnVictim, 10, vampire, "magic");
              const nightspawnRetained = state.knights.some(unit => unit.owner === vampire && unit.unitType === "vampireMinion" && unit.hp === 300);

              return uniqueTypes.length === 2 && lockedBeforeFullFavour && unlockedAtFullFavour && cloakEquipped && Math.abs(draculaDamage / maxedDamage - 3) < .001 && bloodstormRetained && nightspawnRetained && cursedEnemies.length === DRACULA_BAT_COUNT && vulnerabilityWorks && transformationRendered && restoredAfterFiveSeconds && recastsEveryEightSeconds;
            } catch (error) {
              return "Unique relic error: " + (error.stack || error.message);
            }
          })(),
          umbralRelic: (() => {
            try {
              resetGame();
              state.gold = 99999;
              state.selectedBuild = "ghost";
              placeTower(1, 1);
              const ghost = state.towers[0];
              ghost.level = 2;
              state.inventory.push("umbralForm");
              state.selectedRelic = "umbralForm";
              const formEquipped = equipSelectedRelic(ghost);
              const ghostOnly = merchantRelics.umbralForm.tier === "unique" && merchantRelics.umbralForm.allowed(ghost) && !merchantRelics.umbralForm.allowed({ type: "vampire" });

              spawnEnemy("dragon");
              spawnEnemy("goblin");
              spawnEnemy("ogre");
              const [boss, possessed, nearbyEnemy] = state.enemies;
              boss.x = ghost.x + 30;
              boss.y = ghost.y;
              possessed.x = ghost.x + 50;
              possessed.y = ghost.y;
              nearbyEnemy.x = ghost.x + 75;
              nearbyEnemy.y = ghost.y;
              for (const enemy of state.enemies) {
                enemy.speed = 0;
                enemy.hp = 10000;
                enemy.maxHp = 10000;
                enemy.physicalResistance = 0;
                enemy.magicResistance = 0;
              }
              ghost.cooldown = 0;
              update(.01);
              const bossFearOnly = boss.fearTimer > 0 && boss.fearTimer <= UMBRAL_BOSS_FEAR_DURATION && boss.possessionTimer === 0;
              const normalPossessed = possessed.possessionTimer > 3.9 && possessed.possessionTimer <= UMBRAL_POSSESSION_DURATION && nearbyEnemy.possessionTimer === 0 && ghost.enemiesPossessed === 1;

              const bossHpBefore = boss.hp;
              update(.01);
              const attacksNearbyEnemy = boss.hp < bossHpBefore && possessed.possessionTarget === boss && possessed.moving === false && possessed.attackSwing > 0;

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const ghostModel = graphics3D.towerMeshes.get(ghost);
              const possessedModel = graphics3D.enemyMeshes.get(possessed);
              const transformedModel = ghostModel?.userData.umbralFeatures?.visible === true && ghostModel.userData.ghostBody.scale.x > 1.1 && ghostModel.userData.ghostLight.color.getHex() === 0xa347ff;
              const possessionRendered = possessedModel?.userData.possessionAura?.visible === true;
              const uiExplainsPower = document.getElementById("selectedName").textContent === "Umbral Horror" && document.getElementById("damageLabel").textContent === "Possess targets" && document.getElementById("specialStat").textContent.includes("4s possession");

              ghost.cooldown = 999;
              update(UMBRAL_POSSESSION_DURATION + .01);
              const expiresAfterFourSeconds = possessed.possessionTimer === 0 && possessed.possessionOwner === null && possessed.possessionTarget === null;
              return formEquipped && ghostOnly && bossFearOnly && normalPossessed && attacksNearbyEnemy && transformedModel && possessionRendered && uiExplainsPower && expiresAfterFourSeconds;
            } catch (error) {
              return "Umbral relic error: " + (error.stack || error.message);
            }
          })(),
          treasureCove: (() => {
            const originalRandom = Math.random;
            try {
              resetGame();
              state.gold = 9999;
              state.selectedBuild = "mine";
              placeTower(1, 1);
              const mine = state.towers[0];
              const lockedUntilStaffed = document.getElementById("treasureCoveUpgradeButton").classList.contains("hidden");
              for (let index = 0; index < MAX_MINE_WORKERS; index++) hireWorker();
              const threeWorkers = mine.workers === 3 && workerCost(mine) === null && mine.spent === 345;
              const upgradeOptionAppears = !document.getElementById("treasureCoveUpgradeButton").classList.contains("hidden") && document.getElementById("treasureCoveUpgradeCost").textContent === "420 gold";

              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const mineModel = graphics3D.towerMeshes.get(mine);
              const threeWorkersVisible = mineModel.userData.workers.length === 3 && mineModel.userData.workers.every(worker => worker.visible);
              const goldBeforeUpgrade = state.gold;
              upgradeTreasureCove();
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const coveModel = graphics3D.towerMeshes.get(mine);
              const converted = mine.specialization === "treasureCove" && mine.level === 2 && mine.spent === 765 && state.gold === goldBeforeUpgrade - TREASURE_COVE_COST;
              const detailedCoveModel = coveModel.userData.treasureCove === true && coveModel.userData.coveMinerals.length >= 6 && coveModel.userData.workers.length === 3;
              const coveUi = document.getElementById("selectedName").textContent === "Treasure Cove" && document.getElementById("damageStat").textContent === "50% relic / round" && document.getElementById("killsLabel").textContent === "Relics unearthed" && treasureCoveRelicChance(mine) === .5;

              Math.random = () => 0;
              const inventoryBefore = state.inventory.length;
              const goldBeforeExcavation = state.gold;
              const producedOnSuccessfulRoll = rollTreasureCoveRoundRelics();
              const successfulRoundRoll = producedOnSuccessfulRoll === 1 && state.inventory.length === inventoryBefore + 1 && state.inventory.at(-1) === "sword" && mine.relicsExcavated === 1 && state.gold === goldBeforeExcavation && mine.goldMined === 0;
              Math.random = () => .5;
              const producedOnFailedRoll = rollTreasureCoveRoundRelics();
              const failedRoundRoll = producedOnFailedRoll === 0 && state.inventory.length === inventoryBefore + 1 && mine.relicsExcavated === 1;
              return lockedUntilStaffed && threeWorkers && upgradeOptionAppears && threeWorkersVisible && converted && detailedCoveModel && coveUi && successfulRoundRoll && failedRoundRoll;
            } catch (error) {
              return "Treasure Cove error: " + (error.stack || error.message);
            } finally {
              Math.random = originalRandom;
            }
          })(),
          incomeScaling: (() => {
            try {
              resetGame();
              const startingGoldUnchanged = state.gold === 250;
              const scaledPayouts = Array.from({ length: 10 }, () => awardGold(1));
              const fractionsCarryForward = scaledPayouts.reduce((total, payout) => total + payout, 0) === 3 && state.gold === 253 && Math.abs(state.goldIncomeRemainder - .45) < .001;

              resetGame();
              spawnEnemy("goblin");
              const rewardTarget = state.enemies[0];
              rewardTarget.hp = 1;
              const rewardOwner = { type: "archer", kills: 0 };
              damageEnemy(rewardTarget, 10, rewardOwner, "physical");
              const killRewardIncrease = state.gold === 252 && Math.abs(state.goldIncomeRemainder - .76) < .001;

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "mine";
              placeTower(1, 1);
              const mine = state.towers[0];
              hireWorker();
              const preProductionGold = state.gold;
              state.wave = 1;
              state.waveActive = true;
              state.spawnQueue = [{ type: "goblin", gap: 999 }];
              state.spawnTimer = 999;
              update(6.01);
              const noContinuousIncome = state.gold === preProductionGold && mine.goldMined === 0;
              state.spawnQueue = [];
              update(.01);
              const mineRoundPayout = state.gold - preProductionGold === 36 && mine.goldMined === 15 && mine.incomeRemainder === 0 && !state.waveActive;

              resetGame();
              state.wave = 1;
              state.waveActive = true;
              update(.01);
              const waveBonusRestored = state.gold === 271 && state.goldIncomeRemainder === 0;
              return GOLD_INCOME_RATE === .345 && MINE_GOLD_PER_WORKER_PER_ROUND === 15 && towerTypes.mine.cost === 150 && startingGoldUnchanged && fractionsCarryForward && killRewardIncrease && noContinuousIncome && mineRoundPayout && waveBonusRestored;
            } catch (error) {
              return "Income scaling error: " + (error.stack || error.message);
            }
          })(),
          themedEvents: (() => {
            try {
              const eventWaves = Object.keys(waveEvents).map(Number);
              const cadenceCorrect = eventWaves.join(",") === "6,12,18,24,30,36";
              const eventTypes = eventWaves.map(wave => waveEvents[wave].type);
              const miniBossTypes = eventWaves.map(wave => waveEvents[wave].bossType);
              const themesCorrect = eventTypes.join(",") === "pirate,werewolf,viking,wraith,demon,thief";
              const bossesCorrect = miniBossTypes.join(",") === "davyjones,moonalpha,longship,covenwitch,riftlord,thiefleader" && miniBossTypes.every(type => enemyTypes[type].miniBoss);
              const allHaveFloods = eventWaves.every(wave => {
                const event = waveEvents[wave];
                return event.units.filter(unit => unit.type === event.type).length >= 14 && event.units.filter(unit => unit.type === event.bossType).length === 1;
              });

              resetGame();
              state.eventOrder = [0, 1, 2, 3, 4, 5];
              state.wave = 5;
              updateUI();
              const previewWorks = document.querySelector("#nextWaveText").textContent.includes("Pirate Raid") &&
                document.querySelector("#wavePreview .event-marker")?.textContent === "EVENT" &&
                document.querySelector("#wavePreview .enemy-pip.pirate")?.textContent === "P14" &&
                document.querySelector("#wavePreview .enemy-pip.davyjones")?.textContent === "DJ1";
              const normalCount = waves[5].units.length;
              startWave();
              const queueCombined = state.activeEvent?.name === "Pirate Raid" && state.spawnQueue.length === normalCount + 16 &&
                state.spawnQueue[2]?.type === "pirate" && state.spawnQueue.some(unit => unit.type === "ogre") && state.spawnQueue.some(unit => unit.type === "davyjones") && state.spawnQueue.some(unit => unit.type === "merchant");

              resetGame();
              eventTypes.forEach((type, index) => {
                spawnEnemy(type);
                const enemy = state.enemies[index];
                enemy.x = 120 + index * 55;
                enemy.y = 120;
                enemy.speed = 0;
              });
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const modelsRendered = state.enemies.every(enemy => {
                const model = graphics3D.enemyMeshes.get(enemy);
                const bar = graphics3D.enemyBars.get(enemy);
                return model?.userData.eventModel === enemy.type && Number.isFinite(bar?.scale.x) && bar.scale.x > 0;
              });

              resetGame();
              miniBossTypes.forEach((type, index) => {
                spawnEnemy(type);
                const enemy = state.enemies[index];
                enemy.x = 120 + index * 65;
                enemy.y = 120;
                enemy.speed = 0;
              });
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const miniBossModelsRendered = state.enemies.every(enemy => {
                const model = graphics3D.enemyMeshes.get(enemy);
                const bar = graphics3D.enemyBars.get(enemy);
                return enemy.isMiniBoss && !enemy.isBoss && model?.userData.miniBossModel === enemy.type && Number.isFinite(bar?.scale.x) && bar.scale.x > .8;
              });

              resetGame();
              state.wave = 23;
              spawnEnemy("covenwitch");
              const witch = state.enemies[0];
              witch.speed = 0;
              update(3.51);
              update(4.51);
              update(4.51);
              const witchSummons = witch.summonsRemaining === 0 && state.enemies.filter(enemy => enemy.type === "wraith").length === 6;

              resetGame();
              state.wave = 23;
              state.gold = 9999;
              state.selectedBuild = "barracks";
              placeTower(1, 1);
              const barracks = state.towers[0];
              const rangedVictims = [...state.knights];
              spawnEnemy("covenwitch");
              const rangedWitch = state.enemies[0];
              rangedWitch.x = barracks.x + 110;
              rangedWitch.y = barracks.y;
              rangedWitch.pathIndex = 2;
              rangedWitch.speed = 0;
              rangedWitch.rangedCooldown = 0;
              rangedWitch.summonCooldown = 99;
              damageEnemy(rangedWitch, 1, barracks, "physical", rangedVictims[0]);
              update(.01);
              const witchProjectile = state.projectiles.find(projectile => projectile.type === "witchMagic" && projectile.hostile);
              graphics3D.render(state, hoverCell, canPlace, towerStats);
              const projectileRendered = Boolean(witchProjectile && graphics3D.projectileMeshes.get(witchProjectile)?.userData.witchMagic);
              update(.6);
              const witchRangedArea = projectileRendered && !state.projectiles.includes(witchProjectile) && rangedVictims.length >= 2 && rangedVictims.every(unit => !unit.alive && unit.hp === 0);

              resetGame();
              state.gold = 9999;
              state.selectedBuild = "ogre";
              placeTower(1, 1);
              const ogreTower = state.towers[0];
              spawnEnemy("davyjones");
              const davy = state.enemies[0];
              davy.x = ogreTower.x + 80;
              davy.y = ogreTower.y;
              davy.pathIndex = 2;
              davy.speed = 0;
              const davyHealth = davy.hp;
              ogreTower.cooldown = 0;
              update(.01);
              const miniBossThrowImmune = !davy.thrown && davy.hp < davyHealth;

              resetGame();
              state.wave = 5;
              startWave();
              state.spawnQueue = [];
              state.enemies = [];
              update(.01);
              const eventClears = !state.waveActive && state.activeEvent === null;
              return cadenceCorrect && themesCorrect && bossesCorrect && allHaveFloods && previewWorks && queueCombined && modelsRendered && miniBossModelsRendered && witchSummons && witchRangedArea && miniBossThrowImmune && eventClears;
            } catch (error) {
              return "Themed event error: " + (error.stack || error.message);
            }
          })(),
          passiveTree: (() => {
            try {
              resetGame();
              openPassiveTree("menu");
              const branches = document.querySelectorAll("#passiveTreeBranches .passive-branch").length;
              const nodes = document.querySelectorAll("#passiveTreeBranches .passive-node").length;
              const resources = ["emerald", "sapphire", "ruby"].every(type => document.querySelector("#passiveResourceList .passive-resource." + type));
              const visible = !document.querySelector("#passiveTreeModal").classList.contains("hidden");
              const stage = document.querySelector("#passiveTreeStage");
              const beforeScroll = stage.scrollTop;
              stage.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true }));
              const wheelScrollsTree = stage.scrollTop > beforeScroll;
              const firstNode = document.querySelector("#passiveTreeBranches .passive-node");
              const nodeRect = firstNode.getBoundingClientRect();
              const compactSquares = firstNode.childElementCount === 1 && nodeRect.width <= 44 && Math.abs(nodeRect.width - nodeRect.height) < 1;
              firstNode.dispatchEvent(new Event("mouseenter"));
              const tooltip = document.querySelector("#passiveNodeTooltip");
              const hoverDetails = !tooltip.classList.contains("hidden") && tooltip.textContent.includes("Keen Fletching") && tooltip.textContent.includes("Royal Archer damage");
              closePassiveTree();
              const returnedToMenu = !document.querySelector("#mainMenu").classList.contains("hidden");
              return branches === 9 && nodes === 27 && resources && visible && wheelScrollsTree && compactSquares && hoverDetails && returnedToMenu;
            } catch (error) {
              return "Passive tree error: " + (error.stack || error.message);
            }
          })()
        })`);
        const ok = result.necronomiconUpgrade === true && result.sandboxMode === true && result.thiefLeader === true && result.cannonDefense === true && result.knightDefense === true && result.knightPaths === true && result.title === "Stonewatch Keep" && result.hasCanvas && result.hasThree && result.nonGlowingGraphics === true &&
          result.hasGraphics && result.hasWheelZoom && result.hasCameraReset && result.speedHotkey === true && result.towerCards >= 10 && result.menuModes === true && result.supportCastle === true && result.ufoDefense === true && result.ufoPaths === true && result.bossSummons === true && result.bossBarracksRetaliation === true && result.monsterIndex === true && result.treeObstacles === true && result.archerVolley === true && result.archerPaths === true && result.ballistaPaths === true && result.vampireDrain === true && result.vampirePaths === true && result.ghostFear === true && result.damageTypes === true && result.combatBalance === true && result.arcaneWizard === true && result.placementScaling === true && result.ogrePaths === true && result.barracksPaths === true && result.dragonFire === true && result.bossRoster === true && result.yetiBoss === true && result.campaignWaves === true && result.merchantEscort === true && result.merchantRelicStore === true && result.relicTiers === true && result.uniqueRelic === true && result.umbralRelic === true && result.treasureCove === true && result.incomeScaling === true && result.themedEvents === true && result.passiveTree === true;
        finishSmokeTest(ok ? 0 : 1, { ok, ...result });
      } catch (error) {
        finishSmokeTest(1, { ok: false, error: error.message });
      }
    });
  } else {
    mainWindow.once("ready-to-show", () => mainWindow.show());
  }

  mainWindow.on("closed", () => { mainWindow = null; });
  mainWindow.loadFile(path.join(__dirname, "index.html"));
}

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
