"use strict";

// Target progress, projectile impacts, damage, death debris, particles, and match endings.

function enemyProgress(enemy) {
  return enemy.pathIndex * 1000 - Math.hypot(pathPoints[enemy.pathIndex]?.x - enemy.x || 0, pathPoints[enemy.pathIndex]?.y - enemy.y || 0);
}

function fireProjectile(tower, target, stats, archerIndex = null, overrides = {}) {
  const base = towerTypes[tower.type];
  const flamingBallista = tower.type === "ballista" && tower.specialization === "flameBazooka";
  const lightningBallista = tower.type === "ballista" && tower.specialization === "zeusBow";
  const projectileColor = overrides.color || (lightningBallista ? "#78d8ff" : flamingBallista ? "#ff7429" : tower.type === "mage" && tower.specialization === "frost" ? "#8fe8f4" : base.color);
  let variant = null;
  if (tower.type === "cannon") {
    variant = tower.specialization === "mortar" ? "mortarShell" : tower.specialization === "golden" ? "goldenCannonball" : "cannonball";
    tower.cannonFiredAt = performance.now();
    burst(tower.x + Math.cos(tower.angle) * 25, tower.y + Math.sin(tower.angle) * 25, "#ffd47a", 7);
  }
  if (tower.type === "archer") {
    variant = { slingshooters: "slingRock", riflemen: "rifle", elves: "elfArrow" }[tower.specialization] || "arrow";
  }
  else if (flamingBallista) variant = "flamingBolt";
  else if (lightningBallista) variant = "lightningBolt";
  else if (tower.type === "ufo") variant = tower.specialization === "massivebeam" ? "ufoMassiveLaser" : "ufoLaser";
  variant = overrides.variant || variant;
  const launchDistance = overrides.forwardOffset ?? 17;
  let originX = tower.x + Math.cos(tower.angle) * launchDistance;
  let originY = tower.y + Math.sin(tower.angle) * launchDistance;
  if (tower.type === "archer" && archerIndex !== null) {
    const formation = [{ lateral: -19, forward: -5 }, { lateral: 0, forward: 9 }, { lateral: 19, forward: -5 }][archerIndex];
    const forward = 17 + formation.forward;
    originX = tower.x + Math.cos(tower.angle) * forward - Math.sin(tower.angle) * formation.lateral;
    originY = tower.y + Math.sin(tower.angle) * forward + Math.cos(tower.angle) * formation.lateral;
  }
  if (overrides.sideOffset) {
    originX -= Math.sin(tower.angle) * overrides.sideOffset;
    originY += Math.cos(tower.angle) * overrides.sideOffset;
  }
  state.projectiles.push({
    x: originX,
    y: originY,
    target,
    owner: tower,
    type: tower.type,
    damage: overrides.damage ?? stats.damage,
    damageType: overrides.damageType || base.damageType,
    splash: overrides.splash ?? stats.splash,
    splashDamage: overrides.splashDamage ?? (tower.type === "cannon" ? stats.damage : undefined),
    speed: overrides.speed || stats.projectileSpeed || base.projectileSpeed,
    color: variant === "goldenCannonball" ? "#edc34d" : variant === "mortarShell" ? "#a9a699" : variant === "elfArrow" ? elfArcherPath.trailColor : projectileColor,
    variant,
    ...(variant === "mortarShell" ? {
      originX, originY, impactX: target.x, impactY: target.y,
      flightElapsed: 0, flightDuration: cannonPaths.mortar.flightDuration,
      height: .6, arcHeight: cannonPaths.mortar.arcHeight
    } : {}),
    dead: false
  });
}

function fireHuntressArrow(tower, stats) {
  const directionX = Math.cos(tower.angle);
  const directionY = Math.sin(tower.angle);
  state.projectiles.push({
    x: tower.x + directionX * elfHuntress.launchDistance,
    y: tower.y + directionY * elfHuntress.launchDistance,
    directionX, directionY,
    owner: tower,
    type: tower.type,
    variant: "huntressArrow",
    damage: stats.damage,
    damageType: "magic",
    speed: elfHuntress.projectileSpeed,
    color: elfHuntress.color,
    remainingRange: Math.max(0, stats.range - elfHuntress.launchDistance),
    pierced: new Set(),
    dead: false
  });
}

function advanceHuntressArrow(arrow, dt) {
  const distance = Math.min(arrow.remainingRange, arrow.speed * dt);
  const radiusSquared = elfHuntress.hitRadius ** 2;
  const impacts = [];
  // Sweep the full step so a fast shot still hits monsters in the order it reaches them.
  for (const enemy of state.enemies) {
    if (enemy.dead || enemy.reached || enemy.thrown || arrow.pierced.has(enemy)) continue;
    const x = enemy.x - arrow.x;
    const y = enemy.y - arrow.y;
    const along = x * arrow.directionX + y * arrow.directionY;
    const across = x * arrow.directionY - y * arrow.directionX;
    if (across ** 2 > radiusSquared) continue;
    const contactRadius = Math.sqrt(radiusSquared - across ** 2);
    if (along + contactRadius < 0 || along - contactRadius > distance) continue;
    impacts.push({ enemy, entry: Math.max(0, along - contactRadius) });
  }
  impacts.sort((first, second) => first.entry - second.entry);
  for (const { enemy } of impacts) {
    if (enemy.dead || enemy.reached) continue;
    arrow.pierced.add(enemy);
    damageEnemy(enemy, arrow.damage, arrow.owner, arrow.damageType);
    burst(enemy.x, enemy.y, elfHuntress.color, 8);
    if (arrow.pierced.size >= elfHuntress.maxHits) {
      arrow.dead = true;
      return;
    }
  }
  arrow.x += arrow.directionX * distance;
  arrow.y += arrow.directionY * distance;
  arrow.remainingRange -= distance;
  if (arrow.remainingRange <= 0) arrow.dead = true;
}

function nextArcaneBounceTarget(projectile, previousTarget) {
  const base = towerTypes.mage;
  const nearby = state.enemies.filter(enemy => enemy !== previousTarget && !enemy.dead && !enemy.reached && !enemy.thrown &&
    Math.hypot(enemy.x - previousTarget.x, enemy.y - previousTarget.y) <= base.arcaneBounceRange);
  const unvisited = nearby.filter(enemy => !projectile.arcaneVisitedTargets.includes(enemy));
  const candidates = unvisited.length ? unvisited : nearby;
  candidates.sort((a, b) =>
    Math.hypot(a.x - previousTarget.x, a.y - previousTarget.y) - Math.hypot(b.x - previousTarget.x, b.y - previousTarget.y) ||
    enemyProgress(b) - enemyProgress(a));
  return candidates[0] || null;
}

function beginArcaneBounce(projectile, primaryTarget) {
  const base = towerTypes.mage;
  projectile.x = primaryTarget.x;
  projectile.y = primaryTarget.y;
  projectile.variant = "arcaneBounce";
  projectile.damage *= base.arcaneBounceDamageRatio;
  projectile.splash = 0;
  projectile.splashDamage = 0;
  projectile.speed = base.arcaneBounceSpeed;
  projectile.bouncesRemaining = base.arcaneBounceCount;
  projectile.arcaneVisitedTargets = [primaryTarget];
  projectile.arcaneLastTarget = primaryTarget;
  projectile.target = nextArcaneBounceTarget(projectile, primaryTarget);
  return Boolean(projectile.target);
}

function continueArcaneBounce(projectile, target) {
  projectile.x = target.x;
  projectile.y = target.y;
  if (!projectile.arcaneVisitedTargets.includes(target)) projectile.arcaneVisitedTargets.push(target);
  projectile.bouncesRemaining--;
  if (projectile.bouncesRemaining <= 0) return false;
  projectile.arcaneLastTarget = target;
  projectile.target = nextArcaneBounceTarget(projectile, target);
  return Boolean(projectile.target);
}

function hitEnemy(projectile, target) {
  if (projectile.variant === "necronomiconHex") {
    applyNecronomiconHex(target, projectile);
    burst(target.x, target.y, projectile.color, 12);
    return false;
  }
  if (projectile.variant === "arcaneBounce") {
    burst(target.x, target.y, projectile.color, 7);
    damageEnemy(target, projectile.damage, projectile.owner, projectile.damageType);
    return continueArcaneBounce(projectile, target);
  }
  if (projectile.splash > 0) {
    burst(target.x, target.y, projectile.color, projectile.variant === "ufoMassiveLaser" ? 24 : projectile.variant === "ogreRock" ? 22 : 12);
    for (const enemy of state.enemies) {
      if (!enemy.dead && !enemy.reached && Math.hypot(enemy.x - target.x, enemy.y - target.y) <= projectile.splash) {
        const splashDamage = enemy === target ? projectile.damage : projectile.splashDamage ?? projectile.damage * .7;
        damageEnemy(enemy, splashDamage, projectile.owner, projectile.damageType);
        if (projectile.owner.type === "mage" && projectile.owner.specialization === "frost" && !enemy.dead) {
          applyFrostSlow(enemy);
        }
      }
    }
    if (projectile.owner.type === "mage" && projectile.owner.specialization === "arcane") {
      return beginArcaneBounce(projectile, target);
    }
  } else {
    if (projectile.variant === "ufoLaser" || projectile.variant === "ufoLaserRed" || projectile.variant === "ufoMassiveLaser") {
      const massive = projectile.variant === "ufoMassiveLaser";
      burst(target.x, target.y, projectile.color, massive ? 22 : 8);
      burst(target.x, target.y, massive ? "#e8fff0" : "#d6ffe0", massive ? 8 : 3);
    } else if (projectile.variant === "flamingBolt") {
      burst(target.x, target.y, "#ff5b20", 13);
      burst(target.x, target.y, "#ffd35a", 7);
    } else if (projectile.variant === "lightningBolt") {
      burst(target.x, target.y, "#78d8ff", 14);
      burst(target.x, target.y, "#fff4a8", 7);
    } else if (projectile.variant === "knightSpear") {
      burst(target.x, target.y, "#dce8ef", 9);
      burst(target.x, target.y, "#9baebe", 5);
    } else {
      burst(target.x, target.y, projectile.color, 4);
    }
    const damageDealt = damageEnemy(target, projectile.damage, projectile.owner, projectile.damageType);
    if (projectile.variant === "flamingBolt" && !target.dead) igniteEnemy(target, damageDealt, projectile.owner);
    if (projectile.variant === "lightningBolt" && !target.dead) shockEnemy(target, projectile.owner);
  }
  return false;
}

function applyFrostSlow(enemy) {
  enemy.slowStrength = Math.max(enemy.slowStrength, towerTypes.mage.frostSlowStrength);
  enemy.slowTimer = Math.max(enemy.slowTimer, towerTypes.mage.frostSlowDuration);
}

function damageEnemy(enemy, amount, owner, damageType = "physical", source = owner, options = {}) {
  if ((enemy.isBoss || enemy.isMiniBoss) && source?.owner?.type === "barracks") enemy.barracksProvoked = true;
  const resistance = damageType === "magic" ? enemy.magicResistance : damageType === "physical" ? enemy.physicalResistance : 0;
  const batMultiplier = enemy.batFormTimer > 0 ? DRACULA_BAT_DAMAGE_MULTIPLIER : 1;
  const shockMultiplier = enemy.shockTimer > 0 ? towerTypes.ballista.shockDamageTakenMultiplier : 1;
  const damageTakenMultiplier = batMultiplier * shockMultiplier;
  const actual = options.fixedDamage ? amount : amount * (1 - THREE.MathUtils.clamp(resistance || 0, 0, .8)) * damageTakenMultiplier;
  enemy.hp -= actual;
  if (state.towers.includes(owner) || state.towers.includes(source)) state.totalDamageDealt += Math.max(0, actual);
  enemy.lastDamageType = damageType;
  enemy.lastResistance = resistance || 0;
  enemy.lastDamageTakenMultiplier = damageTakenMultiplier;
  enemy.hitFlash = .09;
  if (enemy.hp <= 0 && !enemy.dead) {
    const merchantDefeated = enemy.type === "merchant";
    const bossDefeated = enemy.isBoss || enemy.isMiniBoss;
    enemy.dead = true;
    awardGold(enemy.reward);
    state.totalKills++;
    owner.kills++;
    if (owner.type === "vampire" && owner.specialization === "nightspawn" && source === owner && state.towers.includes(owner)) raiseVampireMinion(owner, enemy);
    spawnEnemyDebris(enemy);
    burst(enemy.x, enemy.y, "#e2b958", 9);
    if (state.selectedTower === owner) showInspectPanel(owner);
    updateUI();
    if (bossDefeated) recordBossDefeat(enemy);
    if (merchantDefeated) queueMerchantStore();
  }
  return actual;
}

function spawnEnemyDebris(enemy) {
  const palettes = {
    goblin: ["#729547", "#58733a", "#6b3529"],
    skeleton: ["#d9d1b9", "#bcb49f", "#6f6b62"],
    orc: ["#587741", "#3d4244", "#2f3828"],
    ogre: ["#81754a", "#5f5839", "#4f3522"],
    dragon: ["#9c372d", "#63251f", "#d7aa48"],
    horseman: ["#a7d3c5", "#4b6862", "#ef8a32"],
    cyclops: ["#887653", "#5a4933", "#b58a3d"],
    yeti: ["#d9f1ef", "#8fc9d4", "#315d70", "#8ee8ff"],
    merchant: ["#7d382c", "#d49a45", "#315c58", "#d8bd79"],
    thief: ["#41434a", "#755381", "#4a2c1b"],
    thiefleader: ["#32233f", "#755381", "#e1aa3d"],
    pirate: ["#913732", "#d7c39b", "#3c2720"],
    werewolf: ["#69605a", "#3d3835", "#c3b49a"],
    viking: ["#56778b", "#c2b99f", "#7b5233"],
    wraith: ["#83c8bd", "#447e78", "#c2fff0"],
    demon: ["#a53b44", "#562229", "#ef7e3b"],
    davyjones: ["#3a7770", "#33241f", "#b38b47"],
    moonalpha: ["#aaa29a", "#4f4a47", "#d7c7a5"],
    longship: ["#765036", "#39271d", "#ae4035"],
    covenwitch: ["#7657a3", "#312442", "#9de7d8"],
    riftlord: ["#7e202c", "#36131a", "#f06a36"]
  };
  const counts = { goblin: 9, skeleton: 11, orc: 13, ogre: 16, dragon: 24, horseman: 28, cyclops: 32, yeti: 38, merchant: 15, pirate: 11, werewolf: 13, viking: 14, wraith: 13, demon: 16, davyjones: 22, moonalpha: 23, longship: 26, covenwitch: 22, riftlord: 28 };
  const heights = { goblin: .34, skeleton: .43, orc: .5, ogre: .63, dragon: .82, horseman: 1.05, cyclops: 1.15, yeti: 1.28, merchant: .68, pirate: .44, werewolf: .52, viking: .54, wraith: .58, demon: .66, davyjones: .85, moonalpha: .9, longship: .72, covenwitch: .88, riftlord: 1.05 };
  const palette = palettes[enemy.type] || palettes.goblin;
  const count = counts[enemy.type] || 10;
  const baseHeight = heights[enemy.type] || .4;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const isBoss = enemy.isBoss || enemy.isMiniBoss;
    const speed = 14 + Math.random() * (isBoss ? 52 : 36);
    const size = 2.6 + Math.random() * (isBoss ? 4.8 : 3.4);
    const blockWorldSize = .035 + size * .006;
    state.particles.push({
      kind: "debris",
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      height: .2 + Math.random() * baseHeight,
      groundHeight: .15 + blockWorldSize / 2,
      verticalVelocity: 1.35 + Math.random() * (isBoss ? 3.2 : 2.35),
      rotationX: Math.random() * Math.PI,
      rotationY: Math.random() * Math.PI,
      rotationZ: Math.random() * Math.PI,
      spinX: (Math.random() - .5) * 10,
      spinY: (Math.random() - .5) * 10,
      spinZ: (Math.random() - .5) * 10,
      settled: false,
      groundTimer: 3,
      life: 3,
      maxLife: 3,
      color: palette[i % palette.length],
      size
    });
  }
}

function burst(x, y, color, amount) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 25 + Math.random() * 65;
    state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .25 + Math.random() * .35, maxLife: .6, color, size: 1.5 + Math.random() * 2.5 });
  }
}

function endGame(victory, defeatReason = "") {
  if (state.sandbox) return;
  state.ended = true;
  const rewards = awardPassiveRunRewards(victory);
  const modal = document.getElementById("modal");
  document.getElementById("modalIcon").textContent = victory ? "♛" : "♜";
  document.getElementById("modalKicker").textContent = victory ? "THE KEEP STANDS" : "THE WALLS HAVE FALLEN";
  document.getElementById("modalTitle").textContent = victory ? "Victory!" : "Defeat";
  document.getElementById("modalText").textContent = victory ? "Your defenses held. Songs of Stonewatch will echo through the realm." : defeatReason || "The invaders breached the keep. Rebuild, adjust your towers, and meet them again.";
  document.getElementById("finalWaves").textContent = state.wave;
  document.getElementById("finalKills").textContent = state.totalKills;
  renderPassiveRewardSummary(rewards);
  modal.classList.remove("hidden");
}
