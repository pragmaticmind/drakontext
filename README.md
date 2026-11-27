# drakon-text: DRAKON Text view

Text → Model parser for DRAKON Diagrams, plus the live Text view editor prototype. Extracted from `prototypes/text-view-editor/` and `prototypes/text-syntax/` on the `prototype/text-view-syntax` branch of [drakonwidget](https://github.com/pragmaticmind/drakonwidget).

- `src/drakon-text.js`: pure parser, diagnostics and Model → drakonwidget conversion.
- `index.html`: the live editor prototype.
- `vendor/drakonwidget.js`: vendored copy of drakonwidget's `libs/drakonwidget.js` (Unlicense, see `vendor/drakonwidget.LICENSE`), used only to draw the Canvas.
- `examples/syntax/`: hand-converted real Diagrams used to test the syntax (ticket 06). Their `dtsrc/` sources live in drakonwidget.

The prototype started as the **Text view syntax mock-ups** ticket (`.scratch/drakon-editor/issues/06-text-view-syntax-mock-ups.md` in the Drakon home repo) and also carries the **Alignment text syntax mock-ups** ticket (`.scratch/drakon-editor/issues/10-alignment-text-syntax-mock-ups.md`) on the Drakon Editor wayfinder map.

It answers two questions: can a process owner write a Diagram as an indented outline and get exactly the drawing they meant (ticket 06), and how are alignment groups and the `compact` layout option written in that same outline (ticket 10)?

## Run it

Open `index.html` in a browser by double-clicking it. There is no server and no build. It loads `vendor/drakonwidget.js`.

To open a walkthrough step directly, add `#s=<tab>&k=<step>` to the URL. For example, `index.html#s=4&k=4` opens the loop-back mistake.

## How it works

1. **Text → Model.** `DrakonText.parse` turns the text into a Model in the ticket 03 shape and collects diagnostics. It lives in `src/drakon-text.js`, which is pure: no DOM access.
2. **Model → drakonwidget.** `DrakonText.toDrakonwidget` converts the Model into drakonwidget items.
3. **Draw.** `vendor/drakonwidget.js` draws the result, read-only.

The page is a thin shell over the module:
- the editor
- buttons that insert snippets
- a panel showing what the text says
- the Problems list
- the Model and drakonwidget JSON
- the guided walkthroughs

### Module

`src/drakon-text.js` contains the parser, diagnostics, graph helpers and Model → drakonwidget conversion. It has no DOM or renderer dependencies. `src/drakon-text.mjs` is the ESM entry point; `src/drakon-text.d.ts` and `src/drakon-text.d.mts` are the TypeScript declarations (checked by `npm run typecheck`).

The page loads it as a classic script, exposing `DrakonText` without requiring a server or build. Node consumers use `require("drakon-text")`, which returns the same two operations: `parse(text)` and `toDrakonwidget(model)`. Both return data; neither draws or updates the editor. Syntax and Model behavior are unchanged by the extraction.

## Syntax tested

The syntax is ticket 05 plus the amendments recorded in ticket 06.

- Start directly with `primitive <name>` or `silhouette <name>`. The original `drakon` wrapper, with the header indented beneath it, remains valid.
- A question outcome containing only a jump may be written `yes goto <branch>`, `no goto <branch>`, `yes goto @label`, or `no goto @label`. This has exactly the same meaning as an indented `goto`, including exit ordering and guard shorthand. Inline jumps cannot also have indented steps; use a block for several steps. Other inline statements are not supported.
- `goto <branch>` switches branch.
- A path that reaches the bottom of a branch continues to the next branch in text order. This also applies to empty branches and question or case outcomes without an explicit jump. The final branch reaches End.
- Branch reachability starts at the first branch and follows all possible paths, including explicit and default transitions. An unreachable branch gets one non-blocking amber warning on its `branch` line; clicking it selects that line. The branch remains in the Model and on the Canvas.
- `goto @name` jumps to the line marked `@name`. When the target is lower in the drawing it is a join; when it is higher it is an arrow loop.
- `loop` is the only block loop.
- Guard shorthand: a question that lists a single `yes` or `no` block ending in `goto` puts that block on the side, and the following lines continue downwards.
- `input`, `output`, `shelf <who>: <what>`, `insert <text> -> <id>`, `note:`, the `[duration]` suffix and `"literal"` lines are supported.
- The old keywords `join`, `repeat` and `again` are flagged as Problems.
- `diagramstyle compact` (ticket 10) is a direct child of the `silhouette`/`primitive` header, independent of branch order. `compact` is the only recognized value; it sets `layout.compact` on the Model. `diagramstyle` anywhere else is a Problem.
- A trailing `~group-id~` suffix (ticket 10) tags an Icon into alignment group `group-id`, a single lowercase token with the same shape as `@name` labels. It may trail in either order with `[duration]`. A group used on one branch is **inert**; used on two or more branches it is **active** and is recorded in `layout.alignments`. A group can have at most one Icon per branch (a Problem otherwise), and active groups that disagree on order across branches report a cycle naming both groups and both branches. There is no text form for the Model's optional `label` yet; the `group-id` itself is the readable name.

For example, the concise form below is equivalent to walkthrough “Silhouette and goto”, step 4. Branch B still gets one unreachable-branch warning:

```text
silhouette "Example default next branch" (claim)
  branch A
    question to C?
      yes goto C
      no goto D
  branch B
  branch C
  branch D
    action
```

## Findings so far

- **The guard shorthand matches the full form.** The flat `hitBox` produces the same Model as the version nested four levels deep. A loop-back written only in the `no` block also produces the same Model as writing both `yes` and `no` blocks.
- **Up or down must be read from the drawing.** `getEarRole` has its label on an earlier line, yet it draws as a join.
- **drakonwidget expects the arrow loop at the top.** Its `arrow-loop` item sits at the top of the loop: both the line coming in from above and the loop-back point at it.
- **No End is fine.** drakonwidget draws a Diagram with no End Icon (the `debounce` state machine) without trouble.
- **drakonwidget fails on Models with gaps.** When the text has Problems, drakonwidget throws internal errors. The Canvas view therefore shows the first Problem, with its suggested fix, instead.
- **Warnings are not drawing errors.** Unreachable branches stay visible. If drawing fails, the Canvas error panel uses an error diagnostic, never an unreachable-branch warning.
- **drakonwidget does not draw `compact` or alignment groups.** Both ride along in the Model's `layout` section (check the Model tab); the Canvas view still draws the regular column layout, since the automatic layout algorithm that would honour them is a separate, undesigned fog item (ticket 04 point 9).

## Styling

Mermaid-inspired named styles and per-Icon overrides are supported:

```text
primitive "Review claim" (claim)
  classDef default fill:#fff,stroke:#333,color:#222
  classDef warning fill:#fff3cd,stroke:#b7791f,stroke-width:2px
  classDef rejected fill:#fee2e2,color:#7f1d1d
  style @review stroke-width:3px

  @review
  question Receipt attached? :::warning
    yes
      Approve claim
    no
      Reject claim :::rejected
  Notify employee
```

- `classDef <name> <properties>` and `style @label <properties>` are direct children of the `primitive`/`silhouette` header, in any order, before or after the flow. Neither takes indented children. An optional trailing semicolon is accepted.
- `:::name` attaches a style class to a drawn Icon line. Multiple suffixes (`:::warning:::emphasis`) apply left to right; they can be interleaved with `[duration]` and `~alignment~` suffixes. Suffixes inside quoted text remain literal.
- Class names start with an ASCII letter, followed by letters, digits, `_` or `-`. Class names are case-sensitive and matched exactly. Keywords and property names are case-insensitive; labels retain their existing case-insensitive matching.
- `style @label` overrides the Icon immediately below that label. A label can be used for styling without being a jump target.
- Supported properties are `fill`, `stroke`, `stroke-width` and `color`. They map to the widget's `iconBack`, `iconBorder`, `borderWidth` and `color`.
- Colours accept `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, or these basic names: `black`, `white`, `red`, `green`, `blue`, `yellow`, `orange`, `purple`, `pink`, `brown`, `gray`, `grey`, `silver`, `gold`, `navy`, `teal`, `aqua`, `cyan`, `lime`, `maroon`, `olive`, `fuchsia`, `magenta`, `transparent`. Widths are non-negative decimals, optionally suffixed with `px`; the Model stores them as numbers.
- Values may be double-quoted, with `\"` and `\\` escapes. Commas inside a quoted value are not property separators, but the same colour/width validation still applies. Arbitrary CSS, functions, selectors and external CSS classes are not supported.
- Precedence is widget theme → `classDef default` → assigned classes in suffix order → `style @label`. Declaration placement does not change precedence.
- Classes and overrides apply only to their target, not its nested Icons, duration or loop end. `default` applies to all emitted widget items, including branch items, End, duration and loop marks. The widget-generated Diagram title and parameters retain their theme.
- Headers, branch declarations, `yes`/`no` blocks and `goto` lines cannot carry class suffixes. `style` cannot target a `goto`: the adapter collapses addresses into branch connections, and label jumps have no separate drawn Icon.
- Unknown classes, missing targets, duplicate definitions or overrides, repeated properties, malformed values and incorrect placement produce line-specific Problems. A duplicate keeps the first definition/override.

The Model retains `styleDefs` on the Diagram, `styleClasses` on Icons, and individual `style` overrides on Icons, using the text property names. Parsing does not flatten classes. `toDrakonwidget` resolves them without mutating the Model and writes the widget's JSON-string `item.style`. An unstyled Diagram retains its previous Model and adapter shape.

## Regression tests

Run `npm test` (or `node --test text-view.test.cjs styling.test.cjs`) from the repository root. Uses Node's built-in test runner, with no dependencies.

The suite imports the module directly and exercises `DrakonText.parse` and `DrakonText.toDrakonwidget`: optional wrappers, inline question jumps and their diagnostics, compatibility with indented outcomes, default transitions, explicit jumps, empty branches, disconnected and reachable cycles, partial question/case outcomes, loop exits, and the guided walkthroughs. It also checks that the browser script loads without a DOM and matches the Node module.

The styling suite checks retained definitions and references, precedence, declaration ordering, suffix combinations, quoting, diagnostics, generated items, unchanged flow/layout and browser/CommonJS parity.

Run `npm run test:all` (or `node --test *.test.cjs`) to include the headless browser regression. It requires `google-chrome` on PATH, or `CHROME_BIN` pointing to a Chrome/Chromium executable. It checks amber styling, click-to-line navigation, warning removal after editing, continued Canvas rendering with all branches visible, and named/override text colours and Icon fill after editing. Its temporary browser profile is removed afterwards.
