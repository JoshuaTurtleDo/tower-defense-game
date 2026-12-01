"use strict";

// Editable tower, enemy, campaign-wave, event, and endless-mode definitions.

const towerTypes = {
  cannon: { name: "Royal Cannon", cost: 200, range: 128, damage: 60, damageType: "physical", cooldown: 2.5, projectileSpeed: 380, color: "#f5af58", splash: CELL, emblem: "◉", className: "cannon-emblem" },
  archer: { name: "Royal Archers", cost: 70, range: 145, damage: 16.8, rifleDamageMultiplier: 2.365, slingshooterDamage: 120, damageType: "physical", cooldown: 1.35, projectileSpeed: 480, color: "#d6d19c", splash: 0, emblem: "➶", className: "archer-emblem" },
  mage: { name: "Royal Wizard", cost: 130, upgradeCostMultiplier: .9, range: 128, damage: 35, damageType: "magic", cooldown: 1.15, projectileSpeed: 330, color: "#a788eb", splash: 62, arcaneDamageMultiplier: 1.2, arcaneBounceCount: 5, arcaneBounceDamageRatio: .2, arcaneBounceRange: CELL * .5, arcaneBounceSpeed: 460, frostSplashRadius: CELL, frostSlowStrength: .38, frostSlowDuration: 2.75, emblem: "✦", className: "mage-emblem" },
  ballista: { name: "Royal Ballista", cost: 160, upgradeCostMultiplier: .9, range: 215, damage: 120, zeusDamage: 350, damageType: "physical", cooldown: 2.05, projectileSpeed: 650, color: "#e5a654", splash: 0, flameBurnRatio: .5, flameBurnDuration: 2, shockDuration: 3, shockDamageTakenMultiplier: 1.1, shockStunDuration: .2, emblem: "✧", className: "ballista-emblem" },
  knight: { name: "Medieval Knight", cost: 150, range: CELL * 1.25, damage: 68, damageType: "physical", cooldown: 1.25, projectileSpeed: 0, color: "#b9c8cf", splash: 0, emblem: "♞", className: "knight-emblem" },
  barracks: { name: "Royal Barracks", cost: 135, range: 138, damage: 12, damageType: "physical", cooldown: .85, projectileSpeed: 0, color: "#b9c8cf", splash: 0, evolvedBoomersCost: 360, evolvedBoomersDamage: 150, evolvedBoomersRadius: CELL * .5, evolvedBoomersGooDuration: 5, emblem: "⚔", className: "barracks-emblem" },
  ogre: { name: "Stoneback Ogre", cost: 150, range: 132, damage: 200, damageType: "physical", cooldown: 3.8, projectileSpeed: 0, color: "#8e8050", splash: 0, knockback: 150, warriorDamage: 1200, warriorCooldown: 3, warriorHp: 900, warriorAttackTargets: 6, warriorBlockers: 10, warriorStunDuration: 1, warriorRetreatHealth: 450, warriorRetreatDuration: 6, warriorRespawnDuration: 15, stoneDamage: 960, stoneSplashDamage: 600, stoneSplash: CELL, stoneCooldown: 3, stoneProjectileSpeed: 315, emblem: "✊", className: "ogre-emblem" },
  ghost: { name: "Dread Ghost", cost: 175, range: 145, damage: 0, damageType: "control", cooldown: 3.8, projectileSpeed: 0, color: "#9be3d6", splash: 0, fearDuration: 2, fearCount: 1, bossFearCooldown: 8, emblem: "◉", className: "ghost-emblem" },
  vampire: { name: "Crimson Vampire", cost: 175, range: 142, damage: 72, damageType: "magic", cooldown: 2.85, projectileSpeed: 0, color: "#c83645", splash: 0, emblem: "♠", className: "vampire-emblem" },
  ufo: { name: "Alien UFO", cost: 700, range: 185, damage: 24, damageType: "magic", cooldown: .3, projectileSpeed: 1100, color: "#52ff78", splash: 0, twinLaserColor: "#ff4e68", massiveDamageMultiplier: 3.3, massiveCooldownMultiplier: 4.4, massiveSplash: 105, emblem: "⌁", className: "ufo-emblem" },
  castle: { name: "Tiny Castle", cost: 600, range: CELL * Math.SQRT2, damage: 0, damageType: "support", cooldown: 1, projectileSpeed: 0, color: "#e5c66f", splash: 0, emblem: "♜", className: "castle-emblem" },
  mine: { name: "Gold Mine", cost: 150, range: 0, damage: 0, damageType: "economy", cooldown: 1, projectileSpeed: 0, color: "#e2b84f", splash: 0, emblem: "⚒", className: "mine-emblem" }
};

const elfArcherPath = { rangeMultiplier: 1.18, bowHeightMultiplier: 1.24, trailColor: "#70cfb2" };
const elfHuntress = {
  cost: 900, damageMultiplier: 1.8, cooldownMultiplier: 1.15, projectileSpeed: 440,
  maxHits: 5, hitRadius: 16, launchDistance: 12, color: "#8ddc68"
};

const knightPaths = {
  runeblade: { name: "Runeblade Knight", magicDamageRatio: .5 },
  swordthrower: { name: "Swordthrower", range: CELL * 3, projectileSpeed: 560 },
  // 1.95 / 1.3 matches Runeblade's 1.5x raw DPS, with heavier, half-magic hits.
  skeleton: { name: "Skeleton Knight", damageMultiplier: 1.95, cooldownMultiplier: 1.3, magicDamageShare: .5, swingDuration: .64 }
};

// Permanent level-five cannon choices; values precede relic/castle bonuses.
const necronomicon = {
  cost: 1050, rangeMultiplier: 1.5, cooldownMultiplier: 3,
  duration: 3, tickInterval: .5, castDuration: .48, projectileSpeed: 420, color: "#82e451"
};

const cannonPaths = {
  mortar: { name: "Royal Mortar", costMultiplier: 1.25, damage: 800, cooldown: 5, range: CELL * 3, splash: CELL * 2.5, flightDuration: 2.2, arcHeight: 3.5 },
  golden: { name: "Golden Cannon", costMultiplier: 1.5, damage: 435, cooldown: 1.6, range: CELL * 2.2, splash: CELL * 1.3 }
};

const BOSS_SUMMON_UNLOCK_WAVE = 20;
const bossSummonDefaults = { bossSummonInterval: 15, bossSummonCount: 5, bossSummonHealthScale: .02, bossSummonDamageScale: .05 };

const enemyTypes = {
  thief: { name: "Hooded Thief", hp: 155, speed: 66, reward: 18, damage: 2, color: "#66547b", physicalResistance: .12, magicResistance: .08, symbol: "T", scale: 1.04, barWidth: 34, barOffset: 31 },
  // Existing event bosses average 1,260 base HP; the leader has 70% of that.
  thiefleader: { ...bossSummonDefaults, name: "Thief Leader", hp: 882, theftInterval: 5, theftRate: .01, speed: 43, reward: 130, damage: 5, color: "#79618f", physicalResistance: .18, magicResistance: .18, symbol: "TL", scale: 1.5, barWidth: 57, barOffset: 47, modelScale: 1.5, miniBoss: true },
  goblin: { name: "Goblin", hp: 48, speed: 78, reward: 8, damage: 1, color: "#66833e", physicalResistance: 0, magicResistance: 0, symbol: "G", scale: .82, barWidth: 27, barOffset: 23 },
  skeleton: { name: "Skeleton", hp: 88, speed: 59, reward: 11, damage: 1, color: "#d8d0b7", physicalResistance: 0, magicResistance: .25, symbol: "☠", scale: .94, barWidth: 30, barOffset: 27 },
  orc: { name: "Armored Orc", hp: 178, speed: 43, reward: 17, damage: 2, color: "#536f3c", physicalResistance: .3, magicResistance: .1, symbol: "O", scale: 1.08, barWidth: 35, barOffset: 30 },
  ogre: { name: "Ogre", hp: 340, speed: 31, reward: 31, damage: 3, color: "#7b7045", physicalResistance: .4, magicResistance: .05, symbol: "Ω", scale: 1.34, barWidth: 43, barOffset: 35 },
  dragon: { ...bossSummonDefaults, name: "Ancient Dragon", hp: 2160, speed: 34, reward: 130, damage: 8, color: "#9b382d", physicalResistance: .22, magicResistance: .35, symbol: "D", scale: 1.65, barWidth: 58, barOffset: 43, modelScale: 1.25, boss: true },
  horseman: { ...bossSummonDefaults, name: "Headless Horseman", hp: 3240, speed: 38, reward: 220, damage: 12, color: "#6a8d83", physicalResistance: .32, magicResistance: .48, symbol: "H", scale: 2.05, barWidth: 72, barOffset: 55, modelScale: 1.35, boss: true },
  cyclops: { ...bossSummonDefaults, name: "Titan Cyclops", hp: 4860, speed: 25, reward: 360, damage: 16, color: "#806f4d", physicalResistance: .48, magicResistance: .18, symbol: "C", scale: 2.35, barWidth: 82, barOffset: 62, modelScale: 1.5, boss: true },
  yeti: { ...bossSummonDefaults, name: "Glacier Yeti", hp: 7290, speed: 22, reward: 520, damage: 24, color: "#b9e8ef", physicalResistance: .42, magicResistance: .52, symbol: "Y", scale: 2.7, barWidth: 92, barOffset: 70, modelScale: 1.68, snowballInterval: 5, snowballRange: CELL, snowballSpeed: 260, defenseFreezeDuration: 8, boss: true },
  merchant: { name: "Event Merchant", hp: 624, speed: 52.5, reward: 160, damage: 1, color: "#b7803d", physicalResistance: .1, magicResistance: .1, symbol: "$", scale: 1.12, barWidth: 40, barOffset: 34, modelScale: 1.08, ignoresBarracks: true },
  pirate: { name: "Pirate Cutthroat", hp: 105, speed: 62, reward: 13, damage: 1, color: "#8f3530", physicalResistance: .08, magicResistance: 0, symbol: "P", scale: .96, barWidth: 31, barOffset: 27 },
  werewolf: { name: "Moonfang Werewolf", hp: 155, speed: 72, reward: 18, damage: 2, color: "#635b55", physicalResistance: .12, magicResistance: .08, symbol: "W", scale: 1.05, barWidth: 34, barOffset: 30 },
  viking: { name: "Frost Viking", hp: 225, speed: 46, reward: 25, damage: 2, color: "#527184", physicalResistance: .3, magicResistance: .05, symbol: "V", scale: 1.08, barWidth: 36, barOffset: 31 },
  wraith: { name: "Spectral Wraith", hp: 290, speed: 53, reward: 31, damage: 2, color: "#6cb5ad", physicalResistance: .05, magicResistance: .5, symbol: "R", scale: 1.08, barWidth: 37, barOffset: 33 },
  demon: { name: "Rift Demon", hp: 375, speed: 41, reward: 40, damage: 3, color: "#a13a43", physicalResistance: .25, magicResistance: .3, symbol: "I", scale: 1.16, barWidth: 41, barOffset: 35 },
  davyjones: { ...bossSummonDefaults, name: "Davy Jones", hp: 850, speed: 37, reward: 95, damage: 5, color: "#386d69", physicalResistance: .24, magicResistance: .3, symbol: "DJ", scale: 1.45, barWidth: 54, barOffset: 44, modelScale: 1.45, miniBoss: true },
  moonalpha: { ...bossSummonDefaults, name: "Moonfang Alpha", hp: 1100, speed: 58, reward: 120, damage: 5, color: "#9b938d", physicalResistance: .3, magicResistance: .18, symbol: "A", scale: 1.5, barWidth: 57, barOffset: 46, modelScale: 1.5, miniBoss: true },
  longship: { ...bossSummonDefaults, name: "Viking Longship", hp: 1350, speed: 29, reward: 145, damage: 6, color: "#725037", physicalResistance: .42, magicResistance: .08, symbol: "S", scale: 1.75, barWidth: 64, barOffset: 52, modelScale: 1.72, miniBoss: true },
  covenwitch: { ...bossSummonDefaults, name: "Coven Witch", hp: 1200, speed: 35, reward: 155, damage: 5, color: "#7558a5", physicalResistance: .12, magicResistance: .58, symbol: "✦", scale: 1.48, barWidth: 57, barOffset: 48, modelScale: 1.48, miniBoss: true },
  riftlord: { ...bossSummonDefaults, name: "Rift Overlord", hp: 1800, speed: 27, reward: 210, damage: 8, color: "#7d202b", physicalResistance: .4, magicResistance: .4, symbol: "R", scale: 1.85, barWidth: 70, barOffset: 57, modelScale: 1.78, miniBoss: true }
};

const waves = [
  { name: "Goblin Scouts", units: sequence("goblin", 8, .7) },
  { name: "Grinning Horde", units: mix([["goblin", 11], ["skeleton", 3]], .58) },
  { name: "The Restless Dead", units: mix([["skeleton", 8], ["goblin", 8]], .58) },
  { name: "Orc Vanguard", units: mix([["orc", 5], ["goblin", 10], ["skeleton", 4]], .58) },
  { name: "Bone and Iron", units: mix([["skeleton", 11], ["orc", 7], ["goblin", 6]], .48) },
  { name: "Ogres at the Gate", units: mix([["ogre", 3], ["goblin", 12], ["skeleton", 8]], .52) },
  { name: "The Green Tide", units: mix([["orc", 11], ["ogre", 4], ["goblin", 14]], .42) },
  { name: "Graveborn Legion", units: mix([["skeleton", 18], ["orc", 10], ["ogre", 5]], .38) },
  { name: "Monstrous Siege", units: mix([["ogre", 8], ["orc", 15], ["skeleton", 14], ["goblin", 10]], .34) },
  { name: "Wrath of the Dragon", units: mix([["goblin", 10], ["skeleton", 10], ["orc", 9], ["ogre", 5], ["dragon", 1]], .46) },
  { name: "Ashen Reinforcements", units: mix([["goblin", 18], ["skeleton", 12], ["orc", 8]], .34) },
  { name: "Bonewind Host", units: mix([["skeleton", 22], ["orc", 10], ["goblin", 10]], .32) },
  { name: "Ironjaw Raiders", units: mix([["orc", 16], ["goblin", 18], ["ogre", 4]], .31) },
  { name: "Tombroad March", units: mix([["skeleton", 24], ["ogre", 6], ["orc", 12]], .30) },
  { name: "Siegebreakers", units: mix([["ogre", 10], ["orc", 18], ["goblin", 15]], .29) },
  { name: "Nightfall Horde", units: mix([["goblin", 22], ["skeleton", 20], ["orc", 14], ["ogre", 8]], .28) },
  { name: "Heavy Footfall", units: mix([["ogre", 14], ["orc", 22], ["skeleton", 18]], .28) },
  { name: "Legion of the Barrow", units: mix([["skeleton", 28], ["orc", 24], ["ogre", 12], ["goblin", 16]], .27) },
  { name: "Heralds of Flame", units: mix([["ogre", 16], ["orc", 26], ["skeleton", 22], ["goblin", 20]], .26) },
  { name: "Ride of the Headless Horseman", units: mix([["goblin", 18], ["skeleton", 20], ["orc", 18], ["ogre", 10], ["horseman", 1]], .34) },
  { name: "Ruinous Vanguard", units: mix([["goblin", 26], ["skeleton", 22], ["orc", 20], ["ogre", 10]], .25) },
  { name: "Endless Bones", units: mix([["skeleton", 36], ["orc", 22], ["ogre", 12]], .24) },
  { name: "Iron and Fang", units: mix([["orc", 30], ["goblin", 28], ["ogre", 14]], .24) },
  { name: "Giants of the Mire", units: mix([["ogre", 20], ["orc", 28], ["skeleton", 24]], .23) },
  { name: "The Dread Host", units: mix([["goblin", 32], ["skeleton", 30], ["orc", 26], ["ogre", 16]], .23) },
  { name: "March of Ash", units: mix([["skeleton", 34], ["orc", 32], ["ogre", 18], ["goblin", 26]], .22) },
  { name: "The Crushing Tide", units: mix([["orc", 36], ["ogre", 22], ["skeleton", 28]], .22) },
  { name: "No Dawn Comes", units: mix([["goblin", 36], ["skeleton", 36], ["orc", 32], ["ogre", 20]], .21) },
  { name: "The Last Siege", units: mix([["ogre", 26], ["orc", 40], ["skeleton", 34], ["goblin", 30]], .21) },
  { name: "Doom of the Titan Cyclops", units: mix([["goblin", 30], ["skeleton", 30], ["orc", 34], ["ogre", 22], ["cyclops", 1]], .30) },
  { name: "After the Titan", units: mix([["goblin", 40], ["skeleton", 36], ["orc", 34], ["ogre", 20]], .21) },
  { name: "Frozen Graves", units: mix([["skeleton", 44], ["orc", 38], ["ogre", 22], ["goblin", 30]], .20) },
  { name: "Ironfrost Advance", units: mix([["orc", 44], ["goblin", 40], ["skeleton", 36], ["ogre", 24]], .20) },
  { name: "Mammoth Footfalls", units: mix([["ogre", 28], ["orc", 44], ["skeleton", 40], ["goblin", 34]], .20) },
  { name: "Whiteout Horde", units: mix([["goblin", 46], ["skeleton", 44], ["orc", 40], ["ogre", 26]], .19) },
  { name: "Raiders in the Snow", units: mix([["orc", 46], ["ogre", 28], ["skeleton", 42], ["goblin", 40]], .19) },
  { name: "Glacial Vanguard", units: mix([["ogre", 30], ["orc", 48], ["skeleton", 44], ["goblin", 42]], .19) },
  { name: "The Howling Pass", units: mix([["skeleton", 50], ["orc", 48], ["ogre", 32], ["goblin", 44]], .18) },
  { name: "Beneath the Avalanche", units: mix([["ogre", 36], ["orc", 52], ["skeleton", 48], ["goblin", 46]], .18) },
  { name: "Wrath of the Glacier Yeti", units: mix([["viking", 30], ["goblin", 38], ["skeleton", 40], ["orc", 42], ["ogre", 28], ["yeti", 1]], .27) }
];

const waveEvents = {
  6: { name: "Pirate Raid", description: "Cutthroats pour ashore under Davy Jones and an opportunistic Merchant.", type: "pirate", bossType: "davyjones", units: [...sequence("pirate", 14, .2), { type: "davyjones", gap: .72 }, { type: "merchant", gap: .55 }] },
  12: { name: "Moonlit Hunt", description: "A moonfang pack races behind its enormous Alpha and an opportunistic Merchant.", type: "werewolf", bossType: "moonalpha", units: [...sequence("werewolf", 14, .18), { type: "moonalpha", gap: .72 }, { type: "merchant", gap: .55 }] },
  18: { name: "Viking Invasion", description: "Frost Vikings drag a war longship down the road beside an opportunistic Merchant.", type: "viking", bossType: "longship", units: [...sequence("viking", 16, .19), { type: "longship", gap: .8 }, { type: "merchant", gap: .55 }] },
  24: { name: "Spectral Procession", description: "A Coven Witch summons more Wraiths while an opportunistic Merchant follows.", type: "wraith", bossType: "covenwitch", units: [...sequence("wraith", 18, .17), { type: "covenwitch", gap: .75 }, { type: "merchant", gap: .55 }] },
  30: { name: "Infernal Rift", description: "Rift Demons march beneath a gigantic Rift Overlord and an opportunistic Merchant.", type: "demon", bossType: "riftlord", units: [...sequence("demon", 20, .16), { type: "riftlord", gap: .85 }, { type: "merchant", gap: .55 }] },
  36: { name: "Thieves' Ambush", description: "Hooded thieves escort their Leader, who steals 1% of your gold every 5 seconds while alive. A Merchant follows.", type: "thief", bossType: "thiefleader", units: [...sequence("thief", 18, .18), { type: "thiefleader", gap: .75 }, { type: "merchant", gap: .55 }] }
};

const eventThemeCycle = Object.values(waveEvents);

function shuffledEventOrder(random = Math.random) {
  const order = eventThemeCycle.map((_, index) => index);
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

const CAMPAIGN_WAVE_COUNT = waves.length;

function scaleEndlessUnits(units, cycle) {
  if (cycle <= 0) return units.map(unit => ({ ...unit }));
  const extraRate = Math.min(1.8, cycle * .18);
  let extraCarry = 0;
  const result = [];
  for (const unit of units) {
    const copy = { ...unit, gap: Math.max(.11, unit.gap * Math.max(.62, 1 - cycle * .025)) };
    result.push(copy);
    const type = enemyTypes[unit.type];
    if (type.boss || type.miniBoss || unit.type === "merchant") continue;
    extraCarry += extraRate;
    while (extraCarry >= 1) {
      result.push({ ...copy });
      extraCarry--;
    }
  }
  return result;
}

function getWaveDefinition(waveNumber, mode = state?.gameMode || "campaign") {
  if (waveNumber <= CAMPAIGN_WAVE_COUNT) return waves[waveNumber - 1] || null;
  if (mode !== "endless") return null;
  const cycle = Math.floor((waveNumber - 1) / CAMPAIGN_WAVE_COUNT);
  const loopWave = (waveNumber - 1) % CAMPAIGN_WAVE_COUNT + 1;
  const template = waves[loopWave - 1];
  return {
    name: `Endless Cycle ${cycle + 1} — ${template.name}`,
    units: scaleEndlessUnits(template.units, cycle)
  };
}
function getWaveEvent(waveNumber, mode = state?.gameMode || "campaign") {
  if (waveNumber < 6 || waveNumber % 6 !== 0 || (waveNumber > CAMPAIGN_WAVE_COUNT && mode !== "endless")) return null;
  const cycle = Math.floor((waveNumber - 1) / CAMPAIGN_WAVE_COUNT);
  const eventIndex = waveNumber / 6 - 1;
  const order = state.eventOrder;
  const template = eventThemeCycle[order[eventIndex % order.length]];
  return {
    ...template,
    name: cycle > 0 ? `${template.name} • Endless Cycle ${cycle + 1}` : template.name,
    units: scaleEndlessUnits(template.units, cycle)
  };
}
