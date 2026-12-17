export const fontCatalog = {
  sans: ["Inter", "var(--font-outfit),sans-serif"],
  serif: ["Lora", "var(--font-instrument),Georgia,serif"],
  noto: ["Noto Sans", "Noto Sans,sans-serif"],
  georgia: ["Georgia", "Georgia,serif"],
  arial: ["Arial", "Arial,sans-serif"],
  verdana: ["Verdana", "Verdana,sans-serif"],
  times: ["Times New Roman", "Times New Roman,serif"],
  mono: ["Courier New", "Courier New,monospace"],
} as const;

export type FontId = keyof typeof fontCatalog | `asset-${string}`;

export function isFont(value: unknown): value is FontId {
  return typeof value === "string" && (Object.hasOwn(fontCatalog, value) || assetFontId(value) !== null);
}

export function assetFontId(value: string) {
  return /^asset-([a-z0-9-]{1,100})$/i.exec(value)?.[1] ?? null;
}

export function isGlobalFont(value: string) {
  return value === "inherit" || ["Georgia", "Arial", "Verdana"].includes(value) || isFont(value);
}

export function fontFamily(value: string): string {
  const id = assetFontId(value);
  if (id) return `studio-font-${id},sans-serif`;
  if (Object.hasOwn(fontCatalog, value)) return fontCatalog[value as keyof typeof fontCatalog][1];
  return { Georgia: "Georgia,serif", Arial: "Arial,sans-serif", Verdana: "Verdana,sans-serif" }[value] ?? "inherit";
}

export function fontFaces(values: Iterable<string>): string {
  const ids = new Set(Array.from(values, assetFontId));
  return [...ids].filter(Boolean).map((id) =>
    `@font-face{font-family:studio-font-${id};src:url("/api/editorial/assets/${id}") format("woff2");font-display:swap}`,
  ).join("");
}

export function globalTypographyCSS(design: Record<string, string>) {
  const display = fontFamily(design.displayFont);
  return fontFaces(Object.values(design)) + (display !== "inherit" ? `#editorial-page :is(h1,h2,h3){font-family:${display}}` : "");
}
