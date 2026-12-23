---
sidebar_position: 11
---

# Extending Ergogen

When the built-in shapes, footprints, and PCB templates don't cover something on our board, we can write our own in JavaScript, without modifying the Ergogen codebase.
Each one is a `.js` file in the `outlines/`, `footprints/`, or `templates/` folder of a bundle, and the config uses it by name.
To know how a bundle is laid out, which name each file gets, and what its code can `require()`, see the [Bundles](./formats.md#bundles) section.

## Outlines

A JavaScript outline is for shapes that need code, such as an ellipse whose size comes from a `radius` on the part, which SVG path data can't do.
It exports a function that builds the shape with [MakerJS](https://maker.js.org/), the same way the built-in shapes do:

```js
const makerjs = require('makerjs')

module.exports = (config, name, points, outlines, units) => {
    // config holds only the part's own keys, such as radius
    const [rx, ry] = config.radius || [10, 5]
    return [point => {
        // draw around [0, 0]; Ergogen turns and moves it onto the point
        const model = new makerjs.models.Ellipse(rx, ry)
        const bbox = makerjs.measure.modelExtents(model)
        return [model, {low: bbox.low, high: bbox.high}]
    }, units]
}
```

Saved as `outlines/oval.js`, it places a 24 by 12 millimeter ellipse on each point of a part with `what: oval` and `radius: [12, 6]`.
Ergogen calls the outer function once per part, then the inner one for each point the part's `where` selects.
The bounding box tells `bound` where the shape's edges are.
Unlike an SVG outline, a JavaScript shape doesn't flip on mirrored points by itself, so the function has to check `point.meta.mirrored` and flip an asymmetric shape on its own.

## Footprints

<!-- Note auto-parse option here once it's available -->
A custom footprint is an "Ergogen-ized" version of a raw KiCad footprint file.
Each one is a `.js` file that looks something like the following:

```js
module.exports = {
  params: {
    designator: '_', // the only semi-required param, for naming components on the PCB
    // and now any other param names, with default values supplied
    // note that the default value also tells Ergogen the param's type
    bool_param: true,
    string_param: 'default',
    number_param: 42,
    array_param: ['a', 'b', 'c'], // regular array
    object_param: {a: 1, b: 2, c: 3}, // regular object
    required_net: undefined, // no default, so the config has to supply this net
    // Ergogen reads an object with just type and value as an explicit parameter definition
    // use this form for any anchor and for a net with a default
    net_param: {type: 'net', value: 'GND'},
    anchor_param: {type: 'anchor', value: 'existing_point_name'} // the body gets it with y flipped for KiCad
  },
  body: parsed_params => {
    // any procedural code returning "filled out" KiCad footprint
    return `
      (module something (layer something)
        ${parsed_params.at}
        // bla bla bla
        ${parsed_params.any_other_param}
        // bla bla bla
      )
    `
  }
}
```

So the main export is an object containing A) an optional `params` sub-object declaring what can be / should be supplied to this footprint as a parameter (as well as default values for these, hinting at the type of the param), and then B) a `body` function that gets the parsed (and potentially, user-overridden) parameters and spits out a KiCad module that can be inserted into a template as a raw string.
When included, `params` has to be an object; if a footprint takes no parameters, you can leave `params` out altogether.

Of the `params`, only the `designator` is shared among all footprint types, as the footprint needs to be called *something* on the generated PCB.
By default, it's just an underscore (`_`), even when you leave `params` out.
This then acts as a prefix that gets a number suffix to make the name for each footprint of this kind unique.
All other parameters are optional and footprint-specific, which users can override in their configs.

The heavy lifting is done by the `body` function, that converts the footprint's template to an actual footprint string (after some optional procedural calculations, loops, parameter-based conditional branching, etc.).
It's where the position and rotation of the footprint are inserted into its `at` clause (so it'll end up where we want it on the PCB), and where the reference name and any other custom parameters are "filled out" (for example, which pad or through-hole should connect to which net).

Boolean, string, number, array and object parameters can be used intuitively (since they're already JavaScript datatypes), but a note on Ergogen-specific nets and anchors:

- `net` type parameters return net-objects that have the following fields:
  - `name`: the name of the net
  - `index`: the numeric index of the net (sometimes KiCad needs this info, too)
  - `str`: a string representation, containing both name and index, defined as `(net ${index} "${name}")` (and this is also the default string representation of the whole object, if printed directly).

- `anchor` type parameters get points that have the expected `x`/`y`/`r` fields, plus the corresponding metadata of the point under the `meta` key.

:::tip
If you're creating a custom Ergogen footprint, your best bet is looking at how an [existing footprint](https://github.com/ergogen/ergogen/tree/v4.3.0/src/footprints) incorporates the actual KiCad footprint text and wraps it with its own minimal "infrastructure".
From there, you can just A) make the positioning parametric, B) decouple a few parameters you want the users to be able to specify in their configs, and C) swap out the occurrences of those values in the footprint text for references to the corresponding parameter values.
:::

### Footprint API

As you saw in the previous section, the `body` function of a footprint gets a `parsed_params` object from which it can use the pre-parsed, footprint-specific, and potentially overridden parameter values declared in its `params` section, plus a few other values/functions Ergogen uniformly provides for all footprints:

- `ref`: The component's reference name combines the footprint's designator with a running number, so the fourth diode is `D4` if its designator is `D`.

- `ref_hide`: This lets the `pcbs.<pcb_name>.references` setting show or hide each component's reference name, like `D1`, on the silkscreen.
  KiCad prints that name from the footprint's `fp_text reference` line, so put `ref_hide` in that line, right after the layer:

  ```js
  (fp_text reference "${parsed_params.ref}" (at 0 0) (layer F.SilkS) ${parsed_params.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))))
  ```

  With `references: false` (the default), Ergogen fills in `hide`, so the line ends up with `(layer F.SilkS) hide` and KiCad hides `D1`.
  With `references: true`, Ergogen fills in nothing, and `D1` shows.

- `x`/`y`/`r`/`rot`/`xy`/`at`: values to help position the footprint where it needs to go.
  - `x`/`y`/`r` give the current point's position and rotation as plain numbers (`rot` is a deprecated synonym for `r`), with the sign of `y` already flipped for KiCad's downward Y axis,
  - `xy` is a string representation of `x` and `y` together, defined as `${x} ${y}`, and
  - `at` is the full `at` positioning clause expected by KiCad containing all three coordinates, defined as `(at ${x} ${y} ${r})`.

- `point`: This is the full point Ergogen uses to place the footprint after any `adjust`, with its `x`, `y`, `r`, and `meta`.
  You can read the point's name from `meta.name` or check whether it's mirrored with `meta.mirrored`.
  Ergogen's Y axis points up, so `point.y` has the opposite sign from the flipped `y` above.

- `isxy`, `iaxy`, `esxy`, `eaxy`: these functions help with positioning sub-elements inside and outside the main `module`/`footprint` context.
  See the next section for details.

- `local_net`: This function defines nets local to each footprint instance by prefixing each net name with that instance's `ref`.
  For example, in a diode footprint with designator `D`, `local_net('trace')` returns an indexed net object named `D1_trace` for the first instance, `D2_trace` for the second, and so on.
  That keeps net references unambiguous when you reuse the footprint.

### Footprint coordinates

Footprint coordinate behavior has to be divided along the internal/external, and the symmetric/asymmetric axes.
In this context, internal means coordinates within a KiCad `module`/`footprint`, which are already going to be affected by the module's overall position and rotation, while external means coordinates outside of modules (for example, traces, segments, zones that accompany the main module in the same shared footprint file).
Symmetric means that we want a clockwise rotation or a right-pointing trace to be counter-clockwise and left-pointing, respectively, when applied to a mirrored point, while asymmetric means that we don't want this special treatment.
This leads to a nice 2x2 matrix:

- Internal Symmetric: use the `isxy` function (read **I**nternal **S**ymmetric **XY**-position), which just takes the input x and y values, inverts the x if the source is a mirrored point, and that's it.

- Internal Asymmetric: use the `iaxy` function (read **I**nternal **A**symmetric **XY**-position) to ignore whether a point is mirrored or not, so rightward shifts will be rightward, even on mirrored points (leading to an asymmetric end result, hence the name of this category).

  :::note
  This case doesn't need any functions, strictly speaking, as hardcoding the x and y values directly into the KiCad string (within a module!) would behave like this by default anyway.
  `iaxy` is available mostly to complete the pattern and to prevent the author's OCD from flaring up.
  :::

- External Symmetric: use the `esxy` function (read **E**xternal **S**ymmetric **XY**-position), which applies the same shift and rotation context to the values as a module environment would first, so that the same relative input XY values can lead to the same location both inside and outside modules.
  The "S" in the name means that we want "Symmetry" through special mirroring treatment, thereby negating the horizontal shifts appropriately when dealing with mirrored points.

- External Asymmetric: use the `eaxy` function, which applies the same constant context as the External Symmetric case, only it does so (you guessed it) asymmetrically.

All four of these are used in the form `[i/e][s/a]xy(x, y)`, a function call with the desired `x` and `y` values supplied as parameters, returning an object with the following fields:

- `x`/`y` for the properly calculated coordinate values for the given use-case, and
- `str` containing both `x` and `y` in string form, similarly to how the footprint's global position was supplied via `parsed_params.xy`, defined as `${x} ${y}` (and this is also the default string representation of the whole object, if printed directly).

Use `isxy` and `iaxy` for a footprint's own components (such as pads and silkscreen), placed relative to the key point inside `(module ...)` or `(footprint ...)`.
Use `esxy` and `eaxy` for whole-PCB elements written outside the footprint's coordinate system (such as copper traces and vias), which KiCad reads in board coordinates.
The diagram below shows all four helpers placing the same offset `(6, -4)` on a key rotated by `-15` and its mirrored copy.

<div style={{textAlign: 'center'}}>

![A 2 by 2 matrix comparing internal and external footprint coordinate helpers across symmetric and asymmetric columns. Each cell shows a tilted source key on the left and its mirrored copy on the right across a dashed mirror axis. In the top row (Internal: pads, silk, key-relative), each key shows its own rotated x and downward y axes with solid dots for pads: isxy mirrors the red pad to the upper left on the mirrored key, while iaxy keeps the blue pad on the upper right. In the bottom row (External: traces, vias, whole PCB), a board origin [0, 0] compass shows x right and KiCad y down, with copper traces and hollow vias drawn from each key center to the same spots: esxy mirrors the red trace and via across the axis, while eaxy keeps the blue trace and via on the upper right.](./assets/extending_footprint_coordinates.png)

</div>

<details>
<summary>Pads inside, traces outside</summary>

This bundle places two pads inside `(module coords ...)` with `isxy` and `iaxy`, and two whole-PCB copper traces with vias outside the module with `esxy` and `eaxy`, all at the same offset `(6, -4)` (6 mm right, 4 mm up in KiCad's downward-Y frame).
Each external trace ends right on its matching internal pad on both halves, even though KiCad reads the pads in the footprint's rotated frame and the traces in board coordinates.

Saved as `footprints/coords.js` in the bundle:

```js
module.exports = {
  params: {},
  body: p => `
    (module coords (layer F.Cu) ${p.at}
      (pad 1 smd circle (at ${p.isxy(6, -4)}) (size 1.5 1.5) (layers F.Cu))
      (pad 2 smd circle (at ${p.iaxy(6, -4)}) (size 1.5 1.5) (layers F.Cu))
    )
    (segment (start ${p.esxy(0, 0)}) (end ${p.esxy(6, -4)}) (width 0.25) (layer F.Cu) (net 0))
    (via (at ${p.esxy(6, -4)}) (size 1.2) (drill 0.6) (layers F.Cu B.Cu) (net 0))
    (segment (start ${p.eaxy(0, 0)}) (end ${p.eaxy(6, -4)}) (width 0.25) (layer F.Cu) (net 0))
    (via (at ${p.eaxy(6, -4)}) (size 1.2) (drill 0.6) (layers F.Cu B.Cu) (net 0))
  `
}
```

And placed by the config:

```yaml
points:
  zones:
    thumb:
      anchor:
        shift: [-21, 15]
        rotate: -15
  mirror: 0
pcbs:
  coords:
    footprints:
      marks:
        what: coords
        where: true
```

</details>

## Templates

A custom PCB template is a `.js` file that looks something like the following:

```js
module.exports = {
  // convert MakerJS shapes into KiCad shapes
  convert_outline: (model, layer) => {
    // ...
  },
  // create the final KiCad PCB from the precomputed parts
  body: parts => {
    // ...
  }
}
```

This stuff is really technical, but if you're this deep, you probably (need to) know that Ergogen relies on MakerJS for its 2D geometry.
It's the template's job to convert these shapes to a format that KiCad can understand for the Edge.Cuts (or any other silkscreen markings).
It's also the template's job to take these converted shapes, along with the already prepared footprints, nets and other metadata, and combine them into a single text representation that is KiCad's `.kicad_pcb` file.
Or something else, if you're targeting another format...

`convert_outline` gets the shape in MakerJS format as `model` plus the `layer` onto which this shape needs to print, and returns a text representation of the shape in the PCB's language.
Ergogen's outlines are made of MakerJS `line`, `arc`, and `circle` paths (fillets and other curves arrive as arcs), so those are the three path types `convert_outline` has to handle.

`body` creates the final PCB using the `parts` object that contains the following:

- `name`: Ergogen takes the PCB name from the config.
- `version`: Ergogen takes the PCB version from the [`meta` block](./metadata.md).
- `author`: Ergogen takes the PCB author from the [`meta` block](./metadata.md).
- `nets`: This array holds every net on the PCB as the same net objects that footprints get for their `net` parameters, starting with the empty net `""` at index `0`.
- `footprints`: This array holds every precomputed footprint in its final text form (see [Footprints](#footprints) above).
- `outlines`: This object holds every precomputed shape from `convert_outline`, formatted as `{name: text, ...}`.
- `custom`: This field holds any other parameters you set in `pcbs.<pcb_name>.params`.

:::tip
As with footprints, your best bet is looking at [existing PCB templates](https://github.com/ergogen/ergogen/tree/v4.3.0/src/templates) when creating your own.
There you will see how a conversion from MakerJS happens, and how the final PCB is laid out (both of which you can then modify according to the new format you're targeting).
:::

## Injection

If we call Ergogen from our own JavaScript instead of the CLI, `ergogen.inject(type, name, value)` registers an outline, footprint, or template without a bundle.
`type` is `'outline'`, `'footprint'`, or `'template'`, `name` is what the config calls it, and `value` is what the bundled file would export:

```js
const ergogen = require('ergogen')

ergogen.inject('outline', 'oval', require('./outlines/oval'))
ergogen.inject('footprint', 'my/switch', require('./footprints/my/switch'))
ergogen.inject('template', 'my_template', require('./templates/my_template'))
```

Inject them before the `ergogen.process()` call that runs the config.
