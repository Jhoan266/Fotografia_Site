/**
 * Convierte cada color hexadecimal de las hojas de estilo en `var(--c-<hex>, <hex>)` y
 * genera el catálogo que asigna cada color a un rol de la paleta. Es idempotente.
 *   npx tsx scripts/palette-build.ts          (reescribe CSS y catálogo)
 *   npx tsx scripts/palette-build.ts --check  (falla si hay colores sin envolver)
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import postcss from "postcss";
import { distance, hexToLab } from "../src/modules/palette/oklab";
import { roles, tailwindColors } from "../src/modules/palette/roles";

const dir = "src/app";
const check = process.argv.includes("--check");
const keys = new Set<string>(tailwindColors);
let loose = 0;

const norm = (hex: string) => {
  const h = hex.slice(1).toLowerCase();
  return h.length <= 4 ? [...h].map((c) => c + c).join("") : h;
};
const protectedParts = /(url\([^)]*\)|var\(--c-[0-9a-f]+,\s*#[0-9a-fA-F]+\))/g;

function transform(value: string): string {
  return value
    .split(protectedParts)
    .map((part, i) => {
      if (i % 2 === 1) {
        const m = part.match(/var\(--c-([0-9a-f]+),/);
        if (m) keys.add(m[1]);
        return part;
      }
      return part.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) => {
        if (![4, 5, 7, 9].includes(hex.length)) return hex;
        const key = norm(hex);
        keys.add(key);
        loose += 1;
        return `var(--c-${key},${hex})`;
      });
    })
    .join("");
}

for (const file of readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isFile() && entry.name.endsWith(".css")).map((entry) => entry.name)) {
  const path = `${dir}/${file}`;
  const source = readFileSync(path, "utf8");
  const root = postcss.parse(source);
  root.walkDecls((decl) => {
    decl.value = transform(decl.value);
  });
  const out = root.toString();
  if (out !== source && !check) writeFileSync(path, out);
}

const anchors = roles.map((r) => [r.key, hexToLab(r.value)] as const);
const catalog: Record<string, string> = {};
const fixed: string[] = [];
for (const key of [...keys].sort()) {
  const lab = hexToLab("#" + key.slice(0, 6));
  const [role, d] = anchors.map(([k, l]) => [k, distance(lab, l)] as const).sort((a, b) => a[1] - b[1])[0];
  const chroma = Math.hypot(lab[1], lab[2]);
  const hue = (((Math.atan2(lab[2], lab[1]) * 180) / Math.PI) + 360) % 360;
  // Rojos y naranjas intensos (errores, avisos) no siguen la paleta.
  const warm = chroma > 0.09 && (hue < 75 || hue > 335);
  if (d > 0.06 || warm) fixed.push("#" + key);
  else catalog[key] = role;
}
if (!check) writeFileSync("src/modules/palette/catalog.json", JSON.stringify(catalog, null, 0) + "\n");
console.log(`${keys.size} colores · ${Object.keys(catalog).length} asignados · ${fixed.length} fijos (${fixed.slice(0, 12).join(" ")})`);
if (check && loose) {
  console.error(`${loose} colores sin envolver: ejecuta "npx tsx scripts/palette-build.ts".`);
  process.exit(1);
}
