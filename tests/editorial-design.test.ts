import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { test } from "node:test";
import {
  designCSS,
  designElements,
  effective,
  layoutFromValue,
  localizeMedia,
  parseLayout,
} from "../src/modules/editorial/design";
import { normalizeEditorialImage } from "../src/modules/editorial/image";
import { entryByKey } from "../src/modules/editorial/pages";
import { dataLocale, defaults, globalModules, isModule, normalizeValues, portfolioTemplates, validateValues } from "../src/modules/editorial/schema";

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
  const source = ["SiteHeader", "Hero", "MarketingSections", "PortfolioMosaic"]
    .map((file) => readFileSync(`src/components/marketing/${file}.tsx`, "utf8"))
    .join("\n");
  for (const { key } of designElements) {
    const indexed = key.match(/^((?:services\.(?:image|item|body|number))|(?:experience\.(?:bullet|photo|number|heart)))\d$/);
    const step = key.match(/^process\.steps\.\d\.(title|body|number)$/);
    const expected = indexed ? `data-design-key={\`${indexed[1]}\${i+1}\`}`
      : step ? `data-design-key={\`process.steps.\${step}.${step[1]}\`}`
      : /^portfolio\.g\d+$/.test(key) ? 'data-design-key={`portfolio.${item.id}`}'
      : `data-design-key="${key}"`;
    assert.ok(source.includes(expected), key);
  }
});

test("old media and portfolio documents retain saved values and inherit only newly introduced fields", () => {
  const oldPortfolio = defaults("fr", "portfolio");
  delete oldPortfolio.template;
  oldPortfolio.title = "Photographies du studio";
  const updated = normalizeValues("portfolio", oldPortfolio);
  assert.deepEqual(updated, { ...oldPortfolio, template: "masonry" });
  for (const [template] of portfolioTemplates) assert.equal(validateValues("fr", "portfolio", { ...oldPortfolio, template }), true);
  assert.equal(validateValues("fr", "portfolio", { ...oldPortfolio, template: "unknown" }), false);
  assert.equal(validateValues("fr", "portfolio", normalizeValues("portfolio", {})), false);

  const oldMedia = Object.fromEntries(Object.entries(defaults("es", "media")).filter(([k, value]) => value && !k.endsWith("Span")));
  oldMedia.g1Image = "/api/editorial/assets/saved-photo";
  const media = normalizeValues("media", oldMedia);
  assert.equal(validateValues("es", "media", media), true);
  assert.equal((media as Record<string, string>).g1Image, oldMedia.g1Image);
  assert.equal((media as Record<string, string>).g1Span, "wide");
});

test("portfolio photographs can be resized, and uploaded font references cannot inject CSS", () => {
  const layout = parseLayout({
    "portfolio.g1": { mobile: { width: 280, height: 190, fit: "contain" } },
    "portfolio.title": { desktop: { font: "asset-a123", weight: "bold", color: "#aabbcc" } },
  });
  assert.ok(layout);
  const css = designCSS(layout);
  assert.match(css, /@font-face\{font-family:studio-font-a123;src:url\("\/api\/editorial\/assets\/a123"\)/);
  assert.match(css, /font-weight:bold!important/);
  assert.match(css, /width:280px!important;max-width:100%!important;height:190px!important/);
  assert.equal(parseLayout({ "portfolio.title": { desktop: { font: "asset-a);color:red" } } }), null);
});

test("el botón de WhatsApp admite fondo y texto; la foto admite enfoque dentro del marco", () => {
  const layout = parseLayout({
    "hero.cta": { desktop: { background: "#112233", color: "#ffffff", fontSize: 14, x: 10, y: -4 } },
    "hero.image": { desktop: { focalX: 20, focalY: 80 } },
  });
  assert.ok(layout);
  const css = designCSS(layout);
  assert.match(css, /\[data-design-key="hero\.cta"\]\{[^}]*background-color:#112233!important/);
  assert.match(css, /object-position:20% 80%!important/);
  assert.equal(parseLayout({ "hero.cta": { desktop: { background: "red" } } }), null);
  assert.equal(parseLayout({ "hero.cta": { desktop: { focalX: 10 } } }), null);
  assert.equal(parseLayout({ "hero.text": { desktop: { background: "#112233" } } }), null);
});

test("el logo es opcional, se puede elegir en el diseño y los medios antiguos se actualizan", () => {
  const media = defaults("es", "media");
  assert.equal(media.logoImage, "");
  assert.ok(designElements.some((e) => e.key === "header.logo" && e.kind === "image"));
  const old = Object.fromEntries(Object.entries(media).filter(([k]) => !k.startsWith("logo")));
  const upgraded = normalizeValues("media", old) as Record<string, string>;
  assert.equal(upgraded.logoImage, "");
  assert.equal(validateValues("es", "media", { ...upgraded, logoImage: "/api/editorial/assets/abc-123" }), true);
  assert.equal(validateValues("es", "media", upgraded), true);
});

test("la galería privada tiene textos editables en los tres idiomas", () => {
  for (const locale of ["es", "en", "fr"]) {
    const values = defaults(locale, "experience");
    assert.equal(Object.keys(values).length, 17);
    assert.ok(Object.values(values).every((value) => typeof value === "string" && value.trim()));
    assert.equal(validateValues(locale, "experience", values), true);
  }
  assert.equal(isModule("experience"), true);
  const source = readFileSync(new URL("../src/components/marketing/MarketingSections.tsx", import.meta.url), "utf8");
  assert.match(source, /useTranslations\("experience"\)/);
});

test("fotos, logo, diseño y tipografía son comunes a los tres idiomas; los textos no", () => {
  for (const locale of ["es", "en", "fr"]) {
    for (const name of ["media", "layout", "design", "palette"] as const) assert.equal(dataLocale(locale, name), "es");
    for (const name of ["hero", "services", "nav", "footer", "experience", "channels", "launch"] as const) assert.equal(dataLocale(locale, name), locale);
  }
  assert.deepEqual([...globalModules].sort(), ["design", "layout", "media", "palette"]);
});

test("los textos alternativos se traducen por idioma sin duplicar las fotos", () => {
  const media = defaults("es", "media");
  assert.equal(media.g1AltEn, "");
  assert.equal(localizeMedia(media, "es").g1Alt, "Pareja en boda al atardecer");
  assert.equal(localizeMedia(media, "en").g1Alt, "Couple at a wedding at sunset");
  assert.equal(localizeMedia(media, "fr").heroAlt, "Photographie de couverture");
  // Una variante escrita por la dueña gana; un texto en español personalizado no se pisa con la traducción original.
  assert.equal(localizeMedia({ ...media, g1AltFr: "Couple au crépuscule" }, "fr").g1Alt, "Couple au crépuscule");
  assert.equal(localizeMedia({ ...media, g2Alt: "Mi retrato" }, "fr").g2Alt, "Mi retrato");
  // Los medios guardados antes de existir las variantes se completan y siguen siendo válidos.
  const old = Object.fromEntries(Object.entries(media).filter(([k]) => !/Alt(En|Fr)$/.test(k)));
  const upgraded = normalizeValues("media", old) as Record<string, string>;
  assert.equal(upgraded.g1AltFr, "");
  assert.equal(validateValues("es", "media", upgraded), true);
  assert.equal(validateValues("es", "media", { ...upgraded, g1AltFr: "Couple" }), true);
});

test("las imágenes se limitan a 2400 px, se guardan como WebP y conservan la transparencia", async () => {
  const big = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: "#808080" } }).jpeg().toBuffer();
  const out = await sharp(await normalizeEditorialImage(big)).metadata();
  assert.equal(out.format, "webp");
  assert.equal(out.width, 2400);
  assert.equal(out.height, 1800);
  const small = await sharp({ create: { width: 600, height: 300, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  const logo = await sharp(await normalizeEditorialImage(small)).metadata();
  assert.equal(logo.width, 600);
  assert.equal(logo.hasAlpha, true);
  await assert.rejects(() => normalizeEditorialImage(Buffer.from("no es una imagen")));
});

test("el pie puede quedar sin nota, el WhatsApp parte en el idioma de cada versión y el francés está corregido", () => {
  const footer = { ...defaults("fr", "footer") };
  assert.equal(footer.placeholder, "");
  assert.equal(validateValues("fr", "footer", footer), true);
  assert.equal(validateValues("fr", "footer", { ...footer, rights: "" }), false);
  assert.match(defaults("es", "channels").whatsappMessage, /^Hola/);
  assert.match(defaults("en", "channels").whatsappMessage, /^Hello/);
  assert.match(defaults("fr", "channels").whatsappMessage, /^Bonjour/);
  const fr = readFileSync(new URL("../messages/fr.json", import.meta.url), "utf8");
  assert.doesNotMatch(fr, /par email|vraies infos|Contenu placeholder/);
  assert.match(fr, /j’ai une approche éditoriale, proche des personnes/);
});

test("el pie de página se puede seleccionar, mover y dar estilo como el resto de secciones", () => {
  assert.deepEqual(entryByKey.get("footer")?.appearance, ["footer"]);
  for (const key of ["footer.rights", "footer.note", "footer.logo"]) assert.ok(designElements.some((e) => e.key === key), key);
  assert.ok(parseLayout({ "footer.rights": { desktop: { fontSize: 12, color: "#445566", align: "center" } }, "footer.logo": { desktop: { height: 60 } } }));
  const source = readFileSync(new URL("../src/components/marketing/MarketingSections.tsx", import.meta.url), "utf8");
  for (const key of ["footer.rights", "footer.note", "footer.logo"]) assert.ok(source.includes(`data-design-key="${key}"`), key);
});

test("los símbolos y números son texto editable, se pueden vaciar y los documentos antiguos se completan", () => {
  const old = defaults("es", "services");
  for (const key of ["icon", "number1", "number2", "number3"]) delete old[key];
  old.label = "Mi etiqueta";
  const fixed = normalizeValues("services", old) as Record<string, string>;
  assert.equal(fixed.label, "Mi etiqueta");
  assert.equal(fixed.icon, "↗");
  assert.equal(validateValues("es", "services", fixed), true);
  assert.equal(validateValues("es", "services", { ...fixed, icon: "" }), true);
  assert.equal(validateValues("es", "services", { ...fixed, label: "" }), false);
  const steps = defaults("fr", "process");
  assert.equal(steps["steps.4.number"], "04");
});
