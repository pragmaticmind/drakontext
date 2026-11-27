// Compile-only check of the CommonJS typings (run with `npm run typecheck`).
import DrakonText = require("drakon-text");

const result = DrakonText.parse("primitive Example\n  Do work");
const diagnostics: DrakonText.Diagnostic[] = result.diagnostics;
if (result.model) {
  const model: DrakonText.Model = result.model;
  const kind: "primitive" | "silhouette" = result.info.kind;
  for (const icon of Object.values(model.icons)) {
    if (icon.type === "question") {
      const down: "yes" | "no" = icon.down;
    }
  }
  const diagram: DrakonText.DrakonwidgetDiagram = DrakonText.toDrakonwidget(model);
  const access: "read" = diagram.access;
}
// @ts-expect-error parse requires a string.
DrakonText.parse(42);
