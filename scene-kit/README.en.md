# Ink Studio Scene Kit

[Русский](README.md) · [Interactive demo gallery](https://timoncool.github.io/shapeshift-labs-ink-studio/) · [Agent skill](skills/ink-studio-scenes/SKILL.md)

Build procedural pixel-art scenes in JavaScript, bake them into Gaussian splats, and play them in a WebGPU browser. This kit includes reusable forest, garden, stone, and water parts, plus a player with a timeline, pause, automatic and manual cameras, saved camera poses, and seekable audio.

The gallery includes **Airship Dock**, a 150-second scene with spatial audio, and **Dusk Train**, the original 120-second train and deer intro with its original camera motion and soundtrack. Three smaller examples round out the gallery.

To install the skill in Codex, copy `skills/ink-studio-scenes` into `~/.codex/skills/`. Keep its `references/` directory beside `SKILL.md`.

## Try it locally

From the `scene-kit` directory in this fork, with Node 22+ installed:

```sh
npm ci --prefix player
node scripts/bake-demo.mjs brain-on-air
node scripts/pages.mjs
node player/serve.mjs
```

Open `http://127.0.0.1:4173/`. To build Airship Dock or Dusk Train, use `airship-dock` or `dusk-train-long` as the demo name. Add `--audio` to synthesize audio with Python, NumPy, and SciPy. In the browser, use `?t=25` to open at a specific time and `?camera=manual` to start in manual camera mode.

The default engine is the root of this fork. You can use another compatible checkout by setting `INK_STUDIO`. Start your own scene with [the template](scenes/_template.js) and add it to [the demo catalogue](demos.json). The generated `site/` directory can be hosted as static files. Camera poses download as JSONL on static hosts and append to a file on the local server.

[MIT license](LICENSE) · [Upstream notices](licenses/)
