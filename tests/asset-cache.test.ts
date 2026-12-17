import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { pathToRegexp } = require("next/dist/compiled/path-to-regexp") as { pathToRegexp: (source: string) => RegExp | { regexp: RegExp } };
const matches = (source: string, path: string) => {
  const compiled = pathToRegexp(source);
  return (compiled instanceof RegExp ? compiled : compiled.regexp).test(path);
};
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// Se lee el texto de next.config.ts (en lugar de importarlo) para que el test no dependa de cómo cada entorno resuelva esa configuración.
test("las imágenes publicadas del estudio pueden cachearse y el resto de /api sigue sin caché", () => {
  const config = read("../next.config.ts");
  const rule = config.match(/source:\s*"(\/api\/:path[^"]+)",\s*headers:\s*\[\{\s*key:\s*"Cache-Control",\s*value:\s*"private, no-store/);
  assert.ok(rule, "la regla de /api sin caché debe existir");
  const source = rule[1];
  assert.equal(matches(source, "/api/editorial/assets/abc-123"), false);
  for (const path of ["/api/editorial/assets", "/api/editorial/es/hero", "/api/media/proyecto/foto.jpg", "/api/photos/1/download", "/api/photos/upload"]) {
    assert.equal(matches(source, path), true, path);
  }
  assert.match(read("../src/app/api/editorial/assets/[id]/route.ts"), /visible \? "public, max-age=86400" : "private, no-store"/);
});
