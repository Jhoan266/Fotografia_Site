import catalog from "./catalog.json";
import { contrast, hexToLab, labToHex, type Lab } from "./oklab";
import { roleDefaults, roles, tailwindColors, type RoleKey } from "./roles";

export type PaletteValues = Record<RoleKey, string>;
const hex = /^#[0-9a-f]{6}$/i;

export function isPalette(input: unknown): input is PaletteValues {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const values = input as Record<string, unknown>;
  return roles.every((r) => typeof values[r.key] === "string" && hex.test(values[r.key] as string));
}

/** Avisos de legibilidad. Los que están en `blocking` impiden guardar la paleta. */
export function paletteIssues(v: PaletteValues): { text: string; blocking: boolean }[] {
  const checks: [string, string, number, string, boolean][] = [
    [v.paper, v.forest, 4.5, "El color principal y el fondo claro necesitan más contraste para que los textos se lean.", true],
    [v.paper, v.night, 4.5, "El fondo oscuro de paneles y el fondo claro necesitan más contraste: los textos de los paneles usan el fondo claro.", true],
    [v.accent, v.night, 3, "El acento se ve poco sobre el fondo oscuro de paneles.", true],
    [v.paper, v.muted, 3, "El texto secundario se lee con dificultad sobre el fondo claro.", false],
    [v.forest, v.secondary, 1.3, "El color principal y el secundario son casi iguales.", false],
  ];
  return checks
    .filter(([a, b, min]) => contrast(a, b) < min)
    .map(([, , , text, blocking]) => ({ text, blocking }));
}

/** CSS con las variables de color que cambian respecto a la paleta original. Vacío si no hay cambios. */
export function paletteCSS(values: PaletteValues): string {
  const delta = {} as Record<RoleKey, Lab | null>;
  for (const r of roles) {
    const from = hexToLab(roleDefaults[r.key]);
    const to = hexToLab(values[r.key] ?? roleDefaults[r.key]);
    delta[r.key] = values[r.key]?.toLowerCase() === roleDefaults[r.key] ? null : [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  }
  const shift = (base: string, d: Lab) => {
    const [L, a, b] = hexToLab("#" + base);
    return labToHex([Math.max(0, Math.min(1, L + d[0])), a + d[1], b + d[2]]);
  };
  const out: string[] = [];
  const map = catalog as Record<string, RoleKey>;
  for (const [key, role] of Object.entries(map)) {
    const d = delta[role];
    if (!d) continue;
    out.push(`--c-${key}:${shift(key.slice(0, 6), d)}${key.slice(6)}`);
  }
  for (const key of tailwindColors) {
    const d = delta[map[key]];
    if (!d) continue;
    const h = shift(key, d);
    out.push(`--rgb-${key}:${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ")}`);
  }
  return out.length ? `:root{${out.join(";")}}` : "";
}
