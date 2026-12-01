# Stonewatch Keep

A medieval tower-defense game for iPhone, iPad, Windows, and web browsers. The battlefield is rendered as a fully lit 3D low-poly diorama using WebGL and a local copy of Three.js. The iOS app uses Apple's WKWebView, Electron provides the Windows desktop application, and the editable game remains ordinary HTML, CSS, and JavaScript.

## Continuing in a new chat

Open the existing project folder and ask the next assistant to read `AGENTS.md`, this README's relevant sections, and `js/game/README.md`. The owner wants the assistant to implement changes and manage routine Git work, using `main` unless asked otherwise. A push request includes writing a descriptive commit message and pushing the intended changes; otherwise, suggest a GitHub checkpoint after substantial work without publishing automatically.

Use current source definitions as the authority for balance. Most tower, enemy, wave, and event data is in `js/game/content.js`; shared economy and tile constants are in `js/game/config.js`. One tile currently equals 80 game units. Displayed combat stats can include upgrades, relics, and permanent passive bonuses.

The current visual direction is the established low-poly diorama, dark-green background, and illustrated defense icons. A larger graphics overhaul was reverted, but the icons were deliberately retained. Decorative colored point lights and emissive material glow are now disabled; environment lighting and shadows remain. Colored flames, lasers, magic shapes, and status indicators still show attacks and effects.

## Run on an iPhone

1. Install Xcode on a Mac and connect the iPhone by cable (or enable wireless development in Xcode).
2. Run `npm run ios:open` from this project. This refreshes the bundled game files and opens `ios/StonewatchKeep.xcodeproj`.
3. In Xcode, select the **Stonewatch Keep** project, open **Signing & Capabilities**, and choose your Apple ID's development team. A free Apple ID works for installing on your own phone.
4. Choose the connected iPhone in Xcode's device menu and press the Run button (▶). If prompted on the phone, enable Developer Mode and trust the developer certificate.

The app is landscape-only. Tap to build or inspect, drag one finger over the battlefield to orbit, and use the −/+ battlefield buttons to zoom. The complete game is bundled in the app and does not need a network connection. After changing web game files, run `npm run ios:sync` before the next Xcode build.

## Play the Windows game

Run `Stonewatch Keep Setup.exe` and then launch **Stonewatch Keep** from its Desktop or Start Menu shortcut. Press `F11` or `Alt+Enter` to switch between windowed and fullscreen play.

## Play in a browser

Double-click `index.html`. It will open in your usual browser. Choose **Play** on the title screen, then select a mode.

1. Choose **40-Wave Campaign** for the complete battle, **Endless Siege** for an unending challenge, or **Sandbox** to test any defense and enemy.
2. Choose a defense in the armory and click an open grassy square to place it.
3. Press **Begin wave** when you are ready.
4. Click a built defense to upgrade, equip relics, or sell it.
5. Protect all 20 keep health. Waves 10, 20, 30, and 40 contain the Ancient Dragon, Headless Horseman, Titan Cyclops, and Glacier Yeti respectively; if any boss reaches the castle, the battle is lost immediately.

## Game modes and settings

- **40-Wave Campaign:** the complete battle, ending in victory after the Glacier Yeti and its remaining army are defeated on wave 40.
- **Endless Siege:** begins with the same 40-wave campaign, then loops its enemy formations forever. Every new 40-wave cycle adds more ordinary enemies, shortens their arrival gaps, and combines those increases with the game's existing wave-based health and speed scaling. The Dragon, Horseman, Cyclops, and Yeti return every ten waves, while themed events and their Merchants continue every six waves.
- **Sandbox:** build and upgrade freely with unlimited gold and an invulnerable keep. In **Sandbox controls**, choose a wave from 1 to 40 to set enemy strength. Pick an enemy, count, and spacing with **Send enemies**, or select **Run full wave** to practice that campaign formation, including its event if it has one. You can add more groups during a test at the current wave strength. Breaches track how many threats got past your defenses. **Clear enemies** keeps your defenses and removes the current test. Expand **Relics and reset** to add any relic straight to the satchel or start over with an empty board. Use the regular sell and equip controls to try different upgrades and relics. Sandbox tests keep your existing passive bonuses and do not award gems or Monster Index discoveries.

Use the **Menu** button above the battlefield to resume, begin a fresh mode, or open Settings. Settings can toggle dynamic shadows and enemy health bars, and switch camera orbiting between normal and fast sensitivity.

## Passive Tree progression

The **Passive Tree** is available from the opening screen and from every victory/defeat results screen. It is a permanent nine-branch tree with a central starting point; each branch improves one defense, with stronger nodes farther from the center. Normal nodes use Rubies and Sapphires, while special function unlocks (such as the Tiny Castle's 200-damage area cannon) also require Emeralds. Progress is saved in the browser or desktop app's local storage and carries into future games.

- **Ruby:** awarded after each completed run, with the amount increasing from the total damage dealt by player defenses (up to 100 per run).
- **Sapphire:** awarded for each set of 10 consecutive waves cleared without losing keep health.
- **Emerald:** a deliberately scarce reward: one is granted for completing the 40-wave campaign.

After a run ends, the results screen shows the three resource icons and the amounts earned. Open **Passive Tree** there (or from the title screen) to spend those resources and permanently strengthen future defenses. Upgrade nodes are compact squares: hover or focus one to see its full effect, cost, and unlock requirement in a floating tooltip. On touch screens, the first tap previews the node and a second tap purchases it. The tree canvas has its own wheel-scrolling viewport so it never changes the battlefield camera zoom.

The gold **← Return** button sits near the top right of the Passive Tree panel. Keep it prominent and accessible when changing the header or responsive layout. Permanent progression, discoveries, and settings are local to the browser/app storage; preserving that storage is essential, and GitHub backs up the project source rather than those player saves.

## Wave events

Every sixth wave triggers a themed event on top of the normal assault. Each new run shuffles the six themes below, keeping each boss paired with its themed army. All six appear once before the same lineup repeats in endless mode. The event enemies and one Event Merchant are interleaved into the ordinary spawn queue, appear in the next-wave preview, use their own detailed 3D models, and retain the same wave-based health and speed scaling as the rest of the army.

- **Pirate Raid:** 14 quick Pirate Cutthroats land with the tentacle-faced mini-boss Davy Jones.
- **Moonlit Hunt:** 14 very fast Moonfang Werewolves join their oversized Moonfang Alpha.
- **Viking Invasion:** 16 physically armored Frost Vikings drag a full Viking Longship down the road.
- **Spectral Procession:** 18 magic-resistant Spectral Wraiths accompany a Coven Witch. The Witch summons two more Wraiths every 4.5 seconds, up to six additional ghosts. She also attacks Barracks troops from 150 units away with homing magical projectiles that explode across a 68-unit area instead of using melee attacks.
- **Infernal Rift:** 20 durable Rift Demons march with a gigantic Rift Overlord.
- **Thieves' Ambush:** 18 Hooded Thieves escort the hooded, cloaked Thief Leader. He has 882 base health (30% below the other event bosses' average), with normal wave scaling. Every five gameplay seconds while alive on the road, he steals 1% of the player's current gold. Fractional coins carry into later thefts; pausing freezes the timer, and death or escape stops it. His miniature summons cannot steal gold.

Event mini-bosses have substantially more health, larger models, stronger attacks, unique resistance profiles, and immunity to the Stoneback Ogre's throw. Unlike the campaign bosses, they damage the keep normally instead of causing an immediate defeat on their own.

The pause, game-speed, and reset-camera controls are in the lower-left of the battlefield. Hold the right mouse button and drag over the battlefield to orbit around it, and use the scroll wheel to zoom in or out; the platform remains the fixed center of the view. The reset button returns both the angle and zoom to the centered isometric overview. Press `Esc` to cancel tower placement, or press the Space bar to cycle through 1×, 2×, and 3× game speed.

The **Monster Index** button sits in the lower-right of the battlefield. Every enemy is permanently recorded the first time it spawns, and the index shows its name, threat class, base health, movement speed, keep damage, physical resistance, and magic resistance. Discoveries remain unlocked across new battles and app restarts. Opening the index pauses the battle until it is closed.

## Desktop development

- `npm start` launches the editable source as an Electron desktop game.
- `npm run smoke` runs an invisible load test of the game and desktop wrapper.
- `npm run make` creates the x64 Windows installer in `out/make`.
- `npm run icon` rebuilds the Windows icon from the source PNG.
- `npm run ios:sync` refreshes the offline web bundle embedded by the Xcode project.
- `npm run ios:open` syncs that bundle and opens the ready-to-run iOS project.

The generated `out` directory is intentionally excluded from Git. Make changes to the source files, test them, and rebuild the installer rather than editing the packaged `.exe`.

## Enemy threat levels

- **Goblins:** fragile and quick, with no physical or magic resistance.
- **Skeletons:** resist 25% of magic damage but have no physical resistance.
- **Armored Orcs:** resist 30% of physical damage and 10% of magic damage.
- **Ogres:** heavily resist physical damage by 40%, but resist only 5% of magic damage.
- **Ancient Dragon:** the 2,160-health wave-10 boss resists 22% of physical damage and 35% of magic damage. When blocked, it breathes fire every 2.6 seconds, dealing area damage to every Barracks unit within the blast.
- **Headless Horseman:** the oversized spectral wave-20 boss has 3,240 base health and rides a neutral white-and-gray voxel skeletal warhorse modeled after a classic block-game skeleton horse, with a hollow rectangular rib cage, square vertebrae and legs, four compact black cube hooves, and a proportionally smaller lowered cuboid skull. Two recessed black sockets form empty eye holes; the mount has no eyes, flame, or aura effects. The rider carries a long halberd with a spear point, broad axe blade, and rear hook, sweeping it through a full attack arc to deal 190 damage to Barracks troops.
- **Titan Cyclops:** the enormous wave-30 boss has 4,860 base health, 50% more than the Horseman, and carries a massive tree-trunk club.
- **Glacier Yeti:** the largest wave-40 boss has 7,290 base health, 50% more than the Cyclops. Every five seconds it throws a huge snowball at a random defense within one tile, encasing it in ice and completely disabling it for eight seconds.

Every boss causes immediate defeat if it reaches the castle and is too massive for the Stoneback Ogre to throw backward. Wave bosses and event mini-bosses initially ignore Barracks troops and continue down the road; once a Barracks troop lands its first hit, that boss becomes provoked and retaliates against blocking troops normally.

Every event wave—6, 12, 18, 24, 30, and 36 during the campaign—brings one Event Merchant onto the road beside the themed army. This loot-laden enemy has 624 base health and 52.5 movement speed, refuses to fight or stop for Barracks troops, and runs straight toward Stonewatch Keep. Other defenses can still target him. Killing the Merchant preserves his store, but it opens only after that event's themed mini-boss is defeated; an escaped Merchant offers no shop and causes no Keep damage.

The first Event Merchant offers five Common relics. Every later Merchant offers exactly five relics, beginning with one Common, three Rares, and one Epic. The player may claim only one relic per Merchant visit; after a purchase, that shop closes and its remaining cards become unavailable. Buying relics improves future stores by replacing lower-tier slots with Epics; at maximum favour, the shop contains four Epics and one orange-framed Unique. The Merchant Favour bar at the bottom of the shop advances with every purchase and reaches maximum favour after five purchases. If the player buys nothing, later stores keep the second Merchant's baseline mix. Purchased relics enter the Relic Satchel. Select a defense first to activate its satchel, then click a compatible relic to equip it or drag the relic onto any of the three equipped slots. Hover or focus a relic to see its name, tier, and exact effect. Each defense may carry only one copy of each relic; click an equipped relic to return it to the satchel. Selling a defense also returns its relics.

Enemy attacks against Barracks troops are intentionally dangerous: ordinary and themed enemies deal 50% more clash damage than the original balance. Ancient Dragon fire deals exactly 150 area damage, while the later Headless Horseman, Titan Cyclops, and Glacier Yeti deal 190, 240, and 300 damage per hit respectively. Keep-breach damage remains in whole-heart values.

Defeated enemies break into creature-colored block debris. The pieces tumble onto the battlefield, remain on the ground for three seconds, and then fade away.

## Tower roles

Combat defenses now have five levels. Levels 2, 3, and 4 are normal stat upgrades; a defense with specialization paths makes its permanent choice when upgrading from level 4 to level 5. The first upgrade keeps its established price, then every successive upgrade costs 55% more than the previous step. This exponential curve makes late upgrades meaningful purchases even after waves 20–40 begin yielding much more enemy gold. The Tiny Castle and Gold Mine retain their separate support/economy progression.

- **Royal Cannon:** costs 200 gold and fires an iron cannonball every 2.5 seconds with a base range of 128 units (1.6 tiles), matching the Royal Wizard. Its blast deals 60 base physical damage within a 1-tile radius. Its normal upgrades cost 280, 434, and 673 gold and expand the blast by 0.1 tile each time. At level 4, choose one permanent level-five path below. Relics and Tiny Castle bonuses apply to both paths.
  - **Royal Mortar (1,303 gold):** an upward-facing mortar fires a slow shell that rises and falls over 2.2 seconds. Each shot deals 800 physical damage throughout a 2.5-tile blast radius, with a 3-tile targeting range and five seconds between shots. The shell follows a living target's position and lands at its last known location if that target dies or escapes.
  - **Golden Cannon (1,564 gold):** a completely gold cannon with angular mineral facets and golden ammunition. It deals 435 physical damage every 1.6 seconds, with a 2.2-tile targeting range and 1.3-tile blast radius. These stats exceed a normal level-five Cannon; all listed values precede external bonuses.
- **Royal Archers:** three ground-standing archers deal 16.8 base physical damage per arrow while firing a rapid one-two-three volley at a single target. At level five, choose Riflemen for heavier shots, Slingshooters for area damage, or Elves for longer range.
- **Royal Wizard:** costs 130 gold and deals 35 base magic area damage, making it especially effective against physically resistant troops. Its discounted upgrade sequence costs 164, 254, 394, and 610 gold. The Arcane level-five path deals 20% more primary damage.
- **Royal Ballista:** expensive, slow, very long-ranged heavy damage. Its discounted upgrades cost 202, 312, 484, and 751 gold, with the last purchase choosing a permanent path.
  - **Flame Bazooka:** retains the Royal Ballista's wooden frame and crossbow silhouette, but wreathes its limbs and loaded ammunition in animated flame. It fires burning greatbolts; each hit ignites its target for two seconds, dealing another 50% of the initial damage over that duration. Repeated hits create independent burns.
  - **Zeus's Bow:** launches roughly 841-damage lightning bolts that stun for 0.2 seconds and shock targets for three seconds. Shocked enemies take 10% increased damage from all sources.
- **Medieval Knight:** costs 150 gold and stands at the same size as the Royal Wizard. Its bulky plate armor, closed great-helm, heraldic shield, and crimson mantle give it a distinct silhouette from Barracks troops. It swings its sword at the nearest enemy within 1.25 tiles, dealing 68 base physical damage (a Goblin has 48 base health, so this clears it in one hit with 20 damage to spare). At the final upgrade, choose one of three permanent paths for the same 782-gold price:
  - **Runeblade Knight:** keeps the physical strike and adds magic damage equal to 50% of that strike with a translucent purple crystal blade.
  - **Swordthrower:** throws a visibly longer sword like a spear at enemies up to three tiles away.
  - **Skeleton Knight:** becomes an exposed ivory skeleton with a bronze helmet inspired by Roman and Spartan designs, a red mohawk crest, armored boots and forearms, and a two-handed greatsword inlaid with green runes. A violet wizard cape with gold trim and a crescent-and-stars motif drapes behind the shoulders, leaving the rib cage and skull visible. The Necronomicon upgrade keeps the cape and runes. Heavy single-target swings deal approximately 765 total damage every 1.07 seconds, split evenly into physical and magic damage (approximately 383 each). Its melee range remains the normal level-five 1.65 tiles. The path uses 1.95x normal level-five damage and a 1.3x attack interval, matching Runeblade's raw sustained damage with slower, larger hits and a greater magic share. Each damage portion uses the enemy's corresponding resistance; relics, passives, and Tiny Castle buffs apply before splitting the hit.
    - **Necronomicon (1,050 gold):** after choosing Skeleton Knight, equip the magic book in his left hand. He keeps his sword damage and swings one-handed. The book fires independently at enemies up to about 2.48 tiles away. Each spell deals the full damage of one sword strike (about 765 before bonuses and resistances) as magic damage across three seconds, in six half-second ticks. It casts about every 3.20 seconds and picks a different target from the sword when another enemy is within spell range.
- **Royal Barracks:** deploys two small knights to the nearest road. Knights block enemies, fight in melee, take damage, and respawn after eight seconds. Level 2 adds a third knight; the final upgrade permanently chooses the Gravestone or Gladiator path.
- **Stoneback Ogre:** a 150-gold single-target living tower with 200 base physical damage that grabs one non-boss enemy, pulls it into its hands, and throws it backward along the road. Its final upgrade permanently chooses between becoming Togga's Strongest Warrior or a StoneThrow Ogre.
- **Dread Ghost:** a spectral living defense that fears one enemy at level 1, adding one more target with each upgrade. Feared enemies turn around, disengage from barracks knights, and retrace the road for exactly two seconds. Afterward, normal enemies resist further fear for four seconds and bosses or mini-bosses resist it for eight seconds, even from other Ghosts. Its 3.8-second base recovery matches the Stoneback Ogre, while upgrades improve its range, recovery time, and fear count. Equipping the orange Unique **Umbral Form** transforms it into a larger, purple, horned Umbral Horror. Its normal fear becomes four-second possession: affected non-boss enemies stop marching and attack the nearest unpossessed monster with their own physical damage until possession expires or they die. Bosses and event mini-bosses cannot be possessed, so Umbral Form briefly fears them for one second instead.
- **Boss summons:** this ability begins with the wave-20 Headless Horseman. From wave 20 onward, wave bosses and event mini-bosses periodically summon five miniature copies every 15 seconds. These copies use the boss's model at a smaller scale, have 2% of its health and 5% of its damage, grant no gold when defeated, and cause no Keep damage if they reach the castle.
- **Alien UFO:** a 700-gold hovering magical defense that rapidly fires bright green laser bolts. It deals 24 base damage every 0.3 seconds at 185 range and follows the standard five-level combat upgrade curve.
- **Tiny Castle:** a 600-gold support defense that empowers combat defenses within a 2-tile radius. Affected defenses gain 20% damage, 20% range, and 20% attack speed. The aura does not stack when a defense is within range of more than one Tiny Castle.
- **Crimson Vampire:** a 175-gold focused single-target magical attacker with 72 base damage. Each strike drains blood from the foremost enemy in range, shown as a stream of crimson cubes flowing from the victim into the Vampire. Its final upgrade permanently chooses the Bloodstorm or Nightspawn path. Equipping the Unique **Dracula's Cloak** transforms it into a larger, orange-accented Dracula Vampire dealing triple the damage of an otherwise max-level Vampire. Every eight seconds it turns the nearest five enemies into animated bats for five seconds; bat-form enemies take 30% increased damage from every source, then return to their normal models and defenses. Dracula retains the Vampire's chosen final path: Bloodstorm continues draining five enemies at once, while Nightspawn continues raising slain enemies as Vampire Minions.
- **Gold Mine:** a non-combat economy building. Hire up to three visible workers; each worker produces 15 gold when a wave is cleared, for a maximum payout of 45 gold per round. Once fully staffed, it can be permanently converted into a Treasure Cove.
- **Treasure Cove:** replaces the mine's gold production with relic excavation. After each cleared wave, its three workers have a 50% chance to uncover one random Common relic and place it directly into the Relic Satchel. Rare and Epic relics remain exclusive to Event Merchants. A Fortune Ring increases the excavation chance to 60%.

Gold Mines cost 150 gold. Their three workers cost 45, 65, and 85 gold, making each additional worker a larger investment. Converting a fully staffed mine into a Treasure Cove costs another 420 gold. The mine, every hired worker, and the Cove conversion are included when calculating the building's resale value.

Repeated placements have escalating prices. The first defense of each type uses its listed base price, and every additional defense of that same type costs 10% more than the previous one. Each defense type tracks this increase separately, and selling a defense does not reset its placement history.

Every visible pine tree occupies and blocks its underlying grass tile. Left-click a tree to inspect it, then spend 400 gold to dig it up and permanently open that tile for defense placement during the current battle. Starting a new game restores the forest.

Enemy defeat rewards pay 34.5% of their listed values, which is 15% more gold than the previous 30% rate. Fractional gold is carried forward internally and paid as whole gold later, so the displayed balance never contains decimals. Gold Mines pay a separate 15 gold per worker when each wave is cleared, and wave-clear bonuses remain at their original full value.

At level 4, each Stoneback Ogre gains a permanent level-five choice:

- **Togga's Strongest Warrior:** replaces the stationary Ogre with a fully armored 900-health frontline warrior and leaves a rally marker on his tile. Togga can hold up to ten enemies at once and pounds as many as six of them for 1,200 base physical damage every three seconds, stunning survivors for one second. At 450 health he retreats to his tile, recovers there for six seconds, and returns with full health. If killed, he respawns after fifteen seconds. He also returns to his tile between waves.
- **StoneThrow Ogre:** remains on its tile beside a replenishing rock pile and throws an overhead boulder every three seconds. The directly struck monster takes 960 base physical damage, while every other enemy within a one-tile radius takes 600 base physical damage. A fresh rock reappears beside the Ogre after each throw.

At level 4, each Royal Wizard gains a permanent level-five choice:

- **Arcane Path:** deals 20% increased primary magic damage. The initial projectile then chains for five secondary hits, jumping no farther than half a tile each time and dealing 20% of the primary hit's raw damage per hit. It prefers new enemies, but can bounce back and forth between reachable enemies to finish all five hits.
- **Frost Path:** turns the Wizard's robes and hat icy blue, trades some damage for a one-tile-radius blast, and slows every surviving enemy caught in the blast by 38% for 2.75 seconds.

At level 4, each Royal Barracks also gains a permanent level-five choice:

- **Gravestone Path:** replaces the barracks and knights with a grave marker and green spectral details. It raises one expendable Zombie every four seconds until eight are active; fallen Zombies must be raised again through the same timer. Its 360-gold **Evolved Boomers** upgrade makes every fallen Zombie explode for 150 base physical damage in a 0.5-tile radius. Bright toxic-green cube splashes fly toward nearby enemies and remain on the ground for five seconds.
- **Gladiator Path:** replaces the knight squad with exactly three elite Gladiators. They have substantially more health and physical damage, move faster, and respawn ten seconds after defeat.

At level 4, each Royal Archer squad gains a permanent level-five choice:

- **Riflemen Path:** equips all three troops with rifles. They continue firing in a coordinated one-two-three sequence, dealing substantially more physical damage per shot but taking much longer to reload between volleys.
- **Slingshooters Path:** replaces the bows with a large crew-operated slingshot. All three troops load and release one heavy rock that travels more slowly and damages every enemy within a 72-unit blast radius.
- **Elf Path:** upgrades the three archers to Elves with larger longbows and short, fading teal trails on their arrows. It keeps the fast three-arrow physical volley and adds 18% range over standard level-five Archer stats. It costs 365 gold, the same as the other final choices.
  - **Elf Huntress (900 gold):** replaces the Elves with one hooded Huntress in a green cloak. Her body-height wooden bow sends oversized magic arrows straight down their firing line with a leafy trail. Each shot deals about 175 magic damage to each of the first five distinct enemies it hits, before bonuses and resistances. The arrow keeps its original heading throughout flight and stops when it reaches its range limit or hits its fifth enemy.

At level 4, each Crimson Vampire gains a permanent level-five choice:

- **Bloodstorm Path:** expands each blood drain to strike as many as five enemies at the same time.
- **Nightspawn Path:** keeps the single-target drain, but every enemy personally killed by the Vampire rises where it fell as a disposable Vampire Minion. Each minion has exactly 300 health, deals 90 physical damage per hit, moves and blocks like a Barracks troop, does not respawn after being slain, and dissolves when the current wave ends.

At level 4, each Alien UFO gains a permanent level-five choice:

- **Twin Laser Path:** keeps the rapid fire and adds a second beam to every attack. The new beam is bright red, while the original remains green.
- **Massive Beam Path:** replaces rapid fire with one much larger laser that deals roughly 3.3× the upgraded damage and hits every enemy within a 105-unit area around its target.

## Project files

- `index.html` contains the page structure and interface.
- `styles.css` controls the visual design and responsive layout.
- `js/game/` contains the gameplay as small purpose-based modules. Its own `README.md` is a map showing exactly where each kind of feature belongs.
- `graphics3d.js` builds and animates the 3D terrain, models, lighting, shadows, health bars, and effects.
- `js/rendering/defense-icons.js` supplies the illustrated defense icons used by the armory and inspection panel.
- `electron-main.js` creates and secures the Windows game window.
- `ios/StonewatchKeep.xcodeproj` and `ios/StonewatchKeep/` contain the lightweight native iOS wrapper, app icon, and offline game bundle.
- `forge.config.js` configures the x64 Windows package and Squirrel installer.
- `assets/stonewatch-keep.png` is the source artwork for the application icon.
- `scripts/build-icon.mjs` converts the icon artwork into Windows `.ico` format.
- `package.json` records the game dependencies and desktop development commands.

## Handoff notes and future work

At the September 11, 2026 handoff, the last confirmed GitHub checkpoint was `6d658f7` (cannon, Thief Leader, randomized events, and lighting changes), following `e141d2b` (iOS port update). Later work added the prominent Passive Tree Return button, Royal Mortar/Golden Cannon paths, five-level exponential upgrade progression, path rebalance, and subsequent defense features. This is historical context only; use `git status` and history for the live repository state.

The latest full Electron smoke run passed on November 30, 2026, including all three Knight paths, the Skeleton Knight's half-physical/half-magic hits, damage balance, purchase guards, relic scaling, and two-handed swing. Smoke tests and preview captures use isolated profiles under ignored `out/` when run locally. The full smoke timeout is 60 seconds to allow for rendering checks on slower machines. The Return button and new Cannon models were also captured successfully at desktop size; the Return button still needs a dedicated small/touch viewport visual check.

Before the next iOS release, review `scripts/sync-ios-web.mjs`: it currently copies `js/game/` but omits `js/rendering/`, even though `index.html` references `js/rendering/defense-icons.js`. Correct the sync coverage and verify the resulting offline bundle when doing iOS work. Do not edit duplicate bundled game files as the canonical implementation. Desktop smoke tests do not validate an Xcode build or device layout.

When extending existing systems, preserve these distinctions:

- Campaign bosses cause instant defeat on reaching the keep; event mini-bosses have ordinary keep damage. Miniature boss summons and escaped Merchants cause no keep loss. Summons start at wave 20, cannot recursively summon, and award no gold.
- Event templates in `waveEvents` are selected through the run's shuffled `eventOrder`; their numeric keys no longer fix which theme occurs on a specific wave. Keep previews, event bosses, and Merchant shop gating tied to the selected event.
- A Merchant's death earns a shop only after its event boss is defeated. Shops have five offers and allow one purchase; favour controls future rarity. Treasure Coves excavate Common relics at wave clear.
- Mine income is paid at wave clear, and permanent Ruby/Sapphire/Emerald rewards are paid at victory/defeat. Preserve the separation between per-run resources and saved progression.

Possible future additions include sound/music, more maps, and an explicit in-progress save/resume feature. These are optional ideas for a future request. Enemy resistances, illustrated defense icons, and persistent passive progression already exist.
