import assert from "node:assert/strict";
import test from "node:test";
import { canvasSelection, moduleElements, selectionId } from "../src/modules/editorial/canvas";
import { designElements, imageFields } from "../src/modules/editorial/design";

test("los elementos de apariencia enlazan con su campo y conservan su propio ámbito", () => {
  const button = canvasSelection("fr", "experience.cta", undefined);
  assert.deepEqual(button, {
    module: "experience",
    key: "experience.cta",
    content: { module: "nav", field: "clientArea" },
  });
  assert.equal(canvasSelection("es", "hero.title", undefined)?.content?.field, "tagline");
  assert.equal(canvasSelection("en", "footer.note", undefined)?.content?.field, "placeholder");
  for (const element of designElements) {
    const target = canvasSelection("es", element.key, undefined);
    assert.equal(target?.module, element.section);
    assert.ok(element.kind === "image" ? imageFields[element.key] : target?.content, element.key);
    assert.ok(moduleElements("es", element.section).some((item) => item.key === element.key));
  }
});

test("el lienzo y la estructura comparten identidades para textos y medios sin reglas de diseño", () => {
  const paths = ["nav.portfolio", "hero.brand", "hero.location", "portfolio.weddings", "services.items.weddings.body", "channels.email", "media.g3Image"];
  for (const path of paths) {
    const target = canvasSelection("en", undefined, path);
    assert.ok(target, path);
    assert.equal(selectionId(target), path);
    assert.ok(moduleElements("en", target.module).some((item) => selectionId(item) === path), path);
  }
  assert.equal(canvasSelection("es", undefined, "footer.unknown"), undefined);
  assert.equal(canvasSelection("es", "unknown", "unknown.value"), undefined);
});
