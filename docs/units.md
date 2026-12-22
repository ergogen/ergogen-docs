---
sidebar_position: 4
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Units

In the optional `units` clause, we can define units to use in relative calculations.
The alias `variables` also works the same way.
The four predefined ones are `U`, `u`, `cx`, and `cy`, with these values:

```yaml
units:
  U: 19.05 # 19.05mm MX spacing
  u: 19 # 19mm MX spacing
  cx: 18 # 18mm Choc X spacing
  cy: 17 # 17mm Choc Y spacing
```

But we can add any other (or modify these predefined ones), or even use an existing measure in calculating a new value (for example, `double: 2 u`).
Ergogen evaluates every value in `units` as a math formula (see [Preprocessing](./preprocessing.md)).
For example, these formulas give us `10` for `a` and `15` for `b`:

```yaml
units:
  a: cy - 7
  b: a * 1.5
```

The predefined units always have to resolve to a single number, while your own entries in `units` or `variables` can resolve to a single number or a boolean flag (not a string, coordinate pair, or helper function).
Boolean flags work as literals or comparisons (like `u > 18` or `choc and not big`), so you can switch values with a ternary or pass a flag to a boolean [footprint parameter](./pcbs.md#usage):

```yaml
units:
  choc: true
  kx: "choc ? cx : u"
```

Here `kx` resolves to `18`, and flipping `choc` to `false` switches `kx` to `19` (quote the ternary so YAML doesn't treat the colon as a key).
A flag isn't a number on its own, so a field that expects a number won't take a bare flag directly, though math on it (like `choc * 2` or the ternary above) works fine.

You also can't name a unit or variable after one of [mathjs's constants](https://mathjs.org/docs/reference/constants.html) (such as `e`, `pi`, `tau`, `phi`, or `i`) or the reserved names `true`, `false`, `null`, `undefined`, and `end`.
Ergogen works through the units from top to bottom: the predefined ones first, then yours in the order you wrote them.
So a formula can only use names that come before it.
Overriding a predefined unit keeps it in its original place, so everything computed from it picks up the new value.
If the same name shows up in both `units` and `variables`, the value in `variables` wins.
To see the resolved values, use the `ergogen` command with `-d` (debug mode) and open `points/units.yaml` in the output folder.

Ergogen also has a few internal variables that set the defaults for key-level attributes (see the [points section](./points.md)), and you can override them like any other unit.
Four of them are built on `u`, so `u: 20` alone also turns `$default_spread` and `$default_padding` into `20`, and `$default_height` and `$default_width` into `19`.
Ergogen works them out before your own units, so a default can't use one of yours: to space the columns by your own `kx`, set `points.key.spread: kx` instead.
Here are all seven internal variables with their default values:

```yaml
units:
  $default_stagger: 0
  $default_spread: u
  $default_splay: 0
  $default_height: u-1
  $default_width: u-1
  $default_padding: u
  $default_autobind: 10
```

With these defaults, we can set Choc spacing for the whole board in `units`.
The columns sit `cx` apart and the rows sit `cy` apart.
We make the keycaps 1 mm smaller than the spacing in each direction to leave a gap in the layout preview.

The Config tab shows how we set the defaults, and the Resolved units tab shows what Ergogen writes to `points/units.yaml` in debug mode (`-d`):

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
units:
  $default_spread: cx
  $default_padding: cy
  $default_width: cx - 1
  $default_height: cy - 1
points.zones.matrix:
  columns:
    pinky:
    ring:
    middle:
  rows:
    bottom:
    home:
```

</TabItem>
<TabItem value="units" label="Resolved units">

```yaml
U: 19.05
u: 19
cx: 18
cy: 17
$default_stagger: 0
# highlight-next-line
$default_spread: 18
$default_splay: 0
# highlight-start
$default_height: 16
$default_width: 17
$default_padding: 17
# highlight-end
$default_autobind: 10
```

</TabItem>
</Tabs>

## Functions

Formulas are [mathjs](https://mathjs.org/docs/reference/functions.html) expressions, so they can use its functions, such as `sqrt` or `max`.
Its trigonometry uses radians, so `sin(90)` gives `0.894`, while `sin(90 deg)` gives `1`.

Formulas can also solve triangles for us, which helps when a part of the keyboard is easier to describe by its lengths than by its angles.
Take a thumb fan on a fixed radius: we know how far apart the keys should sit and how far away the pivot is, but the `splay` between neighboring keys takes a bit of trigonometry.
Ergogen has two triangle solvers for this, and they work in any formula, whether that's a unit, an anchor, or an outline field.
Angles are in degrees, both going in and coming out.

- **`triangle_sss(opposite_side, side, other_side)`** takes the three sides of a triangle and returns the angle opposite the first one.
  For example, `triangle_sss(3, 4, 5)` gives about `36.87`.
- **`triangle_asa(opposite_angle, side, other_angle)`** takes two angles and the `side` between them, and returns the length of the side opposite the first angle.
  So `triangle_asa(30, 10, 60)` gives `5`.

<div style={{textAlign: 'center'}}>

![In the triangle_sss panel, a red arc marks the angle opposite the edge labeled opposite_side. In the triangle_asa panel, the red edge lies opposite the angle labeled opposite_angle. The black edge labeled side joins the two input angles.](./assets/units_triangles.png)

</div>

The thumb fan's pivot and two neighboring key centers form an isosceles triangle.
The key pitch is opposite the angle at the pivot, so we can use `triangle_sss` with the pitch and two radii to find the `splay`:

```yaml
units:
  pitch: 21
  radius: 80
  # splay between thumb keys 21 mm apart on an 80 mm radius
  step: triangle_sss(pitch, radius, radius)
points:
  zones:
    thumb:
      key:
        # pivot each key around a point one radius below it
        spread: 0
        origin: [0, -radius]
      columns:
        inner:
        home.key.splay: -step
        outer.key.splay: -step
```

`step` comes out at about `15.08`, and each thumb key center lands exactly one `pitch` from the next.

Both functions take exactly three positive, finite numbers.
If the arguments break those rules or can't form a triangle, Ergogen stops with an error.

:::caution
Inside a YAML flow array (`[...]`), commas separate the items, so quote any formula that has commas of its own: `shift: ["triangle_asa(75, 30, 75)", 0]`.
Without the quotes, YAML splits the call into four items, and Ergogen complains that `shift` should be an array of length `2`.
:::
