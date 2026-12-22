---
sidebar_position: 6
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Outlines

## Overview

<div style={{textAlign: 'center'}}>

![Four panels joined by arrows: six gray point markers, a red 18 mm square at each point, the bound squares as one black outline, and that outline with a hatched red 14 mm hole at each point](./assets/outlines_overview.png)

We place an 18 mm square at each point, bind and add the squares to make one outline, and subtract a 14 mm square at each point to cut the switch holes.

</div>

Once the raw points are available, we often want to turn them into solid, continuous outlines.
We do this by selecting an arbitrary subset of points and placing shapes there to form a part, and then using boolean operations (i.e., addition, subtraction, or intersection) to combine parts into a final outline to export.
We'll get back to how an individual part looks soon &ndash; but first, we need to get familiar with binding and filtering.

<br />











## Binding

While the points are enough to place properly positioned and rotated shapes (most commonly, rectangles, representing the keys of the board), these usually won't combine into a contiguous shape since there won't be any overlap.
So the first part of outline generation is thinking about "binding", where we can make the individual switch holes reach out towards (or, _bind_ to) each other.
Think of this as a kind of "neighbor declaration", telling Ergogen which directions to grow towards (and by how much) to reach the next-door point.

Of course, overlap could be achieved by placing larger shapes at each of the points, causing them to overlap by default, but since everything is placed by its center point, these larger shapes would result in larger outside margins as well.
With bind, we can declare the selective directions in which to grow the shapes placed, so that their final combination can become contiguous, yet with as little (or as much) margin as we might want.

### Explicit

The fully customizable way to add binding to points is through the key-level attribute `bind`:

```yaml
bind: num | [num_x, num_y] | [num_t, num_r, num_b, num_l] # defer to autobind by default
```

To recap, `bind` is a [key-level attribute](./points.md#keys), so it should be specified in the `points` section, benefiting from the same extension process every key-level attribute does.
Valid values follow CSS standards, so `num` applies to all directions, `num_x` horizontally, `num_y` vertically, and the `t`/`r`/`b`/`l` versions to top/right/bottom/left, respectively.

### Automatic

To spare us the `bind` declaration whenever possible, Ergogen offers an `autobind` key-level attribute as well.
Its value is a single number in millimeters (`10` by default) that sets how far each key grows.
Ergogen works out the directions from the key's place in its column and from the columns next to it.
Basically, if we want bound shapes, we only need to say so (by setting `bound: true`, see [below](#common-attributes)) in most cases &ndash; or specify a larger `autobind` value once if `10` wasn't enough to bridge the gaps.

Within a column, each key binds up if there's a key above it and down if there's a key below it.
For sideways binding, Ergogen looks at the columns declared right before and after this one.
A key binds towards a neighboring column if its `y` position falls within that column's range, from its lowest key to its highest.
This stops a key that hangs below a staggered neighbor from growing into the empty space beside it.
Ergogen compares the keys' `y` positions on the finished board but grows each key along its own sides, so in a rotated zone or a splayed column, keys can grow on the wrong sides or not at all.
Ergogen only compares columns within one zone, and a mirrored zone counts as a zone of its own.
So a thumb cluster in its own zone won't autobind to the matrix, and the two halves of a mirrored board won't autobind to each other.

And if autobinding fails for a more complex shape, we can always fall back to explicit `bind` declarations.
Autobinding fills only the directions that `bind` leaves at `-1` (no bind), so a key with `bind: [-1, 5, -1, -1]` keeps its right side at `5` and lets Ergogen work out the other three.
To turn autobinding off for a key altogether, set its `autobind` to `0`.

### Examples

<details>
<summary>Explicit bind</summary>

Say we have two keys 30 mm apart, each in a zone of its own (a lone thumb key next to the matrix, for example), and we want one outline around both.
When binding automatically, Ergogen only looks for neighbors within each zone, so it won't join these two and we set `bind` ourselves.

We then place shapes on the same two points three ways:

- `separate` puts a plain 14 mm square on each key, which leaves two squares with the 16 mm gap still between them.
- `larger_tiles` grows the squares to 30 mm so they touch.
  That does give one shape, but it's 60×30 mm, with 8 mm of margin around the keys on every side.
- `bound` places a 14 mm square on each key and sets `bound: true`.
  Following each key's `bind`, the squares grow 8 mm towards each other, so they meet halfway across the 16 mm gap.
  The result is one 44×14 mm shape with no extra margin around the keys.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points.zones:
  a:
    key.bind: [0, 8, 0, 0]   # reach 8 mm to the right
  b:
    anchor.shift: [30, 0]
    key.bind: [0, 0, 0, 8]   # reach 8 mm to the left
outlines:
  separate:
    - what: rectangle
      where: true
      size: 14
  larger_tiles:
    - what: rectangle
      where: true
      size: 30
  bound:
    - what: rectangle
      where: true
      size: 14
      bound: true
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Three stacked panels: two separate 14 mm squares, a 60×30 mm rectangle with its margin around the keys shaded pale red, and a 44×14 mm shape where two red 8 mm binding strips join the squares](./assets/outlines_bind_explicit.png)

</div>
</TabItem>
</Tabs>

</details>






<details>
<summary>Autobind</summary>

We place the same 14 mm squares on six staggered keys in both outlines.
In `bound`, we set `bound: true` and let Ergogen pick which sides grow.
`plain` comes out as six separate squares, and `bound` as a single 52×40 mm shape.
That's the same overall size as the six squares, since none of the outer sides grow.
In the Visualization tab, a red arrow marks each side that Ergogen grew.
The bottom pinky key sits lower than every ring key, so it doesn't bind right.
The bottom ring key binds left instead and closes that gap.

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
  plain:
    - what: rectangle
      where: true
      size: 14
  bound:
    - what: rectangle
      where: true
      size: 14
      bound: true
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Six separate 14 mm squares on a staggered block, and the same squares autobound into one outline, with a red arrow on each side that grew](./assets/outlines_autobind.png)

</div>
</TabItem>
</Tabs>

</details>

<br />













## Filtering

Filtering is how Ergogen decides which points to use when placing the shape we're currently placing.
After all, the points section might contain lots of zones, multiple *kinds* of points, helpers for mounting holes or one-off PCB footprints, etc.
So being able to easily select a subset of these points can come in handy.

### Basics

First up, let's see what a filter means depending on what datatype we use when declaring it:

- **`undefined`**: if left empty, a filter produces the default `[0, 0, 0°]` origin point.

- **boolean**: if the filter is `true`, all points are used; if it's `false`, no points are used.

- **string**: represents a single/simple filter &ndash; the workings of which we'll discuss in a second.

- **object**, or **array that contains an object** somewhere: will be parsed as an [anchor](./points.md#anchors), returning the single resulting point.

  :::note
  Although there can be valid anchor declarations that are neither objects, nor arrays containing an object at any depth, these are not supported where filters are expected because Ergogen would have no way to decide what it's looking at.
  Remember, however, that every anchor **can** be represented in full object form &ndash; any other representation is just a shorthand for convenience.
  :::

- **array containing no objects** at any depth: complex filter, see [Advanced usage](#advanced-usage).

So the undefined and boolean cases are easy, objects just redirect to anchors, and arrays are more advanced.
What about strings, then?

At their simplest, strings just compare the given value against the name of each key and check for straight equality.
Since names are unique, this makes it easy to single out a point, but nothing more. How do we get "real" subsets?

Enter the [`tags`](./points.md#keys) key-level attribute.
It can be either an array (containing string tags, or "labels" that should apply to the given point), or an object (in which case the keys from its key/value pairs count).
Arrays are probably more readable, while objects are easier to extend via [inheritance](./points.md#inheritance) or preprocessing.
Ergogen merges two arrays position by position instead of appending to them.
So a column that declares `[cap_1_5u]` in a zone tagged `[thumb, cap_1u]` ends up with `[cap_1_5u, cap_1u]`, and `thumb` is gone.

Two objects merge key by key, so with the object form at both levels, the column only has to say what changes.
`cap_1_5u: true` adds a tag, and `cap_1u: $unset` removes an inherited one.
Filters ignore an object's values, so `cap_1u: false` doesn't remove anything.
A new tag still needs a value such as `true`, because Ergogen drops a bare `cap_1_5u:` while merging it into inherited tags.
Use whichever form makes sense.

By default, string filters consider not only the name of each key but their tags, too.
And combining their basic exact matching behavior with a non-unique field leads to easy subset selection. Yay!

But wait, there's more!
If the string is surrounded by `/`s (slashes), it's interpreted as a regex, and exact matching changes to pattern matching.
So we might not even *need* tags for, say, differentiating zones because we know that key names by default are formatted as `zone_column_row` so we can just say something like `/matrix_/` to filter any key whose name contains the substring `matrix_`.
The usual regex flags are also supported if specified after the trailing slash, so feel free to use case-insensitive, multiline, or even unicode expressions should the need arise.

Finally, if it would be easier to select what we **don't** want instead of what we **do** want, filters support negation if prefixed by a `-` (minus).
So while saying `matrix_pinky_home` selects only that one key, `-matrix_pinky_home` selects everything *except* that key.
This also works with both tags and regexes, of course, so `-alpha` selects everything that isn't tagged with `alpha` (assuming the existence of an alpha tag), and `-/pinky/` selects keys where the "pinky" substring *isn't* found anywhere within the name or any of its tags.



### Advanced usage

Every single filter actually consists of three components:

1. **which** key-level attributes to check against,
2. **how** to check against them, and
3. **what** value to check against them.

So far, we've only used the third component, as the **which** part was always the default `name` and `tags`, while the **how** part was interpreted as the special "similarity" operator, handling both exact matches and regexes.
But what if we want to check against some other key-level attribute; or check in a different way?

Enter full form filters.
In the background, writing `something` gets translated as `meta.name,meta.tags ~ something`, where `meta` is each key's metadata containing all key-level attributes (see [Keys](./points.md#keys)) and `~` is the similarity operator.
So if we want to check against something else (say, we declared our own `foobar` field among the other key-level attributes), then we can simply say `meta.foobar ~ something`.
As for operators, only similarity (`~`) is implemented for now, but others (such as mathematical relations) will be added in the future.

Separate the three components with spaces, and the attributes within the list with commas only (`meta.name,meta.tags`).
If a space slips into the list or goes missing around `~`, as in `meta.row~home`, Ergogen reads the whole string as one plain name or tag, so the filter matches nothing and Ergogen doesn't complain.
Each attribute is a dotted path into the point, so nested data works too: `meta.row ~ home`, `meta.col.name ~ pinky`, or `meta.zone.name ~ matrix`.

Ergogen compares each key's final values as text, so `meta.stagger ~ 5` matches a stagger of `5`, and `meta.foobar ~ true` matches the keys where we set `foobar: true`.
Units are worked out before that, so a key with `stagger: u` matches `meta.stagger ~ 19`, while `meta.stagger ~ u` matches nothing.
But Ergogen doesn't work out units in a custom field, so a key with `foobar: u` matches `meta.foobar ~ u`.
A value that starts with `-` always reads as negation, though.
So `meta.splay ~ -15` selects every key whose splay isn't `15`, and matching a negative number takes a regex such as `/-15/`.
For an array, any element can match, and for an object, any key can, just like the two forms of `tags`.
With several attributes, a filter matches if any of them match, while a negated filter matches only if none of them do.

For even more advanced usage, we can combine simple filters with AND/OR logical relations into complex filters using arrays.
Odd levels of array nesting represent OR, while even levels represent AND.
So, for example, writing `[something, other]` would mean that all points are returned where either `something` **OR** `other` matches the name/tags, while `[[something, other]]` would only return points where both `something` **AND** `other` match (note the double arrays in the latter case).

### Examples

<details>
<summary>Tags</summary>

We can use tags to place switch cutouts on just the thumb keys.
The layout we'll reuse for these filter examples has a 3×2 `matrix` zone with every key tagged `alpha`, and a `thumbs` zone of two keys below the `index` column.
We set `thumb` once in the `thumbs` zone's `key.tags`, and both thumb keys inherit it.
With `where: thumb`, Ergogen places a 14 mm square on each of them, `thumbs_tucky` and `thumbs_reachy`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: [alpha]
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: [thumb]
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  tags:
    - what: rectangle
      where: thumb
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The eight keys of the layout drawn as gray squares, with the two thumb keys thumbs_tucky and thumbs_reachy filled pale red because the filter where: thumb selects them](./assets/outlines_filter_tags.png)

</div>
</TabItem>
</Tabs>

</details>




<details>
<summary>Regexes</summary>

Using the same layout as the Tags example, we can select the `matrix` home row without adding a tag by setting `where: /matrix_.*_home/`.
Here `.*` stands for any column name between the zone and the row.
Ergogen places a 14 mm square on each of the three matching keys: `matrix_pinky_home`, `matrix_ring_home`, and `matrix_index_home`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: [alpha]
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: [thumb]
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  regex:
    - what: rectangle
      where: /matrix_.*_home/
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The eight keys of the layout drawn as gray squares, with the three home-row keys matrix_pinky_home, matrix_ring_home, and matrix_index_home filled pale red because the filter where: /matrix_.*_home/ selects them](./assets/outlines_filter_regex.png)

</div>
</TabItem>
</Tabs>

</details>




<details>
<summary>Negation</summary>

Negation is handy when a part should cover all but a few keys, for example because the pinky column gets its own cutouts in a separate part.
With the layout from the Tags example, we can use `where: -/pinky/` to leave out the two keys with `pinky` in their names (`matrix_pinky_bottom` and `matrix_pinky_home`).
Ergogen places a 14 mm square on the other six: the four `ring` and `index` keys of the `matrix` zone and the two thumb keys.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: [alpha]
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: [thumb]
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  negation:
    - what: rectangle
      where: -/pinky/
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The where: -/pinky/ filter highlights six keys in pale red with red borders. The two pinky keys, matrix_pinky_bottom and matrix_pinky_home, keep gray outlines and small crosses](./assets/outlines_filter_negation.png)

</div>
</TabItem>
</Tabs>

</details>




<details>
<summary>Full filters</summary>

Full filters let us select keys by anything in their metadata, so we can pick a whole row or column without adding tags or relying on how keys are named.
With the layout from the Tags example, we set `where: meta.row ~ home` in the `by_row` part to check each key's row.
Ergogen places a 14 mm square on the three keys in the `home` row of `matrix` (`matrix_pinky_home`, `matrix_ring_home`, and `matrix_index_home`).
The thumb keys stay out, because their zone declares no rows and Ergogen puts them in a row called `default`.
For columns, the column name sits one level deeper, at `meta.col.name`, because `meta.col` holds the column's whole config.
So in the `by_column` part we set `where: meta.col.name ~ /ring|index/`, and Ergogen places the same square on the four keys of the `ring` and `index` columns.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: [alpha]
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: [thumb]
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  by_row:
    - what: rectangle
      where: meta.row ~ home
      size: 14
  by_column:
    - what: rectangle
      where: meta.col.name ~ /ring|index/
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Two panels showing the eight keys of the layout as gray squares. In the top panel, captioned where: meta.row ~ home, the three home-row keys matrix_pinky_home, matrix_ring_home, and matrix_index_home are filled pale red with red borders. In the bottom panel, captioned where: meta.col.name ~ /ring|index/, the four keys of the ring and index columns are filled pale red with red borders. The other keys, including both thumb keys, keep gray outlines](./assets/outlines_filter_full.png)

</div>
</TabItem>
</Tabs>

</details>




<details>
<summary>Combination</summary>

With the layout from the Tags example, we set `where: [thumb, matrix_pinky_bottom]` in `either` to place a 14 mm square on each thumb key and on `matrix_pinky_bottom`.
In `both`, the double brackets in `where: [[alpha, /_home/]]` tell Ergogen to place squares only on keys tagged `alpha` whose names contain `_home`.
If we later add a `home` row to the thumb cluster, the `alpha` filter keeps those keys out of `both`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: [alpha]
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: [thumb]
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  either:
    - what: rectangle
      where: [thumb, matrix_pinky_bottom]
      size: 14
  both:
    - what: rectangle
      where: [[alpha, /_home/]]
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The OR panel highlights matrix_pinky_bottom and both thumb keys in pale red with red borders, and the AND panel highlights matrix_pinky_home, matrix_ring_home, and matrix_index_home the same way, while the other keys keep gray outlines](./assets/outlines_filter_combination.png)

</div>
</TabItem>
</Tabs>

</details>




<details>
<summary>Multiple tags and inheritance</summary>

With the layout from the Tags example, we also tag every key with its keycap size, and give `thumbs_reachy` a 1.5u keycap standing upright.
Since the tags are objects, the `reachy` column only declares what changes: it drops `cap_1u`, adds `cap_1_5u`, and keeps the zone's `thumb`.
The `one_unit` part, `where: cap_1u`, places a 14 mm square on every key but `thumbs_reachy`.
In `big_thumb`, `where: [[thumb, cap_1_5u]]` picks `thumbs_reachy` alone, while `other_thumb` negates the second tag to pick `thumbs_tucky`.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones:
    matrix:
      key.tags: {alpha: true, cap_1u: true}
      columns:
        pinky:
        ring.key.stagger: 5
        index.key.stagger: 2
      rows:
        bottom:
        home:
    thumbs:
      key.tags: {thumb: true, cap_1u: true}
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
          height: 1.5u - 1
          # highlight-next-line
          tags: {cap_1u: $unset, cap_1_5u: true}
outlines:
  one_unit:
    - what: rectangle
      where: cap_1u
      size: 14
  big_thumb:
    - what: rectangle
      where: [[thumb, cap_1_5u]]
      size: 14
  other_thumb:
    - what: rectangle
      where: [[thumb, -cap_1_5u]]
      size: 14
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Three panels of the eight-key layout, with selected keys filled pale red and outlined in red. The top panel, where: cap_1u, selects every key except thumbs_reachy. The middle panel, where: [[thumb, cap_1_5u]], selects only thumbs_reachy. The bottom panel, where: [[thumb, -cap_1_5u]], selects only thumbs_tucky](./assets/outlines_filter_inheritance.png)

</div>
</TabItem>
</Tabs>

</details>

<br />







## Parts

With this, we can finally move on to the outlines themselves.
The relevant section in the config will look something like this:

<Tabs>
<TabItem value="array" label="Array notation" default>

```yaml
outlines:
  <outline_name>:
    - <part>
    - <part>
    - ...
  ...
```

</TabItem>
<TabItem value="object" label="Object notation">

```yaml
outlines:
  <outline_name>:
    part1: <part>
    part2: <part>
    ...
  ...
```

</TabItem>
</Tabs>

:::note
Listing parts within an outline can be an object as well as an array (see "Object notation" tab).
Objects might be beneficial if part names are important for config readability (or when YAML or built-in inheritance is used), while arrays are a bit more terse.
Use whichever form makes more sense.
:::

Operations are performed in order, and the resulting shape is exported as an output.
Additionally, it is going to be available for further outline declarations to use (through the `outline` type, see below) under the name specified (`<outline_name>`, in this case).

Now let's see how those `<part>`s are made.



### Common attributes

Each part has the following common attributes:

- **`what`**: declares *what* shape we want to place (`outline` by default, so a part with only a `name` reuses an existing outline).
  Valid values are the [shapes](#shapes) `rectangle`, `circle`, `polygon`, `outline`, `path`, `hull`, and `svg`, plus the names of the [built-in library outlines](#library-outlines) and of any outlines from a [bundle](./formats.md#bundles).

- **`where`**: declares *where* we want to place those shapes &ndash; this is where we can use the previously discussed filters.

- **`operation`**: indicates how we want the current part to combine with the cumulative result of previous parts.
Options include:

  - **`add`**: produces a union &ndash; this is the default operation.
  - **`subtract`**: subtracts this part from the in-progress result.
  - **`intersect`**: computes the intersection of this part and the in-progress result.
  - **`stack`**: just draws the current part "on top of" the in-progress result (possibly crossing lines instead of calculating unions).

    :::tip
    `stack` can be used as a computationally "cheaper" `subtract` in some cases, but it's mostly for being able to visualize individual parts in the context of other parts and getting a sense of what happens (i.e., debugging).
    :::

- **`bound`**: boolean value, representing whether we want to activate binding on the shapes or not.
  If `false` (the default), the shapes are placed as-is.
  If `true`, the corresponding binding rectangles are added to each relevant side of each shape and the results union'ed.

- **`asym`**: this companion to `where` decides how filtering treats mirrored points, using the `source`, `clone`, and `both` values (and aliases) from [Mirroring](./points.md#mirroring).
  Unlike key-level `asym`, it only selects from existing points and defaults to `source`.
  Condition filters test every point (original and mirrored alike), and Ergogen applies `asym` to each match, pairing `matrix_pinky_home` with `mirror_matrix_pinky_home` in either direction.

  - **`source`** (the default) keeps whatever `where` matched as is.
    To select only mirrored points, use `where: meta.mirrored ~ true` (or `where: meta.mirrored ~ -true` for all non-mirrored points, including unmirrored zones).

  - **`clone`** replaces each matched point with its mirror counterpart and drops any match that has none.
    So `where: matrix_pinky_home` swaps to the other side, while `where: /pinky/` or `where: true` swaps each partner to the other and keeps every complete pair.

  - **`both`** keeps every matched point and adds its mirror counterpart if one exists, without duplicates.
    With `where: matrix_pinky_home` you get both halves of the pair once, while unpaired matches stay as they are.

  :::caution
  A bare name like `matrix_pinky_home` is a condition filter, so missing counterparts are skipped.
  When `where` is an explicit [anchor](./points.md#anchors) (an object like `{ref: matrix_pinky_home}` or a list containing one), `clone` and `both` are ***strict***: Ergogen stops with an error if a referenced point has no mirror counterpart.
  :::

- **`adjust`**: a relative anchor by which to adjust the position of each shape &ndash; similarly to the key-level `adjust` attribute.
  Ergogen evaluates it once per matched point, starting from that point, so a shift follows each point's rotation.

  :::tip
  This field makes it possible to place shapes not only **at** certain filtered points, but also **below** or **next to** those points.
  :::

- **`scale`** multiplies the size of the whole outline built so far, earlier parts included (`1` by default, for no scaling).
  Ergogen scales about `[0, 0]`, so shapes away from it move as well.
  At `scale: 2`, a shape centered 30 millimeters to the right of `[0, 0]` doubles in size, and its center moves to 60 millimeters to the right of `[0, 0]`.

- **`expand`** grows the outline by the given distance in millimeters, after any `scale`.
  A negative value shrinks it.
  Unlike `scale`, it draws a new boundary outside (or inside) the starting shape, so it usually changes the shape as well as its size.
  For more info, see the relevant [MakerJS docs](https://maker.js.org/docs/advanced-drawing/#Expanding%20paths).

- **`joints`**: a companion to `expand`, specifying which type of treatment to apply to the joints during expansion/shrinking.

  - `0` or `round` means the corners will be rounded (thereby having **zero** joints);
  - `1` or `pointy` means the corners will stay (thereby still having **one** joint); and
  - `2` or `beveled` means the corners will get beveled (thereby having **two** joints).

- **`fillet`** rounds the outline's corners when the radius is greater than the default of `0`.
  Ergogen applies it last, after `scale` and `expand`.
  Each rounded corner uses up part of both its edges (as much as the radius, at a right angle), and a corner stays sharp if an edge has too little length left.
  So to round both ends of a short edge, keep the radius under half its length.

  :::tip
  Once a corner is filleted, it won't be filleted again, so it's safe to apply a `fillet` with increasingly smaller radii to catch every sharp corner if desired.
  :::

  :::tip
  To round (or scale, or expand) just one part, build it in its own outline first, then add that outline as a part.
  Making that outline ["private"](#syntactic-sugar) keeps it out of the exports.
  :::





### Shapes

Shapes can have their own, shape-specific attributes on top of the ones already discussed above.
Additionally, each shape can introduce shape-specific units to the evaluation context to further avoid repetition.

:::tip
Say we'd want to express that a rectangle of size `10` should be adjusted half of its width to the right.
We could write `adjust.shift: [5, 0]`, of course, but then if the size changes, the shift needs to change as well.
Instead, we could write `adjust.shift: [.5 sx, 0]`, referencing the size's x value (i.e., its width).
:::

With this, let's see a list of what actual shapes we can place, what extra attributes they have, and what extra units they introduce:

- **`rectangle`**: A basic rectangle primitive.
  Ergogen gives each rectangle two units of its own, `sx` and `sy`, set to its width and height, so `bevel`, `corner`, and `adjust` can follow its size.

  - **`size`**: Either a number or an array in the form `[num_x, num_y]`, representing the width/height of the rectangle(s) to place. If it's a single number `num`, it's interpreted as `[num, num]` (i.e., a square). Mandatory.

  - **`bevel`**: Optional beveling for the rectangles, default is `0`.
  
  - **`corner`**: Optional corner radius for the rectangles, default is `0`.
    With `corner: 0.5 sy`, the short ends of a wide rectangle become half circles.

    :::caution
    `size` represents the final size of the resulting rectangle, so any `bevel` or `corner` values are subtracted from it appropriately to make room for the bevels/radii.
    This can lead to an error if the size is too small (or the `bevel`/`corner` values are too large).
    :::

    :::tip
    Corners and bevels can be used simultaneously.
    Corner radii are applied after beveling, leading to rounded bevels.
    :::

- **`circle`**: A basic circle primitive.
  Ergogen gives each circle a unit of its own, `r`, set to its radius.

  - **`radius`**: The radius of the circle to place. Mandatory.

- **`polygon`**: A custom polygon.

  - **`points`**: Mandatory array of anchors, representing the points of the polygon.
    Each item of the array is a regular anchor &ndash; the only difference is that if its `ref` is unspecified, the polygon's previous point will be assumed (to simulate a continuous chain).
    For the first point, `[0, 0, 0°]` is assumed to be the starting point by default (as the polygon will be placed using a `[0, 0]` origin anyway).
    There's no need to repeat the first point at the end, since Ergogen joins the last point back to the first to close the shape.

    On a mirrored point, Ergogen flips each vertex's `shift` horizontally so the polygon mirrors with the point.
    A vertex with `resist: true` keeps its `shift` as written.
  
- **`outline`**: Allows reuse of an already existing outline as a primitive for further outlines.

  - **`name`**: The name to identify the outline to place. Mandatory.
    The outline it names has to come before the current one in the config.

  - **`origin`**: An optional anchor to specify which point in the existing outline to consider as the origin (i.e., the location of the outline by which it's placed at the requested points during outlining).

    :::tip
    Unlike the globally available `adjust`, which moves the outline after placing it, `origin` picks the spot of the outline that lands on each point.
    Both options are available for flexibility, feel free to use either (or both in conjunction, if appropriate).
    :::

- **`path`** draws an outline from straight lines and curves, such as a board whose edges curve past the keys.
  Its points are anchors, so the curves follow the keys when the layout changes.

  - **`segments`** is the mandatory list of pieces, drawn in order.
    Each one has a `type` and a list of `points`, and each segment after the first starts where the one before it ends, so it lists one point fewer:

    | `type` | Points in the first segment | Points in a later segment | Draws |
    | --- | --- | --- | --- |
    | `line` | 2 or more | 1 or more | straight lines through the points |
    | `arc` | 3 | 2 | an arc from the start, through the middle point, to the end |
    | `s_curve` | 2 | 1 | an S-shaped curve between two points that differ in both x and y |
    | `bezier` | 3 or 4 | 2 or 3 | a Bézier curve from the start to the end, bending toward the one or two points listed between them |

    The points chain and mirror like `polygon` points, so a point without a `ref` starts from the previous one.
    If the last point doesn't land on the first, Ergogen joins the two with a straight line to close the shape.
    A `bezier` segment also takes an optional `accuracy`, a positive, finite distance in millimeters that sets how closely Ergogen follows the curve.
    By default it scales with the curve's length; set a smaller value for a closer fit (and slower unions).

- **`hull`** wraps one outline around a group of keys, such as a whole half with its thumb cluster, without listing every corner the way a `polygon` would.

  - **`points`** is the mandatory list of anchors to wrap, usually just point names.
    They chain like `polygon` points, so an item without a `ref` starts from the previous one.

  - **`concavity`** sets how far the hull digs into the gaps between keys (`50` by default).
    Ergogen starts from the convex hull, the shape a rubber band would take, and tries to dig inward along every edge that's `concavity` millimeters or longer.
    Lower values follow the gaps more closely, but if `concavity` is at or below the key size (`18` millimeters by default), the hull can cut into the keys themselves.

  - **`extend`** defaults to `true`, so the hull wraps each key at its full [`width` and `height`](./points.md#keys).
    Sides longer than 18 millimeters get extra points along them, so the hull can't fold into a wide or tall key.
    Set `extend: false` to run the hull through the key centers instead.

  - **`symmetric`** makes the hull depend only on where the points sit relative to each other, not on which way the layout is turned or flipped (`true` by default).
    So mirrored points give a mirrored hull.

- **`svg`** draws a shape from SVG path data, so a logo, a name plate, or a curved cutout that would be awkward as a `polygon` can come straight from a vector editor.
  Ergogen interprets one unit of path data as one millimeter.

  - **`paths`** is the mandatory path data, either one string or a list of them.
    Copy each one from the `d` attribute of a `<path>` in the file the editor exports.
    Ergogen merges the entries of a list into one shape, but keeps the sub-paths of a single string as drawn (that's how we cut holes).
    Every path has to be closed.

  - **`origin`** defaults to `[0, 0]`, so the drawing's own `0 0` lands on each point.
    To pick a different spot, we write its y coordinate with the opposite sign, since SVG's y axis points down while Ergogen's points up.
    For example, `origin: [5, -2]` centers a 10 by 4 millimeter rectangle drawn from `0 0`.

  - **`flip_horizontally`** and **`flip_vertically`** default to `false`.
    Set either to `true` to flip the drawing around its `origin`, left to right or upside down.

  - **`resist`** defaults to `false`, so Ergogen flips the shape left to right on mirrored points, like the rest of the mirrored half.
    Set `resist: true` to keep it as drawn, which is what text and logos usually want.
    The shape still follows the point's position and rotation either way.

  - **`accuracy`** sets how closely Ergogen follows Bézier curves and elliptical arcs, and by default it scales with the size of each curve.
    Set a smaller positive distance in millimeters for a closer fit (and slower unions).

### Library outlines

Ergogen also comes with outlines of common keyboard components, which a part places by name in `what`, just like a built-in shape.
To know which ones there are, see [this folder](https://github.com/ergogen/ergogen/tree/v4.3.0/src/outlines), where the name of each file is what goes in `what`.
A part that places one takes the same options as an [`svg`](#shapes) part, apart from `paths`.
Where a built-in footprint has the same name, the outline sits on the point the same way, so the two line up when they share a `where`.
On a mirrored point, though, the outline flips and the footprint doesn't, so set `resist: true` to keep them lined up there.











### Outlines from a bundle

Some shapes are easier to draw than to piece together from parts, such as a logo for the case or a plate cutout we reuse on every board.
If the config lives in a bundle, we can save these shapes as `.svg` or `.js` files in its `outlines/` folder and place them by name, just like a built-in shape.
To know how a bundle is laid out and which name each file gets, see the [Bundles](./formats.md#bundles) section.

For an SVG outline, Ergogen reads the `d` data of each `<path>` element as millimeters.
A part that places the outline takes the same options as an [`svg`](#shapes) part, apart from `paths`, which the file provides.
Ergogen isn't an SVG renderer, so export the file with its document size in millimeters and every object converted to a path.
It also ignores whether a path is visible, so paths in a hidden layer come along too.
Ergogen reads every SVG file while it loads the bundle, so a file it can't read stops the run even if no part places it.

A JavaScript outline is for shapes that need code, and its file decides which extra settings a part can give it.
Say the bundle has an `outlines/oval.js` that draws an ellipse.
A part with `what: oval` and `radius: [12, 6]` then places a 24 by 12 millimeter one on each of its points.
Unlike an SVG outline, a JavaScript shape only flips on mirrored points if its code does that.
To write one (this `oval` included), see [Extending Ergogen](./extending.md#outlines), or register it from your own code with [`ergogen.inject`](./extending.md#injection).

### Syntactic sugar

At this point, we're done with actual outline functionality, but there are some extra shorthands and conveniences worth mentioning.

The first kind are `string shorthands`, where a part within an outline is given by a single string instead of a whole object.
We can use this shorthand to combine outlines defined earlier in the config.
The format of this string should start with a symbol from `[+, -, ~, ^]`, followed by a name, and is equivalent to adding/subtracting/intersecting/stacking an outline of that name, respectively.
More specifically, `~something` is equivalent to a part without a `where`, which places the outline where it is:

```yaml
what: outline
name: something
operation: intersect
```

If the symbol prefix is missing, addition is assumed &ndash; so simply naming outlines as parts works, too.

Another minor shorthand is declaring the `expand` and `joints` fields all at once using just the `expand` field, and specifying its value as the number for the expansion, followed by either `)`, `>`, or `]` (representing `round`, `pointy`, and `beveled` joints, respectively).
So an `expand` value of `3]` would translate to:

```yaml
expand: 3
joints: beveled
```

Finally, "private" outlines: if we only want to use an outline as a building block for further outlines, we can start its name with an underscore (e.g., `_my_name`) to prevent it from being actually exported.
(By convention, a starting underscore is kind of like a "private" marker.)
Debug mode exports them anyway (see the [Output](./formats.md#output) section), so we can check each building block on its own.










### Examples

<details>
<summary>Shapes</summary>

We place each basic shape on its own key in the layout from the filter examples.
Both rectangles keep their full `size` when we round corners with `corner` or trim them with `bevel`.
The rounded rectangle is still `18` millimeters wide, spanning the full width of its key.
The polygon's `points` form a chain: the first `shift` starts from `matrix_pinky_bottom`, and each later one from the corner before it.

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
    thumbs:
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  shapes:
    - what: rectangle
      where: matrix_pinky_home
      size: [18, 14]
      corner: 2
    - what: rectangle
      where: matrix_ring_home
      size: 16
      bevel: 3
    - what: circle
      where: matrix_index_home
      radius: 7
    - what: polygon
      where: matrix_pinky_bottom
      points:
        - shift: [-7, -7]
        - shift: [14, 0]
        - shift: [-7, 14]
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Four black shapes on the gray eight-key layout: a rounded rectangle (corner: 2), a beveled rectangle (bevel: 3), and a circle (radius: 7) along the home row, and below the rounded rectangle a triangle whose corners carry the shift that reaches each one: [-7, -7] at the bottom left, [14, 0] at the bottom right, and [-7, 14] at the top, with an arrow](./assets/outlines_shapes.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Path</summary>

A `path` gives the 3×2 matrix from the filter examples smooth top and bottom edges instead of the steps the stagger leaves.
The first `arc` runs from the top-left corner of the 18 mm keycap on `matrix_pinky_home`, past the ring column, to the top-right corner of `matrix_index_home`.
The `line` starts where the arc ends, so it lists one point, the bottom-right corner of `matrix_index_bottom`.
The second `arc` lists two points to reach the bottom-left corner of `matrix_pinky_bottom`, and Ergogen closes the left side with a straight line.
Each arc's middle point sits beyond the ring key, far enough out that the curve clears every keycap, which takes more room at the bottom, where the pinky column hangs lower.
The part has no `where`, so Ergogen draws the path once, where the keys are.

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
    - what: path
      segments:
        - type: arc
          points:
            - ref: matrix_pinky_home
              shift: [-9, 9]
            - ref: matrix_ring_home
              shift: [0, 11]
            - ref: matrix_index_home
              shift: [9, 9]
        - type: line
          points:
            - ref: matrix_index_bottom
              shift: [9, -9]
        - type: arc
          points:
            - ref: matrix_ring_bottom
              shift: [0, -15]
            - ref: matrix_pinky_bottom
              shift: [-9, -9]
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![The six keys of the matrix as gray squares inside one black outline: an arc over the top, from the top-left corner of the pinky home key to the top-right corner of the index home key, a straight right side, an arc under the bottom, and a straight left side. Red dots mark the six listed points, which are the four corners of the outline and the middle of each arc, just beyond the ring keys](./assets/outlines_path.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Hull</summary>

A hull gives us one outline around a whole half, a quick starting point for a plate or case.
We list the seven keys around the edge of our layout and leave out `matrix_ring_bottom`, since it ends up inside all three hulls anyway.
`wrap` keeps the defaults, which already dip in beside the `index` column, and `centers` sets `extend: false` to run through the key centers.
`tight` lowers `concavity` to `30`, so it also dips in between the `pinky` column and the thumb keys.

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
    thumbs:
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  wrap:
    - what: hull
      points:
        - matrix_pinky_bottom
        - matrix_pinky_home
        - matrix_ring_home
        - matrix_index_home
        - matrix_index_bottom
        - thumbs_tucky
        - thumbs_reachy
  centers:
    - what: hull
      extend: false
      points:
        - matrix_pinky_bottom
        - matrix_pinky_home
        - matrix_ring_home
        - matrix_index_home
        - matrix_index_bottom
        - thumbs_tucky
        - thumbs_reachy
  tight:
    - what: hull
      concavity: 30
      points:
        - matrix_pinky_bottom
        - matrix_pinky_home
        - matrix_ring_home
        - matrix_index_home
        - matrix_index_bottom
        - thumbs_tucky
        - thumbs_reachy
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Three panels over the same eight keys drawn as gray squares, with red dots on the seven listed keys: wrap draws a black hull around the key squares that dips in beside the index column, centers draws a smaller black hull through the red dots, and tight follows the wrap hull but also dips in between the pinky column and the thumb keys](./assets/outlines_hull.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Boolean operations</summary>

We combine the same bound block of `matrix` keys with a second shape once per `operation`, to see side by side what each one does.
The block is the "private" outline `_keys`, which we reuse by name with the [string shorthand](#syntactic-sugar).
Note that `stack` keeps the six smaller squares as separate shapes on top of the block instead of merging them.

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
    thumbs:
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  _keys:
    - what: rectangle
      where: /matrix_/
      size: 18
      bound: true
  add:
    - _keys
    - what: circle
      where: matrix_ring_home
      radius: 16
  subtract:
    - _keys
    - what: circle
      where: matrix_ring_home
      radius: 6
      operation: subtract
  intersect:
    - _keys
    - what: circle
      where: matrix_ring_home
      radius: 24
      operation: intersect
  stack:
    - _keys
    - what: rectangle
      where: /matrix_/
      size: 14
      operation: stack
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Four panels labeled add, subtract, intersect, and stack, each showing the bound key block outline in gray and the second shape in blue under the result in black with a pale gray fill: add bulges where a circle pokes out of the top, subtract has a round hole, intersect keeps only the part of the block inside a larger circle, and stack keeps six smaller squares as separate outlines inside the block](./assets/outlines_boolean.png)

</div>
</TabItem>
</Tabs>

</details>


<details>
<summary>Asymmetry</summary>

With `asym`, we choose which half of a split board gets a shape, such as a reset-button hole on one side only.
We mirror the layout from the Tags example and set `where: matrix_pinky_home` in three outlines, one per `asym` value.
Because `matrix_pinky_home` matches only that single original key (and not `mirror_matrix_pinky_home`), `source` keeps the circle on the original half, `clone` swaps it to the mirrored half, and `both` puts one on each half.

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
    thumbs:
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
  mirror:
    ref: matrix_index_bottom
    distance: 4u
outlines:
  source:
    - what: circle
      where: matrix_pinky_home
      radius: 5
      asym: source
  clone:
    - what: circle
      where: matrix_pinky_home
      radius: 5
      asym: clone
  both:
    - what: circle
      where: matrix_pinky_home
      radius: 5
      asym: both
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Across three panels split by a dashed mirror axis, a red circle marks the left pinky home key for source, the right pinky home key for clone, and both pinky home keys for both](./assets/outlines_asym.png)

</div>
</TabItem>
</Tabs>

</details>

<details>
<summary>Adjustments</summary>

This example takes the keys from the filter examples to a PCB outline, one outline per step, in the order a builder would work: place the controller, add a logo, join everything into one board, then give it a margin and round its corners.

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
    thumbs:
      anchor:
        ref: matrix_index_bottom
        shift: [0, -u - 4]
      columns:
        tucky:
        reachy.key:
          spread: 21
          splay: -15
outlines:
  _keys:
    - what: rectangle
      where: true
      size: 18
      bound: true
  controller:
    - what: rectangle
      where: matrix_index_home
      size: [18, 33]
      adjust.shift: [9 + 3 + 0.5 sx, 9 - 0.5 sy]
  _logo:
    - what: ergogen_logo
      scale: 0.8
  logo:
    - what: outline
      name: _logo
      where: thumbs_tucky
      adjust.shift: [-u, 0]
  joined:
    - what: outline
      name: _keys
    - what: outline
      name: controller
    - what: rectangle
      where: matrix_index_home
      size: [18, 12]
      adjust.shift: [9 + 3 + 0.5 sx, 9 - 33 - 0.5 sy]
    - what: rectangle
      where: thumbs_tucky
      size: [20, 18]
      adjust.shift: [-u, 0]
  expanded:
    - what: outline
      name: joined
      expand: 3
  pcb:
    - what: outline
      name: expanded
      fillet: 1.5
```

</TabItem>
<TabItem value="1" label="1">
<div style={{textAlign: 'center'}}>

![The keys in light gray and a rectangle the size of a Pro Micro in black beside the index column, with a black arrow from a gray marker on the center of the index column's home key to a red marker on the center of the rectangle](./assets/outlines_adjust_1.png)

</div>

**Step 1**: `controller` places a rectangle the size of a Pro Micro (about 18 × 33 millimeters) beside the index column.
`adjust` starts from the center of `matrix_index_home`.
`9` reaches the right side of the column, `3` leaves a gap to the keys, and `0.5 sx` and `0.5 sy` are half the rectangle's own width and height.
So the rectangle clears the column and lines up with its top edge, whatever size we give it.

</TabItem>
<TabItem value="2" label="2">
<div style={{textAlign: 'center'}}>

![Under the ring column, beside the left thumb key, the Ergogen logo at full size in gray and at 0.8 times that size in black, at the end of a black arrow that runs left from a gray marker on the left thumb key to a red marker on the logo's center](./assets/outlines_adjust_2.png)

</div>

**Step 2**: `_logo` shrinks the built-in `ergogen_logo` from 15 to 12 millimeters wide with `scale: 0.8`.
`scale` works around `[0, 0]`, which is also where a part with no `where` sits, so we size the logo in an outline of its own before we place it.
`logo` then puts that outline on the left thumb key, `thumbs_tucky`, and `adjust.shift: [-u, 0]` moves it one key spacing to the left, under the ring column.

</TabItem>
<TabItem value="3" label="3">
<div style={{textAlign: 'center'}}>

![The keys, the controller, and two rectangles combined into a black outline, with the rectangles in red: one below the controller reaching into the splayed thumb key, and one around the logo between the pinky column and the left thumb key](./assets/outlines_adjust_3.png)

</div>

**Step 3**: `joined` combines the keys, the controller, and two rectangles that fill in the board.
The first one's `adjust` matches the controller's, except that `- 33` moves it down by the controller's height, so its top edge meets the controller's bottom edge.
At 12 millimeters tall, it reaches into the splayed thumb key, and without it the next step would leave a narrow slit between the two.
The second one sits on the same spot as the logo, so the logo lands on the board.
At 20 millimeters wide, it reaches from the pinky column to the left thumb key, and it's as tall as that key, so their bottom edges line up.

</TabItem>
<TabItem value="4" label="4">
<div style={{textAlign: 'center'}}>

![The joined outline in gray, and the expanded outline in black around it, 3 millimeters bigger all around, in one piece with rounded outer corners and sharp inner ones](./assets/outlines_adjust_4.png)

</div>

**Step 4**: `expanded` grows `joined` by 3 millimeters, for a margin around the keys and the controller.
Every slit between the pieces is narrower than twice that, so they all close up.
`expand` rounds the outer corners (`joints` defaults to `round`), but the inner corners stay sharp.

</TabItem>
<TabItem value="5" label="5">
<div style={{textAlign: 'center'}}>

![The expanded outline in gray and the final pcb outline in black, with its rounded inner corners in red; an inset magnifies the corner below the pinky column, showing the sharp gray corner under the red arc](./assets/outlines_adjust_5.png)

</div>

**Step 5**: `pcb` rounds those inner corners with a `fillet` of `1.5`.
Where the ring column steps up from the pinky column, the round joint from `expand` leaves only 2 millimeters of straight edge, so a radius of `2` or more would leave that corner sharp.
The shallow bend under the thumb keys keeps its point, because `expand` leaves only a sliver of rounded edge beside it.

</TabItem>
</Tabs>

</details>

<details>
<summary>SVG</summary>

This example puts a blocky "L" on a key and on its mirror image, the way we'd add an initial or a logo to both halves of a split.
`origin: [4, -6]` centers the 8 by 12 millimeter drawing on each point.
On the mirrored point, `flipped` gets a backwards "L", while `as_drawn` sets `resist: true` to keep it facing the right way.

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
points:
  zones.matrix:
  mirror: 10
outlines:
  flipped:
    - what: svg
      where: true
      paths: M 0 0 H 2 V 10 H 8 V 12 H 0 Z
      origin: [4, -6]
  as_drawn:
    - what: svg
      where: true
      paths: M 0 0 H 2 V 10 H 8 V 12 H 0 Z
      origin: [4, -6]
      resist: true
```

</TabItem>
<TabItem value="visualization" label="Visualization">
<div style={{textAlign: 'center'}}>

![Three panels: the black L on gray SVG axes with y pointing down and a green dot at (4, 6), which the config writes as origin: [4, -6]; the L on a point and a flipped blue copy on its mirror across a dashed gray axis; and the same pair with the blue copy unflipped by resist: true](./assets/outlines_svg.png)

</div>
</TabItem>
</Tabs>

</details>
