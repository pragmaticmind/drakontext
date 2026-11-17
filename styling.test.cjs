const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const DrakonText = require("./internal/drakon-text.js");
const { parse, toDrakonwidget } = DrakonText;

function firstIcon(model) {
  return model.icons[model.branches[0].first];
}

function itemWithText(model, text) {
  return Object.values(toDrakonwidget(model).items).find((item) => item.content === text);
}

const styled = `primitive "Review claim" (claim)
  classDef default fill:#fff,stroke:#333,color:#222
  classDef warning fill:#fff3cd,stroke:#b7791f,stroke-width:2px
  classDef emphasis stroke:#123456,color:red
  style @review stroke-width:3px,color:blue
  @review
  question Receipt attached? :::warning:::emphasis
    yes
      Approve claim
    no
      Reject claim
  Notify employee`;

test("definitions, ordered class references and label overrides stay separate in the Model", () => {
  const { model, diagnostics } = parse(styled);
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(model.styleDefs.warning, {
    fill: "#fff3cd", stroke: "#b7791f", "stroke-width": 2
  });
  assert.deepEqual(firstIcon(model).styleClasses, ["warning", "emphasis"]);
  assert.deepEqual(firstIcon(model).style, { "stroke-width": 3, color: "blue" });
  assert.equal(firstIcon(model).text, "Receipt attached?");
  assert.equal(model.params, "claim");
  assert.deepEqual(JSON.parse(itemWithText(model, "Receipt attached?").style), {
    iconBack: "#fff3cd", iconBorder: "#123456", color: "blue", borderWidth: 3
  });
  assert.deepEqual(JSON.parse(itemWithText(model, "Approve claim").style), {
    iconBack: "#fff", iconBorder: "#333", color: "#222"
  });
});

test("definitions and overrides can occur before or after the flow without changing the Model", () => {
  const lines = styled.split("\n");
  const moved = [lines[0], ...lines.slice(5), ...lines.slice(1, 5)].join("\n");
  assert.deepEqual(parse(moved).diagnostics, []);
  assert.deepEqual(parse(moved).model, parse(styled).model);
  const wrapped = "drakon\n" + styled.split("\n").map((line) => "  " + line).join("\n");
  assert.deepEqual(parse(wrapped).model, parse(styled).model);
});

test("style keywords and properties are case-insensitive but class names match exactly", () => {
  const { model, diagnostics } = parse(`primitive Colours
  CLASSDEF Warning FILL:RED,STROKE-WIDTH:0;
  CLASSDEF pink fill:#fac;
  CLASSDEF ink color:blue;
  STYLE @WORK COLOR:white;
  @work
  Work :::Warning:::pink`);
  assert.deepEqual(diagnostics, []);
  assert.deepEqual(firstIcon(model).styleClasses, ["Warning", "pink"]);
  assert.deepEqual(JSON.parse(itemWithText(model, "Work").style), {
    iconBack: "#fac", borderWidth: 0, color: "white"
  });
  assert.ok(parse("primitive Example\n  classDef Warning fill:red\n  Work :::warning")
    .diagnostics.some((d) => d.line === 3 && /no style class/.test(d.message)));
});

test("class names that are Object prototype properties are resolved as own definitions only", () => {
  const missing = parse("primitive Example\n  Work :::constructor");
  assert.ok(missing.diagnostics.some((d) => /no style class/.test(d.message)));
  const { model, diagnostics } = parse("primitive Example\n  classDef constructor fill:red\n  Work :::constructor");
  assert.deepEqual(diagnostics, []);
  assert.equal(JSON.parse(itemWithText(model, "Work").style).iconBack, "red");
});

test("duration, alignment and repeated class suffixes work in any order", () => {
  const suffixes = [
    ":::warning:::emphasis [2 days] ~review~",
    "~review~ :::warning [2 days] :::emphasis",
    "[2 days] ~review~ :::warning:::emphasis",
    ":::warning ~review~ :::emphasis [2 days]"
  ];
  const models = suffixes.map((suffix) => {
    const result = parse(`primitive Example
  classDef warning fill:yellow
  classDef emphasis stroke:blue
  Review claim ${suffix}`);
    assert.deepEqual(result.diagnostics, []);
    assert.equal(firstIcon(result.model).text, "Review claim");
    assert.equal(firstIcon(result.model).duration, "2 days");
    assert.equal(firstIcon(result.model).group, "review");
    assert.deepEqual(firstIcon(result.model).styleClasses, ["warning", "emphasis"]);
    return result.model;
  });
  models.forEach((model) => assert.deepEqual(model, models[0]));
});

test("quoted literals retain suffix-looking text while suffixes outside the quotes still apply", () => {
  for (const text of ['"Do :::warning"', '"Do [2 days]"', '"Do ~review~"', '"classDef warning fill:red"']) {
    const { model, diagnostics } = parse("primitive Literal\n  " + text);
    assert.deepEqual(diagnostics, []);
    assert.equal(firstIcon(model).text, text.slice(1, -1));
    assert.equal(firstIcon(model).styleClasses, undefined);
    assert.equal(firstIcon(model).duration, undefined);
    assert.equal(firstIcon(model).group, undefined);
  }
  const { model, diagnostics } = parse(`primitive Literal
  classDef warning fill:red
  "Do :::literal [2 days] ~literal~" :::warning [1 day] ~actual~`);
  assert.deepEqual(diagnostics, []);
  assert.equal(firstIcon(model).text, "Do :::literal [2 days] ~literal~");
  assert.deepEqual(firstIcon(model).styleClasses, ["warning"]);
  assert.equal(firstIcon(model).duration, "1 day");
  assert.equal(firstIcon(model).group, "actual");
});

test("styles do not alter IDs, flow, layout or adapter links, and conversion does not mutate the Model", () => {
  const plain = `primitive Flow
  @retry
  Work [1 day] ~review~
  question Done?
    no goto @retry
  Finish`;
  const decorated = plain.replace("  Work", "  classDef warning fill:red\n  style @retry color:blue\n  Work")
    .replace("question Done?", "question Done? :::warning");
  const before = parse(plain);
  const after = parse(decorated);
  assert.deepEqual(after.diagnostics, []);
  assert.deepEqual(after.info, before.info);
  const snapshot = JSON.stringify(after.model);
  const styledItems = toDrakonwidget(after.model);
  assert.equal(JSON.stringify(after.model), snapshot);
  delete after.model.styleDefs;
  Object.values(after.model.icons).forEach((icon) => { delete icon.style; delete icon.styleClasses; });
  assert.deepEqual(after.model, before.model);
  Object.values(styledItems.items).forEach((item) => { delete item.style; });
  assert.deepEqual(styledItems, toDrakonwidget(before.model));
});

test("default styles cover emitted generated Icons without inheriting the parent class", () => {
  const { model, diagnostics } = parse(`primitive Generated
  classDef default color:blue
  classDef special fill:red
  @retry
  loop Each :::special
    Work [1 day] :::special
  question Again?
    no goto @retry
  Finish`);
  assert.deepEqual(diagnostics, []);
  const items = Object.values(toDrakonwidget(model).items);
  for (const type of ["branch", "end", "duration", "loopend", "arrow-loop"]) {
    const item = items.find((candidate) => candidate.type === type);
    assert.ok(item, type);
    assert.deepEqual(JSON.parse(item.style), { color: "blue" });
  }
  assert.deepEqual(JSON.parse(itemWithText(model, "Work").style), { color: "blue", iconBack: "red" });
});

test("classes can decorate questions, selects, cases, loops and two-part Icon lines", () => {
  const { model, diagnostics } = parse(`primitive Icons
  classDef special fill:red
  select Which? :::special
    case First :::special
      loop Each :::special
        shelf Manager: Review :::special
        input Clerk: Request :::special
        output Clerk: Reply :::special
        insert Subprocess -> process :::special
    case Other :::special
  note: Remember :::special`);
  assert.deepEqual(diagnostics, []);
  for (const icon of Object.values(model.icons).filter((icon) => icon.text !== undefined)) {
    assert.deepEqual(icon.styleClasses, ["special"], icon.type);
    assert.equal(JSON.parse(itemWithText(model, icon.text).style).iconBack, "red");
  }
});

test("hex colours, basic named colours, quoted values and numeric widths are normalized", () => {
  for (const value of ["#abc", "#abcd", "#abcdef", "#abcdef80", "transparent", "navy", '"#fff"']) {
    const { model, diagnostics } = parse(`primitive Colours\n  classDef paint fill:${value},stroke-width:.5px\n  Paint:::paint`);
    assert.deepEqual(diagnostics, []);
    assert.equal(model.styleDefs.paint["stroke-width"], 0.5);
    assert.equal(model.styleDefs.paint.fill, value.replace(/"/g, ""));
  }
});

for (const [declaration, message] of [
  ["classDef", /Write classDef/],
  ["classDef 123 fill:red", /Write classDef/],
  ["classDef paint", /Write classDef/],
  ["classDef paint fill:", /Write style properties/],
  ["classDef paint fill:red,", /Write style properties/],
  ["classDef paint font-size:12px", /Unsupported style property/],
  ["classDef paint fill:red,fill:blue", /set twice/],
  ["classDef paint stroke-width:-1", /non-negative number/],
  ["classDef paint stroke-width:2em", /non-negative number/],
  ["classDef paint stroke-width:Infinity", /non-negative number/],
  ["classDef paint fill:#ggg", /Invalid fill colour/],
  ["classDef paint fill:url(example)", /Invalid fill colour/],
  ['classDef paint fill:"red,blue"', /Invalid fill colour/],
  ['classDef paint fill:"red', /Unclosed quoted/],
  ['classDef paint fill:"r\\ned"', /Escape only/],
  ["style", /Write style @label/],
  ["style work fill:red", /Write style @label/],
  ["style @missing fill:red", /There is no label/]
]) {
  test("invalid style declaration is diagnosed on its line: " + declaration, () => {
    const result = parse("primitive Invalid\n  " + declaration + "\n  Work");
    assert.ok(result.diagnostics.some((d) => d.line === 2 && message.test(d.message)), JSON.stringify(result.diagnostics));
    assert.doesNotThrow(() => toDrakonwidget(result.model));
  });
}

test("duplicate definitions and overrides report the earlier line without silently replacing it", () => {
  const { model, diagnostics } = parse(`primitive Duplicate
  classDef paint fill:red
  classDef paint fill:blue
  style @work color:white
  style @work color:black
  @work
  Work :::paint`);
  assert.deepEqual(diagnostics.map((d) => d.line), [3, 5]);
  assert.match(diagnostics[0].message, /line 2/);
  assert.match(diagnostics[1].message, /line 4/);
  assert.equal(model.styleDefs.paint.fill, "red");
  assert.equal(firstIcon(model).style.color, "white");
});

test("declarations belong directly under the header and cannot have children", () => {
  for (const directive of ["classDef paint fill:red", "style @work fill:red"]) {
    const nested = parse(`silhouette Misplaced\n  branch A\n    ${directive}\n    @work\n    Work`);
    assert.ok(nested.diagnostics.some((d) => d.line === 3 && /only goes directly under/.test(d.message)));
    const children = parse(`primitive Children\n  ${directive}\n    Work\n  @work\n  Finish`);
    assert.ok(children.diagnostics.some((d) => d.line === 2 && /does not take indented lines/.test(d.message)));
  }
});

test("unsupported attachment points and invalid class names produce Problems", () => {
  for (const line of ["branch A :::paint", "yes :::paint", "goto A :::paint", "yes goto A :::paint"]) {
    const { diagnostics } = parse(`silhouette Attach\n  classDef paint fill:red\n  branch A\n    ${line}`);
    assert.ok(diagnostics.some((d) => d.line === 4 && /Style classes only attach/.test(d.message)), line);
  }
  for (const suffix of [":::123", ":::", ":::bad:name"]) {
    assert.ok(parse("primitive Invalid\n  Work " + suffix).diagnostics.some((d) => d.line === 2 && /class name/.test(d.message)), suffix);
  }
  const target = parse(`silhouette Invalid
  style @jump fill:red
  branch A
    @jump
    goto B
  branch B
    Finish`);
  assert.ok(target.diagnostics.some((d) => d.line === 2 && /must target a drawn Icon/.test(d.message)));
});

test("browser and CommonJS styling behavior match without a DOM", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, "internal", "drakon-text.js"), "utf8"), context);
  const browser = context.DrakonText.parse(styled);
  const node = parse(styled);
  assert.deepEqual(JSON.parse(JSON.stringify(browser)), node);
  assert.deepEqual(
    JSON.parse(JSON.stringify(context.DrakonText.toDrakonwidget(browser.model))),
    JSON.parse(JSON.stringify(toDrakonwidget(node.model)))
  );
});
