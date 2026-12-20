import assert from "node:assert/strict";
import { test } from "node:test";
import { defaults } from "../src/modules/editorial/schema";
import { translateTexts, translationJobs } from "../src/modules/editorial/translate";

test("solo se traducen los textos que cambiaron en español; los símbolos se copian", () => {
  const before = defaults("es", "hero");
  const after = { ...before, tagline: "Imágenes con alma.", brand: "Otra Marca", ctaWhatsappIcon: "→", leftNumber: "01" };
  const { text, copy } = translationJobs("hero", before, after);
  assert.deepEqual(text, { tagline: "Imágenes con alma." });
  assert.deepEqual(copy, { ctaWhatsappIcon: "→" });
  assert.deepEqual(translationJobs("media", before, after), { text: {}, copy: {} });
});

test("sin clave no hay llamadas; con clave usa DeepL desde español con contexto y devuelve el mismo orden", async () => {
  delete process.env.DEEPL_API_KEY;
  assert.equal(await translateTexts(["Hola"], "en", (() => { throw new Error("no debe llamar"); }) as never), null);

  process.env.DEEPL_API_KEY = "abc:fx";
  const calls: { url: string; body: Record<string, unknown>; auth: string }[] = [];
  const fake = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, body, auth: (init.headers as Record<string, string>).Authorization });
    return new Response(JSON.stringify({ translations: body.text.map((t: string) => ({ text: "T:" + t })) }), { status: 200 });
  }) as unknown as typeof fetch;
  assert.deepEqual(await translateTexts(["Hola", "Adiós"], "fr", fake), ["T:Hola", "T:Adiós"]);
  assert.equal(calls[0].url, "https://api-free.deepl.com/v2/translate");
  assert.equal(calls[0].body.source_lang, "ES");
  assert.equal(calls[0].body.target_lang, "FR");
  assert.equal(calls[0].body.formality, "prefer_less");
  assert.equal(calls[0].auth, "DeepL-Auth-Key abc:fx");
  await translateTexts(["Hola"], "en", fake);
  assert.equal(calls[1].body.target_lang, "EN-GB");

  const failing = (async () => new Response("no", { status: 456 })) as unknown as typeof fetch;
  assert.equal(await translateTexts(["Hola"], "en", failing), null);
  const wrongCount = (async () => new Response(JSON.stringify({ translations: [] }), { status: 200 })) as unknown as typeof fetch;
  assert.equal(await translateTexts(["Hola"], "en", wrongCount), null);
  delete process.env.DEEPL_API_KEY;
});
