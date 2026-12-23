---
sidebar_position: 8
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# PCBs

## Overview

Everything should be ready for a handwire at this point, but if you'd like the design to be more accessible to, and easily replicable by others, you might want to design a PCB as well.
To help you get started, Ergogen can automatically position the necessary footprints and an edge cut (or, other markings) so that all you need to do manually in KiCad is the routing.
(Or, not even that, if you decide to use an auto-router.)

<br />





## Usage

A `pcbs` block in the config looks something like the following:

```yaml
pcbs:
  <pcb_name>:
    outlines:
      - outline: <reference to existing outline> # required
        layer: <which KiCad layer to draw on> # default = Edge.Cuts
      ...
    footprints:
      - where: <filter> # same as for outlines
        asym: source | clone | both # same as for outlines, default = source
        adjust: <anchor> # same as for outlines
        what: <footprint to use> # required
        params: <param object for the footprint>
      ...
    references: <boolean, whether to show component references on the pcb> # default = false
    template: kicad5 | kicad8 | <bundled template name> # default = kicad5
    params: <anything, pcb-level custom parameters passed to the template>
  ...
```

:::note
The `pcbs.outlines` and the `pcbs.footprints` sections can both contain either arrays or objects, just like with outline or case parts previously.
Use whichever is more convenient.
:::

The most common use for the `pcbs.<pcb_name>.outlines` section is to define an edge cut for the PCB.
Simply reference one of the previously defined outlines through the `outline` setting and you're good to go.
Additionally, the section can also be used to send arbitrary marks to other silk or user defined layers, if its `layer` setting is specified.

Then comes the meat of the PCB declaration: placing footprints.
The `where`/`asym`/`adjust` keys do the exact same thing they did for [Outlines](./outlines.md#common-attributes), only now the points they produce will be used to place the footprint selected by the `what` key.
Since `where: true` matches the mirrored points too, a single declaration fills both halves of a split board.
To target only one half, see `asym` in [Outlines](./outlines.md#common-attributes).

For a list of built-in footprints available, please check the contents of [this folder](https://github.com/ergogen/ergogen/tree/v4.3.0/src/footprints) &ndash; the basename of each file here is what we can specify under the `what` key.
As for what parameters the chosen footprint can take, please refer to the footprint file's top comment (or the `params` section within the module exports).

Footprint parameters can take simple values like a ***boolean***, ***number***, or ***string***, or groups of values like an ***array*** or ***object***.
Ergogen also supports its own types, such as ***net*** and ***anchor***.
Each parameter's default value in the footprint also sets its type.

- **Nets** have unique string names and internal numbers that tell KiCad which components to connect when you route the PCB.
  Some nets, like `from` and `to` on the built-in switch and diode footprints, have no default, so your config has to set them.
  Ergogen keeps net text literal without evaluating math, so `"1"`, `u`, and `"1+2"` all work as net names.
  Quote values that YAML would otherwise read as a number or boolean, like `"1"` or `"true"`, because unquoted `1` or `true` isn't text and Ergogen rejects it.

- **Anchors** can be used to pass points to the footprint other than the position it will be placed at.
  Ergogen resolves them starting from the footprint's own point, so an anchor with just a `shift` and no `ref` lands relative to the footprint.

Use [templating](./points.md#keys) to pass key-level attributes to a footprint.
When you place the same footprint at several points, Ergogen fills in the templates from each point's own attributes.

:::info
For example: assuming custom `from_net` and `to_net` attributes have been filled out in the points section, all keys on the keyboard can be placed by a single footprint declaration through templating, like so:

```yaml
pcbs.<pcb_name>.footprints:
  - where: true # everywhere
    what: mx # Cherry MX type switches
    params:
      from: "{{from_net}}" # double curly braces means templating...
      to: "{{to_net}}" # so, reading from the point's key-level attributes
```
:::

Ergogen runs templating and conversion on any text value, using the parameter's type to decide how to read it:

- For a ***string*** or ***net***, Ergogen keeps the text as is.
  A template with an unknown name fills in as empty text.
  For a net, that means "no net", so a typo like `{{form_net}}` leaves the pad unconnected without an error.
- For a ***number***, Ergogen evaluates the text like any other number in the config, so [units](./units.md), unitless math, and quoted numbers all work, such as `2u`, `2 * 3`, `"6"`, or `"{{width}} / 2"`.
- For a ***boolean***, Ergogen evaluates the text as a math expression and uses `true` when it evaluates to `true` or `1` (such as a boolean flag like `choc`, a comparison like `w == 3`, `"true"`, or `"1"`).
  Other text that Ergogen can evaluate becomes `false`, including `"false"`, `"0"`, `"2"`, and empty text.
- For an ***array***, ***object***, or ***anchor***, Ergogen reads the text as YAML, so `"[{{row}}, 2]"` becomes a list (for an ***anchor***, numeric text like `"1"` stays a point name).

For a non-text value you write directly (like `10`, `true`, `[1, 2]`, or `{a: 1}`), Ergogen skips templating and conversion and checks that it matches the parameter's type, rejecting mismatches and `null`.
Two exceptions pass through as written: a ***string*** parameter also accepts a direct number or boolean, and a ***boolean*** parameter also accepts a direct number.
A ***number*** parameter always has to be finite, whether written directly or as a formula.

A footprint's `params` can also hold a `mirror` object.
Its values override the normal ones whenever the footprint lands on a [mirrored point](./points.md#mirroring), just like the key-level `mirror` attribute does for points.

Say we're putting a Pro Micro on each half of a split board, face up on the left and face down on the right.
Mirroring places the same footprint on the right but doesn't flip it, so we flip it with its `orientation` parameter.

Our `where` filter matches only the left `controller` point.
We use `asym: both` to place the footprint at its mirrored copy too:

```yaml
points:
  zones.controller: # a single point for the left controller
  mirror: 50 # mirror axis at x = 50
pcbs.main.footprints:
  mcu:
    what: promicro
    where: controller
    asym: both
    params:
      orientation: up # face up on the left
      mirror:
        orientation: down # flipped face down on the right
```

Ergogen merges `mirror` onto the rest of `params` with the same rules as [inheritance](./preprocessing.md#inheritance), so you only need to list what changes.

After both outlines and footprints are placed, only some fine-tuning is left for Ergogen to do:

- Globally show or hide all footprint references on the final PCB according to the `references` key.

- Fill the PCB metadata:
  - the name according to the `<pcb_name>` given in the config,
  - the version and author according to the top level `meta.version` and `meta.author` (see [Metadata](./metadata.md)).

- Paste the calculated outlines and footprints into the correct PCB template (specified via `pcbs.<pcb_name>.template`).

The result is an **un-routed** KiCad PCB, meaning that while everything knows what it **should** connect to, nothing's actually connected yet.
It's because the logistics (or, more like, the "topology") of potentially intersecting traces is not exactly trivial for a machine to automatically figure out.
From this point on, we can either trust an auto-router program to try and figure it out anyway (which is entirely possible for a simple keyboard project, even if not trivial), or we can route the connections manually (which is not nearly as hard as these disclaimers make it sound, by the way).

:::tip
Keyboards tend to incorporate lots of keys, while microcontrollers tend to lack that many general purpose I/O pins.
The most common solution is matrix wiring, which you can learn about [**here**](https://komar.blog/posts/how-to-make-a-keyboard-the-matrix/) or [**here**](https://www.dairequinlan.com/2020/12/the-keyboard-part-2-the-matrix/).
Additionally, [**here**](https://wiki.ai03.com/books/pcb-design/page/pcb-guide-part-1---preparations)'s a very good introductory KiCad tutorial covering most bases.
:::

<br />







## Examples

<details>
<summary>Simple Keys + MCU</summary>

Here we put a switch and a diode at every key of a small mirrored board, plus a Pro Micro between the two halves.
Each half has three columns and two rows, and the `board` outline (the key rectangles plus a bridge) becomes the edge cut.
The bridge and the controller both sit at the average of the two index home keys, right on the mirror line.
Without rotation, the Pro Micro's USB port would face the left index key, and the plug would hit that key.
So `adjust` turns the controller 90° clockwise (`rotate: -90`) to point the port up at the top edge, and the bridge is 36 mm tall to fit it.

The switch and diode nets come from templating.
`{{colrow}}` is different at every key, so each switch and its diode share a net of their own, like `pinky_home`.
`{{col.name}}` and `{{row}}` repeat along a column or a row, so they form the matrix: every pinky switch connects to `pinky`, and every home-row diode to `home`.
The diodes use the same points as the switches, so `adjust` shifts each one 4.7 mm down, below the switch's two pins.

On the mirrored half, `colrow` gets a `mirror_` prefix, so those pairs get nets of their own too (`mirror_pinky_home`).
`{{col.name}}` and `{{row}}` stay the same, though, and the matrix needs a different column and row pair at every key.
So the switches set `to` again under `mirror`, which Ergogen uses on mirrored points, to give the right half its own column nets, like `mirror_pinky`.
Both halves share the `bottom` and `home` row nets.
The footprints themselves aren't flipped, which is why the pins sit in the same spot on both halves.

The `promicro` footprint takes one net parameter per pin, so the controller's `params` put the six column nets and the two row nets on eight of its pins.

Here's the full config, with the placed footprints in the Visualization tab:

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
  mirror:
    ref: matrix_index_bottom
    distance: 3u
outlines:
  _keys:
    - what: rectangle
      where: true
      size: 18
      bound: true
  _bridge:
    - what: rectangle
      where:
        aggregate.parts: [matrix_index_home, mirror_matrix_index_home]
      size: [3u, 36]
  board:
    - _keys
    - _bridge
pcbs:
  main:
    outlines:
      edge:
        outline: board
    footprints:
      keys:
        what: mx
        where: /matrix_/
        params:
          from: "{{colrow}}"
          to: "{{col.name}}"
          mirror:
            to: "mirror_{{col.name}}"
      diodes:
        what: diode
        where: /matrix_/
        adjust:
          shift: [0, -4.7]
        params:
          from: "{{colrow}}"
          to: "{{row}}"
      mcu:
        what: promicro
        where:
          aggregate.parts: [matrix_index_home, mirror_matrix_index_home]
        adjust:
          rotate: -90
        params:
          P21: pinky
          P20: ring
          P19: index
          P18: mirror_index
          P15: mirror_ring
          P14: mirror_pinky
          P16: bottom
          P10: home
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Un-routed PCB for a mirrored board: an edge cut around both halves, a switch with a diode below its pins at every key, a Pro Micro between the halves with its USB port facing up, and one enlarged pinky home key with its pinky_home, pinky, and home nets](./assets/pcbs_simple.png)

</div>

The gray dashed guides point to the enlarged pinky home key.
Inside the inset, the dashed lines show what will connect when we route the board.
`pinky_home` joins the switch and diode, while `pinky` and `home` continue to the rest of the matrix.

</TabItem>
</Tabs>

</details>

<br />










## Footprints

For anything the [built-in footprints](https://github.com/ergogen/ergogen/tree/v4.3.0/src/footprints) don't cover, we can put a `.js` footprint of our own (or someone else's) in the `footprints/` folder of a [bundle](./formats.md#bundles) and use it by name in `what`, just like a built-in one.
To write one from a KiCad footprint, see [Extending Ergogen](./extending.md#footprints).

<br />

## Templates

Besides footprints, Ergogen also provides a set of default, built-in templates for different KiCad versions (found in [this folder](https://github.com/ergogen/ergogen/tree/v4.3.0/src/templates)).
`kicad5`, the default, writes the PCB file in KiCad 5's format, and `kicad8` writes it in KiCad 8's format.
A custom template goes in the `templates/` folder of a [bundle](./formats.md#bundles), so `templates/my_template.js` is selected with `template: my_template`.
To write one, see [Extending Ergogen](./extending.md#templates).
