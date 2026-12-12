---
sidebar_position: 9
---

# Usage

## CLI

:::info
Ergogen needs Node.js 24 or newer.
:::

### For end users

If the command line is more your thing, you can install the latest ergogen release by issuing:

```shell
npm i -g ergogen
```

With npm 12 or newer, add `--allow-git=all` to that command, since two of Ergogen's dependencies come from GitHub.

Once it's installed, you can pass an input config and an output folder to the `ergogen` command like so:

```shell
ergogen input.yaml -o output_folder
```

The input doesn't have to be a single YAML file.
Ergogen takes any of these:

- a config file in YAML, JSON, or JavaScript (`.yaml`, `.yml`, `.json`, or `.js`), recognized by its content rather than its extension;
- a JSON export from the Keyboard Layout Editor (KLE);
- a `.zip` or `.ekb` bundle; or
- a folder laid out like a bundle.

To know what each of these looks like, see the [input](./formats.md#input) and [bundles](./formats.md#bundles) sections of the file formats page.

Here's the full set of command line options:

- **`-o`**, **`--output`**: Ergogen writes to `output` in the folder you run the command from.
  Give a different folder here to send the results elsewhere.
- **`-d`**, **`--debug`**: A normal run writes the outlines, cases, and PCBs.
  In debug mode, Ergogen also writes the files it works from, like the preprocessed config and a drawing of the points, and includes "private" items whose names start with `_`.
- **`--clean`**: Files left over from an earlier run normally stay in the output folder.
  With `--clean`, Ergogen empties the folder before writing, but keeps the folder itself.
  It only cleans once the config has gone through, so a failed run leaves the old output alone.
- **`--svg`**, **`--generate-svg`**: Outlines are written as DXF files by default.
  This option adds an SVG next to each DXF (debug mode does this anyway).
- **`--help`** lists these options.
- **`--version`** prints the version number.

To know which files land in the output folder in each mode, see the [output section](./formats.md#output).

When a run goes through, `ergogen` exits with `0`.
Otherwise, the exit code says where it stopped, which comes in handy when you call `ergogen` from a script:

- `1` means no config was given.
- `2` means the config is missing or can't be opened (a broken bundle lands here too).
- `3` means something went wrong while processing the config, including text that Ergogen can't parse.
  The command prints the error before it exits.

### For development

If you want to sneak a peek of the features being developed on the cutting edge, or would like to contribute stuff, you can clone the repo locally by:

```shell
git clone https://github.com/{{engine.repository}}.git
cd ergogen
npm install
```

With npm 12 or newer, the last line needs `--allow-git=all` too.

The clone starts on `develop`, the default branch, where new work lands first.

To use this local copy, you would call `node src/cli.js` instead of the global `ergogen` command.
So the above example would change to:

```shell
node src/cli.js input.yaml -o output_folder
```

To run the tests, use:

```shell
npm test
```

For a coverage report as well, use `npm run coverage` instead.
It prints a summary table and writes a browsable HTML report to the `coverage` folder.

If you'd like to contribute a change, the [contributions](https://github.com/{{engine.repository}}#contributions) section of the README asks for three things, so the Git history stays linear and the test suite comprehensive:

- Keep the commits a straight chain.
- Rebase them on the current `develop`.
- Keep the test coverage at 100%.
