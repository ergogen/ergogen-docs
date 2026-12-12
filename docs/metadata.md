---
sidebar_position: 3
---

# Metadata

The `meta` top-level key can contain arbitrary metadata documenting the keyboard in question, from e-mail addresses and GitHub links to your Nan's favorite pie recipe.
A `meta` block looks something like the following:

```yaml
meta:
  engine: {{engine.version}}
  version: v0.2
  author: Jane Doe
  url: https://example.com/my-board   # ignored by Ergogen
```

The only fields Ergogen interprets and uses from it are:

- **`engine`**: Set `engine` to the Ergogen version you wrote the config for, using [semver](https://semver.org/) in the usual `[major].[minor].[patch]` form (for example, `{{engine.version}}`).
  Ergogen checks for *compatibility*, not exact equality, so an `engine` value of `{{engine.version}}` means "at least `{{engine.version}}`, up to (and excluding) `{{engine.nextMajor}}`".

  Ergogen is a bit lenient with the spelling: a leading `v` is fine, as in `{{engine.release}}`.
  It ignores a `-` and everything after it, so `{{engine.version}}-beta` counts as `{{engine.version}}`.
  Ergogen also fills missing parts with zeros, so `"{{engine.minor}}"` becomes `{{engine.minor}}.0` and `"{{engine.major}}"` becomes `{{engine.major}}.0.0`.

  :::caution
  Quote the shorter forms.
  YAML reads unquoted `engine: {{engine.minor}}` and `engine: {{engine.major}}` as numbers, and `engine` has to be a string.
  A full `{{engine.version}}` is safe without quotes, because it isn't a valid number.
  :::

- **`version`**: Not to be confused with `engine`, `version` is just a piece of string metadata Ergogen embeds in the KiCad PCBs it generates.
  It becomes the revision (`rev`) in the title block of each PCB, and defaults to `v1.0.0` if you leave it out.

- **`author`**: Like `version`, this one ends up in the title block, in its `company` field.
  It defaults to `Unknown`.

:::note
Ergogen uses the PCB's name (its key under `pcbs`) for the title block's `title`.
The `kicad8` template also adds the date of the run, and records the Ergogen version that wrote the file as `generator_version`.
:::
