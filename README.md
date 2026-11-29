<div align="center">

# Ink Studio + Scene Kit

**Build interactive 3D pixel-art scenes and stream intros with Ink Studio.**

[![License](https://img.shields.io/github/license/timoncool/shapeshift-labs-ink-studio?style=flat-square)](LICENSE)
[![Stars](https://img.shields.io/github/stars/timoncool/shapeshift-labs-ink-studio?style=flat-square)](https://github.com/timoncool/shapeshift-labs-ink-studio/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/timoncool/shapeshift-labs-ink-studio?style=flat-square)](https://github.com/timoncool/shapeshift-labs-ink-studio/commits/main/)
[![Live demos](https://img.shields.io/badge/demo-live-brightgreen?style=flat-square)](https://timoncool.github.io/shapeshift-labs-ink-studio/)

**English** · **[Русский](README_RU.md)**

<a href="https://timoncool.github.io/shapeshift-labs-ink-studio/airship-dock/"><img width="49%" alt="Airship Dock at dusk" src="scene-kit/docs/previews/airship-dock.png"></a>
<a href="https://timoncool.github.io/shapeshift-labs-ink-studio/dusk-train-long/"><img width="49%" alt="Dusk Train and a cabin at sunset" src="scene-kit/docs/previews/dusk-train-long.png"></a>

[Airship Dock](https://timoncool.github.io/shapeshift-labs-ink-studio/airship-dock/) · [Dusk Train](https://timoncool.github.io/shapeshift-labs-ink-studio/dusk-train-long/)

</div>

Ink Studio is a JavaScript toolkit for sculpting 3D geometry, baking it into pixel-art Gaussian splats, and animating scenes. This fork adds reusable scenery, a browser player, and editable voxel modelling through the CLI and MCP. Use Node for building and headless rendering, or open the interactive demos in a browser with WebGPU.

## Features

- **Interactive loops** — Two finished demos with a timeline, pause, manual and automatic cameras, and sound.
- **Scene Kit** — A template, reusable scenery, a baker and a publishable WebGPU gallery.
- **Agent tools** — Scene authoring skill, examples and a local MCP modelling server.
- **Editable models** — Five recipes for grids, heightmaps, sprites, room plans and PLY. Export as GLB.
- **Rendering and animation** — Sculpt geometry, animate cameras and characters, and work with materials, lights and particles.

## Quick start

Requires Node 18 or later for the core. Use Node 22 or later to build the WebGPU Scene Kit player.

```sh
git clone https://github.com/timoncool/shapeshift-labs-ink-studio.git
cd shapeshift-labs-ink-studio
node cli/ink-studio.js render examples/scene.json --out studio/out/first-scene.png
```

## Contents

- [Agent-assisted scene creation](#agent-assisted-scene-creation)
- [Scene Kit and the browser player](#scene-kit-and-the-browser-player)
- [Sound and export for OBS](#sound-and-export-for-obs)
- [Connect the modelling MCP server](#connect-the-modelling-mcp-server)
- [Build editable voxel models](#build-editable-voxel-models)
- [First sculpted scene](#first-sculpted-scene)
- [Mesh, depth and asset interchange](#mesh-depth-and-asset-interchange)
- [Modelling, geometry and materials](#modelling-geometry-and-materials)
- [Animation, particles and physics](#animation-particles-and-physics)
- [Procedural worlds and editable scenes](#procedural-worlds-and-editable-scenes)
- [Lighting, rendering and publishing](#lighting-rendering-and-publishing)
- [Live shows, music and development](#live-shows-music-and-development)
- [Experimental Ink Engine](#experimental-ink-engine)

## Agent-assisted scene creation

Ask Claude Code or Codex to clone this repository and copy the entire `scene-kit/skills/ink-studio-scenes` folder into `~/.claude/skills/` or `~/.codex/skills/`, respectively. Keep `references` next to `SKILL.md`. Reload the client if it has not picked up the skill. Give the agent an image reference, describe what should happen in the loop, and ask for a browser preview before exporting. The skill handles scene authoring. The MCP server described below adds voxel modelling tools.

[Authoring skill](scene-kit/skills/ink-studio-scenes/SKILL.md) · [Airship Dock workflow](scene-kit/skills/ink-studio-scenes/references/airship-workflow.md)

Copy this prompt into your agent.

```text
Clone https://github.com/timoncool/shapeshift-labs-ink-studio. Install the whole scene-kit/skills/ink-studio-scenes directory, including references, in the skills directory for this client. Check that SKILL.md is in place and tell me if I need to reload the client. Read the scene skill and open a local browser preview from the included Scene Kit template.
```

## Scene Kit and the browser player

Install Node.js 22 or later and use a browser with WebGPU. Run the following from the repository root. Open the address printed by the server, normally `http://127.0.0.1:4173/`. The two public demos can be opened without a local build.

```sh
cd scene-kit
npm ci --prefix player
node scripts/bake-demo.mjs airship-dock
node scripts/bake-demo.mjs dusk-train-long
node scripts/pages.mjs
node player/serve.mjs
```

Drag the timeline to seek. Pause to inspect a frame, then use manual mode to orbit and zoom. Save View writes a JSONL camera record. GitHub Pages downloads it, and the local server appends it to `out/camera-views.jsonl`. Use `?t=25` for the initial time or `?camera=manual` for manual mode.

For a new scene, copy the template, reuse parts from the scenery library, and add a gallery entry. Set `INK_STUDIO` to the absolute path to this checkout, then run `node kit/bake.cjs <scene.js> <seconds> out/<id>/scene.bin` from `scene-kit`. Place `still.png` next to the binary and rerun `node scripts/pages.mjs`. Publish the contents of `scene-kit/site/` on GitHub Pages.

[Scene template](scene-kit/scenes/_template.js) · [Scenery library](scene-kit/scenes/lib/) · [Gallery manifest](scene-kit/demos.json)

## Sound and export for OBS

Use a Python environment with NumPy and SciPy to bake sound. Set `PYTHON` if the environment's interpreter is not the default one. To render Airship Dock to MP4, install FFmpeg with `libx264` and ensure a Node WebGPU adapter is available. Run from `scene-kit`. Add the resulting file as a Media Source in OBS and enable Loop.

```sh
node scripts/bake-demo.mjs airship-dock --audio
node scenes/airship-dock/render.mjs out/airship-dock/scene.bin out/airship-dock/obs.mp4 out/airship-dock/ambience.wav
```

Use `node scripts/bake-demo.mjs dusk-train-long --audio` for the second scene. Its bake also writes `ambience.wav`. Run the Pages builder again after a sound bake to include the track in the gallery.

## Connect the modelling MCP server

Register a local stdio server with command `node` and arguments `<absolute path to agent/mcp-server.js> --root <absolute path to the repository>`. In JSON-based clients, place that command and its arguments in an `mcpServers` entry. Reload the client, then call `model_build` with the following arguments. Relative paths resolve from `--root`.

```json
{"engine":"vox","source":"examples/model-build/crate.json","out":"studio/out/crate-from-mcp"}
```

## Build editable voxel models

Use the five example recipes from the repository root. The output contains editable scene.json, an exportable model.glb, a raw.png preview and a model.json report. Pass `--size` to set the largest dimension or `--overwrite` to rebuild. Paths inside recipes are relative to the recipe.

```sh
node cli/ink-studio.js model-build vox examples/model-build/crate.json --out studio/out/crate
node cli/ink-studio.js model-build terrain examples/model-build/island.json --out studio/out/island
node cli/ink-studio.js model-build depth examples/model-build/door.json --out studio/out/door
node cli/ink-studio.js model-build level examples/model-build/room.json --out studio/out/room
node cli/ink-studio.js model-build splat examples/model-build/painted-cloud.json --out studio/out/painted-cloud
node cli/ink-studio.js render studio/out/crate/scene.json --out studio/out/crate/render.png
```

<a name="using-the-library-in-node"></a>
<a name="scene-lifecycle-and-splat-data"></a>

## First sculpted scene

Save this as model.js at the root and run `node cli/ink-studio.js render model.js --out studio/out/model.png`. The exported function receives the toolkit and returns the scene ID, name, seed and build function. Finish the world after baking with `S.bake()`. Load the local toolkit from Node with `require('./index.js').load()`.

```js
module.exports = ({ makeBuilder, makeSculpt, KIT: K }) => ({
  id: 'sculpt-example',
  name: 'Carved stone',
  seed: 7,
  build(seed) {
    const palette = [0x080b10, 0x26313d, 0x566778, 0x9baeb8, 0xe5e9dc, 0x387548, 0x8fc75e];
    const B = makeBuilder(seed, palette);
    const S = K.sculpt(makeSculpt(B));
    const stone = { r: [1, 2, 3, 4] };

    S.ground({ r: [1, 1, 2] }, { rad: 4, res: 0.18 });
    S.box([0, 1.2, 0], [1, 1.2, 1], stone, { res: 0.12 });
    S.ball([0, 1.4, 0.9], 0.65, stone, { neg: true });
    S.ball([0, 2.7, 0], 0.5, { r: [1, 5, 6] }, { res: 0.1 });
    S.bake();

    return B.finish({
      cam: { target: [0, 1.4, 0], dist: 12, pitch: 0.2, yaw: 0.45 },
      detail: 14,
      dither: 0.25,
      radius: 5
    });
  }
});
```

<a name="importing-meshes"></a>
<a name="exporting-glb-models"></a>
<a name="importing-depth-maps"></a>
<a name="round-trip-asset-interchange"></a>

## Mesh, depth and asset interchange

Use `mesh` to inspect OBJ, glTF or GLB geometry, or `render` to render a mesh as splats. Use `export-glb` to export a scene or mesh. Use `depth` with a grayscale PNG or numeric depth map. An aligned RGB or RGBA PNG passed with `--image` supplies surface colour. The depth importer can save splats, a signed field and an OBJ mesh. Use `interchange` for glTF and layered raster round trips.

```sh
node cli/ink-studio.js render lab/assets/totem.obj --out studio/out/totem.png
node cli/ink-studio.js export-glb examples/scene.json --out studio/out/scene.glb
```

[Mesh topology](docs/mesh-topology.md) · [Depth maps](docs/depth-maps.md) · [Asset interchange](docs/asset-interchange.md)

<a name="geometry-and-materials"></a>
<a name="scenes-as-json"></a>
<a name="optional-textured-surfaces"></a>
<a name="fit-geometry-from-turntable-edits"></a>
<a name="texels-and-surface-coverage"></a>

## Modelling, geometry and materials

Build a scene with shapes such as `ball`, `box`, `lathe`, `tube` and `ground`. Use signed fields to combine or subtract shapes. Materials select palette ramps, and JSON scenes can assign material roles through a style such as `slate`, `moss` or `ember`. For pixel textures use `TexturedSurface.heightfield`, `sweep` or `grid`. Object-local texels help keep pixel detail attached to moving rigid parts.

[Example scene JSON](examples/scene.json) · [Surface materials](docs/surface-materials.md) · [Texels and coverage](docs/texel-coverage.md) · [Turntable shape fitting](docs/turntable-shape.md)

<a name="animation-and-puppets"></a>
<a name="particles-and-interaction"></a>
<a name="frame-local-splat-effects"></a>
<a name="physics-and-persistent-effects"></a>

## Animation, particles and physics

Set framing targets and paths with camera rigs. Assign deformation tags before baking if parts must move under a rig. Allocate particle pools before finishing the world. Attach particles to a stage and drive emissions with events or seeded timing. Use frame-local effects for transient splats and persistent simulation for trails or material interactions. Preview transitions and loop boundaries at known timestamps.

[Camera rigs](docs/camera-rigs.md) · [Animation timeline](docs/animation-timeline.md) · [Character rigs](docs/character-rigs.md) · [Simulation layers](docs/simulation-material-layers.md) · [Animated splat fields](docs/animated-splat-fields.md)

<a name="procedural-worlds"></a>
<a name="editable-3d-drawing"></a>
<a name="retained-authoring"></a>

## Procedural worlds and editable scenes

Use `KIT.procedural` for fields, placement and procedural layouts. Use `KIT.sculpt(S)` to add stroke and fill operations. Use `KIT.authoring.document` to store editable scene intent with stable IDs, seeds and undo/redo. Keep reusable data and assets separate from the generated scene output so a scene can be revised and baked again.

[Procedural tools](docs/procedural.md) · [Drawing primitives](docs/drawing-primitives.md) · [API reference](docs/reference/index.md)

<a name="control-shadows-by-object-and-light"></a>
<a name="rendering-and-command-reference"></a>
<a name="view-dependent-surface-materials"></a>
<a name="projected-and-procedural-effects"></a>
<a name="reflections-ripples-and-atmosphere"></a>
<a name="embedding-and-custom-scene-collections"></a>
<a name="browser-renderer"></a>
<a name="webgpu-graphs-and-gaussian-splat-import"></a>

## Lighting, rendering and publishing

Configure shadow casting and receiving per object and tune the directional light's shadow map. Use material layers for view-dependent finishes and projected effects. Add reflection captures, ripples, height fog and local atmosphere as needed. The CLI can render and export without a browser. For embedding, see the WebGL2 browser renderer and WebGPU graph guides. Scene Kit uses its own WebGPU gallery described above.

```sh
node examples/tileset-pick/object-shadows-demo.cjs studio/out/shadows
```

[Browser renderer](docs/browser-renderer.md) · [Scene publishing](docs/scene-publishing.md) · [WebGPU graphs](docs/webgpu-graphs.md) · [Render suite](docs/render-suite.md) · [Art passes](docs/art-passes.md)

<a name="live-show-control"></a>
<a name="cli-patch-tooling"></a>
<a name="screen-transitions"></a>
<a name="module-reference"></a>
<a name="validation-and-development"></a>
<a name="music-production"></a>

## Live shows, music and development

Use Signal Room for live audio routing, MIDI Clock or Ableton Link, SMPTE timecode and projection mapping. The patch CLI wires typed ports and lets you inspect stage output. The native sound library provides recorded instruments and performance examples. Run the checks below after code or public reference changes. Use `npm run docs:build` when intentionally changing the generated reference.

```sh
npm run docs:check
npm test
```

[Show control](docs/show-control.md) · [Patch tooling](docs/patch-tooling.md) · [Sound library](docs/native-sound-library.md) · [Audio post-production](docs/audio-post-production.md) · [Playable Inkwell Rebirth scenes](examples/inkwell-rebirth/README.md)

## Experimental Ink Engine

To try the WebGL2 game runtime, clone the source fork into a separate directory and select the pinned revision. It includes the Farol Walk, Arena and Ninho examples and headless tests. Our main branch contains the Scene Kit player and modelling tools.

```sh
git clone https://github.com/scostavinicius/shapeshift-labs-ink-studio.git ink-engine-research
cd ink-engine-research
git checkout --detach b942ab14e4602a29ea1383b6edaa7a999e7cfb6b
npm --prefix engine ci
npm --prefix engine test
node engine/cli.js play farol-walk --port 4196 --no-open
```

[Source version](https://github.com/scostavinicius/shapeshift-labs-ink-studio/tree/b942ab14e4602a29ea1383b6edaa7a999e7cfb6b/engine)

## Documentation

Source projects: [Ink Studio upstream](https://github.com/siliconjungle/shapeshift-labs-ink-studio) · [Regents AI splat-scenes](https://github.com/regents-ai/ash-template/tree/b0782255fa5f738af1b484f00c5f9602da88ace1/skills/splat-scenes) · [l0westbob modelling and MCP](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/4850b82b616376cfe399c5069f964c9877181393) · [scostavinicius game runtime](https://github.com/scostavinicius/shapeshift-labs-ink-studio/tree/b942ab14e4602a29ea1383b6edaa7a999e7cfb6b)

[Scene Kit reference](scene-kit/README.en.md) · [Modelling recipes and MCP](docs/model-build.md) · [Searchable API and CLI reference](docs/reference/index.md) · [Detailed upstream examples and reference (English)](https://github.com/timoncool/shapeshift-labs-ink-studio/blob/0d6d96ff270d99bf05e1da6d9834bb4f670375eb/README.md)

## Other projects by [@timoncool](https://github.com/timoncool)

| Project | Description |
| --- | --- |
| [ScreenSavy.com](https://www.screensavy.com) | Ambient scenes for screens |
| [VideoSOS](https://github.com/timoncool/videosos) | AI video production in the browser |
| [Bulka](https://github.com/timoncool/Bulka) | Browser music live coding |
| [ACE-Step Studio](https://github.com/timoncool/ACE-Step-Studio) | AI music studio for songs, vocals and covers |
| [Civitai MCP](https://github.com/timoncool/civitai-mcp-ultimate) | Civitai API for MCP clients |

## Authors and credits

- **Nerual Dreming** — [Telegram](https://t.me/nerual_dreming) · [neuro-cartel.com](https://neuro-cartel.com) · [ArtGeneration.me](https://artgeneration.me).
- **siliconjungle** created [Ink Studio](https://github.com/siliconjungle/shapeshift-labs-ink-studio). The voxel modeller and MCP transport build on [l0westbob's work](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/feature/three-modeling).
- Scene Kit's baker and player build on [Regents AI's splat-scenes](https://github.com/regents-ai/ash-template/tree/b0782255fa5f738af1b484f00c5f9602da88ace1/skills/splat-scenes). See the [upstream notices](scene-kit/licenses/).

## Support the author

If the project helps you make something, you can support its development. [All donation methods](https://github.com/timoncool/ACE-Step-Studio/blob/master/DONATE.md) · [DonationAlerts](https://dalink.to/nerual_dreming) · [Boosty](https://boosty.to/neuro_art).

## License

Licensed under the [MIT License](LICENSE).

Surface fragments can detach, follow shared wind, gather into live forms, and rejoin animated parts. See [surface materialisation](docs/materialisation.md) and the [interactive matter relay](examples/materialisation.html).

Named targets can drive shared brackets, labels, glyph ripples, depth visibility and optional magnified views. See [target inspection effects](docs/target-inspection.md) and the [interactive relay observatory](examples/target-inspection.html).

`KIT.palette` adds dependency-free two-color recipes, independent OKLCh channel curves, named material roles, reference-ramp transfer, and seekable palette paths. See [palette recipes](docs/palette-recipes.md) and the [interactive Chromatic garden](examples/palette-recipes.html). Export colors with `ink-studio palette examples/palette-recipe.json`.

`KIT.paint` adds dependency-free spectral paint mixing, reusable swatch recipes, tint/shade controls, gradients and baked RGB ramps or mixture lookup tables. See [paint mixing](docs/paint-mixing.md) and the [interactive Pigment atelier](examples/paint-mixing.html).

`KIT.curve` includes clothoid chains, torus knots, Lissajous curves, logarithmic, Archimedean and Fermat spirals, cycloids, spirographs, superellipses and flowers. They share arc-length paths for sweeps, route followers, particles, camera rails and curved text. See [curve families](docs/curve-families.md) and the [interactive Curve conservatory](examples/curve-families.html).

`KIT.curve` also supports cached closest-point queries, curvature estimates, adaptive sampling and periodic interpolation. `KIT.Q` supplies dependency-free quaternion SLERP/SQUAD, path-frame rotations and quaternion animation channels. See [curve analysis](docs/curve-analysis.md) and [Path observatory](examples/curve-analysis.html).

`KIT.sceneGraph` adds a dependency-free live affine hierarchy across rigged splats, sprite surfaces, point lamps, sockets and inspection/camera targets, with inherited visibility and world-preserving reparenting. See [live scene hierarchy](docs/live-scene-hierarchy.md) and the interactive [Lantern exchange](examples/live-scene-hierarchy.html). Inspect serialized graphs with `ink-studio hierarchy graph.json`.

`KIT.timeDomains` separates fixed simulation, sampled animation, continuous camera and interface time, with named child clocks, inherited rates, independent pause, wall-timed freeze/slow cues and checkpoints. See [shared time domains](docs/shared-time-domains.md) and the interactive [Clockwork pavilion](examples/shared-time-domains.html).

Camera rigs support dependency-free dolly zoom, tracked orbit, keyed crane moves, subject-height framing, composition, focus-driven lens breathing and smooth handoff to free controls. Shared `CameraLens` math unifies browser/headless FOV and millimeter lenses. See [cinematic camera rigs](docs/camera-rigs.md#cinematic-moves-and-live-control) and [Lantern passage](examples/cinematic-camera.html).

`KIT.lightEmitters` extends shaped area lights with lines, RGB/procedural cookies, animated sources and browser illumination of splats, textured surfaces and lit haze. The headless renderer reuses its existing area/spot systems; browser receiver and fog caches are reusable across camera movement. See [additional light emitters](docs/light-emitters.md) and [The prism court](examples/light-emitters.html).

`Typography` / `KIT.typography` adds dependency-free TrueType and portable outlines, kerning, transported curve text, per-glyph animation, contour write-on, seeded scrambling, native SDF extrusion, live bitmap sprites and existing surface materialisation. See [typography](docs/typography.md) and [The shape of words](examples/typography.html). Inspect the same frame data with `ink-studio typography type.json --at .6`.

`CameraImpulses` / `KIT.cameraImpulses` adds dependency-free directional translation/rotation, source-distance attenuation, propagation delay and layered handheld motion, with shared browser/headless pose application and compatibility with existing animation shake. See [directional camera impulses](docs/camera-impulses.md) and [Midnight midway](examples/directional-camera-impulses.html). Inspect portable motion with `ink-studio camera-impulses motion.json --at 1`.

`KIT.material` supplies shared roughness, metalness, IOR, transmission and coating descriptors, live binding edits and an inspector, backed by the existing stylized finishes and optics. See [material controls](docs/material-controls.md) and the [material atelier](examples/material-controls.html).

`KIT.renderGraph` adds scoped bloom, halation, depth outlines, restrained chromatic separation, block displacement, bounded pixel sorting and budgeted temporal feedback. Effects preserve full-resolution source images and accept object/depth masks. See [render effects and budgets](docs/render-graph.md#bounded-film-and-signal-effects) and the interactive [Signal House](examples/render-effects.html).

`KIT.procedural.mathFields` supplies finite complex-plane, polar and logarithmic charts; analytic deformation/flow/mask adapters; and bounded fixed-step attractor integration. It shares existing field-expression, streamline and trace tooling. See [procedural math fields](docs/math-fields.md) and the [strange garden](examples/math-fields.html).

`KIT.random` / `KIT.procedural.random` adds independent named streams, stable object/property keys, controlled distributions, correlated channels, coherent variation and replay checkpoints. See [randomness authoring](docs/randomness.md) and the interactive [seeded courtyard](examples/randomness.html).

Use [tessellated render grids](docs/render-grids.md) to resolve SDF/splat scenes into connected hexagons, alternating triangles or isometric diamonds. See the interactive [Prism Harbour demo](examples/render-grid.html).

Use [custom splat footprints](docs/splat-footprints.md) for square, wedge, star, cross, chipped, polygonal or painted marks on individual materials. Explore the [Mark Foundry](examples/splat-footprints.html), including a live silhouette editor.

Use [surface-aligned brush strokes](docs/surface-brush.md) for gouache, bristle, wash and ink marks following curvature, contours or authored vector fields. Their retained axes follow animated bones and CPU deformation. Try the [Pigment Coast / Painted Koi demos](examples/surface-brush.html).

Paint and inspect a velocity grid, then export the same [editable flow map](docs/flow-maps.md) for water, smoke, cloth, and debris.

Use [engraving and tonal art maps](docs/engraving.md) for light-responsive hatching, cross engraving, white-cut woodcut and stippled native surfaces. Explore the [Copperplate Cabinet](examples/engraving.html), with an animated moth and etched observatory.

Use [irregular mosaics and stained glass](docs/mosaic-surfaces.md) for fitted polygon pieces on flat or curved carriers, with real seams, bevels and optical transmission. Explore the [Tessera Collection](examples/mosaic-surfaces.html), featuring an animated lapis koi and glass pavilion.

Use [halftone and layered screen printing](docs/screen-print.md) for analytic circle, diamond and line screens with registered ink plates, paper grain, overprint and knockout. Explore [The Moonflower Press](examples/screen-print.html), with free camera controls and live plate proofs.

Use [adaptive stippling and pointillism](docs/stippling.md) to place native marks according to silhouette, curvature, light and authored detail. Explore [The Quiet Mark](examples/stippling.html).

Use [irregular mosaics and stained glass](docs/mosaic-surfaces.md) for fitted polygon pieces on planar or curved carriers, opaque grout, geometric bevels and native optical transmission. Explore [The Tessera Collection](examples/mosaic-surfaces.html).

Use [contour ribbons and topographic rendering](docs/contour-ribbons.md) to trace heightfields, SDF slices and curved-surface isolines into native marks. Explore [Lines of Matter](examples/contour-ribbons.html), including ribbons peeling into particles.

Use [faceted surface reconstruction](docs/faceted-surfaces.md) for optional flat SDF patches with per-object size, lattice orientation and colour grouping. Explore [Amethyst Quarry / Copperworks](examples/faceted-surfaces.html), including a rigged native flywheel and pixel-art façade decals.

Use [layered cut paper and relief](docs/paper-relief.md) for real apertures, paper thickness, parallax, native geometry and optional crisp front paint with baked soft shadows. Explore [The Quiet Orchard / Tidal Atlas](examples/paper-relief.html).

Use [voxel and relief-pixel surfaces](docs/voxel-surface.md) to sample selected signed fields into cubes, columns, slabs or shallow relief. [Solid Signals](examples/voxel-surface.html) includes a breakable tower and a sculpt that scatters into rigid blocks.

Use [thread, stitch and woven surfaces](docs/textile-rendering.md) for raised embroidery, interlocking knit loops and patterned warp and weft on curved charts. [Thread Studies](examples/thread-studies.html) includes an embroidered garden, a knitted moth and a woven harbor.

Use [sprite-based object reconstruction](docs/sprite-reconstruction.md) to switch named native geometry to a shared directional atlas at distance, with depth-tested texels and a camera-driven handoff. [Signal Transit](examples/sprite-reconstruction.html) includes a fleet approach and a close inspection bay.
