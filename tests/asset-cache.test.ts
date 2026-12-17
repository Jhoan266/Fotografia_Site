import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import nextConfig from "../next.config";

const require = createRequire(import.meta.url);
const { pathToRegexp } = require("next/dist/compiled/path-to-regexp") as { pathToRegexp: (source: string) => RegExp | { regexp: RegExp } };
const matches = (source: string, path: string) => {
  const compiled = pathToRegexp(source);
  return (compiled instanceof RegExp ? compiled : compiled.regexp).test(path);
};

test("las imágenes publicadas del estudio pueden cachearse y el resto de /api sigue sin caché", async () => {
  const rules = await nextConfig.headers!();
  const noStore = rules.filter(({ headers }) => headers.some(({ key, value }) => key === "Cache-Control" && value.includes("no-store")));
  const isNoStore = (path: string) => noStore.some(({ source }) => matches(source, path));
  assert.equal(isNoStore("/api/editorial/assets/abc-123"), false);
  for (const path of ["/api/editorial/assets", "/api/editorial/es/hero", "/api/media/proyecto/foto.jpg", "/api/photos/1/download", "/api/photos/upload"]) {
    assert.equal(isNoStore(path), true, path);
  }
  const route = readFileSync(new URL("../src/app/api/editorial/assets/[id]/route.ts", import.meta.url), "utf8");
  assert.match(route, /visible \? "public, max-age=86400" : "private, no-store"/);
});
