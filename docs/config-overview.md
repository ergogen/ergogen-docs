---
sidebar_position: 1
---

# Config overview

The heart of Ergogen is a single YAML config file.
You can also use JSON.
Any JSON document is valid YAML, so Ergogen reads it the same way.
You can even write the config in JavaScript.
When the input isn't valid YAML, Ergogen runs it as the body of a function, so your code has to `return` the config object.
A JSON export from the [Keyboard Layout Editor](https://www.keyboard-layout-editor.com/) (KLE) works too.
Ergogen recognizes the export and turns its keys into points.
It also switches on debug mode, since you usually only need the points when importing a layout.
Ergogen tells these formats apart by what's in the file, not by its extension.

On the command line, you can also pass a bundle instead of a single file.
A `.zip` archive, an `.ekb` archive, or a folder can hold the config along with any custom footprints, templates, or outlines.
For the details, check the [file formats section](./formats.md).

Whatever the format, the data you give Ergogen can contain the following keys:

```yaml
meta: <metadata> # optional
units: <units config...> # optional
variables: <units config...> # optional, alias for units
points: <points config...> # required
outlines: <outline config...> # optional
cases: <case config...> # optional
pcbs: <pcb config...> # optional
```

You can keep reusable blocks under top-level keys of your own and pull them in elsewhere with `$extends` (see [preprocessing](./preprocessing.md)).
Ergogen accepts extra top-level keys and leaves them alone.

### [`meta`](./metadata.md)
Provides a place to declare metadata about the board, the author, the required Ergogen version, etc.

### [`units`](./units.md)
Allows users to set additional units (read, variables) which can be used in the rest of the config.
Ergogen adds the definitions from `variables` after those from `units`.
If both keys define the same name, the value from `variables` wins.

### [`points`](./points.md)
Describes the core of the layout: the positions of the keys.
If you leave out `points`, or if `points` produces no points, Ergogen stops with an error message.

### [`outlines`](./outlines.md)
Uses the specified `points` to generate plate, case, and PCB outlines.  

### [`cases`](./cases.md)
Details how the case outlines are to be 3D-ized to form a 3D-printable object.  

### [`pcbs`](./pcbs.md)
Describes a KiCad PCB.
Ergogen lets you place footprints on points and add outlines, such as the edge cut, to the board layers.
By default, the template is `kicad5`, but you can pick `kicad8` instead.

In the following sections we'll have an in-depth look into each of these.
There's also a completely separate [preprocessing](./preprocessing.md) step to help reduce unnecessary repetition.
Of course, if the declarative nature of the config is still not terse enough (despite the preprocessor, the built-in YAML references, and the Ergogen-based inheritance detailed later), there's nothing stopping you from writing code that generates the config.
It brings the game to yet another abstraction level higher, so that you can use branching, loops, and parametric functions to compose a "drier" keyboard definition.