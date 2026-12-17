import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  designCSS,
  designElements,
  effective,
  layoutFromValue,
  parseLayout,
} from "../src/modules/editorial/design";
import { defaults, isModule, validateValues } from "../src/modules/editorial/schema";

test("accepts a valid layout and drops empty rules", () => {
  const parsed = parseLayout({
    "hero.title": { desktop: { fontSize: 90, x: -20, color: "#C5A37D" }, mobile: {} },
    "about.image": { tablet: { width: 400, height: 300, fit: "contain", focalX: 20 } },
  });
  assert.deepEqual(parsed, {
    "hero.title": { desktop: { fontSize: 90, x: -20, color: "#C5A37D" } },
    "about.image": { tablet: { width: 400, height: 300, fit: "contain", focalX: 20 } },
  });
});

test("rejects unknown elements, properties, ranges and free-form values", () => {
  const bad: unknown[] = [
    { "nope.key": { desktop: { x: 1 } } },
    { "hero.title": { desktop: { height: 100 } } },
    { "about.image": { desktop: { fontSize: 20 } } },
    { "hero.title": { desktop: { fontSize: 9 } } },
    { "hero.title": { desktop: { fontSize: 20.5 } } },
    { "hero.title": { desktop: { x: 1601 } } },
    { "hero.title": { desktop: { color: "red;}body{display:none" } } },
    { "hero.title": { desktop: { font: "Comic Sans" } } },
    { "hero.title": { watch: { x: 1 } } },
    { "hero.title": [] },
    [],
    null,
    "{}",
  ];
  for (const input of bad) assert.equal(parseLayout(input), null, JSON.stringify(input));
});

test("tablet inherits desktop and mobile inherits tablet", () => {
  const layout = { "hero.title": { desktop: { fontSize: 80, x: 10 }, tablet: { fontSize: 60 }, mobile: { x: 0 } } };
  assert.deepEqual(effective(layout, "hero.title", "mobile"), { fontSize: 60, x: 0 });
  assert.deepEqual(effective(layout, "hero.title", "tablet"), { fontSize: 60, x: 10 });
});

test("generates CSS only for declared keys, scoped and with breakpoints", () => {
  const css = designCSS({
    "hero.title": { desktop: { fontSize: 80, x: 4, y: -2 }, mobile: { fontSize: 40 } },
    "about.image": { desktop: { width: 500, height: 300, fit: "contain", focalX: 20 } },
    "evil\"]{}": { desktop: { x: 1 } },
  });
  assert.match(css, /#editorial-page \[data-design-key="hero\.title"\]\{translate:4px -2px!important;font-size:80px!important\}/);
  assert.match(css, /@media\(max-width:700px\)\{[^}]*font-size:40px!important/);
  assert.match(css, /width:500px!important;max-width:100%!important;height:300px!important/);
  assert.match(css, /img\{object-fit:contain!important;object-position:20% 50%!important;\}/);
  assert.equal(css.includes("evil"), false);
});

test("the layout module is stored as a validated JSON string", () => {
  assert.ok(isModule("layout"));
  assert.deepEqual(defaults("es", "layout"), { layout: "{}" });
  assert.equal(validateValues("es", "layout", { layout: "{}" }), true);
  assert.equal(validateValues("es", "layout", { layout: JSON.stringify({ "hero.title": { desktop: { x: 5 } } }) }), true);
  for (const layout of ["", "not json", "[]", JSON.stringify({ "hero.title": { desktop: { x: 9999 } } }), "x".repeat(32001)])
    assert.equal(validateValues("es", "layout", { layout }), false);
  assert.equal(validateValues("es", "layout", { layout: "{}", extra: "x" }), false);
  assert.equal(layoutFromValue("{bad"), null);
});

test("every design element is present in the public markup", () => {
  const source = ["Hero", "MarketingSections", "PortfolioMosaic"]
    .map((file) => readFileSync(`src/components/marketing/${file}.tsx`, "utf8"))
    .join("\n");
  for (const { key } of designElements) {
    const indexed = key.match(/^(services\.(?:image|item))\d$/);
    const expected = indexed ? `data-design-key={\`${indexed[1]}\${i+1}\`}` : `data-design-key="${key}"`;
    assert.ok(source.includes(expected), key);
  }
});
