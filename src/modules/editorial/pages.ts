import type { ModuleKey } from "./schema";
import type { Section } from "./design";

export type StudioEntry = {
  key: ModuleKey;
  label: string;
  description: string;
  group: "pages" | "settings";
  /** Secciones de la portada que se pueden ajustar visualmente desde esta página. */
  appearance?: Section[];
  /** Ajuste global: se guarda una sola vez (idioma "es") y vale para todos los idiomas. */
  global?: boolean;
};

export const studioEntries: StudioEntry[] = [
  { key: "hero", label: "Inicio", group: "pages", description: "Portada, presentación y fotografías principales.", appearance: ["hero"] },
  { key: "experience", label: "Galería privada", group: "pages", description: "Sección de la galería privada de clientes.", appearance: ["experience"] },
  { key: "services", label: "Servicios", group: "pages", description: "Las formas de trabajar juntas.", appearance: ["services"] },
  { key: "portfolio", label: "Portafolio", group: "pages", description: "Título y filtros del portafolio.", appearance: ["portfolio"] },
  { key: "about", label: "Sobre mí", group: "pages", description: "Tu historia y tu fotografía.", appearance: ["about"] },
  { key: "process", label: "Proceso", group: "pages", description: "De la reserva a la entrega.", appearance: ["process"] },
  { key: "contact", label: "Contacto", group: "pages", description: "Cómo reservar una sesión.", appearance: ["contact"] },
  { key: "palette", label: "Paleta de colores", group: "settings", global: true, description: "Colores de toda la web y de los paneles." },
  { key: "media", label: "Imágenes", group: "settings", description: "Fotografías de la web y biblioteca de cargas." },
  { key: "nav", label: "Menú", group: "settings", description: "Nombres de los enlaces del menú." },
  { key: "footer", label: "Pie de página", group: "settings", description: "Derechos, nota y logo del cierre de la web.", appearance: ["footer"] },
  { key: "channels", label: "Canales de contacto", group: "settings", description: "Correo y WhatsApp." },
  { key: "meta", label: "Buscadores", group: "settings", description: "Título y descripción para Google." },
  { key: "design", label: "Tipografía", group: "settings", description: "Fuentes generales de la web." },
  { key: "launch", label: "Publicación del sitio", group: "settings", description: "Web completa o Próximamente, y contacto." },
];
export const entryByKey: ReadonlyMap<string, StudioEntry> = new Map(studioEntries.map((e) => [e.key, e]));
