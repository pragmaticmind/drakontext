// ESM entry point. Re-exports the CommonJS module so both formats share one instance.
import DrakonText from "./drakon-text.js";

export const { parse, toDrakonwidget } = DrakonText;
export default DrakonText;
