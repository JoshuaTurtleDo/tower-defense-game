"use strict";

// Permanent defense specialization choices and defense selling.

function chooseCannonPath(pathKey) {
  const tower = state.selectedTower;
  const path = cannonPaths[pathKey];
  const cost = cannonPathCost(tower, pathKey);
  if (!path || cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level = MAX_COMBAT_TOWER_LEVEL;
  tower.specialization = pathKey;
  tower.cooldown = 0;
  burst(tower.x, tower.y, pathKey === "golden" ? "#edc34d" : "#b7b5a6", 24);
  showAnnouncement(`${path.name} unlocked`);
  showInspectPanel(tower);
  updateUI();
}

function chooseGravestonePath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "barracks" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "graveyard";
  tower.summonTimer = 4;
  state.knights = state.knights.filter(unit => unit.owner !== tower);
  burst(tower.x, tower.y, "#79a861", 28);
  showAnnouncement("Gravestone Path unlocked — the dead will rise");
  showInspectPanel(tower);
  updateUI();
}

function evolvedBoomersCost(tower) {
  if (!tower || tower.type !== "barracks" || tower.specialization !== "graveyard" || tower.level !== MAX_COMBAT_TOWER_LEVEL || tower.evolvedBoomers) return null;
  return towerTypes.barracks.evolvedBoomersCost;
}

function upgradeEvolvedBoomers() {
  const tower = state.selectedTower;
  const cost = evolvedBoomersCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.evolvedBoomers = true;
  burst(tower.x, tower.y, "#75ff3d", 24);
  burst(tower.x, tower.y, "#caff62", 12);
  showAnnouncement("Evolved Boomers unlocked — fallen Zombies now erupt in toxic goo");
  showInspectPanel(tower);
  updateUI();
}
function chooseFrostPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "mage" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "frost";
  burst(tower.x, tower.y, "#8fe8f4", 26);
  showAnnouncement("Frost Path unlocked — group slowing enabled");
  showInspectPanel(tower);
  updateUI();
}

function chooseNightspawnPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "vampire" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "nightspawn";
  burst(tower.x, tower.y, "#b51d36", 30);
  showAnnouncement("Nightspawn Path unlocked — slain enemies will rise");
  showInspectPanel(tower);
  updateUI();
}

function chooseSlingshooterPath() {
  chooseArcherPath("slingshooters");
}

function chooseArcherPath(specialization) {
  const elves = specialization === "elves";
  if (!elves && specialization !== "slingshooters") return;
  const tower = state.selectedTower;
  if (!tower || tower.type !== "archer" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = specialization;
  tower.volleyShotsRemaining = 0;
  tower.volleyTimer = 0;
  burst(tower.x, tower.y, elves ? elfArcherPath.trailColor : "#c79a58", 28);
  showAnnouncement(elves ? "Elf Path unlocked — longbows reach farther" : "Slingshooter Path unlocked — boulders now damage groups");
  showInspectPanel(tower);
  updateUI();
}

function elfHuntressCost(tower) {
  return tower?.type === "archer" && tower.specialization === "elves" && tower.level === MAX_COMBAT_TOWER_LEVEL
    ? elfHuntress.cost : null;
}

function upgradeElfHuntress() {
  const tower = state.selectedTower;
  const cost = elfHuntressCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.specialization = "huntress";
  tower.volleyShotsRemaining = 0;
  tower.volleyTimer = 0;
  tower.archerShotTimers = [0, 0, 0];
  burst(tower.x, tower.y, elfHuntress.color, 26);
  showAnnouncement("Elf Huntress unlocked — arrows pierce up to five enemies");
  updateUI();
}

function chooseStoneThrowPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "ogre" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "stoneThrow";
  tower.cooldown = 0;
  tower.stoneThrowTimer = 0;
  state.knights = state.knights.filter(unit => unit.owner !== tower);
  tower.toggaUnit = null;
  burst(tower.x, tower.y, "#9d8d64", 30);
  showAnnouncement("StoneThrow Path unlocked — crushing boulders damage groups");
  showInspectPanel(tower);
  updateUI();
}

function chooseZeusBowPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "ballista" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "zeusBow";
  tower.cooldown = 0;
  burst(tower.x, tower.y, "#78cfff", 30);
  burst(tower.x, tower.y, "#fff4a8", 16);
  showAnnouncement("Zeus's Bow unlocked — lightning exposes and stuns its targets");
  showInspectPanel(tower);
  updateUI();
}

function chooseTwinLaserPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "ufo" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "twinlaser";
  burst(tower.x, tower.y, towerTypes.ufo.twinLaserColor, 30);
  showAnnouncement("Twin Laser Path unlocked — a red beam joins the green laser");
  showInspectPanel(tower);
  updateUI();
}

function chooseMassiveBeamPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "ufo" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "massivebeam";
  burst(tower.x, tower.y, "#b9ffd0", 34);
  showAnnouncement("Massive Beam Path unlocked — area laser online");
  showInspectPanel(tower);
  updateUI();
}

function chooseSwordthrowerPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "knight" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "swordthrower";
  tower.cooldown = 0;
  burst(tower.x, tower.y, "#c5d8e8", 24);
  showAnnouncement("Swordthrower unlocked — the Knight now hurls his blade at distant enemies");
  showInspectPanel(tower);
  updateUI();
}

function chooseSkeletonKnightPath() {
  const tower = state.selectedTower;
  if (!tower || tower.type !== "knight" || tower.level !== SPECIALIZATION_CHOICE_LEVEL) return;
  const cost = upgradeCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.level++;
  tower.specialization = "skeleton";
  tower.cooldown = 0;
  tower.attackSwing = 0;
  burst(tower.x, tower.y, "#d9d1b9", 24);
  showAnnouncement("Skeleton Knight unlocked — greatsword strikes deal half physical, half magic damage");
  showInspectPanel(tower);
  updateUI();
}

function necronomiconCost(tower) {
  if (tower?.type !== "knight" || tower.specialization !== "skeleton" || tower.level !== MAX_COMBAT_TOWER_LEVEL || tower.necronomicon) return null;
  return necronomicon.cost;
}

function upgradeNecronomicon() {
  const tower = state.selectedTower;
  const cost = necronomiconCost(tower);
  if (cost === null || state.gold < cost) return;
  state.gold -= cost;
  tower.spent += cost;
  tower.necronomicon = true;
  burst(tower.x, tower.y, necronomicon.color, 22);
  showAnnouncement("Necronomicon acquired — the Skeleton Knight can now cast a lingering hex");
  updateUI();
}

function sellTower() {
  const tower = state.selectedTower;
  if (!tower) return;
  state.gold += Math.round(tower.spent * .65);
  state.inventory.push(...(tower.items || []));
  state.towers = state.towers.filter(t => t !== tower);
  state.knights = state.knights.filter(knight => knight.owner !== tower);
  state.selectedTower = null;
  showBuildPanel();
  updateUI();
}
