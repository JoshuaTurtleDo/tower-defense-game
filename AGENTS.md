# Project collaboration instructions

## Working with the owner

- The owner has no coding experience. Implement requested changes and handle technical details; explain results in brief, plain language.
- Treat this file as the durable working agreement, the root `README.md` as the game and platform reference, and `js/game/README.md` as the code map. Read the relevant sections when starting a new chat rather than reconstructing the entire conversation.
- Recent explicit requests supersede older balance and visual decisions. Check the current source before changing percentages, prices, ranges, or upgrade behavior; historical numbers in chat may have been replaced several times.
- Keep these documents current when a lasting preference, workflow, or major game rule changes. Future ideas in the README are suggestions, not automatically authorized work.

## Git and GitHub

- The project owner is new to Git and GitHub. Handle routine Git operations for them and explain the outcome in plain language instead of expecting them to know Git commands.
- Use the `main` branch for all work unless the user explicitly requests a different branch. Do not create feature branches by default.
- When the user asks to push or save changes to GitHub, inspect the repository status and diff, stage only the intended project changes, create a concise and descriptive commit message based on the actual work, commit the changes, and push `main` to `origin`.
- Never commit secrets, credentials, dependency folders, generated temporary files, or unrelated changes.
- After substantial changes, or after several cumulative unpushed changes, remind the user that pushing to GitHub would create a safe checkpoint. Do not push automatically unless the user asks.
- After a push, report the commit summary and whether the remote update succeeded.
- Preserve existing uncommitted changes. If GitHub has newer work, fetch and inspect it, integrate it without overwriting either side, resolve routine conflicts carefully, and recheck affected behavior before pushing. Never force-push to bypass divergence.
- A request to pull means update this checkout as well as checking GitHub; report whether new changes arrived or it was already current.

## Game code organization

- Gameplay is split into purpose-based browser scripts under `js/game/`; do not recreate a monolithic `game.js`.
- Before changing gameplay, read `js/game/README.md` and inspect only the modules relevant to the requested feature whenever possible.
- Keep editable stats, waves, enemies, and tower definitions in `js/game/content.js`; keep initialization in `js/game/main.js` small.
- If a new gameplay module is needed, add it to the documented dependency order in `index.html` before `js/game/main.js`.
- Run `npm run smoke` after gameplay or module-loading changes.
- Retain direct `file://` browser use and the shared HTML/CSS/JavaScript source used by Electron and the iOS WKWebView wrapper. Do not introduce a bundler or engine rewrite as an incidental feature change.
- Models and effects live in `graphics3d.js`; illustrated defense icons live in `js/rendering/defense-icons.js`. Stats use game units: `CELL` is currently 80 units per tile. Distinguish attack range from blast radius and raw base stats from upgraded, relic-modified, or passive-modified stats.
- Check targeting, UI descriptions, upgrades, relics, passive effects, and the Monster Index where relevant to a change. Preserve existing specialization behavior when adding a unique relic or another upgrade.

## Visual and control preferences

- Preserve the current low-poly medieval diorama and plain dark-green background. The owner reverted a broader graphics overhaul but explicitly kept the new illustrated defense icons. Do not reintroduce that overhaul incidentally.
- Decorative point lights are disabled and model emissive glow is removed. Keep the normal environment lighting and shadows. Use the existing `decorativeLight` and `removeMaterialGlow` helpers when adding models/effects; do not add active colored lights to units or projectiles by default.
- Preserve the established relative model sizes and living-unit designs (wizard, three-archer squad, Stoneback Ogre, blanket-shaped ghost). For a specific model change, inspect its own scale and animation instead of changing a global scale.
- Desktop left-click places/selects; right-drag orbits around the centered board; the wheel zooms. Reset returns to the established view with the keep at the top left. Space cycles game speed. Preserve touch controls for iPhone/iPad.
- The defense list and passive tree scroll independently from the battlefield camera. Relic and passive-node details must be available on hover/focus; keep navigation usable on touch screens too.
- Keep the Passive Tree Return button prominent near the top right, with a visible back arrow and strong contrast. Verify it does not overlap header/resource text or disappear at smaller viewport sizes.

## Verification, saves, and platform delivery

- Preserve local-storage progression, earned gems, purchased passive nodes, Monster Index discoveries, and settings. Do not clear a player's real saves for testing; use isolated test storage and plan migrations if formats change.
- For layout/model changes, inspect the actual affected screen as well as any applicable smoke checks. `npm run capture` writes previews under ignored `out/`; some preview modes may leave the main menu covering the scene, so confirm what the image actually shows.
- Update affected asset query versions in `index.html` when needed to avoid stale browser scripts/styles. Explain when a refresh/restart is needed; do not silently reset an active match.
- Source edits do not update an already installed Windows executable. Rebuild/package when desktop delivery is requested and distinguish source verification from installer verification.
- For iOS delivery, update the canonical root web source first, then sync the offline bundle and verify that every referenced asset/script was copied. Xcode builds and device testing require a Mac; Electron smoke results do not establish iOS compatibility.
- See the README handoff notes for known follow-ups; do not silently expand a small feature request into platform or architecture work.
