---
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Preprocessing

Ergogen does a separate preprocessor pass on the config before starting to interpret it.
This consists of four steps, run in order, each working on the result of the one before:

1. Unnesting
2. Inheritance
3. Parameterization
4. Concatenation

## Unnesting

Any object key containing dots (as in, `.`s) will be unnested. This allows the use of the so-called "dot notation". For example, `nested.key.definition: value` will turn into `{nested: {key: {definition: value}}}` in the preprocessed config object.

## Inheritance

The `$extends` key can be used in any declaration to inherit values from another declaration.
Extension happens according to the following rules, checked in this order:

1. If the new value is missing or `null`, the old value is kept (an empty YAML value like `key:` is `null`, so it doesn't erase anything).
2. If the new value is `$unset`, the key is removed, whatever the old value was.
3. If the two values have different types, the new value replaces the old one.
4. If both values are objects, Ergogen applies these same rules to each key.
5. If both values are arrays, Ergogen applies these same rules to each index, so a `null` element keeps the old element in its slot.
6. If both values are plain values of the same type (two numbers, say), the new one wins.

The actual value of the `$extends` key should be the full absolute path of the declaration we wish to inherit from (using the above-mentioned, nested "dot notation" if necessary). For example:

```yaml
top:
    parent:
        a: 1
        b: 2
child:
    $extends: top.parent
    c: 3
```

This declaration will lead to `child` containing all three letter keys: `{a: 1, b: 2, c: 3}`.
`top.parent` stays in the config, too.
If you only use a parent as a template, give it `$skip: true`.
Its children inherit `$skip` like any other key, so set `$skip: false` on the ones you want to keep.

Suppose a child sets a shorter list than its parent:

```yaml
parent:
    list: [a, b, c]
child:
    $extends: parent
    list: [x]
```

`child.list` ends up as `[x, b, c]`.
Ergogen merges lists slot by slot, so a child list with more items than its parent's makes the list longer.

`$extends` can take a list of targets, so we can layer thumb-key settings over a set of key defaults.
Ergogen applies the targets from left to right, with later targets overriding earlier ones.
It applies the child's own values last:

```yaml
key_defaults: {padding: 19, spread: 19}
thumb_defaults: {spread: 18, stagger: 3}
inner_thumb:
    $extends: [key_defaults, thumb_defaults]
    stagger: 5
```

`inner_thumb` ends up with `{padding: 19, spread: 18, stagger: 5}`.

You can use `$extends` at any depth, even inside a parent declaration.
Ergogen resolves the parent's nested `$extends` first, so `derived` inherits the finished `shape`:

```yaml
shared:
    shape:
        corner: 1
        pad: 2
base:
    margin: 4
    shape:
        $extends: shared.shape
        pad: 3
derived:
    $extends: base
    margin: 5
```

This gives `derived` the value `{margin: 5, shape: {corner: 1, pad: 3}}`.

Use an index in the target path to inherit from a list item.
For example, `$extends: some.list.0` picks the first item in `some.list`.
If a declaration contains only `$extends`, Ergogen copies the target as-is, even if it's a plain value or a list.

## Parameterization

Parameterization allows regex replacements within declarations. Take the following declaration as a starting point:

```yaml
top:
    value: placeholder
    double_value: placeholder * 2
    $params: [placeholder]
    $args: [3]
```

Ergogen pastes `3` in as text wherever `placeholder` appears, so we can set the argument once and reuse it (kind of like a pseudo-variable).
So `top` ends up as `{value: '3', double_value: '3 * 2'}`.
Both strings still work as numbers wherever Ergogen expects one.
Since inheritance has already run by then, `$params` and `$args` can also come from a parent declaration.

Ergogen turns the whole declaration into JSON text, then uses each `$params` entry as a regular expression and replaces every match.
Parameters also match inside keys and longer words.
With `size` as the parameter and `10` as the argument, `size_key` becomes `10_key`.
Characters like `.`, `*`, or `$` keep their regex meaning, too, so a parameter named `$width` never matches anything.
Use a distinctive name like `__width__` to avoid replacing text you meant to keep.

Here's when Ergogen drops a declaration or stops with an error:

- `$params` without `$args` marks an unused template, and Ergogen drops the whole declaration (omitting it from a list as well).
- `$args` without `$params` stops Ergogen with an error.
- If `$params` and `$args` have different lengths, Ergogen stops with an error.
- If a replacement leaves invalid JSON (say, because an argument contains a `"`), Ergogen stops with an error.

Skipping also happens during this step: you can use `$skip` on any declaration (including items in a list) to, well, skip (or "comment out") it entirely.
This comes in handy when a parent supplies some of the arguments and its child supplies the rest:

```yaml
grandparent:
    a: placeholder1
    b: placeholder2
    $params: [placeholder1, placeholder2]
parent:
    $extends: grandparent
    $args: [value1]
    $skip: true
child:
    $extends: parent
    $args: [null, value2]
    $skip: false
```

Here, the grandparent defines two different parameters, but only the child knows both arguments that should be substituted. This would lead to an error at the parent's level, because it has two parameters, and only one argument. But, assuming that this is just an intermediary abstract declaration and we wouldn't want to use it anyway, we can just declare `$skip: true`.

Ergogen inherits arrays slot by slot, and `null` never overrides an inherited value.
So `child` keeps the parent's `value1` in the first slot and fills the second with `value2`.
The child inherits `$skip` too, so we set it back to `false` to keep `child` in the result.
Ergogen drops `grandparent` as an unused template because it declares `$params` without `$args`.
The result contains only `child`, with `a: value1` and `b: value2`.

When Ergogen drops a skipped item or an unused template from a list, the remaining items shift up to close the gap.
Because inheritance runs before this step and concatenation runs after it, `$extends` list indices use the original positions, while `$concat` list indices use the compacted positions.

## Concatenation

Use `$concat(...)` to join quoted text and values from other fields into one string.
Refer to those fields by their full paths in "dot notation".
Ergogen uses the field values as they stand after inheritance and parameterization.
For example, we can build a board title from a string, a number, and a boolean:

```yaml
meta:
    name: tiny
    version: 2
    hotswap: true
    title: $concat(meta.name, ' v', meta.version, ', hotswap ', meta.hotswap)
```

Ergogen turns the number and the boolean into text, so `meta.title` ends up as `tiny v2, hotswap true`.

The arguments are separated by commas, and each one can be:

- a quoted literal, in `'single'` or `"double"` quotes, where a backslash escapes the next character;
- a full path in "dot notation" to a field that holds a string, number, or boolean;
- another `$concat(...)` call;
- or nothing at all, since an empty argument adds nothing.

Quotes are what tell text and paths apart.
`meta.name` adds the board's name (`tiny`), while `'meta.name'` adds the words `meta.name` themselves.
Numbers follow the same rule, so an unquoted `2` is a path too, and `'2'` adds the digit.

The whole value has to be the call.
`$concat(meta.name) v2` stops Ergogen with an error, so move the extra text inside the call: `$concat(meta.name, ' v2')`.
And if anything comes before `$concat(`, Ergogen doesn't treat the value as a call at all.
So `v2 $concat(meta.name)` stays exactly that, as plain text.

A reference can also point to another `$concat` field.
Ergogen works that one out first, so we can build a name for each half of a split board on top of a shared title:

```yaml
meta:
    name: tiny
    title: $concat(meta.name, ' v2')
    left: $concat(meta.title, ' left half')
```

`meta.left` ends up as `tiny v2 left half`, and it would even if `left` came before `title`.

Ergogen stops with an error when a `$concat` call has a path that leads to an object or a list.

:::tip
YAML can also write lists and maps inline, in "flow" style, like `[a, b]` or `{k: v}`, where commas separate the items.
Without quotes, YAML splits `[$concat(meta.name, '_a')]` at the comma before Ergogen sees it, and the file no longer parses.
With the whole call in quotes, as in `['$concat(meta.name, "_a")']`, Ergogen gets it in one piece and the list becomes `[tiny_a]`.
:::

## Preprocessed config

The result of the preprocessor is *almost* just a plain JSON object.
The only semantic difference is how numbers are handled. For example, the value `3 * 2` would lead to a string type in JSON, but since it's a mathematical formula, it can also be interpreted as a number.
The formula stays a string through preprocessing.
When a field expects a number, Ergogen evaluates the formula using the [units](./units.md) defined so far as variables.

To see what the preprocessor actually did, run Ergogen in debug mode (`ergogen config.yaml -d`).
Next to the usual outputs, it writes two files into the `source` folder.
`raw.txt` holds the input exactly as given, and `canonical.yaml` holds the config after all the preprocessing steps.
We can reuse the same two-key layout for wired and wireless versions of a split keyboard half.
`tiny_wireless` keeps the switches from `tiny` with `$extends`, drops the TRRS jack with `$unset`, and adds a battery connector.
`$concat` builds `meta.version`, which Ergogen writes into the KiCad title block of both boards as the revision:

<Tabs>
<TabItem value="config" label="Config" default>

```yaml
meta:
    name: tiny
    revision: 2
    version: $concat(meta.name, ' rev ', meta.revision)
points.zones.matrix:
    columns.pinky:
    columns.ring:
    rows.home:
pcbs:
    tiny:
        footprints:
            switch:
                what: mx
                where: true
                params.from: "{{colrow}}"
                params.to: GND
            trrs:
                what: trrs
                where: matrix_ring_home
                adjust.shift: [25, 0]
                params: {A: GND, B: DATA, C: VCC, D: VCC}
    tiny_wireless:
        $extends: pcbs.tiny
        footprints:
            trrs: $unset
            battery:
                what: jstph
                where: matrix_ring_home
                adjust.shift: [25, 0]
                params: {pos: BAT, neg: GND}
```

</TabItem>
<TabItem value="canonical" label="canonical.yaml">

```yaml
meta:
    name: tiny
    revision: 2
    version: tiny rev 2
points:
    zones:
        matrix:
            columns:
                pinky: null
                ring: null
            rows:
                home: null
pcbs:
    tiny:
        footprints:
            switch:
                what: mx
                where: true
                params:
                    from: '{{colrow}}'
                    to: GND
            trrs:
                what: trrs
                where: matrix_ring_home
                adjust:
                    shift:
                        - 25
                        - 0
                params:
                    A: GND
                    B: DATA
                    C: VCC
                    D: VCC
    tiny_wireless:
        footprints:
            switch:
                what: mx
                where: true
                params:
                    from: '{{colrow}}'
                    to: GND
            battery:
                what: jstph
                where: matrix_ring_home
                adjust:
                    shift:
                        - 25
                        - 0
                params:
                    pos: BAT
                    neg: GND
```

</TabItem>
</Tabs>

In `canonical.yaml`, `points.zones.matrix` expands into nested keys.
Under `pcbs.tiny_wireless.footprints`, the only entries are `switch` and `battery`.
