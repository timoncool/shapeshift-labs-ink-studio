# Build editable voxel models

[Русский](model-build.ru.md)

`model-build` turns small models into Ink Studio scenes that you can render or edit. It also exports a GLB with one mesh per material, a raw mesh preview and a JSON report with each part's bounds. Run these examples from the repository root with Node 18 or later.

| Engine | Input | Example |
| --- | --- | --- |
| `vox` | Letter grids with a colour per letter. | [Cargo crate](../examples/model-build/crate.json) |
| `terrain` | Grayscale PNG or seeded noise and optional bands, water and slopes. | [Island](../examples/model-build/island.json) |
| `depth` | Colour sprite and grayscale depth PNG of the same dimensions. | [Door relief](../examples/model-build/door.json) |
| `level` | Tiles or polygonal sectors with floor and wall heights. | [Dock storage room](../examples/model-build/room.json) |
| `splat` | Gaussian splat or point-cloud PLY, optionally configured by a JSON recipe. | [Painted point cloud](../examples/model-build/painted-cloud.json) |

```sh
node cli/ink-studio.js model-build vox examples/model-build/crate.json --out studio/out/crate
node cli/ink-studio.js model-build terrain examples/model-build/island.json --out studio/out/island
node cli/ink-studio.js model-build depth examples/model-build/door.json --out studio/out/door
node cli/ink-studio.js model-build level examples/model-build/room.json --out studio/out/room
node cli/ink-studio.js model-build splat examples/model-build/painted-cloud.json --out studio/out/painted-cloud
node cli/ink-studio.js render studio/out/crate/scene.json --out studio/out/crate/render.png
```

Use `--size <number>` to fit the longest side to a size in scene units. Use `--overwrite` when rebuilding into an existing model directory. Paths to PNG or PLY assets in a recipe are relative to the recipe file.

In a letter grid, a dot or space leaves a cell empty. Slash-separated rows form one plan. `layers` lists plans from bottom to top, while `front` lists pictures from front to back. Use `cell` for the block size and give a colour an optional `role` to name its ramp in the editable scene.

`scene.json` contains a `vox` solid. Change its grid or palette roles and run `ink-studio render` again to see the edit. After changing the **input recipe**, rerun the model build if you also need an updated GLB and preview.

## Use the same builder from MCP

For Claude Code, you can paste this setup request into a chat.

```text
Install Ink Studio Scene Kit from https://github.com/timoncool/shapeshift-labs-ink-studio. Clone it into a local checkout. Copy scene-kit/skills/ink-studio-scenes into ~/.claude/skills/ with its references intact. In my project, register the Ink Studio stdio MCP server using node and the absolute path to agent/mcp-server.js, with --root pointing to the checkout. Verify that model_build is listed and builds examples/model-build/crate.json into studio/out/crate-from-mcp. Remind me to restart Claude Code to load the skill and server.
```

Configure your client to run `node /absolute/path/to/ink-studio/agent/mcp-server.js --root /absolute/path/to/ink-studio` over stdio. The root sets the base directory for relative paths. Call the `model_build` tool with this payload.

```json
{
  "engine": "vox",
  "source": "examples/model-build/crate.json",
  "out": "studio/out/crate-from-mcp"
}
```

The tool accepts optional `size` and `overwrite` fields. It returns the scene, GLB and preview paths together with block and triangle counts.

The modelling engines and MCP transport were adapted from [l0westbob's modelling branch](https://github.com/l0westbob/shapeshift-labs-ink-studio/tree/4850b82b616376cfe399c5069f964c9877181393).
