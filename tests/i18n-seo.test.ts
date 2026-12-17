import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
type Tree = { [key: string]: string | Tree };
const messages = (locale: string) => JSON.parse(read(`../messages/${locale}.json`)) as Record<string, Record<string, Record<string, Record<string, Record<string, string>>>>> & Tree;

test("las tres versiones tienen las mismas claves de texto", () => {
  const keys = (value: unknown, prefix = ""): string[] =>
    value && typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => keys(v, prefix + k + ".")) : [prefix];
  const es = keys(messages("es")).sort();
  assert.deepEqual(keys(messages("en")).sort(), es);
  assert.deepEqual(keys(messages("fr")).sort(), es);
});

test("el texto revisado habla de tú, usa «Bodas» y no deja notas provisionales", () => {
  const es = messages("es");
  assert.equal(es.contact.title, "Reserva tu sesión");
  assert.equal(es.services.items.weddings.title, "Bodas");
  assert.equal(es.nav.clientArea, "Área de clientes");
  assert.equal(messages("en").about.label, "About me");
  for (const locale of ["es", "en", "fr"]) assert.equal(messages(locale).footer.placeholder, "");
});

test("cada idioma declara su <html lang>, su canónico y sus versiones alternativas", () => {
  const layout = read("../src/app/layout.tsx");
  assert.match(layout, /x-next-intl-locale/);
  assert.match(layout, /<html lang=\{lang\}/);
  const page = read("../src/app/[locale]/page.tsx");
  assert.match(page, /canonical: `\/\$\{locale\}`/);
  assert.match(page, /"x-default": "\/es"/);
});
