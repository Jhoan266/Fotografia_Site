"use client";
import { useEffect, useRef } from "react";
import { designByKey, designCSS, effective, parseLayout, type Device, type Layout } from "@/modules/editorial/design";

const EDITOR_CSS = `
html[data-st-mode] #editorial-page *{animation:none!important}
html[data-st-mode=appearance] #editorial-page [data-design-key]{cursor:move;-webkit-user-select:none;user-select:none}
html[data-st-mode=appearance] #editorial-page [data-design-key]:hover{outline:1px dashed rgba(75,113,71,.95);outline-offset:3px}
html[data-st-pan] #editorial-page [data-design-key] img,html[data-st-pan] #editorial-page img[data-design-key]{cursor:grab;touch-action:none}
html[data-st-mode=text] #editorial-page :is(h1,h2,h3,h4,p,li,figcaption,small,button,a,span,img,strong):hover{outline:1px dashed rgba(75,113,71,.95);outline-offset:2px;cursor:pointer}
`;
const sectionAnchors: Record<string, string> = {
  hero: "public-hero-title",
  services: "servicios",
  portfolio: "portafolio",
  experience: "galeria-privada",
  about: "sobre-mi",
  process: "proceso",
  contact: "contacto",
  footer: "pie-de-pagina",
};
const esc = (value: string) => CSS.escape(value);

/**
 * Puente entre la vista previa y el estudio. Solo acepta mensajes de la ventana que
 * contiene el iframe y de nuestro propio origen. Nunca guarda ni publica nada.
 */
export function DesignBridge({ layout, onContent }: { layout: Layout; onContent: (module: string, values: Record<string, string>) => void }) {
  const current = useRef<Layout>(layout);
  const selected = useRef<string | null>(null);
  const device = useRef<Device>("desktop");
  const mode = useRef<"text" | "appearance">("text");
  const pan = useRef(false);

  useEffect(() => {
    const live = document.getElementById("site-design-live");
    const chrome = document.createElement("style");
    const mark = document.createElement("style");
    chrome.textContent = EDITOR_CSS;
    document.head.append(chrome, mark);
    document.documentElement.dataset.stMode = mode.current;

    const paint = () => {
      mark.textContent =
        selected.current && mode.current === "appearance"
          ? `#editorial-page [data-design-key="${esc(selected.current)}"]{outline:2px solid #4b7147!important;outline-offset:3px}`
          : "";
    };
    const send = (message: Record<string, unknown>) =>
      window.parent.postMessage({ source: "site-design", ...message }, window.location.origin);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { source?: string; type?: string; layout?: unknown; key?: unknown; device?: unknown; mode?: unknown; section?: unknown; module?: unknown; values?: unknown; css?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "mode" && (data.mode === "text" || data.mode === "appearance")) {
        mode.current = data.mode;
        document.documentElement.dataset.stMode = data.mode;
        paint();
      }
      if (data.type === "panmode") {
        pan.current = (data as { on?: unknown }).on === true;
        if (pan.current) document.documentElement.dataset.stPan = "1";
        else delete document.documentElement.dataset.stPan;
      }
      if (data.type === "layout" && data.layout && typeof data.layout === "object") {
        if (data.device === "desktop" || data.device === "tablet" || data.device === "mobile") device.current = data.device;
        const next = parseLayout(data.layout);
        if (!next) return;
        current.current = next;
        if (live) live.textContent = designCSS(current.current);
      }
      if (data.type === "palette" && typeof data.css === "string" && data.css.length < 200000 && /^[\w\s:;#.,()-]*$/.test(data.css.replace(/[{}]/g, ""))) {
        const el = document.getElementById("palette-draft");
        if (el) el.textContent = data.css;
      }
      if (data.type === "content" && typeof data.module === "string" && data.values && typeof data.values === "object" && !Array.isArray(data.values)) {
        const entries = Object.entries(data.values);
        if (entries.length <= 100 && entries.every(([, value]) => typeof value === "string" && value.length <= 4000)) {
          onContent(data.module, data.values as Record<string, string>);
        }
      }
      if (data.type === "section" && typeof data.section === "string" && Object.hasOwn(sectionAnchors, data.section)) {
        document.getElementById(sectionAnchors[data.section])?.closest("section,footer")?.scrollIntoView();
      }
      if (data.type === "select") {
        selected.current = typeof data.key === "string" && designByKey.has(data.key) ? data.key : null;
        paint();
        if (selected.current)
          document.querySelector(`#editorial-page [data-design-key="${esc(selected.current)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };

    let drag: { key: string; sx: number; sy: number; bx: number; by: number; moved: boolean; img?: HTMLImageElement; kx?: number; ky?: number } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (!target.closest("#editorial-page") || target.closest(".public-portfolio-filters")) return;
      const el = target.closest<HTMLElement>("#editorial-page [data-design-key]");
      const id = el?.dataset.designKey;
      if (mode.current === "text") {
        event.preventDefault();
        const img = target.closest("img");
        const text = img ? "" : (target.closest<HTMLElement>("h1,h2,h3,h4,p,li,figcaption,small,button,a,span,strong")?.textContent ?? "").trim();
        const region = target.closest("nav, header") ? "nav" : target.closest("footer") ? "footer" : "";
        send({ type: "pick", key: id, text: text.slice(0, 400), src: img?.getAttribute("src") ?? "", region });
        return;
      }
      if (!el || !id || !designByKey.has(id)) return;
      event.preventDefault();
      selected.current = id;
      paint();
      send({ type: "select", key: id });
      const rule = effective(current.current, id, device.current);
      const picture = el.matches("img") ? (el as HTMLImageElement) : el.querySelector("img");
      if (pan.current && designByKey.get(id)?.kind === "image" && picture?.naturalWidth) {
        // Mover la foto dentro del marco: cambia el punto de enfoque, no el marco.
        const box = picture.getBoundingClientRect();
        const fit = getComputedStyle(picture).objectFit;
        const scale = fit === "contain" ? Math.min(box.width / picture.naturalWidth, box.height / picture.naturalHeight) : Math.max(box.width / picture.naturalWidth, box.height / picture.naturalHeight);
        // Píxeles de recorrido de la foto por cada 100 % de enfoque (con signo).
        const rx = box.width - picture.naturalWidth * scale;
        const ry = box.height - picture.naturalHeight * scale;
        drag = {
          key: id, sx: event.clientX, sy: event.clientY, bx: rule.focalX ?? 50, by: rule.focalY ?? 50, moved: false, img: picture,
          kx: Math.abs(rx) > 1 ? 100 / rx : 0, ky: Math.abs(ry) > 1 ? 100 / ry : 0,
        };
        return;
      }
      drag = { key: id, sx: event.clientX, sy: event.clientY, bx: rule.x ?? 0, by: rule.y ?? 0, moved: false };
    };
    const report = (event: PointerEvent, final: boolean) => {
      if (!drag) return;
      const dx = event.clientX - drag.sx;
      const dy = event.clientY - drag.sy;
      if (!drag.moved && !final && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved && final) return;
      drag.moved = true;
      if (drag.img) {
        send({ type: "focal", key: drag.key, x: drag.bx + dx * (drag.kx ?? 0), y: drag.by + dy * (drag.ky ?? 0), final });
        return;
      }
      send({ type: "move", key: drag.key, x: drag.bx + Math.round(dx), y: drag.by + Math.round(dy), final });
    };
    const onMove = (event: PointerEvent) => report(event, false);
    const onUp = (event: PointerEvent) => {
      report(event, true);
      drag = null;
    };
    const block = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest("#editorial-page") || target.closest(".public-portfolio-filters")) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.detail === 0) {
        const key = target.closest<HTMLElement>("[data-design-key]")?.dataset.designKey;
        if (key) send({ type: "select", key });
      }
    };
    const cancelDrag = () => {
      if (drag?.moved) send({ type: drag.img ? "focal" : "move", key: drag.key, x: drag.bx, y: drag.by, final: true });
      drag = null;
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", cancelDrag);
    document.addEventListener("click", block, true);
    send({ type: "ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", cancelDrag);
      document.removeEventListener("click", block, true);
      delete document.documentElement.dataset.stMode;
      delete document.documentElement.dataset.stPan;
      chrome.remove();
      mark.remove();
    };
  }, [onContent]);
  return null;
}
