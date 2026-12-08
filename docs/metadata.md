---
sidebar_position: 3
---

# Metadata

The `meta` top-level key can contain arbitrary metadata documenting the keyboard in question, from e-mail addresses and GitHub links to your Nan's favorite pie recipe.
A `meta` block looks something like the following:

```yaml
meta:
  engine: 4.3.0
  version: v0.2
  author: Jane Doe
  url: https://example.com/my-board   # ignored by Ergogen
```

The only fields Ergogen interprets and uses from it are:

- **`engine`**: Set `engine` to the Ergogen version you wrote the config for, using [semver](https://semver.org/) in the usual `[major].[minor].[patch]` form (for example, `4.3.0`).
  Ergogen checks for *compatibility*, not exact equality, so an `engine` value of `4.3.0` means "at least `4.3.0`, up to (and excluding) `5.0.0`".

  Ergogen is a bit lenient with the spelling: a leading `v` is fine, as in `v4.3.0`.
  It ignores a `-` and everything after it, so `4.3.0-beta` counts as `4.3.0`.
  Ergogen also fills missing parts with zeros, so `"4.3"` becomes `4.3.0` and `"4"` becomes `4.0.0`.

  :::caution
  Quote the shorter forms.
  YAML reads unquoted `engine: 4.3` and `engine: 5` as numbers, and `engine` has to be a string.
  A full `4.3.0` is safe without quotes, because it isn't a valid number.
  :::

- **`version`**: Not to be confused with `engine`, `version` is just a piece of string metadata Ergogen embeds in the KiCad PCBs it generates.
  It becomes the revision (`rev`) in the title block of each PCB, and defaults to `v1.0.0` if you leave it out.

- **`author`**: Like `version`, this one ends up in the title block, in its `company` field.
  It defaults to `Unknown`.

:::note
Ergogen uses the PCB's name (its key under `pcbs`) for the title block's `title`.
The `kicad8` template also adds the date of the run, and records the Ergogen version that wrote the file as `generator_version`.
:::
