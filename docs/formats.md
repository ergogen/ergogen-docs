---
sidebar_position: 10
---

# File formats

## Input

This YAML config places one key in the `matrix` zone:

```yaml
points:
  zones:
    matrix:
```

The same config in JSON uses `{}` for the empty `matrix` entry:

```json
{"points": {"zones": {"matrix": {}}}}
```

And here it is in JavaScript:

```js
const zones = {matrix: {}}
return {points: {zones}}
```

An assignment to `module.exports` won't work.

The CLI prints `Interpreting format: YAML` for YAML and JSON configs, `Interpreting format: JS` for JavaScript configs, and `Interpreting format: KLE (Auto-debug)` for a Keyboard Layout Editor export.

### Bundles

If your board needs a custom footprint, PCB template, or outline, pass `ergogen` a bundle instead of a config file, either as a folder or as a `.zip` or `.ekb` archive:

```shell
ergogen my-board -o output_folder
ergogen my-board.zip -o output_folder
```

Inside, a bundle looks something like the following:

```text
my-board/
├── config.yaml          # or config.yml, config.json, config.js (just one)
├── footprints/          # optional, *.js
│   └── my/switch.js     # used as what: my/switch
├── templates/           # optional, *.js
│   └── my_template.js   # used as template: my_template
└── outlines/            # optional, *.svg and *.js
    └── brand/logo.svg   # used as what: brand/logo
```

Ergogen reads the bundled config just like a standalone config file.
When you make an archive, zip the contents of `my-board` so the config sits at the top of the bundle.

The name you use in your config comes from the path inside `footprints/`, `templates/`, or `outlines/`.
For outlines, drop the file extension.
For footprints and templates, stop at the first dot, so `footprints/my/switch.v2.js` goes in the config as `my/switch`.
If a bundled file and a built-in one have the same name in the config, Ergogen uses the bundled file.
For example, with `footprints/mx.js` in the bundle, Ergogen uses that footprint wherever the config says `what: mx`.

See how to write [footprints](./extending.md#footprints), [PCB templates](./extending.md#templates), and [JavaScript outlines](./extending.md#outlines), or how to export an [SVG outline](./outlines.md#outlines-from-a-bundle).
In bundled JavaScript, Ergogen lets you use `require()` to load only `makerjs` and the engine's own `package.json` (to read its version).

When the bundle is a folder, Ergogen follows symbolic links to other folders, which is handy for sharing one footprint library between several boards.

## Output

Ergogen writes the results from a standalone config or a bundle to the output folder (`output` unless you pass `-o`), with a sub-folder for each kind of result.
A normal run of a config with a `board` outline, a `plate` case, and a `main` PCB gives us:

```text
output/
├── outlines/
│   └── board.dxf
├── cases/
│   └── plate.jscad
└── pcbs/
    └── main.kicad_pcb
```

Here's what to expect when you open these files:

- **DXF and SVG**: all 2D output is in millimeters.
  The DXF keeps [Ergogen's coordinates](./points.md), so a square centered on a key at `[0, 19]` stays centered there when you open it in CAD.
  The SVG shifts the outline to fit its frame but keeps it right side up.
- **JSCAD**: Ergogen writes an [OpenJSCAD v1](https://neorama.de)-style script for each case, not a ready-to-print mesh.
- **KiCad PCB**: Ergogen writes just the `.kicad_pcb`, with no schematic or project file.
  It has the footprints, nets, and outlines in place, ready for [routing](./pcbs.md).

Use `--svg` for a quick look at your outlines in a browser.
Debug mode (`-d` or `--debug`) lets you check where your keys landed and what changed during [preprocessing](./preprocessing.md).
Here's which files each mode writes:

| File | Default | `--svg` | `--debug` |
| --- | --- | --- | --- |
| `outlines/<name>.dxf` | ✅ | ✅ | ✅ |
| `outlines/<name>.svg` | ❌ | ✅ | ✅ |
| `outlines/<name>.yaml` (MakerJS model) | ❌ | ❌ | ✅ |
| `cases/<name>.jscad` | ✅ | ✅ | ✅ |
| `pcbs/<name>.kicad_pcb` | ✅ | ✅ | ✅ |
| `source/raw.txt`, `source/canonical.yaml` | ❌ | ❌ | ✅ |
| `points/units.yaml`, `points/points.yaml` | ❌ | ❌ | ✅ |
| `points/demo.dxf`, `points/demo.svg`, `points/demo.yaml` (points drawing) | ❌ | ❌ | ✅ |
| "Private" outlines, cases, and PCBs (names starting with `_`) | ❌ | ❌ | ✅ |

:::note
If a normal run would write no files, Ergogen prints a message and tries again in debug mode instead of stopping.
:::
