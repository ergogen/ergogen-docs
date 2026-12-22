---
sidebar_position: 5
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Points

## Overview

A point in this context refers to a 2D point `[x,y]` with a rotation/orientation `r` and some extra metadata added in.
These can be thought of as the middle points of the keycaps in a resulting keyboard layout, with the additional handling of the angle of the keycap, plus, again, some metadata (like names, row/column information, custom variables, etc.).

The basic coordinate system works just like your math workbooks did: X values are positive to the right, negative to the left, while Y values are positive upward, negative downward.
Additionally, rotation represents the direction of the Y axis, and changes to it work counter-clockwise (so +90° turns to the left, while -90° turns to the right).
Throughout this doc, we'll often reference points in the form `[x, y, r°]`.

<div style={{textAlign: 'center'}}>

![Ergogen coordinate system](./assets/coords.png)

</div>

Points are an important part of keyboard creation as they can later be used to position shapes (to form board outlines) and PCB footprints &ndash; optionally by using filters to use only a subset.
But things would get pretty tedious if we had to lay out each point manually, and downright horrific if any kind of trigonometry came into play!
So Ergogen tries to do as much of the heavy lifting as it can while providing more comfortable declaration alternatives.

<br />

























## Anchors

One of these alternatives is the use of anchors, where we don't *directly* specify a point's `x`/`y`/`r` coordinates, but compute them from an already existing starting point through some translation/rotation/adjustment.
Of course, direct point declarations are also possible when starting from `[0, 0, 0°]` and translating/rotating right to where you want the point to be, but we can do better than that.
Anchors try to be very flexible, and it naturally comes with some complexity &ndash; but remember that they are just another way to declare a point.

Anchors can be parsed from the following data types:

- A ***string*** means it's just a reference to an already existing point with that name, without any further modifications.

- An ***array*** means it's a multipart anchor (or, multi-anchor), each item being an anchor itself, recursively.
  But why would we need multiple anchors for a single point, you might ask.
  Because each sub-anchor becomes the starting point of the next.
  
  :::tip
  Think of this as a kind of treasure hunt where you first have to find a clue to know where the next clue will be.
  Through this *follow-the-dots* functionality, you can get to many interesting, exact locations on your board without having to actually calculate where that is.
  :::

- An ***object*** means it's a full anchor declaration.


### Attributes

When we declare an anchor as an object, we can use the following fields:

- **`ref`** is the starting point from where the anchor will perform its additional modifications.
  This field is parsed as an anchor itself, recursively.
  So in its easiest form, it can be a string to designate an existing starting point by name (more on names [later](#keys)), but it can also be a full nested anchor if so desired.

- **`aggregate`** is an alternative to `ref` when the combination of several locations is required as the starting point for further adjustment.
  They're mutually exclusive, so we can use either `ref` or `aggregate` in any given anchor.
  The `aggregate` field is always an object, containing:

  - a `parts` array containing the sub-anchors we want to aggregate, and 
  - a `method` string to indicate *how* we want to aggregate them.

  Two methods are available:

  - **`average`** is the default, so the `method` can be omitted.
    It averages the parts' `x`/`y` coordinates *and* their `r` rotation.
  - **`intersect`** takes exactly two parts and draws a line through each, along the direction it's facing.
    The result is where the two lines cross, always facing up (0°).
    Each line only reaches 1000 mm either way from its part, so the two lines have to cross within that range.

- **`orient`** is a kind of pre-rotation, meaning it happens before any shifting is done.
  The value can be:

  - a ***number***, in which case that number is simply added to the current rotation of the in-progress point calculation; or
  - a ***sub-anchor***, in which case the point "turns towards" the point we reference (meaning its rotations will be exactly set to hit that point if a line was projected from it).

  A sub-anchor without its own `ref` starts from the same point as the anchor it belongs to, before that anchor's own `ref` or `aggregate` takes effect.
  In a multi-anchor, that's the result of the previous step, not `[0, 0]`.
  To turn towards a fixed spot, use an existing point's name or give the sub-anchor its own `ref`.
  If a name matches both an existing point (or its mirror counterpart when the anchor is mirrored by `asym`) and a unit or variable, Ergogen turns towards the point instead of using the angle.
  Write an expression like `+thumb` to rotate by the unit or variable instead.

  :::note
  Orienting only affects the `r` value of the point we're calculating.
  :::

- **`shift`** is for shifting (or, more formally, translating) the point on the XY plane.
  The value can be:

  - an ***array of exactly two numbers***, specifying the `x` and `y` shift, respectively, or
  - a single ***number***, which would get parsed as `[number, number]`.

  <br/>

  :::caution
  It's important that shifting happens according to the current rotation of the point.
  By default, a 0° rotation is "looking up", so that positive `x` shifts move it to the right, negative `x` shifts to the left, positive `y` shifts up, negative `y` shifts down.
  But if r=90° (so the point is "looking left", as, remember, rotation works counter-clockwise), then a positive `x` shift would move it upward.
  :::

- **`rotate`** is a kind of *post*-rotation after shifting, as opposed to how `orient` was the *pre*-rotation.
  Otherwise, it works the exact same way, including sub-anchors and point-name precedence.

- **`affect`** can specify an override to what fields we want to affect during the current anchor calculation.
  The value can be:

  - a ***string*** containing a subset of the characters `x`, `y`, or `r` only; or
  - an ***array*** containing a subset of the one letter strings `"x"`, `"y"`, or `"r"` only.

  <br/>

  :::tip
  Let's say you have a point rotated 45° and want to shift it "visually right". You could either reset its rotation via `orient`, then shift, then reset the rotation with `rotate`; or, you could do the shift and then declare that this whole anchor only `affect`s `"x"`. The *amount* of shifting wouldn't be the same, but the important thing is that you could constrain the movement to the X axis this way.

  Or let's say you want to copy the rotation of another, already existing point into your current anchor calculation. You can do so using a multi-anchor (see above), `ref`erencing the existing point in the second part, and then declare `affect: "r"` to prevent it from overwriting anything else, thereby setting just the rotation.
  :::

- **`resist`** states that we do **not** want the special treatment usually afforded to mirrored points.
  We'll get to [mirroring](#mirroring) in a second, but from an anchor perspective, all we need to know is that shifting and orienting/rotating are all mirrored for mirrored points, to keep things symmetric.
  So if we specify a shift of `[1, 1]` on a mirrored point, what actually gets applied is `[-1, 1]`, and rotations are clockwise (read, **counter**-counter-clockwise) in those cases, too.
  But if we don't want this behavior, (say, because PCB footprints go on the same, upward facing side of the board, no matter the half) we can `resist` the special treatment.





### Examples

<details>
<summary>Basic</summary>

To get the gist of what's happening, take a look at the following anchor config and its visualization.
It first orients itself 45°, then it shifts "one to the right", but since its orientation is now 45°, "right" means "up and to the right" along the diagonal line.
Once it gets there (at [&radic;2/2, &radic;2/2], on the unit circle), it finally rotates another 135°, which (when added to its existing rotation) results in 180°, so it's looking "down".

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
anchor:
  orient: 45
  shift: [1, 0]
  rotate: 135
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Basic anchor example in four panels: the point turns 45°, moves one unit to its right, which lands it on the unit circle, then turns to face down](./assets/anchor_basic.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Follow-the-dots</summary>

We can now turn towards multi-anchors, which are just regular anchors in an array.
Arrays in YAML are denoted by using the dash (`-`) notation and an extra level of indent.
The first item is the same as above, meaning we're starting from the same situation as the basic example.
Only now, the result of the basic example won't be the end, only the starting point of a second anchor component.

Shifting with a positive `x` coordinate usually means "visually right", but remember that our starting point (resulting from the first sub-anchor) faces down, so positive `x` values here mean "visually left".

On top of this, we demonstrate how `rotate` (or `orient`) works when given a sub-anchor instead of a number, turning towards the center, automatically calculating the degrees of rotation it requires.
Here, `center` is an existing point at `[0, 0]`, which we can define with a single-key zone at `points.zones.center`.
Hopefully this demonstrates how easy it is to get to very non-obvious coordinates using nice "round" numbers only &ndash; no &pi; in sight!
For the record, the final result is a point at `[-0.293, 0.707, -157.5°]`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
anchor:
  - orient: 45
    shift: [1, 0]
    rotate: 135
  - shift: [1, 0]
    rotate: center
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Follow-the-dots anchor example in six panels: the four basic steps, then the point moves one unit to its right, which is now visually left, and turns towards the green center point at the origin](./assets/anchor_follow.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Averaging</summary>

Here we can see how to aggregate two existing points.
`left` is at `[-1, 0, -90°]`, marked green, while `right` is at `[1, 0, 90°]`, marked blue.
Aggregating without a `method` defaults to `average`, so what we get as our aggregated point is the good ol' `[0, 0, 0°]` that we would have started with anyway.
Note that the rotation also got averaged, not just the `x`/`y` coordinates.

From here on out, it's the same as if we `ref`erenced a single existing starting point, or left it empty for the default `[0, 0, 0°]`.
We can perform any additional shifting or rotating, make this a part of a multi-anchor, whatever...

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
anchor:
  aggregate.parts:
    - left
    - right
  shift: [0, 1]
  rotate: 180
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Anchor averaging example](./assets/anchor_average.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Intersecting</summary>

Averaging lands us between the parts, but sometimes we want the spot two parts are *pointing at* instead, like where the center lines of two splayed columns would meet.
That's what `method: intersect` is for.
This time, the parts are sub-anchors rather than existing points.
The green part ends up at `[-10, 0, -45°]` and the blue one at `[10, 0, 45°]`.
Both face up and inwards.
The lines through those parts cross at `[0, 10, 0°]`, which becomes our starting point.

From that starting point, we `shift` another 10 mm up and `rotate` 180° to land at `[0, 20, 180°]`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
anchor:
  aggregate:
    method: intersect
    parts:
      - shift: [-10, 0]
        rotate: -45
      - shift: [10, 0]
        rotate: 45
  shift: [0, 10]
  rotate: 180
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Anchor intersect example: lines through two angled parts cross at the result, which is then shifted up and turned around](./assets/anchor_intersect.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Affecting</summary>

Let's say we have an existing point at `[-1, 0, -45°]`, fittingly named `existing`, and we want a new point "facing the other way".
It would be easy to add 180° to its rotation, if we knew it &ndash; but as we saw in previous examples, some coordinate values are not exactly round numbers and using them would be easier through calculation.
Fortunately, we don't have to recalculate it, either.
We can just `ref`erence the existing point, and then pick-and-choose what we want to reuse from it using `affect`.

So we get a multi-anchor going by first shifting our point to where we want it to be on the x/y plane, then adding a second part that `ref`s the existing point and makes some further adjustments.
Normally, specifying a `ref` would overwrite all progress we've made so far, but `affect` to the rescue.
Only the rotation carries over, so we end up at `[0, 1, 135°]`, facing the opposite way from `existing`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
anchor:
  - shift: [0, 1]
  - ref: existing
    rotate: 180
    affect: r
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Anchor affect example](./assets/anchor_affect.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Resisting</summary>

Let's take the same starting point we have in the Averaging example, only now the existing points are not separate, but mirror images of each other, named `left` at `[-1,0,-90°]` (green) and `mirror_left` at `[1,0,90°]` (blue).
Read more on [mirroring](#mirroring) later.

So, if we do an ordinary right shift and some counter-clockwise (positive) rotation on a "normal" point, we get the normal result.
Since `left` faces the middle, a shift to its right moves it down in the diagram (see panel 1 in the Visualization tab).
This first point ends at `[-1, -1]` and faces `-45°`.

Now the interesting part: when we do the same "rightward" shift + positive rotation on a mirrored point, what actually happens is a seemingly leftward shift and a negative rotation, to keep the mirror image in sync with its source (see 2).
So the mirrored point ends at `[1, -1]` and faces `45°`.

If we don't want this, we can specify the same with an additional `resist: true` and now the mirrored point will also do a rightward shift (from its perspective!) and counter-clockwise rotation (see 3).
This time, it ends at `[1, 1]` and faces `135°`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
# 1, default non-mirrored case
anchor_1:
  ref: left
  shift: [1, 0]
  rotate: 45

# 2, default mirrored case
anchor_2:
  ref: mirror_left
  shift: [1, 0]
  rotate: 45

# 3, mirrored case with resistance
anchor_3:
  ref: mirror_left
  shift: [1, 0]
  rotate: 45
  resist: true
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Anchor resist example](./assets/anchor_resist.png)

</div>
</TabItem>
</Tabs>

</details>

<br />






























## Zones

Anchors are a great way to dial in the exact position of a single point, but they would be cumbersome for whole keyboards.
So while you'll be using anchors all the time in sub-fields of your config, the main approach to define batches of points is through the use of `zones`.

### Basics

I'm probably not revealing a big secret if I confess that "Ergogen" is just a contraction of "Ergonomic Generator".
And what makes it "Ergo" is its opinionated, explicit focus on the column-stagger.
This means that instead of the more common rows-then-columns order, Ergogen lays out zones columns first, left-to-right by default.
A collection of columns comprises a zone, and we can have as many zones as we'd like &ndash; for example, to differentiate the keywell and the thumb fan/cluster.
Columns can be staggered and splayed relative to each other, while zones can be anchored to each other so that everything is right where you want it.
Within columns, the rows are built from bottom to top by default.

A full zone declaration looks something like this (in the context of the whole config):

```yaml
points:
  zones:
    <zone_name>: # A unique key for each zone
      anchor: # Optional anchor to position the zone, default = [0, 0, 0°]
      columns: 
        <column_name>: # A unique key for each column within the zone
          rows:
            <row_name>: <defs> # Key-level attributes set here apply to this key alone
            ...
          key: <defs> # Key-level attributes set here apply to the whole column
        ...
      rows:
        <row_name>: <defs> # Key-level attributes set here apply to the whole row
        ...
      key: <defs> # Key-level attributes set here apply to the whole zone
    ...
  key: <defs> # Key-level attributes set here apply to ALL zones
```

### Inheritance

As you can see, there are quite a few places where these so-called key-level attributes can be defined.
How are poor keys to know which to pay attention to, and which to ignore?
Enter inheritance, where (somewhat similarly to the usual programming concept of inheritance) we go from generic to specific, override what we must, and just reuse the rest.

The inheritance order goes:

1. Built-in, hardcoded defaults
2. Global `points.key` overrides
3. Zone-wide `points.zones.<zone_name>.key` overrides
4. Column-wide `points.zones.<zone_name>.columns.<column_name>.key` overrides
5. Row-wide `points.zones.<zone_name>.rows.<row_name>` overrides
6. Key-specific `points.zones.<zone_name>.columns.<column_name>.rows.<row_name>` overrides

All this complexity is only there to minimize the need for repetition.
We can freely choose the best place for any key-level attribute where it can apply to all its victims while being declared only once.
These sources "extend" each other in this order so by the time we reach a specific key, every level had an opportunity to modify something.

:::caution
As you might notice, levels 2-3-4 have a `.key` suffix while levels 5-6 do *not*!
This is because parent levels for the former three (`points`, `points.zones.<zone_name>` and `points.zones.<zone_name>.columns.<column_name>`, respectively) can have other content as well, while the latter two are exclusively for key-level attributes anyway.
:::

:::note
The higher the number before an override, the higher chance it has to override anything that came before it.
So values declared at the 6th, key-specific level are sacred and inviolable, while everything the user configures can override the lowly hardcoded defaults at level 1.
:::

For example, let's suppose that a key-related attribute is already defined at the column-level (at `points.zones.<zone_name>.columns.<column_name>.key`, so level 4).
When we later encounter a key-level extension for this key (at `points.zones.<zone_name>.columns.<column_name>.rows.<row_name>`, so level 6) that specifies a few things but not this exact key, its value will stay the same instead of disappearing.

:::note
When we **want** it to disappear, UN-specifying values is also possible with the `$unset` directive, because this key-level inheritance relies on the same implementation we've discussed in the [`preprocessing`](./preprocessing.md) section.

A common use-case for this is when you'd want to remove an additional pinky key.
You can still declare zone-wide bottom/home/top rows to apply to the ring/middle/index/inner columns, but for the pinky, you simply override as `pinky.rows.top: $unset` to be left with only two pinky keys.
:::

When multiple levels define the same attribute and there is a "collision", simple values (like booleans, numbers, or strings) replace the old ones, while composites (arrays or objects) apply this same extension mechanism recursively, element-wise.
So when `custom = 1` is extended by `custom = 2`, the result is `custom = 2`.
But if `custom = {a: 1}` is extended by `custom = {b: 2}`, the result is `custom = {a: 1, b: 2}`.
Lastly, if `custom = {a: 1}` is extended by `custom = {a: $unset, b: 2}`, the result is `custom = {b: 2}`.





### Keys

Keys can carry extra metadata, but only a handful of attributes affect how Ergogen lays them out.
These are the following:

- **`stagger`**:
  Column staggering means an extra vertical shift to the starting point of a whole column compared to the previous one (initially `0`, cumulative afterwards).
  Its default value is `0` (also overrideable with the `$default_stagger` internal variable).

- **`spread`**:
  Once a column has been laid out, the next column's `spread` (the horizontal space between the two) is applied before its layout begins.
  Its default value is `u` (also overrideable with the `$default_spread` internal variable).

- **`splay`**:
  As a kind of companion to `spread`, `splay` applies a rotation (around an optional **`origin`**) to the starting point of a new column.
  Its default value is `0` (also overrideable with the `$default_splay` internal variable), and it rotates around the default origin of `[0, 0]` (meaning the center of where the first key in the column would go).

- **`padding`**:
  Once a point within a column is determined, `padding` represents the vertical gap between it and the next row.
  Its default value is `u` (also overrideable with the `$default_padding` internal variable).

- **`orient`** / **`shift`** / **`rotate`**:
  The names might be familiar from the anchor section.
  And indeed, they do behave very similarly &ndash; only they are interpreted **cumulatively** within a column.
  The current key `orient`s (default = `0`), `shift`s (default = `[0, 0]`), and `rotate`s (default = `0`), and in doing so, not only positions itself, but provides the starting point for the *next* row within the column (to which the above `padding` can be applied).

- **`adjust`**:
  This field is also used to adjust individual points &ndash; but, as opposed to the above trio, it's parsed as an actual anchor, and it applies **independently**, affecting only the current key and not the cumulative column layout.

- **`bind`**:
  Represents the amount of directional "reach" each key has when it tries to bind with its neighbors to form a contiguous shape.
  For a more in-depth explanation, check the [outlines section](./outlines.md).
  The value can be a number (uniform reach in every direction), an array of two numbers (horizontal/vertical reach), or an array of four numbers (top, right, bottom, and left reach, respectively &ndash; similarly to how CSS would assign things).
  The default is no bind (represented by `-1`, to differentiate from `0` length reaches).

- **`autobind`**:
  Enables automatically assigned binding in the relevant directions to combine traditional keywells.
  For a more in-depth explanation, check the [outlines section](./outlines.md).
  Its default value is `10` (also overrideable with the `$default_autobind` internal variable).

- **`tags`**:
  Labels a group of keys (say, the thumb cluster) so that one [filter](./outlines.md#filtering) can select them all.
  The value can be an ***array of strings*** or an ***object*** whose keys count as the tags.
  Objects merge by key across [inheritance](#inheritance) levels, so a more specific level can add a tag with a value such as `true` or remove an inherited one with `$unset` (see [Filtering](./outlines.md#filtering)).
  Keys start with no tags, and tags never change a key's position.

- **`skip`**:
  This field signals that the current point is just a "helper" and should not be included in the output.
  This can happen when a _real_ point is more easily calculable through a "stepping stone", but then we don't actually want the stepping stone to be a key itself.
  The default is, of course, `false`.

- **`asym`**:
  Determines which side of the keyboard the key should belong to (see [Mirroring](#mirroring)).
  Its default value is `both`.

- **`mirror`**:
  Provides a way to override any key-level attributes for mirrored keys (see [Mirroring](#mirroring)).
  Ergogen applies the override after placing the mirrored copy, so layout attributes like `shift` or `splay` don't move it.
  You can still set custom fields or change `width` and `height` this way.
  Empty by default.

- **`colrow`**:
  Built-in convenience variable to store a concatenated name of the column and the row, uniquely identifying a key **within a zone**.
  Its value is `{{col.name}}_{{row}}`, built through templating (see below).

- **`name`**:
  The name of the key that identifies it uniquely not just within its zone, but **globally**.
  Its default value is `{{zone.name}}_{{colrow}}`, built through templating (see below).

  :::note
  Single key zones are common helpers for defining and naming interesting points on the board.
  To spare you from having to reference these as `zonename_default_default` (each `default` being the default column or row name, respectively, when nothing is specified), `default` suffixes are always trimmed.
  So for single key zones, the name of the key is equivalent to the name of the zone.
  :::

- **`width`** / **`height`**:
  Helper values to signify the keycap width/height intended for the current position(s).
  Their default value is `u - 1` (also overrideable with the `$default_width` and `$default_height` internal variables).

  :::caution
  Ergogen uses `width` and `height` to draw the keycaps in the **demo**.
  By default, the [`hull`](./outlines.md#shapes) shape also wraps each covered key's `width` by `height` rectangle.
  :::

You can add custom key-level attributes too, for example to pass key-specific information to PCB footprints (like which nets the current key should belong to).
They can hold any value, but seven names are reserved.
Ergogen uses `key`, `zones`, `columns`, and `rows` to structure the higher levels of `points`.
It fills in `zone`, `col`, and `row` as metadata for every point.
Ergogen stops with an error if you use any of those seven names at levels 2 to 6 in the [inheritance](#inheritance) list.

The easiest one to trip over is `key` inside a row (see the caution under [inheritance](#inheritance)).
For example, the following zone puts `width` one level too deep:

```yaml
points.zones.matrix:
  columns.pinky:
  rows.home.key.width: 2u
```

Ergogen stops with an error here, since `rows.home` is already key-level config.
With `width` one level up, the home key is `2u` wide:

```yaml
points.zones.matrix:
  columns.pinky:
  rows.home.width: 2u
```

Basic **templating** is supported to make reusing existing key-level attributes easier.
In a string attribute, wrap a key-level attribute's path in double curly braces (`{{` and `}}`), using dots to reach nested fields.
Ergogen replaces the braces and everything inside them with that field's value.
This is how `{{col.name}}_{{row}}` automatically expands to something like `pinky_home` in the case of `colrow`, or how `{{zone.name}}_{{colrow}}` expands to something like `keywell_pinky_home` in the case of `name`.
A path that doesn't exist becomes empty text instead of stopping Ergogen, so a typo like `'{{col.nmae}}_{{row}}'` gives `_home`.

For example, a simple one point config (**1**) creates the following internal representation with all key-level attributes filled out (**2**) &ndash; and of course, specifying custom key-level attributes in a config (**3**) reflects in the metadata as well (**4**):

<Tabs>
<TabItem value="config1" label="Simple Config (1)" default>

```yaml
points.zones.matrix:
```

</TabItem>
<TabItem value="metadata2" label="Simple Metadata (2)">

```json
"matrix": {
  "x": 0,
  "y": 0,
  "r": 0,
  "meta": {
    "stagger": 0,
    "spread": 19,
    "splay": 0,
    "origin": [0, 0],
    "orient": 0,
    "shift": [0, 0],
    "rotate": 0,
    "adjust": {},
    "width": 18,
    "height": 18,
    "padding": 19,
    "autobind": 10,
    "skip": false,
    "asym": "both",
    "colrow": "default_default",
    "name": "matrix",
    "zone": {
      "columns": {
        "default": {
          "rows": {},
          "key": {},
          "name": "default"
        }
      },
      "name": "matrix"
    },
    "col": {
      "rows": {},
      "key": {},
      "name": "default"
    },
    "row": "default",
    "bind": [0, 0, 0, 0]
  }
}
```

</TabItem>
<TabItem value="config3" label="Custom Config (3)">

```yaml
points.zones.matrix.key:
  foo: bar
  answer: 42
```

</TabItem>
<TabItem value="metadata4" label="Custom Metadata (4)">

```json
"matrix": {
  "x": 0,
  "y": 0,
  "r": 0,
  "meta": {
    "stagger": 0,
    "spread": 19,
    "splay": 0,
    "origin": [0, 0],
    "orient": 0,
    "shift": [0, 0],
    "rotate": 0,
    "adjust": {},
    "width": 18,
    "height": 18,
    "padding": 19,
    "autobind": 10,
    "skip": false,
    "asym": "both",
    "colrow": "default_default",
    "name": "matrix",
    // highlight-start
    "foo": "bar",
    "answer": 42,
    // highlight-end
    "zone": {
      // highlight-start
      "key": {
        "foo": "bar",
        "answer": 42
      },
      // highlight-end
      "columns": {
        "default": {
          "rows": {},
          "key": {},
          "name": "default"
        }
      },
      "name": "matrix"
    },
    "col": {
      "rows": {},
      "key": {},
      "name": "default"
    },
    "row": "default",
    "bind": [0, 0, 0, 0]
  }
}
```

</TabItem>
</Tabs>

To see the point metadata for your own config, use the `ergogen` command with `-d` (debug mode) and open `points/points.yaml` in the output folder.


### Layout

Based on the above settings, let's see how Ergogen actually lays out the `matrix` zone of this example config:

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones.matrix:
  # we skew left a bit by default
  anchor.rotate: 5
  columns:
    pinky:
    ring.key:
      # inter-column splay resets subsequent columns to "upright"
      splay: -5
      stagger: 12
      # hinge at the bottom left corner of the key
      origin: [-u/2, -u/2]
    middle.key.stagger: 5
    index.key.stagger: -6
    inner.key.stagger: -2
  rows:
    bottom:
    home:
    top:
```

</TabItem>
<TabItem value="1" label="1">
<div style={{textAlign: 'center'}}>

![Zone layout - step 1](./assets/layout_1.png)

</div>

**Step 1**: We determine the starting point of the zone based on its `anchor` attribute.
In this case, only a 5° rotation was specified, so our initial mark is at `[0, 0, 5°]`.
This blue point is going to be our running "column anchor", where each column will start building from.
Since `spread` doesn't apply to the first column of any zone, and there's no `stagger` or `splay` given, we can start iterating over the zone's columns.

</TabItem>
<TabItem value="2" label="2">
<div style={{textAlign: 'center'}}>

![Zone layout - step 2](./assets/layout_2.png)

</div>

**Step 2**: To start actually laying out the first ("pinky") column, we copy the current column anchor to a running "row anchor" (marked red).
Note that this is where key-level `orient`/`shift`/`rotate` would take effect, if any were specified.

</TabItem>
<TabItem value="3" label="3">
<div style={{textAlign: 'center'}}>

![Zone layout - step 3](./assets/layout_3.png)

</div>

**Step 3**: When a row anchor is finalized, a key is laid out there &ndash; shown here by 18 mm by 18 mm squares, representing regular keycaps.
It's worth emphasizing that the keys we're generating here are always defined as the *middle points* of these visualization squares.
They're *not* the squares themselves, as we don't always necessarily want to put rectangles at these locations.

</TabItem>
<TabItem value="4" label="4">
<div style={{textAlign: 'center'}}>

![Zone layout - step 4](./assets/layout_4.png)

</div>

**Step 4**: Now that the first key of the column is fixed, we add `padding` to figure out where the next row should go.

</TabItem><TabItem value="5" label="5">
<div style={{textAlign: 'center'}}>

![Zone layout - step 5](./assets/layout_5.png)

</div>

**Step 5**: And we keep doing this until we run out of rows in the current column &ndash; cumulatively, always adding `padding` (and potential `orient`/`shift`/`rotate` modifiers) to get to the next location.

</TabItem>
<TabItem value="6" label="6">
<div style={{textAlign: 'center'}}>

![Zone layout - step 6](./assets/layout_6.png)

</div>

**Step 6**: Once the current column is done, we move on to the next column by applying `spread` (to move horizontally) and `stagger` (to move vertically).
Note that the column anchor is still "skewed" at the original 5° rotation.

</TabItem>
<TabItem value="7" label="7">
<div style={{textAlign: 'center'}}>

![Zone layout - step 7](./assets/layout_7.png)

</div>

**Step 7**: After `spread`ing and `stagger`ing, inter-column `splay` is applied &ndash; again, cumulatively.
By default, `splay`ing happens "around" the point itself, so it doesn't affect its x/y position, only its rotation.
But we can change this with an optional `origin` to rotate around.
In this case, it's used so that the column hinges around the first key's bottom left corner (so that the rotation doesn't accidentally make that exact corner overlap the first column, as it would during sufficient rotation around the key's center).
Note that this `splay` takes us back to 0° (upright) rotation.

</TabItem>
<TabItem value="8" label="8">
<div style={{textAlign: 'center'}}>

![Zone layout - step 8](./assets/layout_8.png)

</div>

**Step 8**: From this new column anchor, we can repeat the same in-column process we saw before: copy it to a running row anchor, and create the column's relevant rows one by one, leaving `padding` in between stops.

</TabItem>
<TabItem value="9" label="9">
<div style={{textAlign: 'center'}}>

![Zone layout - step 9](./assets/layout_9.png)

</div>

**Step 9**: And now steps 6-7-8, again.
We create the new column anchor by `spread`ing/`stagger`ing/`splay`ing the old one, and lay out the next column, row by row.

</TabItem>
<TabItem value="10" label="10">
<div style={{textAlign: 'center'}}>

![Zone layout - step 10](./assets/layout_10.png)

</div>

**Step 10**: Same old, same old, only now the `stagger` value is negative.

</TabItem>
<TabItem value="11" label="11">
<div style={{textAlign: 'center'}}>

![Zone layout - step 11](./assets/layout_11.png)

</div>

**Step 11**: Once more for the inner column, and we're done with this zone.

</TabItem>
</Tabs>

Now that we have the `matrix`, we can anchor further zones to its keys, like a thumb fan:

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones:
  matrix:
    # we skew left a bit by default
    anchor.rotate: 5
    columns:
      pinky:
      ring.key:
        # inter-column splay resets subsequent columns to "upright"
        splay: -5
        stagger: 12
        # hinge at the bottom left corner of the key
        origin: [-u/2, -u/2]
      middle.key.stagger: 5
      index.key.stagger: -6
      inner.key.stagger: -2
    rows:
      bottom:
      home:
      top:
  # highlight-start
  thumbfan:
    anchor:
      ref: matrix_inner_bottom
      shift: [-7, -19]
    columns:
      near:
      home.key:
        spread: 21.25
        splay: -28
        origin: [-11.75, -9]
      far.key:
        spread: 21.25
        splay: -28
        origin: [-9.5, -9]
  # highlight-end
```

</TabItem>
<TabItem value="1" label="1">
<div style={{textAlign: 'center'}}>

![Zone anchor shifted down and left from the inner matrix key](./assets/thumbfan_1.png)

</div>

**Step 1**: Ergogen lays out zones in the order we declare them, so by the time it gets to `thumbfan`, every `matrix` key is already a point we can reference.
We set the `anchor`'s `ref` to `matrix_inner_bottom`, the key marked in green.
With `shift: [-7, -19]`, the thumb fan starts below and slightly left of that key.
Just like with the `matrix`, this blue point is our running column anchor.

</TabItem>
<TabItem value="2" label="2">
<div style={{textAlign: 'center'}}>

![First thumb key at the row anchor](./assets/thumbfan_2.png)

</div>

**Step 2**: We didn't declare any rows for this zone, so each column holds a single key, in the implicit `default` row.
As with the first `matrix` column, the column anchor stays put.
The row anchor (red) copies it, so the `near` key lands exactly on the anchor.
With the `default` row name trimmed, that key is `thumbfan_near`.

</TabItem>
<TabItem value="3" label="3">
<div style={{textAlign: 'center'}}>

![Home thumb key spread and pivoted clockwise](./assets/thumbfan_3.png)

</div>

**Step 3**: For the `home` column, we `spread` by 21.25 mm instead of the default 19 mm, to leave room for a 1.25u thumb key there.
Half of that key's extra 0.25u would stick out on each side, so `far` needs the same `spread`.
The `spread` takes the column anchor to the place shown in gray.
Then `splay: -28` turns the column 28° clockwise around its `origin`.
We set `origin` to `[-11.75, -9]` from the column anchor.
The green circle marks the pivot, just past the bottom right corner of `near` and level with both keys' bottom edges.
Hinging there keeps `home` clear of `near` as it swings down.

</TabItem>
<TabItem value="4" label="4">
<div style={{textAlign: 'center'}}>

![Far thumb key with cumulative clockwise splay](./assets/thumbfan_4.png)

</div>

**Step 4**: The `far` column repeats the recipe, starting from the `home` column anchor, which is still turned 28° clockwise.
So the 21.25 mm `spread` follows that tilt.
We measure `origin` in the same tilted frame.
With `[-9.5, -9]`, the hinge sits between `home` and `far`, level with their bottom edges and just left of `far`'s bottom left corner.
Another `splay: -28` turns the column a further 28° clockwise.

</TabItem>
</Tabs>






### Examples

<details>
<summary>Choc spacing</summary>

Choc keycaps are smaller than MX ones, so Choc boards often use a tighter grid.
The predefined `cx` and `cy` units give us 18 mm between columns and 17 mm between rows.
We set `spread`, `padding`, `width`, and `height` once in the global `points.key`, so every key on the board [inherits](#inheritance) the tighter spacing.
The demo keycaps shrink to 17 by 16 mm, keeping the usual 1 mm gap.
The Visualization tab shows the MX grid faintly behind the keycaps.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  key:
    spread: cx
    padding: cy
    width: cx - 1
    height: cy - 1
  zones.matrix:
    columns:
      pinky:
      ring:
      middle:
    rows:
      bottom:
      home:
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Six 17 by 16 mm keycaps with columns 18 mm apart and rows 17 mm apart, over a faint 19 mm MX grid](./assets/points_choc.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Row overrides</summary>

Rows hold the last two levels of [inheritance](#inheritance), so they're where we tweak a whole row or a single key.
In this plain three-column zone, `rows.home` sets `padding: u + 3` (row-wide, level 5), so every `top` key sits 22 mm above its `home` key instead of the usual 19 mm.
Meanwhile, `pinky.rows.home` sets `width: 1.5u - 1` (key-specific, level 6), so only `matrix_pinky_home` gets the keycap of a 1.5u key, like the outer keys on an ErgoDox.
Ergogen grows a key evenly around its point, so we also `shift` it a quarter unit outward.
Its inner edge then lines up with the key below, clear of `matrix_ring_home`.
And `pinky.rows.top: $unset` drops the pinky's `top` key, so the zone has eight keys instead of nine.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones.matrix:
  columns:
    pinky.rows:
      home:
        width: 1.5u - 1
        shift: [-0.25u, 0]
      top: $unset
    ring:
    middle:
  rows:
    bottom:
    home.padding: u + 3
    top:
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Row overrides example, with a taller gap between the home and top rows, a wider pinky home key shifted outward, and no pinky top key](./assets/points_rows.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Column arcs</summary>

To bend a column into an arc, we give every key `orient: -6`.
Key-level [`orient`](#keys) adds up within a column, so every key turns 6° further than the one below it.
Then `padding` carries us up along that new heading.
A negative angle turns clockwise, so the column curves to the right as it climbs.

Each column starts over from the upright column anchor, so `right` repeats the same arc.
Turned keys reach further out at their corners, so we add 1 mm to both `padding` and `spread` to keep the usual 1 mm gap between keycaps.

`splay` turns a whole column at once instead, so all its keys share one angle and the column stays straight.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones.arc:
  key:
    orient: -6
    padding: u + 1
    spread: u + 1
  columns:
    left:
    right:
  rows:
    bottom:
    home:
    top:
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Column arcs example, with two columns of three keys, each column following a dashed arc that curves to the right, and a red −6° arrow at each key for its added clockwise turn](./assets/points_arcs.png)

</div>
</TabItem>
</Tabs>

</details>

<br />





























## Adjustments

Once we're done with zone-specific definitions, we can adjust the individual zones as a whole, or even all the zones collectively.
The corresponding config sections look something like this:

```yaml
points:
  zones:
    zone_name:
      rotate: <number> # zone-level rotation
      mirror: <axis> # zone-level mirror
  rotate: <number> # global rotation
  mirror: <axis> # global mirror
```

Ergogen applies these adjustments in a fixed order:

1. Zone by zone, it lays out the keys, then applies the zone's `rotate`, then its `mirror`.
2. Once all zones are done, it applies the global `rotate`.
3. Last comes the global `mirror`.



### Rotation

In this context, `rotate` can apply an angle to all relevant points, most often used to simulate the inter-half angle of one-piece boards.
If specified at the zone level, it applies to the points of that zone only.
If specified globally, it applies to all points, including the copies a zone-level `mirror` has already made.
Like any mirrored point, those copies turn in the opposite direction from their sources.

The origin of the rotation is always assumed to be `[0, 0]`.
Keep that pivot in mind for zone-level rotations.
During a global rotation, a zone with its own `mirror` only stays symmetric if that mirror axis is at `x = 0`.



### Mirroring

At this stage, all "original" points are declared and positioned.
And since the default direction in Ergogen is left-to-right, this usually means the left side of the board.
But there's usually two sides to a board, so to save us the work of replicating everything on the right, Ergogen offers a way to mirror "source" points automatically along an axis.

The mirror axis is always vertical.
When we set `mirror` to a number or a formula with units, Ergogen uses the result as the x coordinate of the axis.
For example, `mirror: 4u` puts the axis at `x = 76`.
If we give an [anchor](#anchors) instead (a point name, a multi-anchor list, or an anchor object), Ergogen places the axis at the anchor's x coordinate, and its y doesn't matter.
Setting `mirror: encoder` puts the axis through a centered `encoder` point (give it `key.asym: source` so it isn't mirrored onto itself), while `mirror: [matrix_index_bottom, {shift: [2u, 0]}]` puts it `2u` to the right of an upright `matrix_index_bottom`.
Only the anchor object form accepts a `distance` field (`0` by default), which moves the axis right by half that distance so the reference point and its mirror image sit `distance` apart.
If a name matches both an existing point and a unit or variable, Ergogen mirrors across the point (write an expression like `+axis` to use the unit or variable instead).

Each mirrored copy is named after its source with a `mirror_` prefix, so `matrix_pinky_home` becomes `mirror_matrix_pinky_home`.
Its `colrow` gets the same prefix, and its `meta.mirrored` is `true` (`false` on the source).
Points in a zone without `mirror`, when there is no global `points.mirror`, leave `meta.mirrored` unset.

As with rotation, we can set `mirror` for a single zone or globally.
The global `mirror` skips every point of a zone that has its own `mirror`, so nothing gets mirrored twice.

:::caution
The `mirror` field can have different meanings depending on its location in the config.
As we just saw, `points.mirror` and `points.zones.<zone_name>.mirror` are for declaring what points should be mirrored to the other side and along what axis.
These are not to be confused with the key-level `mirror` attribute (appearing at any of levels 2 to 6 in the [inheritance](#inheritance) list), which provides a way to override any other key-level attribute for mirrored versions of points.
:::

Now if our design is symmetric, we're done.
Otherwise, we need to use the `asym` key-level attribute to indicate which side any given point should appear on.
If it's set as `source`, mirroring will simply skip this key, as it should only be present on the source side, as it was declared.
If the `asym` field is set as `clone`, mirroring marks the source point as skipped, so only its mirrored copy remains.
The default value of `both` assumes symmetry &ndash; so the given point should appear on both sides of the board.

:::tip
The `source`/`clone` pair was chosen to replace the old `left`/`right` as the canonical options for the `asym` field so as not to make any hardcoded assumptions about the spatial relationships between original and mirrored positions.
But as aliases, `origin`/`image`, `base`/`derived`, `primary`/`secondary`, and even the old `left`/`right` pairs are also supported, so feel free to use whichever makes most sense to you.
:::

And this concludes point definitions.
This should be generic enough to describe any ergo layout, yet hopefully easy enough so that you'll appreciate not having to work in raw CAD.






### Examples

<details>
<summary>Zone-level adjustment</summary>

We can lay out both halves of an angled keyboard from one two-by-two `matrix` zone by setting `rotate` and `mirror` in the zone itself.
The zone has no `anchor`, so it starts at `[0, 0]`, and `matrix_outer_bottom` sits right on the [rotation](#rotation) origin.
`rotate: -20` turns the whole zone 20° clockwise around that point.
So `matrix_outer_bottom` stays put and only turns to `-20°`.
Meanwhile, `matrix_inner_bottom` swings down around that pivot.

The `mirror` anchor finds `matrix_inner_bottom` at its rotated position.
Ergogen puts the [mirror axis](#mirroring) `1.5u` to its right, half the `distance` of `3u`, so `mirror_matrix_inner_bottom` lands exactly `3u` away from its source.
The mirrored keys turn 20° counterclockwise instead, so both halves lean in towards the axis.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      columns:
        outer:
        inner:
      rows:
        bottom:
        top:
      rotate: -20
      mirror:
        ref: matrix_inner_bottom
        distance: 3u
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Zone-level adjustment example in three panels. The first shows the upright two-by-two zone. The second shows it turned 20° clockwise about [0, 0], with the upright state in gray. The third shows the blue mirrored half across a dashed axis, with a bracket marking the 3u between the inner bottom key and its copy](./assets/points_zone_adjust.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Post-adjustment zones</summary>

We keep the `matrix` zone from the previous example and add the highlighted `center` zone, a single key between the two halves.
By then, `matrix` has already rotated and mirrored itself, so `center` can anchor to the adjusted points, mirror copies included.

The `center` anchor uses [`aggregate`](#attributes) to average `matrix_inner_bottom` and its mirror image `mirror_matrix_inner_bottom`.
In the Visualization tab, the average lands the key right on the mirror axis.
The `-20°` and `20°` headings cancel out too, so the averaged point faces straight up at `0°`.
With that heading, `shift: [0, -u]` moves it straight down by one unit.

The `matrix` zone's `mirror` only copies that zone's own keys, so `center` gets no `mirror_center` twin.
That's handy here, since the twin would land right on top of it.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      columns:
        outer:
        inner:
      rows:
        bottom:
        top:
      rotate: -20
      mirror:
        ref: matrix_inner_bottom
        distance: 3u
    # highlight-start
    center:
      anchor:
        aggregate.parts:
          - matrix_inner_bottom
          - mirror_matrix_inner_bottom
        shift: [0, -u]
    # highlight-end
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Post-adjustment zones example, with both rotated halves of the matrix, a dashed line between the green and blue inner bottom keys, their averaged point halfway between them, and an arrow one unit down to the red center key](./assets/points_post_adjust.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Asymmetry</summary>

Here we build a one-piece board, with one Pro Micro on a bridge between the halves and a rotary encoder centered below it.
The `encoder` zone is a single point `1.5u` to the right of `matrix_index_bottom`, half the mirror `distance`, so it sits right on the axis.
It's also 7 mm lower, to clear the Pro Micro.
With the default `both`, the global mirror would add a `mirror_encoder` on the same spot.
Setting [`asym`](#mirroring) to `source` keeps just the one.

The Pro Micro reads both halves, which can share their row pins, but each column needs a pin of its own.
So every column stores its pin in a custom `column_net` field, and the key-level [`mirror`](#keys) override gives its mirror image a different one.
The rows set `row_net` without an override, so both halves share `P16` and `P10`.

The switches and diodes read those fields as `{{column_net}}` and `{{row_net}}`, so every key connects straight to its pins.
Since the nets carry the Pro Micro's own pin names, the `promicro` footprint needs no `params`.
It's turned so its USB port faces the top edge, and a second bridge rectangle around the encoder gives its pins room.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      columns:
        pinky.key:
          column_net: P21
          # highlight-next-line
          mirror.column_net: P14
        ring.key:
          stagger: 5
          column_net: P20
          # highlight-next-line
          mirror.column_net: P15
        index.key:
          stagger: 2
          column_net: P19
          # highlight-next-line
          mirror.column_net: P18
      rows:
        bottom.row_net: P16
        home.row_net: P10
    encoder:
      anchor:
        ref: matrix_index_bottom
        shift: [1.5u, -7]
      # highlight-next-line
      key.asym: source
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
    - what: rectangle
      where: encoder
      size: [3u, 18]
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
          to: "{{column_net}}"
      diodes:
        what: diode
        where: /matrix_/
        adjust:
          shift: [0, -4.7]
        params:
          from: "{{colrow}}"
          to: "{{row_net}}"
      encoder:
        what: rotary
        where: encoder
        params:
          from: GND
          to: P7
          A: P8
          B: P9
          C: GND
      mcu:
        what: promicro
        where:
          aggregate.parts: [matrix_index_home, mirror_matrix_index_home]
        adjust:
          rotate: -90
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Asymmetry example: a one-piece board outline with a Pro Micro on the bridge between the halves, its USB port at the top edge, and a rotary encoder centered below it. Green dashed lines run down each column to its pin, P21, P20 and P19 on the left and P18, P15 and P14 on the right. Blue dashed lines join each row to P10 and P16 on both sides](./assets/points_asym.png)

</div>
</TabItem>
</Tabs>

</details>
