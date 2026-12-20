# Anibunny language definition

Draft 0.1. Scope: data and the scene graph.

Anibunny is a declarative language for describing animated educational videos. This draft defines the two parts needed to build one static scene: the data block and the scene graph. Steps, motion, style rules, lenses and timing are outside this draft and are listed in [Deferred](#13-deferred).

Items marked **Proposed** fill gaps that have not been decided yet. Everything else records a decision. [Open questions](#14-open-questions) collects the proposed items in one place.

## Contents

1. [Principles](#1-principles)
2. [Lexical structure](#2-lexical-structure)
3. [File structure](#3-file-structure)
4. [Data](#4-data)
5. [Expressions](#5-expressions)
6. [Scene graph](#6-scene-graph)
7. [Geometry](#7-geometry)
8. [Element kinds](#8-element-kinds)
9. [Built-in kinds](#9-built-in-kinds)
10. [Building the scene graph](#10-building-the-scene-graph)
11. [Errors](#11-errors)
12. [Complete example](#12-complete-example)
13. [Deferred](#13-deferred)
14. [Open questions](#14-open-questions)
15. [Grammar](#15-grammar)

## 1. Principles

- **Canonical form only.** There are no shorthands. The only default values are those of `font` and `size` on `glyph` and `label`. Every other attribute that a kind declares must be written, and every attribute and constraint is named.
- **Whitespace is insignificant.** It only separates tokens.
- **Data and presentation are separate.** Data says what a value is. The scene graph says how it is shown.
- **No absolute coordinates.** Positions come from boxes and their anchors. Only lengths and offsets are written as numbers.
- **New kinds add vocabulary, never syntax.** Every element and layout kind uses the same node form.

## 2. Lexical structure

Spaces, tabs and line breaks separate tokens and are otherwise ignored.

| Token | Form | Examples |
|---|---|---|
| identifier | A letter or `_`, followed by letters, digits or `_`. | `chapters`, `topLeft`, `row_2` |
| number | Digits, optionally followed by `.` and more digits. | `10`, `0.5` |
| character | One character in single quotes. | `'H'` |
| string | Characters in double quotes. | `"Hi!"` |
| size | Two numbers joined by `x`, or a preset: a number followed by `p`. No whitespace inside. | `1920x1080`, `1080p` |
| color | `#` followed by six hexadecimal digits. | `#101418` |

Punctuation: `{ } ( ) [ ] , : = . + - * /`

Rules:

- **Built-in names are camelCase,** as in `topLeft`. `a-b` is always a subtraction.
- **Reserved words:** `data`, `each`, `in`, `at`.
- **Numbers have no sign.** A negative number is written with the unary minus operator.
- **Proposed: escapes.** `\\`, `\'`, `\"` and `\n` are allowed in characters and strings.
- **Proposed: comments.** `//` starts a comment that runs to the end of the line.
- **Proposed: character.** A character is one Unicode code point.

## 3. File structure

A file holds an optional data block followed by one root node. The root node must be of kind `scene`.

```text
data {
  ...
}

scene(...) {
  ...
}
```

## 4. Data

### 4.1 Values

There are two atoms and one compound form.

| Form | Meaning | Written as |
|---|---|---|
| number | A number. One kind, with no integer and float split. | `72`, `0.5` |
| character | A single character. | `'H'` |
| list | An ordered sequence of values. | `[2, 3, 5]` |

- A list may hold values of any form, including other lists.
- A string is a list of characters. `"Hi!"` and `['H', 'i', '!']` are the same value.
- Data says what a value is, not how it is written. `72` is one number whether it is later shown in decimal or binary.

### 4.2 The data block

```text
data {
  heading: "Contents",
  chapters: ["First chapter", "Second chapter"],
  primes: [2, 3, 5, 7],
}
```

- Each entry binds a name to a value.
- A name is bound once. Binding the same name twice is an error.
- Entries are separated by commas. A trailing comma is allowed.
- Values in the data block are literals. They cannot refer to other names.

### 4.3 Immutability

All data is immutable. Nothing in the language can change a value after the data block. Mutation, item keys and records are [deferred](#13-deferred).

### 4.4 Identity of items

Because lists never change, an item is identified by its list and its position. Positions count from zero.

| Expression | Value |
|---|---|
| `chapters[1]` | `"Second chapter"` |
| `chapters[1][0]` | `'S'` |
| `primes[3]` | `7` |

## 5. Expressions

Expressions appear in three places: attribute values, constraint values, and the list of an `each`. In this draft every expression is evaluated once.

### 5.1 Value types

| Type | Written as | Notes |
|---|---|---|
| number | `10`, `0.5` | A length is a number in scene units. |
| character | `'H'` | |
| list | `[1, 2]`, `"Hi!"` | |
| symbol | `left` | One of a fixed set of names declared by the attribute or constraint. |
| size | `1920x1080`, `1080p` | Width and height. Presets are listed below. |
| color | `#101418`, `red` | **Proposed:** the CSS color names are accepted as color names, in any case, such as `darkSlateGray`. |
| offset | `(0, 40)` | A displacement. |
| point | `title.bottomLeft` | A position. It has no literal form. |

The size presets are the common 16:9 video sizes:

| Preset | Size |
|---|---|
| `480p` | `854x480` |
| `720p` | `1280x720` |
| `1080p` | `1920x1080` |
| `1440p` | `2560x1440` |
| `2160p` | `3840x2160` |

### 5.2 Names

A bare identifier in an expression is resolved by the type that the attribute or constraint expects:

1. If the expected type is a symbol set or a color, the identifier is read as a symbol or a color name.
2. Otherwise it refers to a name in scope: an `each` variable, a node name or a data name.

**Proposed:** all names share one namespace, and shadowing is not allowed. Declaring a name that is already visible at that point is an error. Scopes are defined in [6.6](#66-names-and-paths).

Names are visible throughout their scope, regardless of the order of declaration.

### 5.3 Operators

| Left | Operator | Right | Result |
|---|---|---|---|
| number | `+` `-` `*` `/` | number | number |
| point | `+` `-` | offset | point |
| point | `-` | point | offset |
| offset | `+` `-` | offset | offset |
| offset | `*` `/` | number | offset |
| number | `*` | offset | offset |

- Unary `-` applies to a number or an offset.
- `*` and `/` bind tighter than `+` and `-`. Parentheses group.
- Every other combination is an error. In particular, `point + point` has no meaning.

### 5.4 Indexing

`list[i]` gives the item at position `i`, counting from zero. The index must be a whole number within the list. Anything else is an error.

### 5.5 Anchors

`node.anchor` gives a point, where `node` refers to a node and `anchor` is one of the nine anchor names in [7.1](#71-box-and-anchors). This is the only way to obtain a point, apart from arithmetic on other points.

## 6. Scene graph

The scene graph is a tree of nodes. Every node has a kind, attributes, an optional constraint list, and optional children.

### 6.1 Node form

```text
[name =] kind(attributes) [at (constraints)] [{ children }]
```

| Part | Holds | Read by |
|---|---|---|
| `kind(...)` | What the node itself needs to know. | The node's own kind. |
| `at (...)` | What the parent layout needs to know about this child. | The parent's kind. |
| `{ ... }` | The child nodes. | The node's own kind. |

The parentheses after the kind are always written, even when empty: `free()`.

### 6.2 Attributes

- Attributes are `key: value` pairs separated by commas. A trailing comma is allowed.
- Every attribute is named. There are no positional attributes.
- Every attribute that the kind declares must be present, unless the kind gives it a default.
- An attribute that the kind does not declare is an error.
- The data a node shows is an ordinary attribute, as in `label(text: chapters[0], ...)`.

### 6.3 Constraints

- The constraint list has the same syntax as the attribute list.
- It is interpreted by the parent layout. Each layout kind declares which keys it accepts on its children and which of them are required.
- If the parent accepts no constraints, `at` must be omitted.
- If the parent requires a constraint, `at` must be present.
- There is no shorthand. `at (region: top)` is the only form.

### 6.4 Children

- Children are written one after another inside the braces, with no separator.
- A child is either a node or an `each`.
- The order of children is significant. Layouts such as `column` place children in that order.
- A leaf kind takes no children. Writing braces after a leaf is an error.

### 6.5 The map operator

```text
[name =] each item [, index] in list { node }
```

`each` stands wherever a child node can stand. It expands into one node per item of the list, in list order.

```text
toc = column(align: left, gap: 10) {
  rows = each chapter in chapters {
    label(text: chapter, font: "Inter", size: 48, color: #ffffff)
  }
}
```

- **The braces hold exactly one node.** One item gives one node, so a generated node is identified by its index alone.
- **The list is any expression that evaluates to a list.** That includes a string.
- **`item` is bound to the current item and `index` to its position,** counting from zero. Both are visible only inside the braces, in any attribute or constraint.
- **Fixed children and maps can share a children list.** The generated nodes are spliced in where the `each` stands.
- **An empty list generates no nodes.**
- **The optional name names the whole list of generated nodes.** `rows[1]` is the node generated for the second item.

The constraint sits on the template node, so each generated child gets its own:

```text
each chapter, i in chapters {
  label(text: chapter, ...) at (row: i, col: 0)
}
```

Maps nest. When an item needs several nodes, wrap them in a layout or map the same list twice.

### 6.6 Names and paths

A name is given to a node only when something needs to refer to it.

**Scopes**

- **Scene scope** holds the data names, and the names of all nodes and maps declared outside every `each` body.
- **Template scope** exists once per `each` body. It holds the item variable, the index variable, and every name declared inside the body.
- Inside a template, the names of the scene scope and of enclosing templates are visible.
- From outside a template, a name declared inside it is reached through the generated node, by path.

**Paths**

| Path | Refers to |
|---|---|
| `stage` | A fixed node named `stage`. |
| `rows` | The list of nodes generated by the map named `rows`. |
| `rows[1]` | The node generated for item 1. |
| `rows[1].summary` | The node named `summary` inside that generated node. |
| `rows[1].glyphs[0]` | A node generated by a nested map named `glyphs`. |

- The nine anchor names cannot be used as node names, because `node.center` must always mean an anchor.
- A name on the template node itself is visible only inside the body. From outside, that node is `rows[i]`.

**Identity**

Every node has a stable identity, which later drafts use to match nodes between two states of a scene.

- A named node is identified by its path.
- A generated node is identified by its map and index.
- **Proposed:** an unnamed node is identified by its parent's identity and its position among the parent's children after expansion. This identity is internal and cannot be written in the language.

## 7. Geometry

### 7.1 Box and anchors

Every node has exactly one box, an axis-aligned rectangle. The scene has one too.

A box has a size and a position. Neither is written directly, except for the size of the scene. Both follow from the kinds and the layout rules.

A box exposes nine anchors:

```text
topLeft      top       topRight
left         center    right
bottomLeft   bottom    bottomRight
```

`top`, `bottom`, `left` and `right` are the midpoints of the edges.

### 7.2 Boxes, points and offsets

| Kind | What it is | How you get one |
|---|---|---|
| box | A rectangle. | Every node has one. |
| point | A position. | An anchor of a box, or a point plus an offset. |
| offset | A displacement. | Written as `(x, y)`, or one point minus another. |

A point cannot be written from nothing. Every position therefore traces back to an anchor of some box. The arithmetic rules are in [5.3](#53-operators).

### 7.3 Coordinates

- Lengths and offsets are in scene units. The scene's `size` defines how many units the scene spans.
- In an offset `(x, y)`, x points right and y points down.

### 7.4 Natural size and imposed boxes

Every node has a natural size: the size it takes when nothing forces another one.

- A leaf derives its natural size from its attributes.
- A layout derives its natural size from its children.

A parent layout decides the box of each child in one of two ways:

- **It accepts the natural size** and only chooses the position. `column`, `row`, `line` and `free` do this.
- **It imposes a box,** which may be larger than the natural size. `scene` and `border` do this.

**Proposed:** a node whose box is larger than its natural size keeps its content at the top-left of the box, unless its kind says otherwise. Anchors always refer to the node's box, not to its content.

## 8. Element kinds

A layout is just an element that has children. Every kind, built-in or added later, declares the same things:

1. **Its attributes:** their names and types, and the default of any optional one.
2. **Its children:** whether it takes any, and how many.
3. **The constraints it accepts on a child:** their names and types, and which are required.
4. **Its natural size:** computed from its attributes and its children's natural sizes.
5. **Its rule:** from its own box, its attributes, and each child's natural size and constraints, it produces a box for each child.

A leaf declares only points 1 and 4, plus what it draws. This list is the whole extension contract. Adding a kind never changes the syntax of the language.

## 9. Built-in kinds

| Kind | Sort | Attributes | Constraint on each child | Child boxes |
|---|---|---|---|---|
| `scene` | root | `size`, `background`, `inset` | none | imposed |
| `column` | layout | `gap`, `align` | none | natural |
| `row` | layout | `gap`, `align` | none | natural |
| `line` | layout | none | none | natural |
| `border` | layout | none | `region` | imposed |
| `free` | layout | none | one anchor key | natural |
| `glyph` | leaf | `char`, `font`, `size`, `color` | | |
| `label` | leaf | `text`, `font`, `size`, `color` | | |

`grid` has appeared in examples but is not defined in this draft.

### 9.1 scene

The root of every scene graph.

| Attribute | Type | Meaning |
|---|---|---|
| `size` | size | The size of the scene's box. |
| `background` | color | The fill of the scene's box. |
| `inset` | number, zero or more | The margin kept free on all four sides. |

- It must be the root node, and it cannot appear anywhere else.
- It has no name and no `at`.
- It holds exactly one child, which must be a node and not an `each`.
- **Rule:** the child's box is the scene's box moved in by `inset` on every side. The box is imposed.

### 9.2 column

Stacks its children from top to bottom.

| Attribute | Type | Meaning |
|---|---|---|
| `gap` | number | The distance between one child and the next. |
| `align` | `left`, `center` or `right` | The side on which the children line up. |

- **Children:** any number. It accepts no constraints. The order of the children is their placement.
- **Natural size:** as wide as its widest child, and as tall as its children plus the gaps. With no children it is zero by zero.
- **Rule:** each child keeps its natural size. The first child sits at the top of the column's box. Each next child sits below the previous one at the distance `gap`. All children line up on the side of the box named by `align`.
- **A larger imposed box:** the stack stays at the top, and the rest of the box stays empty.

For `align: left`, the rule written with anchors is:

```text
child[0].topLeft    at  column.topLeft
child[i+1].topLeft  at  child[i].bottomLeft + (0, gap)
```

### 9.3 row

**Proposed.** The horizontal counterpart of `column`. It places its children from left to right.

| Attribute | Type | Meaning |
|---|---|---|
| `gap` | number | The distance between one child and the next. |
| `align` | `top`, `center` or `bottom` | The side on which the children line up. |

Every rule of `column` applies with the two axes exchanged. With a larger imposed box, the children stay at the left.

### 9.4 line

Sets its children side by side as a line of text.

- **Attributes:** none.
- **Children:** any number. It accepts no constraints.
- **Proposed:** in this draft it behaves as `row(gap: 0, align: top)`. It is a separate kind because it will later own text-specific behavior such as baselines and kerning.

### 9.5 border

**Proposed.** The kind and its `region` constraint are decided. The rule below is proposed.

- **Attributes:** none.
- **Constraint on each child:** `region`, one of `top`, `bottom`, `left`, `right` or `center`. It is required.
- **Children:** at most one per region.

Rule, for a box B:

1. The `top` child gets the full width of B and its natural height, at the top edge.
2. The `bottom` child gets the full width of B and its natural height, at the bottom edge.
3. In the band between them, the `left` child gets its natural width and the height of the band, at the left edge. The `right` child gets the same at the right edge.
4. The `center` child gets the rest of the band.

Natural size, where a missing child counts as zero:

```text
width   =  max(top.width, bottom.width, left.width + center.width + right.width)
height  =  top.height + max(left.height, center.height, right.height) + bottom.height
```

All child boxes are imposed.

### 9.6 free

Places its children on anchor points.

- **Attributes:** none.
- **Children:** any number.
- **Constraint on each child:** exactly one key. The key names one of the child's nine anchors, and the value is the point that anchor goes to.

```text
stage = free() {
  title = label(text: heading, ...) at (center: stage.center)
  toc = column(align: left, gap: 10) at (topLeft: title.bottomLeft + (0, 40)) {
    ...
  }
}
```

- **Rule:** each child keeps its natural size and is positioned so the named anchor coincides with the point.
- **Proposed:** the point may use only the anchors of the `free` node itself and of its other direct children. The `free` node needs a name to be referred to.
- The references between children must not form a cycle.
- **Proposed:** `free` has no natural size in this draft. It must sit where its parent imposes a box, which means under `scene` or `border`. Anywhere else is an error.

### 9.7 glyph

A leaf that draws one character.

| Attribute | Type | Meaning |
|---|---|---|
| `char` | character | The character to draw. |
| `font` | string | The font family. |
| `size` | number, above zero | The font size in scene units. |
| `color` | color | The fill. |

- `font` is optional and defaults to `"Inter"`. `size` is optional and defaults to `64`.
- The attribute names `font`, `size` and `color` are **proposed**.
- **Proposed natural size:** the width is the character's advance width in that font at that size. The height is the font's line height at that size.

### 9.8 label

Shows a string.

| Attribute | Type | Meaning |
|---|---|---|
| `text` | list of characters | The string to show. |
| `font` | string | The font family. |
| `size` | number, above zero | The font size in scene units. |
| `color` | color | The fill. |

A label is defined by expansion. `label(text: t, font: f, size: s, color: c)` means:

```text
line() {
  each ch in t {
    glyph(char: ch, font: f, size: s, color: c)
  }
}
```

- `font` and `size` have the same defaults as in `glyph`.
- A label takes no children in the source.
- **Proposed:** the glyph for character `i` of a label named `title` is addressed as `title[i]`.
- An implementation may draw a label as a single run of text, as long as each glyph keeps its own identity and box.

## 10. Building the scene graph

1. **Parse** the file into a data block and a tree of nodes and maps.
2. **Evaluate the data block.** Check that names are unique.
3. **Check the tree.** Resolve every name. Check each node against its kind: its attributes, its children, and its constraints against the parent's kind.
4. **Expand.** Replace every `each` with one node per item. Expand every `label` into a line of glyphs. Evaluate all attribute values that are not points.
5. **Measure, bottom-up.** Compute the natural size of every node.
6. **Arrange, top-down.** Give the scene its box. Each layout then applies its rule to give every child a box. Point expressions in `free` constraints are evaluated here, in dependency order.

The result is the resolved scene graph. For every node it holds:

| Field | Content |
|---|---|
| identity | The node's path or internal identity. |
| kind | The element kind. |
| attributes | The evaluated attribute values. |
| box | Position and size in scene units. |
| children | The child nodes, in order. |

Drawing follows the tree, depth first. Later siblings are drawn over earlier ones.

## 11. Errors

All of these are detected before anything is drawn.

**Data**

- A name is bound twice in the data block.
- An index is out of range or is not a whole number.

**Names**

- A name is not defined.
- A name is declared while the same name is already visible.
- A node is named with a reserved word or an anchor name.

**Nodes**

- The kind is unknown.
- A declared attribute without a default is missing.
- An attribute is not declared by the kind.
- An attribute is given twice.
- A value has the wrong type.
- A leaf has children.
- The root is not a `scene`, or a `scene` appears below the root.
- The `scene` does not have exactly one child node.

**Constraints**

- `at` is present but the parent accepts no constraints.
- `at` is missing but the parent requires a constraint.
- A constraint key is not accepted by the parent.
- Two children of a `border` use the same region.
- A child of `free` does not give exactly one anchor key.
- The constraints of a `free` form a cycle, or refer to a node that is neither the `free` nor one of its direct children.
- A `free` sits where its parent does not impose a box.

**Maps**

- The body of an `each` does not hold exactly one node.
- The expression after `in` is not a list.

**Expressions**

- Operands have types that the operator does not allow, such as `point + point`.
- A size preset is not one of those in [5.1](#51-value-types).

## 12. Complete example

```text
data {
  heading: "Contents",
  chapters: ["First chapter", "Second chapter"],
}

scene(size: 1920x1080, background: red, inset: 80) {
  stage = border() {
    title = label(text: heading, font: "Inter", size: 96, color: #ffffff)
      at (region: top)

    toc = column(align: left, gap: 10) at (region: center) {
      rows = each chapter in chapters {
        label(text: chapter, font: "Inter", size: 48, color: #ffffff)
      }
    }
  }
}
```

The resolved tree:

```text
scene
└─ stage                 border
   ├─ title              label, shows heading         region: top
   │  ├─ title[0]        glyph 'C'
   │  ├─ title[1]        glyph 'o'
   │  └─ ...
   └─ toc                column                       region: center
      ├─ rows[0]         label, shows chapters[0]
      │  ├─ rows[0][0]   glyph 'F'
      │  └─ ...
      └─ rows[1]         label, shows chapters[1]
         ├─ rows[1][0]   glyph 'S'
         └─ ...
```

How the boxes come about:

- `stage` gets the scene's box moved in by 80 on every side.
- `title` gets the full width of `stage` and its own natural height, at the top.
- `toc` gets the rest of `stage`. Its two labels are stacked from the top of that box, left-aligned, 10 units apart.

## 13. Deferred

These parts of the language have been discussed but are outside this draft.

- **Steps.** A step names a node and restates its attributes or constraints. Everything else stays.
- **Motion.** Derived by comparing two states of the scene graph, node by node, matched by identity.
- **Style rules.** A way to set the same attributes on many nodes at once.
- **Lenses.** Named ways of seeing one value as another, such as a character as its code or a number as its bits.
- **Timing.** When a step starts and how long it lasts.
- **Mutation, item keys and records.** All data is immutable for now.
- **Helpers and shorthands.** Positional attributes, `at top`, and default values beyond `font` and `size`.
- **Derived boxes.** `box(p, q)` builds a box from two corner points. It has no place in the syntax yet.
- **Grid and space-dividing layouts.** Grids, treemaps and tree layouts.

## 14. Open questions

Proposed items in this draft that need a decision:

1. **`free` without an imposed box.** What is its natural size, for example inside a column?
2. **Content in a larger box.** Labels and lines keep their content at the top-left. Do they need an alignment attribute?
3. **`border`.** Is the proposed rule in [9.5](#95-border) right?
4. **`row` and `line`.** Are the definitions in [9.3](#93-row) and [9.4](#94-line) right?
5. **Text attributes.** Are `font`, `size` and `color` the right names, and is the glyph's natural size right? Kerning and ligatures are ignored.
6. **Characters.** Is a character a code point or a user-perceived character?
7. **Names.** Is one namespace without shadowing acceptable?
8. **Unnamed nodes.** Is identity by position among siblings acceptable?
9. **References in `free`.** Should a constraint be able to reach beyond the layout and its direct children?
10. **Lexical details.** Comments, escapes, color names and trailing commas.
11. **Showing numbers.** Only characters can be drawn in this draft. Showing a number needs a lens.

## 15. Grammar

```ebnf
file        = [ dataBlock ] , node ;

dataBlock   = "data" , "{" , [ binding , { "," , binding } , [ "," ] ] , "}" ;
binding     = identifier , ":" , value ;
value       = [ "-" ] , number
            | character
            | string
            | "[" , [ value , { "," , value } , [ "," ] ] , "]" ;

node        = [ identifier , "=" ] , identifier , "(" , [ pairs ] , ")" ,
              [ "at" , "(" , pairs , ")" ] ,
              [ "{" , { child } , "}" ] ;
child       = node | each ;
each        = [ identifier , "=" ] , "each" , identifier , [ "," , identifier ] ,
              "in" , expression , "{" , node , "}" ;

pairs       = pair , { "," , pair } , [ "," ] ;
pair        = identifier , ":" , expression ;

expression  = term , { ( "+" | "-" ) , term } ;
term        = unary , { ( "*" | "/" ) , unary } ;
unary       = [ "-" ] , primary ;
primary     = number | character | string | size | color
            | list | offset | reference
            | "(" , expression , ")" ;
list        = "[" , [ expression , { "," , expression } , [ "," ] ] , "]" ;
offset      = "(" , expression , "," , expression , ")" ;
reference   = identifier , { "[" , expression , "]" | "." , identifier } ;
```

Notes on the grammar:

- A parenthesized expression and an offset are told apart by the comma.
- In a `reference`, a final `.identifier` that is an anchor name gives a point. Any other `.identifier` is a name inside a template.
- The root `node` must be of kind `scene`. That is a rule of [9.1](#91-scene), not of the grammar.