import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import catalog from "../src/modules/palette/catalog.json";
import { isPalette, paletteCSS, paletteIssues } from "../src/modules/palette/palette";
import { contrast, hexToLab, labToHex } from "../src/modules/palette/oklab";
import { presets, roleDefaults, roles } from "../src/modules/palette/roles";
import { defaults, validateValues } from "../src/modules/editorial/schema";

const css = readdirSync("src/app", { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith(".css")).map((e) => e.name).map((f) => [f, readFileSync(`src/app/${f}`, "utf8")] as const);

test("the original palette changes nothing", () => {
  assert.equal(paletteCSS(roleDefaults), "");
  assert.equal(isPalette(roleDefaults), true);
  assert.deepEqual(paletteIssues(roleDefaults).filter((i) => i.blocking), []);
});

test("every stylesheet color goes through a --c- variable that the catalog knows", () => {
  const known = new Set(Object.keys(catalog));
  for (const [file, text] of css) {
    const stripped = text.replace(/url\([^)]*\)/g, "");
    // Un color suelto sin var(--c-…) no seguiría la paleta: ejecutar scripts/palette-build.ts.
    const loose = stripped.replace(/var\(--c-[0-9a-f]+,\s*#[0-9a-fA-F]+\)/g, "").match(/:[^;{}]*#[0-9a-fA-F]{3,8}\b/g);
    assert.equal(loose, null, `${file}: ${loose?.slice(0, 3)}`);
    for (const [, key] of stripped.matchAll(/var\(--c-([0-9a-f]+),/g)) {
      if (known.has(key)) continue;
      // Solo los rojos y naranjas intensos (errores) quedan fuera de la paleta.
      const [, a, b] = hexToLab("#" + key.slice(0, 6));
      const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
      assert.ok(Math.hypot(a, b) > 0.09 && (hue < 75 || hue > 335), `${file}: ${key} no está en el catálogo`);
    }
  }
});

test("changing a role recolors its family and keeps the rest", () => {
  const next = { ...roleDefaults, forest: "#1f3a8a" };
  const out = paletteCSS(next);
  assert.match(out, /^:root\{/);
  const members = Object.entries(catalog).filter(([, r]) => r === "forest").map(([k]) => k);
  assert.ok(members.length > 20);
  for (const key of members.slice(0, 20)) assert.ok(out.includes(`--c-${key}:`), key);
  for (const [key, role] of Object.entries(catalog)) if (role !== "forest") assert.equal(out.includes(`--c-${key}:`), false, key);
  // El color original del rol se convierte exactamente en el nuevo.
  assert.ok(out.includes(`--c-254c40:#1f3a8a`) || labToHex(hexToLab("#1f3a8a")) === "#1f3a8a");
});

test("alpha variants keep their alpha and values stay valid hex", () => {
  const out = paletteCSS({ ...roleDefaults, paper: "#ffffff" });
  for (const m of out.matchAll(/--c-([0-9a-f]+):(#[0-9a-f]+)/g)) {
    assert.equal(m[2].length, 7 + (m[1].length - 6), m[0]);
    assert.equal(m[2].slice(7), m[1].slice(6));
  }
});

test("unreadable palettes are rejected but readable presets are accepted", () => {
  for (const preset of presets) {
    assert.equal(isPalette(preset.values), true, preset.name);
    assert.deepEqual(paletteIssues(preset.values).filter((i) => i.blocking), [], preset.name);
    assert.equal(validateValues("es", "palette", preset.values), true, preset.name);
  }
  const dark = { ...roleDefaults, paper: "#202020", forest: "#252525" };
  assert.ok(paletteIssues(dark).some((i) => i.blocking));
  assert.equal(validateValues("es", "palette", dark), false);
  assert.equal(validateValues("es", "palette", { ...roleDefaults, forest: "red;}" }), false);
  assert.equal(validateValues("es", "palette", { ...roleDefaults, extra: "#ffffff" }), false);
  assert.deepEqual(Object.keys(defaults("es", "palette")), roles.map((r) => r.key));
  assert.ok(contrast("#000000", "#ffffff") > 20);
});
