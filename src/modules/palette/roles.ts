/** Roles editables de la paleta y su color original. Con los valores originales no cambia nada. */
export const roles = [
  { key: "paper", label: "Fondo claro", help: "Fondos de la web, tarjetas y fondo del estudio.", value: "#f6f5ef" },
  { key: "forest", label: "Color principal", help: "Botones, barra lateral del estudio, títulos y textos oscuros.", value: "#254c40" },
  { key: "secondary", label: "Color secundario", help: "Enlaces, estados activos y detalles verdes.", value: "#4e725d" },
  { key: "accent", label: "Acento", help: "Detalles dorados o claros sobre fondos oscuros.", value: "#c5a37d" },
  { key: "muted", label: "Texto secundario y líneas", help: "Textos de apoyo, bordes y gris verdoso.", value: "#6d7968" },
  { key: "night", label: "Fondo oscuro de paneles", help: "Panel de administración, galerías y zonas oscuras.", value: "#162329" },
] as const;
export type RoleKey = (typeof roles)[number]["key"];
export const roleDefaults = Object.fromEntries(roles.map((r) => [r.key, r.value])) as Record<RoleKey, string>;
/** Colores de Tailwind (tailwind.config.ts) que también siguen la paleta. */
export const tailwindColors = ["c5a37d", "d8c3a5", "9a7b55", "0c0c0c", "161616", "2a2a2a", "a8a29a", "f4f0ea"];
export const presets: { name: string; values: Record<RoleKey, string> }[] = [
  { name: "Original", values: roleDefaults },
  { name: "Azul pizarra", values: { paper: "#f1f4f8", forest: "#1f3a5f", secondary: "#3d6a99", accent: "#c9a66b", muted: "#66758a", night: "#121c2b" } },
  { name: "Vino y crema", values: { paper: "#f8f3ee", forest: "#5b2333", secondary: "#8a4a5b", accent: "#d1a36a", muted: "#7a6a6a", night: "#24141a" } },
  { name: "Grafito", values: { paper: "#f3f3f1", forest: "#2b2f33", secondary: "#55606a", accent: "#c8b27a", muted: "#6c7075", night: "#15181b" } },
];
