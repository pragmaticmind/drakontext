// Compile-only check of the ESM typings (run with `npm run typecheck`).
import DrakonText, { parse, toDrakonwidget, type Model, type Icon, type ParseResult } from "drakon-text";

const result: ParseResult = parse("silhouette Example\n  branch A\n    Do work");
if (result.model !== null) {
  const model: Model = result.model;
  const icons: Icon[] = Object.values(model.icons);
  const alignments = model.layout?.alignments ?? [];
  const items = toDrakonwidget(model).items;
  const same: typeof parse = DrakonText.parse;
}
// @ts-expect-error toDrakonwidget requires a Model.
toDrakonwidget({});
