# StarRanger

**Save your galaxy. Bring peace again.**

## [PLAY NOW - V0.40.0 Web Playable](https://talhabarnar.github.io/StarRanger/?v=40)

Play instantly in your browser, no download or installation required.

[Download V0.40.0 offline game (ZIP)](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.40.0.zip)

An original space arcade game inspired by the classic formation-and-dive shooter genre. Original Canvas-rendered ships, procedural environments and locally generated cinematic landscape textures. No copied game assets, ROMs or runtime dependencies. CC0 material credit appears below. Original procedural Web Audio effects are generated at play time.

## Story

In a fictional galaxy, industrialist **El-On Tasks** discovers a navigation chip and sells it indiscriminately. Fleets proliferate, the chip-controlled ships go rogue, and his empire collapses. Pilot the last resistance fighter and restore peace to five core sectors and explore the endless frontier. All characters and events are fictional, satirical inventions.

## Play

**[Play StarRanger online (V0.40.0)](https://talhabarnar.github.io/StarRanger/?v=40)** - launch the game directly in your browser.

For offline play, download the V0.40.0 ZIP linked above, extract it and open index.html. No build or installation required.

- Arrow keys or WASD: move (Classic uses left/right)
- Space: shoot (hold to fire)
- P / Escape: pause
- SOUND ON/OFF: toggle sound effects (saved locally)
- Touch buttons: movement and fire
- Expedition: four-direction flight and continuous sectors. Classic mode remains selectable.


[Guardian boss hangar](https://talhabarnar.github.io/StarRanger/boss-lab.html?v=40) - practice all four bosses.

[Platform detail comparison](https://talhabarnar.github.io/StarRanger/detail-lab.html?v=40) - compare 3K downsample and native 6K render detail.


[Play with 6K textures + Ultra quality](https://talhabarnar.github.io/StarRanger/?v=40&textures=6k&quality=ultra) — optional high-detail mode; default AUTO remains adaptive.

[6K Fleet Studio](https://talhabarnar.github.io/StarRanger/fleet-studio.html?v=40) - inspect and download all ten native 6144 x 6144 spacecraft renders.

[Play with the modern fleet](https://talhabarnar.github.io/StarRanger/?v=40&fleet=modern) - Spectre, Monolith and Eclipse.

[Cinematic Hull Comparison](https://talhabarnar.github.io/StarRanger/finish-lab.html?v=40) - compare original, cinematic and damaged hulls on all ten spacecraft.

**Version archives (offline ZIP):** [V0.33.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.33.0.zip) · [V0.34.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.34.0.zip) · [V0.35.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.35.0.zip) · [V0.36.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.36.0.zip) · [V0.37.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.37.0.zip) · [V0.38.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.38.0.zip) | [V0.39.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.39.0.zip) | [V0.40.0](https://github.com/talhabarnar/StarRanger/archive/refs/tags/v0.40.0.zip)

## Development

`game.js` contains dependency-free game logic and rendering. `style.css` controls responsive layout; `index.html` is the entry point.

Run logic tests with `node tests.js`.

Version 0.2.0 (Neon Frontier): shaded original spacecraft silhouettes, animated engine exhaust, sector-specific planetary backdrops, laser trails, explosion shockwaves and nine distinct procedural sound cues. Sound begins after a user gesture. No downloaded audio files. Core game mechanics remain unchanged.

Original project; no affiliation with any existing arcade game or company.

### Version 0.3.0 - Deep Orbit
- 1440 x 1640 canvas backing buffer with unchanged 720 x 820 logical game coordinates.
- Five deterministic procedural nebula and shaded planet textures with atmospheric limb light, terrain and rings.
- Four original cached high-resolution spacecraft sprites with subdivided armor panels, illuminated cockpits and engine effects. Enemy and player hitboxes are unchanged.
- Improved plasma bolts, dive afterimages, shield and explosion flash, sector progress indicator.

### Version 0.4.0 - Alloy Fleet
Four actual layered triangle-mesh spacecraft with depth-tested software rendering, beveled metal, panel seams, emissive accents and 320x320 cached transparent sprites. Laser and explosion effects now have additional blue, violet and warm-gold color layers, plus two extra subtle synthesized sound layers. Gameplay and hitboxes unchanged.

### Version 0.5.0 - Endless Frontier
- Five core story sectors segue into an unlimited survival run; every level has a new map seed, procedurally varied palette, planet placement and nebula, and one of six enemy formations.
- Choose 1 of 3 randomized upgrade cards between levels (keyboard 1/2/3 or touch): damage, rapid fire, movement, extra beams, rechargeable sector shields, extra hull reserves, score bonus, supply cache. Damage and bounty/supply levels remain uncapped; movement, fire, spread, shield and hull have balance caps. All upgrade levels reset at a new run; best score and best wave persist locally.
- Endless difficulty progression: enemy armor increases, enemy speed/shot rate and dive duration are bounded to maintain valid movement beyond level 100. No victory cutoff; the player chooses when to end the run.

### Version 0.5.1
Renamed the game to StarRanger. All gameplay, progression and saved local score keys remain compatible.

### Version 0.6.0 - Vector Storm
Real mesh banking poses cached at -24, -12, 0, 12, 24 degrees. Player steering and enemy diving drive the bank independently of collision geometry; layered exhaust, muzzle flashes and enemy impact glints add clearer motion and feedback. Simulation, 500th-wave stress and five-pose renderer tests pass.

### Version 0.7.0 - Nebula Forge
Four procedural planetary surface styles, secondary moons, richer nebula filaments and dust shadows. Additional original mesh armor and emissive details across all four ships, star trails and capped spinning metallic explosion debris. Original mechanics retained.

### Version 0.8.0 - Chrome Vanguard
Redesigned ship armor silhouettes, domed glass cockpits, recessed intakes, metallic finish, depth-based contact shading and enemy engine trails. Enemy nose orientation now faces the player, including during dives. Controls and hitboxes unchanged.

### Version 0.9.0 - Ion Fleet
Distinct swept-wing interceptor, Scout delta fins, Corsair heavy engine nacelles and Overseer crescent armor. Curved engine geometry and animated layered energy exhaust, nine cached banking poses, material reflection bands and real rendered ship thumbnails in the fleet dossier. Enemy hitboxes and core rules unchanged.

### Version 0.9.1
Versioned asset URLs prevent stale browser caches from mixing old and new game files.

### Version 0.10.0 - Modular Ascension
Six installed upgrades visibly alter the Ranger model: core, pulse accelerator, thrusters, extra beam emitters, shield emitters and hull reinforcement. The dossier updates after each upgrade. Energy exhaust, projectile color and shield ring segments reflect installed systems. Visual tiers are capped independently from gameplay to keep caching bounded.

### Version 0.11.0 - Orbital Hangar
Curved hull armor, vent lips, metallic rim reflections and additional sculpted detail. The new Orbital Hangar lets players inspect all four ships with interactive bank, pitch and rotation controls, compare factory and fully upgraded Ranger builds, and view 512px depth-rendered models. Open the hangar from the Fleet Dossier.

### Version 0.12.0 - Rogue Armada
Three new original enemy hull variants: Manta Scout, Bastion Corsair and Wraith Overseer. They spawn mixed with the original three classes in randomized formations, with distinct geometry, materials and engine positions. The hangar now contains seven models, including all six enemy hulls. Class HP, scores and hitboxes remain unchanged.

### Version 0.13.0 - Chrome Raiders
Smooth interpolated surface normals across rounded domes, 24-segment curved mesh detail, clearer cockpit specular reflections, stable model-space brushed metal grain, extra enemy sensor lights and fasteners. Hangar resolution increased to 768px. Six enemy hulls remain gameplay-compatible.

### Version 0.14.0 - Battle Scars
Model-space armor panels, subtle seams, edge abrasion, enemy livery bands and layered battle-worn scorch marks. Damaged multi-hit enemies show two wear tiers and smoke trails without changing hitboxes or damage rules. Toggle battle-worn hulls in the hangar. Sprite cache remains bounded.

### Version 0.15.0 - Smooth Hulls
Rounded Bezier hull corners and layered smooth-normal bevels replace angular armor blocks. Real alpha-aware 2x supersampling removes staircase edges on cached game sprites and 384x384 fleet thumbnails (previously 128x128). Hangar uses the same antialiased renderer at 768px output.

### Version 0.16.0 - Chrome Horizon
Continuous multi-light metal and canopy reflections, roughness-dependent highlights, curved panel seams, denser rounded armor shoulders and sculpted crowns with continuous shading, plus rounded illuminated sensor strips. All six enemy variants and the Ranger use the new renderer; unchanged gameplay and true supersampled sprite edges.

### Version 0.17.0 - Organic Fleet
Seven all-new curved central fuselages and mirrored wing-root shells, constructed from closed spline-sampled cross sections with smooth normals. Preserves armor layers, upgrades and class gameplay while reducing block-like silhouettes.

### Version 0.18.0 - Velocity Engine
171 pre-rendered antialiased 192px spacecraft poses in a PNG atlas (all enemy hull, wear and banking combinations plus stock Ranger), four pre-rendered 384px fleet images, cached exhaust and smoke textures, and HUD updates only when values change. Upgraded Ranger bank poses prepare during upgrades rather than while flying. The hangar retains the full detailed renderer. Rebuild the atlas with node build-atlas.js; no dependencies.
Auto quality lowers only the gameplay backing buffer if sustained frame intervals exceed 21ms; HIGH locks full resolution, FAST locks the lightest rendering mode. A web worker builds randomized planet textures off the main thread on HTTP(S); local/offline play keeps the synchronous fallback.
Reproduce the scripted CPU-side benchmark with node benchmark-render.js from the git checkout. On the development laptop, 240 controlled mock-Canvas frames: 24 to 0 live sprite rasterizations, 2305 to 161 ms total JavaScript frame work, worst 1544.89 to 4.25 ms (does not measure browser GPU/compositing FPS).

### v0.19.0 Cinematic Frontier
- Deeper procedural nebulae, atmospheric scattering, cloud highlights, and distant stellar corona.
- Re-lit original 3D fleet atlas, cached additive-style engine, bolt, and destruction glows.
- CINEMA (C) toggles a clean centered recording view; the game coordinates and mechanics are unchanged.

### v0.20.0 Aerospace Forge
- Seven original hulls with layered curved armor, machined elliptical engine collars, precision fasteners, glass canopy reflections and navigation strips.
- Re-baked 171 anti-aliased gameplay poses plus dossier. No stock mesh rendering on the game thread.

### v0.21.0 Vector Aerowing
- Seven distinct swept, spline-lofted airfoil planforms and layered wing-tip fairings.
- Class-matched canopy colors and existing machined detail; all 171 gameplay sprites re-baked.

### v0.22.0 Crystal Fleet
- 256px baked game cells (78% more source pixels than 192px), 512px fleet previews, and 1024px supersampled hangar inspection.
- Two-scale depth relief and restrained alpha-aware detail recovery, brighter material separation, and polished edges.
- Hangar slider preview settles to full detail; runtime ships remain pre-baked.


### v0.23.0 - Neon Aerospace
- Seven redesigned original spacecraft: distinctive faceted aerospace silhouettes, joined armor bridges, machined vent details, recessed glass canopies, luminous engine cores and colored interior bounce lighting.
- Kept the 171-cell 256px baked atlas and the 1024px hangar. Runtime mechanics, controls, collision geometry and upgrade rules remain unchanged.
- Lower mesh complexity; tests check finite geometry, unit normals and seven distinct rasterized hulls rather than mandating a larger triangle count. Windows test source normalization handles CRLF.
- Original procedural graphics; no network dependencies or downloaded art. Published on GitHub Pages.

### v0.24.0 - Orbital Chrome
- Seven class-matched laminated skins, painted serial markings, inset metal panels and recessed light rails with a brighter optical finish.
- Cached higher resolution animated ion plume with four shock nodes and corrected nozzle locations; no additional mesh rendering on the animation loop.
- Orbital inspection hangar receives a technical-grid showroom. Existing gameplay, collision, upgrades and progression are unchanged.

### v0.25.0 - Aurora Wing
- Seven original class-specific, spline-lofted sculpted hull sections, segmented engine rings and additional metallic studio reflection lobes.
- Preserved established ship classes, combat, hitboxes, upgrade paths and 171-pose sprite atlas runtime.

### v0.26.0 - Celestial Foundry
- Seven class-specific canopy architectures: curved glass, angular scout visor, twin Manta windows, armor-framed heavy visors and command diamond canopies.
- Reworked instrument reflections, subtle surface grain, inset shield-shaped flight sensors and distinct class markings. Existing gameplay remains unchanged.

### v0.27.0 - Sonic Frontier
- 25 auditionable original procedural sound effects: different plasma weapon sounds, three enemy classes, flybys, armor hits, explosions, shield and upgrade cues.
- Bounded polyphony, small random pitch variation, optional stereo panning and output compression; mute remains available. Sound starts only after user interaction.
- [Sound Lab](https://talhabarnar.github.io/StarRanger/soundlab.html?v=32) lets players audition the actual in-game effects. Gameplay mechanics unchanged.

### v0.28.0 - Worlds Beyond
- Eight genuinely different procedural environments: black hole, volcanic lava, dense fog, frozen mountains, lightning storm, crystal forests, open ocean and desert dunes.
- World selector and [Planet Atlas](https://talhabarnar.github.io/StarRanger/worlds.html?v=32) support immediate preview/flight. AUTO rotates worlds through sectors; each seed varies terrain. Weather stays behind the ships for readability, without changing gameplay.
- Background generation remains cached and worker-driven on HTTP(S), with an offline fallback. Worker graphics URL now synchronized to the current version.

### v0.29.0 - Cinematic Horizons
- Three remastered backgrounds: turbulent gravitationally lensed accretion disk, shaded volcanic canyon with molten river, and atmospheric fog valley. Designed and rendered locally with the original procedural graphics generator in render-cinematic.py (artistic visual effects, not a scientific simulation).
- Lightweight WebP scene textures with subtle camera movement, a readability color grade and existing animated weather. All remaining five themes preserve V28; the original procedural render remains the fallback if a texture fails to load. Combat gameplay and audio remain unchanged.

### v0.30.0 - Nexus Engine
- Optional WebGL2 background renderer featuring a dynamic turbulent accretion disk, seven actual 3D terrain meshes, perspective camera motion, real-time shading, material emission, framebuffer bloom and color grading, fog, cloud layers, moving ocean waves and aurora. All eight worlds have distinct GPU palettes/materials.
- Graphics quality controls tune GPU scene resolution and update rate. The existing cinematic/procedural Canvas renderer remains available on unsupported GPUs or context loss. Ships, sprite atlas, weapons, controls and audio are unchanged. No external runtime library.

### v0.31.0 - Blender Worlds
- Original Blender 5.3 Cycles studio scenes for IGNIS / LAVA and BOREAL / ICE: high-poly editable canyon terrain, procedural lava, fractured glacial ice, atmospheric volumes, modeled rocks, moon and aurora. Rendered at 1050×1200 with OptiX; optimized WebP textures for fast browser play.
- STUDIO mode uses authored renders for the two worlds, with slow camera movement and existing weather effects. LIVE 3D retains the WebGL2 engine for all eight. Other worlds use live GPU whenever available. The blender-worlds.py producer script is included; the editable .blend source scenes are retained locally, not required to play. No external downloaded artwork.

### v0.32.0 - Event Horizon Studio
- New editable Blender black-hole scene with a packed procedural accretion-disk texture, sculpted emissive stream geometry, artistic gravitational lens arcs, nebula and stars. The scene is an original VFX illustration rather than a numerical relativistic simulation.
- Re-rendered lava and ice with higher-resolution sculpted terrain, fractured materials, layered cloud volumes, layered volcanic plume, glacial mist, optical bloom and improved camera composition. Three 1440×1640 Cycles studio plates; the live GPU renderer remains selectable. Gameplay unchanged.

### v0.33.0 - Dynamic Map Lab
- Two orbital platform sets: independently rendered Blender sky, planet, moon and platform layers with camera-follow parallax and seed-driven placement/mirroring.
- In Studio mode lava and ice alternate orbital/surface route on later visits; MAP ROUTE overrides Auto. Lava surface uses a GPU material-mask flow shader; the glacier gets drifting mist and the existing animated snow. LIVE 3D remains available. The Map Lab previews routes and seeded maps without starting a mission. No changes to combat or rules.
- Editable Blender sources retained locally; orbital moon surface textures Rock Face 04 by Dimitrios Savva / Poly Haven, CC0 (https://polyhaven.com/a/rock_face_04).

### v0.34.0 - Galactic Journey
- Twelve-stage AUTO itinerary across all eight worlds; lava and ice have dedicated orbital arrival, surface travel, and orbital departure stages. Manual world and route overrides remain. Four independent orbital layer compositions vary by map seed.
- Smooth background-only crossfades, route progress indicator, previous/next navigation and a timed preview tour. Existing six other environments retain their existing renderers, not new Blender scenes. Combat and progression are unchanged.

### v0.35.0 - Endless Transit
- Expedition default: four-axis movement (WASD/arrows and touch), continuous forward travel, 4,800 distance units per stage (~75 s at neutral cruise), recurring patrols, automatic refit/sector transition without an intermission. Classic mode remains available before launch.
- Continuous independently rendered Blender corridor tiles for two orbital worlds; repeated longitudinal spines, metal armor, cooling tanks, segmented rings, emissive guidance and parallax. The platform is scenic, not solid collision geometry. Other worlds keep earlier surface/space renderers.

### v0.36.0 - Guardian Siege
- Expedition has a guardian battle after each distance-based sector. The next sector begins only after defeating the guardian. Cruise continues at reduced speed during battles; each victory awards score, one hull repair and an automatic refit.
- Four original editable Blender bosses: Forge Warden, Cryo Leviathan, Gravity Sentinel, Prism Colossus. Thematic guardian selection uses the current world. Each has three health-driven phases, visible charging ring, distinct arcade pattern and capped projectiles. Original game sound cues for arrival, phase, pulse and defeat. Classic mode is unchanged.
- Guardian Hangar offers immediate practice; practice does not update campaign high scores. All four editable .blend models are stored locally in the Blender project folder.

### v0.37.0 - High Definition Platforms
- Re-rendered both original scrolling corridors from Blender at 2640x3000 and both orbital platform layers at 2640x3006, 160 Cycles samples with tighter adaptive thresholds. Existing geometry, alpha, art style and other layers preserved.
- High mode now renders gameplay at 2160x2460 backing resolution. AUTO keeps 1.5x–2x; FAST remains 1x. Prefiltered side-strip cache avoids expensive per-frame high-resolution scaling. Higher-resolution transition snapshots and 2x map lab preview. Boss campaign unchanged.
- HD comparison page shows same-crop V36/V37 at adjustable magnification.

### v0.38.0 - 6K Orbit Studio
- Four native portrait 6K platform masters, 5280×6000 corridors and 5280×6012 orbital platforms. The 3K textures are Lanczos downsampled from the same native renders. 6K assets load lazily only when selected; AUTO uses 3K in Auto/Fast and 6K in High/Ultra. Choose TEXTURES to override independently.
- ULTRA renders the game at 2880×3280 backing resolution; High 2160×2460, Auto 1080×1230–1440×1640, Fast 720×820. Existing gameplay, eight worlds, four guardian bosses and effects unchanged.
- Interactive same-crop 3K versus native 6K texture comparison, adjustable magnification.


### v0.39.0 - 6K Fleet Studio
Ten original Blender 6144 x 6144 transparent master renders: seven legacy hulls plus Spectre, Monolith and Eclipse. Runtime sprites are 768px Lanczos downsampling of each master. MIXED, MODERN and CLASSIC fleet options retain the existing gameplay rules. The 6K hangar loads only the selected master; upgrades retain the original dynamic mesh renderer. No external assets.

### v0.40.0 - Cinematic Hulls
- Cached 768px procedural material finish: panel seams, inset vents, emissive navigation lamps, directional metal highlights, and two persistent hull-wear states across all ten Blender silhouettes. Original 6K masters are not modified.
- Fleet Studio compares original art and cinematic finish, pristine/scuffed/breached states with a 2048px preview of the selected native master. The game uses the 768px cached finish and keeps the flight rules unchanged.
- The game and Dynamic Map Lab stop continuous rendering while paused or hidden and redraw on interaction or asset readiness.
