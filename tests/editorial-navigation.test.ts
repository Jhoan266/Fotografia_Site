import assert from "node:assert/strict";
import { test } from "node:test";
import { defaults, type Values } from "../src/modules/editorial/schema";
import { findTextTarget, moduleOfElement, textFieldOf, textModules, type Lookup } from "../src/modules/editorial/navigation";
import { designElements } from "../src/modules/editorial/design";
import { studioEntries } from "../src/modules/editorial/pages";

const lookup: Lookup = Object.fromEntries(textModules.map((module) => [module, defaults("es", module) as Values]));

test("cada elemento de diseño pertenece a una página del estudio", () => {
  for (const { key } of designElements) assert.ok(moduleOfElement(key), key);
  assert.equal(moduleOfElement("header.logo"), "hero");
  assert.equal(moduleOfElement("footer.rights"), "footer");
  assert.equal(moduleOfElement("experience.title"), "experience");
  assert.equal(moduleOfElement("contact.cta"), "contact");
  assert.equal(moduleOfElement("nada.inexistente"), undefined);
  assert.ok(studioEntries.every((entry) => !entry.appearance || entry.appearance.length > 0));
});

test("los textos de la portada llevan a su campo real, incluso en otra página", () => {
  assert.deepEqual(findTextTarget(lookup, "Servicios", "hero", "nav"), { module: "nav", field: "services" });
  // «Contacto» existe en el menú y en la página de contacto: manda la zona pulsada.
  assert.deepEqual(findTextTarget(lookup, "Contacto", "contact", "nav"), { module: "nav", field: "contact" });
  assert.deepEqual(findTextTarget(lookup, "Contacto", "contact"), { module: "contact", field: "label" });
  assert.deepEqual(findTextTarget(lookup, "Área de clientes ↗", "hero", "nav"), { module: "nav", field: "clientArea" });
  assert.deepEqual(findTextTarget(lookup, "© 2026 Vera Solís. Todos los derechos reservados.", "hero", "footer"), { module: "footer", field: "rights" });
  assert.deepEqual(findTextTarget(lookup, "Reserva tu sesión", "hero"), { module: "contact", field: "title" });
  assert.equal(findTextTarget(lookup, "texto que no existe en ningún sitio", "hero"), undefined);
  assert.equal(findTextTarget(lookup, "   ", "hero"), undefined);
});

test("los elementos con diseño resuelven su campo con los valores de su módulo", () => {
  assert.equal(textFieldOf("hero.title", lookup.hero), "tagline");
  assert.equal(textFieldOf("services.item2", lookup.services), "items.sessions.title");
  assert.equal(textFieldOf("experience.body", lookup.experience), "privateBody");
  assert.equal(textFieldOf("footer.rights", lookup.footer), "rights");
  assert.equal(textFieldOf("footer.note", lookup.footer), "placeholder");
  assert.equal(textFieldOf("hero.title", lookup.footer), undefined);
});

test("el editor abre solo la página del elemento pulsado, guarda antes el borrador y ya no pide cambiar de módulo", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  const editor = read("../src/components/editorial/PageEditor.tsx");
  assert.match(editor, /goToRef\.current\(/);
  assert.match(editor, /const saved = await save\(\);/);
  assert.doesNotMatch(editor, /se edita en otra página/);
  assert.doesNotMatch(editor, /se ajusta desde otra página/);
  assert.match(read("../src/components/editorial/DesignBridge.tsx"), /type: "pick", key: id, text: text\.slice\(0, 400\), src: [^;]*region/);
  assert.match(read("../src/app/[locale]/studio/(shell)/page.tsx"), /initialField/);
});
