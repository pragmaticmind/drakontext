// Type declarations for drakon-text (CommonJS and browser global).

export = DrakonText;
export as namespace DrakonText;

declare namespace DrakonText {
  // ---- Diagnostics ---------------------------------------------------------

  /**
   * A Problem found while parsing. Errors have no `severity`; non-blocking
   * findings (e.g. an unreachable branch) have `severity: "warning"`.
   */
  interface Diagnostic {
    /** 1-based source line. */
    line: number;
    message: string;
    /** Lines of Text view the author can type instead, shown under the message. */
    hint?: string[];
    severity?: "warning";
  }

  // ---- Styling -------------------------------------------------------------

  /** Style properties as written in `classDef` / `style @label`. */
  interface StyleProps {
    fill?: string;
    stroke?: string;
    /** Stored as a number; a `px` suffix in the text is dropped. */
    "stroke-width"?: number;
    color?: string;
  }

  // ---- Model ---------------------------------------------------------------

  /** Id of an Icon in `Model.icons`, or `"end"` for the End Icon. */
  type IconId = string;
  /** Id of a branch in `Model.branches`. */
  type BranchId = string;

  /** Fields every drawn Icon may carry. */
  interface IconBase {
    /** Style classes from `:::name` suffixes, in suffix order. */
    styleClasses?: string[];
    /** Per-Icon override from `style @label`. */
    style?: StyleProps;
    /** From a trailing `[duration]` suffix. */
    duration?: string;
    /** Alignment group from a trailing `~group-id~` suffix. */
    group?: string;
  }

  interface ActionIcon extends IconBase { type: "action"; text: string; next: IconId; }
  interface CommentIcon extends IconBase { type: "comment"; text: string; next: IconId; }
  interface ShelfIcon extends IconBase { type: "shelf"; text: string; secondaryText: string; next: IconId; }
  interface InputOutputIcon extends IconBase { type: "input" | "output"; text: string; secondaryText: string; next: IconId; }
  interface SimpleInputOutputIcon extends IconBase { type: "simpleinput" | "simpleoutput"; text: string; next: IconId; }
  interface InsertionIcon extends IconBase {
    type: "insertion";
    text: string;
    /** Target Diagram id; missing when the `-> <id>` part was not written. */
    diagram?: string;
    next: IconId;
  }
  /** A jump to another branch (`goto <branch>` or falling through to the next branch). */
  interface AddressIcon extends IconBase {
    type: "address";
    /** `null` when the target branch does not exist (reported as a Problem). */
    branch: BranchId | null;
  }
  interface QuestionIcon extends IconBase {
    type: "question";
    text: string;
    yes: IconId;
    no: IconId;
    /** Which outcome is drawn downwards; the other goes to the side. */
    down: "yes" | "no";
  }
  interface SelectIcon extends IconBase { type: "select"; text: string; cases: IconId[]; }
  interface CaseIcon extends IconBase { type: "case"; text: string; next: IconId; }
  interface LoopBeginIcon extends IconBase { type: "loopbegin"; text: string; next: IconId; end: IconId; }
  interface LoopEndIcon { type: "loopend"; next: IconId; }
  interface EndIcon { type: "end"; }

  type Icon =
    | ActionIcon
    | CommentIcon
    | ShelfIcon
    | InputOutputIcon
    | SimpleInputOutputIcon
    | InsertionIcon
    | AddressIcon
    | QuestionIcon
    | SelectIcon
    | CaseIcon
    | LoopBeginIcon
    | LoopEndIcon
    | EndIcon;

  type IconType = Icon["type"];

  interface Branch {
    id: BranchId;
    /** Empty for the single branch of a primitive. */
    name: string;
    first: IconId;
  }

  interface Alignment {
    /** The `group-id` as written in `~group-id~`. */
    id: string;
    /** Member Icons, in branch order. */
    icons: IconId[];
  }

  interface Layout {
    /** Set by `diagramstyle compact`. */
    compact?: true;
    alignments?: Alignment[];
  }

  interface Model {
    schemaVersion: "0.1";
    id: string;
    name: string;
    params?: string;
    textFormat: "plain";
    branches: Branch[];
    /** Icons keyed by id, in text order. */
    icons: Record<IconId, Icon>;
    /** Named styles from `classDef`, unflattened. */
    styleDefs?: Record<string, StyleProps>;
    layout?: Layout;
  }

  /** Summary counts for a successfully built Model. */
  interface ParseInfo {
    kind: "primitive" | "silhouette";
    hasEnd: boolean;
    /** `goto @label` jumps that go down the drawing. */
    joins: number;
    /** `goto @label` jumps that loop back up the drawing. */
    loops: number;
    compact: boolean;
    /** Alignment groups with at least one Icon. */
    alignments: number;
    /** Alignment groups used on two or more branches. */
    activeAlignments: number;
  }

  /**
   * Result of `parse`. A Model is still built when the text has Problems;
   * `model` is `null` only when no Diagram header was found.
   */
  type ParseResult =
    | { model: Model; diagnostics: Diagnostic[]; info: ParseInfo }
    | { model: null; diagnostics: Diagnostic[]; info: Record<string, never> };

  // ---- drakonwidget --------------------------------------------------------

  interface DrakonwidgetItem {
    type: string;
    content?: string;
    secondary?: string;
    one?: string;
    two?: string;
    side?: string;
    /** For questions: 1 when "yes" is drawn downwards, 0 when "no" is. */
    flag1?: 0 | 1;
    branchId?: number;
    /** JSON-encoded resolved style (drakonwidget theme keys). */
    style?: string;
  }

  interface DrakonwidgetDiagram {
    name: string;
    params?: string;
    access: "read";
    items: Record<string, DrakonwidgetItem>;
  }

  // ---- API -----------------------------------------------------------------

  /** Parse Text view source into a Model and diagnostics. Never throws on bad input. */
  function parse(text: string): ParseResult;

  /**
   * Convert a Model into drakonwidget items. Does not mutate the Model.
   * drakonwidget may fail to draw Models built from text with error diagnostics.
   */
  function toDrakonwidget(model: Model): DrakonwidgetDiagram;
}
