import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyTextOverrides,
  designCSS,
  effective,
  emptyDoc,
  isSafeImageUrl,
  parseDoc,
} from "../src/modules/site-design/design";
import { elementByKey, siteElements } from "../src/modules/site-design/schema";

const doc = (patch: object) => ({ ...emptyDoc(), ...patch });

test("accepts a valid document and drops empty values", () => {
  const parsed = parseDoc(
    doc({
      layout: { "hero.brand": { desktop: { fontSize: 90, x: -20, color: "#C5A37D" }, mobile: {} } },
      text: { es: { "hero.tagline": "Hola", "hero.subtitle": "  " } },
      images: { "about.image": "https://example.com/a.jpg", "hero.image": "" },
    }),
  );
  assert.ok(parsed);
  assert.deepEqual(parsed.layout["hero.brand"], { desktop: { fontSize: 90, x: -20, color: "#C5A37D" } });
  assert.deepEqual(parsed.text, { es: { "hero.tagline": "Hola" } });
  assert.deepEqual(parsed.images, { "about.image": "https://example.com/a.jpg" });
});

test("rejects unknown elements, properties, ranges and free-form values", () => {
  const bad: object[] = [
    { layout: { "nope.key": { desktop: { x: 1 } } } },
    { layout: { "hero.brand": { desktop: { height: 100 } } } }, // texto sin alto
    { layout: { "hero.image": { desktop: { x: 5 } } } }, // fondo sin posición
    { layout: { "hero.brand": { desktop: { fontSize: 9 } } } },
    { layout: { "hero.brand": { desktop: { fontSize: 20.5 } } } },
    { layout: { "hero.brand": { desktop: { x: 1601 } } } },
    { layout: { "hero.brand": { desktop: { color: "red;}body{display:none" } } } },
    { layout: { "hero.brand": { desktop: { font: "Comic Sans" } } } },
    { layout: { "hero.brand": { watch: { x: 1 } } } },
    { text: { de: { "hero.brand": "x" } } },
    { text: { es: { "hero.image": "x" } } },
    { text: { es: { "hero.brand": "x".repeat(1201) } } },
    { images: { "hero.brand": "https://example.com/a.jpg" } },
    { images: { "about.image": "javascript:alert(1)" } },
    { images: { "about.image": "http://example.com/a.jpg" } },
    { images: { "about.image": "https://user:pw@example.com/a.jpg" } },
  ];
  for (const patch of bad) assert.equal(parseDoc(doc(patch)), null, JSON.stringify(patch));
  assert.equal(parseDoc(null), null);
  assert.equal(parseDoc({ ...emptyDoc(), v: 2 }), null);
  assert.equal(isSafeImageUrl("https://images.unsplash.com/x"), true);
});

test("tablet inherits desktop and mobile inherits tablet", () => {
  const layout = {
    "hero.brand": { desktop: { fontSize: 80, x: 10 }, tablet: { fontSize: 60 }, mobile: { x: 0 } },
  };
  assert.deepEqual(effective(layout, "hero.brand", "mobile"), { fontSize: 60, x: 0 });
  assert.deepEqual(effective(layout, "hero.brand", "tablet"), { fontSize: 60, x: 10 });
});

test("generates CSS only for declared keys, with device breakpoints", () => {
  const css = designCSS({
    "hero.brand": { desktop: { fontSize: 80, x: 4, y: -2 }, mobile: { fontSize: 40 } },
    "about.image": { desktop: { width: 500, height: 300, fit: "contain", focalX: 20 } },
    "hero.image": { desktop: { fit: "cover", focalY: 30 } },
    "evil\"]{}": { desktop: { x: 1 } },
  });
  assert.match(css, /\[data-design-key="hero\.brand"\]\{translate:4px -2px!important;font-size:80px!important\}/);
  assert.match(css, /@media\(max-width:700px\)\{[^}]*font-size:40px!important/);
  assert.match(css, /width:500px!important;max-width:100%!important;height:300px!important/);
  assert.match(css, /img\{object-fit:contain!important;object-position:20% 50%!important;\}/);
  assert.match(css, /background-size:cover!important;background-repeat:no-repeat!important;background-position:50% 30%/);
  assert.equal(css.includes("evil"), false);
});

test("applies text overrides without mutating the original messages", () => {
  const messages = { hero: { brand: "Vera", tagline: "A" }, services: { items: { book: { title: "Book" } } } };
  const next = applyTextOverrides(messages, { "hero.brand": "Nueva", "services.items.book.title": "Mi book", "no.path": "x" });
  assert.equal((next.hero as Record<string, string>).brand, "Nueva");
  assert.equal((next.hero as Record<string, string>).tagline, "A");
  const services = next.services as { items: { book: Record<string, string> } };
  assert.equal(services.items.book.title, "Mi book");
  assert.equal(messages.hero.brand, "Vera");
  assert.equal(applyTextOverrides(messages, undefined), messages);
});

test("every text element exists in all message catalogs", async () => {
  for (const locale of ["es", "en", "fr"]) {
    const messages = (await import(`../messages/${locale}.json`)).default;
    for (const element of siteElements.filter((e) => e.kind === "text")) {
      let cursor = messages;
      for (const part of element.key.split(".")) cursor = cursor?.[part];
      assert.equal(typeof cursor, "string", `${locale}:${element.key}`);
    }
    const t = messages.admin.site;
    for (const key of ["hero.image", "about.image"]) {
      assert.ok(elementByKey.has(key));
      assert.equal(typeof t.images[key.split(".")[0]].image, "string");
    }
  }
});
