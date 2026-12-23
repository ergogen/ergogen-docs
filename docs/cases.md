---
sidebar_position: 7
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Cases

## Overview

<div style={{textAlign: 'center'}}>

![An outline extruded into a block, a second extruded part shifted up inside it, and the subtraction that leaves a tray](./assets/cases_overview.png)

</div>

Cases add a pretty basic and minimal 3D aspect to the generation process.
In this phase, we take different outlines (defined in the previous section, even the "private" ones), extrude and position them in space, and combine them into one 3D-printable object.
That's it.
Declarations might look something like the following:

```yaml
cases:
  <case_name>:
    - what: outline # default option
      name: <outline_ref>
      extrude: <number> # default = 1, in mm
      shift: [<x>, <y>, <z>] # default = [0, 0, 0], in mm
      rotate: [<ax>, <ay>, <az>] # default = [0, 0, 0], in degrees
      operation: add | subtract | intersect # default = add
    - what: case
      name: <case_ref>
      # no extrude here
      shift: # same as above
      rotate: # same as above
      operation: # same as above
    - ...
  ...
```

When the `what` is `outline`, `name` specifies which outline to import onto the xy plane, while `extrude` specifies how much it should be extruded along the z axis.
An `extrude` of `0` isn't a valid height.
To leave a part out, mark it [`$skip: true`](./preprocessing.md#parameterization) instead.

When the `what` is `case`, `name` specifies which case to reuse.
Ergogen builds cases from top to bottom, so that case has to appear earlier in the config.
It's already a 3D object, so there's nothing to extrude.

Once we have our base 3D object, Ergogen first `rotate`s it, then `shift`s it, and finally combines it with what we have so far according to `operation`.
The rotation is relative: the part turns around the center of its own bounding box in x and y, at z = 0.
So `rotate: [0, 0, 90]` spins a part in place instead of swinging it around the origin.
Both `rotate` and `shift` accept [units and formulas](./units.md), so `shift: [1u, 0, 2]` slides a wall one `u` (19 mm by default) along x and lifts it 2 mm.
Ergogen ignores the first part's `operation`, since there's nothing to combine it with yet.
That part simply becomes the starting solid.

An outline with no shapes counts as empty in `cases`, and Ergogen skips it without an error.
If a case has no parts left (for example, when every part is marked `$skip: true` or uses an empty outline), Ergogen writes no `.jscad` file for it, though later cases can still refer to it as an empty part.

If we only want to use an object as a building block for further objects, we can employ the same "start with an underscore" trick we learned at the outlines section to make it "private".
Ergogen then leaves it out of the output folder unless you run in [debug mode](./formats.md#output), so you can still check a building block on its own.

Individual case parts can again be listed as an object instead of an array, if that's more comfortable for inheritance/reuse (just like for outlines).
And speaking of outline similarities, the `[+, -, ~]` plus name shorthand is available again.
First it will try to look up cases, and then outlines by the name given.
Stacking is omitted as it makes no sense here.

Ergogen writes each case as a [JSCAD script](./formats.md#output), not a mesh, so a slicer can't open it as is.
To get an STL, load your config in the [web UI](https://ergogen.xyz).
It converts each case and lists `<name>.stl` for download, as long as its STL Preview setting is on (the default).
If you use the CLI, open the `.jscad` file in [OpenJSCAD v1](https://neorama.de) and export it as STL from there.

## Examples

<details>
<summary>Simple Extrusion</summary>

The simplest case is a single extruded outline, such as the flat bottom plate of a sandwich-style case.
Our `board` outline puts an 18 mm square on each key of a small column-staggered matrix, and `bound: true` bridges the 1 mm gaps between the squares to make one flat shape.
We extrude it 1.6 mm into the `plate` case, and since `what: outline` is the default, `name` and `extrude` are all the part needs:

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones.matrix:
  columns:
    pinky:
    ring.key.stagger: 5
    index.key.stagger: 2
  rows:
    bottom:
    home:
outlines:
  board:
    - what: rectangle
      where: true
      size: 18
      bound: true
cases:
  plate:
    - name: board
      extrude: 1.6
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The board outline drawn flat, then the same shape extruded into a 1.6 mm slab](./assets/cases_extrusion.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Unibody Case</summary>

A simple way to get a printable case is a tray: a solid block, hollowed out from the top, with switch holes cut through the floor so that the floor doubles as the switch plate.
Here we build one for a unibody board, where both halves of a split layout sit on a single piece.

The points are a small matrix of three columns and two rows, and `mirror` copies it to the right, so the two index columns end up `3u` (57 mm) apart, center to center.
`_keys` puts an 18 mm square on every key, and `bound: true` closes the 1 mm gaps between neighbors, so each half becomes one shape.
`_bridge` is a `3u` wide, 36 mm tall rectangle that reaches into both index columns to tie the halves together and leaves room for the controller between them.
`aggregate.parts` averages the positions of the two index home keys to center the bridge between them.
`board` combines `_keys` and `_bridge` into the outline of the whole keyboard.
`_wall` is `board` grown by 3 mm on every side, which becomes the outer edge of the case.
`_holes` puts a 14 mm square, the usual switch cutout, on every key.
`_mcu` is a 20 mm wide, 40 mm tall rectangle around a Pro Micro controller (about 18 × 33 mm), which sits in the middle of the bridge with its USB port facing the top edge.
`adjust` shifts it 4 mm up, so that it runs past that edge.

The `unibody` case then carves the tray out of these outlines in four parts:

1. We extrude `_wall` 8 mm to make a solid block.
2. We extrude `board` 6.4 mm, shift it up 1.6 mm, and subtract it to leave a 1.6 mm floor and a 3 mm wall all around.
3. We extrude `_holes` 1.6 mm and subtract it to cut all twelve switch holes through the floor.
4. We extrude `_mcu` 8 mm and subtract it to open a window through the floor for the controller and a slot through the wall along the top edge for its USB cable.

The pocket ends exactly at the top of the block (1.6 + 6.4 = 8), so the tray is open on top.
Put together, the config looks like this:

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
  _wall:
    - what: outline
      name: board
      expand: 3
  _holes:
    - what: rectangle
      where: true
      size: 14
  _mcu:
    - what: rectangle
      where:
        aggregate.parts: [matrix_index_home, mirror_matrix_index_home]
      adjust.shift: [0, 4]
      size: [20, 40]
cases:
  unibody:
    - name: _wall
      extrude: 8
    - name: board
      extrude: 6.4
      shift: [0, 0, 1.6]
      operation: subtract
    - name: _holes
      extrude: 1.6
      operation: subtract
    - name: _mcu
      extrude: 8
      operation: subtract
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The wall outline extruded into a solid block, the board volume above a 1.6 mm floor hatched for removal, and the finished tray with twelve switch holes and a window for the controller through its floor](./assets/cases_unibody.png)

</div>
</TabItem>
</Tabs>

</details>