"use client";
import { useEffect, useRef } from "react";
import { designByKey, designCSS, effective, type Device, type Layout } from "@/modules/editorial/design";

const EDITOR_CSS = `
html[data-st-mode] #editorial-page *{animation:none!important}
html[data-st-mode=appearance] #editorial-page [data-design-key]{cursor:move;-webkit-user-select:none;user-select:none}
html[data-st-mode=appearance] #editorial-page [data-design-key]:hover{outline:1px dashed rgba(75,113,71,.95);outline-offset:3px}
html[data-st-mode=text] #editorial-page :is(h1,h2,h3,h4,p,li,figcaption,small,button,a,span,img,strong):hover{outline:1px dashed rgba(75,113,71,.95);outline-offset:2px;cursor:pointer}
`;
const esc = (value: string) => CSS.escape(value);

/**
 * Puente entre la vista previa y el estudio. Solo acepta mensajes de la ventana que
 * contiene el iframe y de nuestro propio origen. Nunca guarda ni publica nada.
 */
export function DesignBridge({ layout }: { layout: Layout }) {
  const current = useRef<Layout>(layout);
  const selected = useRef<string | null>(null);
  const device = useRef<Device>("desktop");
  const mode = useRef<"text" | "appearance">("text");

  useEffect(() => {
    const root = document.getElementById("editorial-page");
    const live = document.getElementById("site-design-live");
    const chrome = document.createElement("style");
    const mark = document.createElement("style");
    chrome.textContent = EDITOR_CSS;
    document.head.append(chrome, mark);
    document.documentElement.dataset.stMode = mode.current;

    // Instantánea de textos e imágenes para poder mostrar los cambios antes de guardar.
    const texts: { node: Text; original: string }[] = [];
    const images: { el: HTMLImageElement; original: string }[] = [];
    if (root) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const parent = (n as Text).parentElement;
        if (!parent || ["SCRIPT", "STYLE"].includes(parent.tagName) || !(n.nodeValue ?? "").trim()) continue;
        texts.push({ node: n as Text, original: n.nodeValue ?? "" });
      }
      root.querySelectorAll("img").forEach((el) => images.push({ el, original: el.getAttribute("src") ?? "" }));
    }

    const paint = () => {
      mark.textContent =
        selected.current && mode.current === "appearance"
          ? `#editorial-page [data-design-key="${esc(selected.current)}"]{outline:2px solid #4b7147!important;outline-offset:3px}`
          : "";
    };
    const send = (message: Record<string, unknown>) =>
      window.parent.postMessage({ source: "site-design", ...message }, window.location.origin);

    const applyText = (pairs: [string, string][]) => {
      for (const { node, original } of texts) {
        let value = original;
        // Solo el texto completo o un tramo separado por " · ": nunca fragmentos de otras frases.
        for (const [from, to] of pairs) {
          if (!from) continue;
          const exact = value.trim() === from;
          value = exact
            ? value.replace(from, () => to)
            : value.replace(new RegExp("(^|\\s·\\s)" + from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=$|\\s·\\s)"), (_m, lead: string) => lead + to);
        }
        if (node.nodeValue !== value) node.nodeValue = value;
      }
      for (const { el, original } of images) {
        const hit = pairs.find(([from]) => from && from === original);
        const next = hit ? hit[1] : original;
        if (next && el.getAttribute("src") !== next) {
          el.removeAttribute("srcset");
          el.setAttribute("src", next);
        }
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { source?: string; type?: string; layout?: unknown; key?: unknown; device?: unknown; mode?: unknown; pairs?: unknown; css?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "mode" && (data.mode === "text" || data.mode === "appearance")) {
        mode.current = data.mode;
        document.documentElement.dataset.stMode = data.mode;
        paint();
      }
      if (data.type === "layout" && data.layout && typeof data.layout === "object") {
        if (data.device === "desktop" || data.device === "tablet" || data.device === "mobile") device.current = data.device;
        current.current = data.layout as Layout;
        if (live) live.textContent = designCSS(current.current);
      }
      if (data.type === "palette" && typeof data.css === "string" && data.css.length < 200000 && /^[\w\s:;#.,()-]*$/.test(data.css.replace(/[{}]/g, ""))) {
        const el = document.getElementById("palette-draft");
        if (el) el.textContent = data.css;
      }
      if (data.type === "text" && Array.isArray(data.pairs)) {
        const pairs = (data.pairs as unknown[])
          .filter((p): p is [string, string] => Array.isArray(p) && typeof p[0] === "string" && typeof p[1] === "string")
          .slice(0, 400);
        applyText(pairs);
      }
      if (data.type === "select") {
        selected.current = typeof data.key === "string" && designByKey.has(data.key) ? data.key : null;
        paint();
        if (selected.current)
          document.querySelector(`#editorial-page [data-design-key="${esc(selected.current)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };

    let drag: { key: string; sx: number; sy: number; bx: number; by: number; moved: boolean } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (!target.closest("#editorial-page")) return;
      if (mode.current === "text") {
        event.preventDefault();
        const img = target.closest("img");
        const text = img ? "" : (target.closest<HTMLElement>("h1,h2,h3,h4,p,li,figcaption,small,button,a,span,strong")?.textContent ?? "").trim();
        send({ type: "pick", text: text.slice(0, 400), src: img?.getAttribute("src") ?? "" });
        return;
      }
      const el = target.closest<HTMLElement>("#editorial-page [data-design-key]");
      const id = el?.dataset.designKey;
      if (!el || !id || !designByKey.has(id)) return;
      event.preventDefault();
      selected.current = id;
      paint();
      send({ type: "select", key: id });
      const rule = effective(current.current, id, device.current);
      drag = { key: id, sx: event.clientX, sy: event.clientY, bx: rule.x ?? 0, by: rule.y ?? 0, moved: false };
    };
    const report = (event: PointerEvent, final: boolean) => {
      if (!drag) return;
      const dx = event.clientX - drag.sx;
      const dy = event.clientY - drag.sy;
      if (!drag.moved && !final && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved && final) return;
      drag.moved = true;
      send({ type: "move", key: drag.key, x: drag.bx + Math.round(dx), y: drag.by + Math.round(dy), final });
    };
    const onMove = (event: PointerEvent) => report(event, false);
    const onUp = (event: PointerEvent) => {
      report(event, true);
      drag = null;
    };
    const block = (event: Event) => {
      if ((event.target as HTMLElement).closest("#editorial-page")) event.preventDefault();
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("click", block, true);
    send({ type: "ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("click", block, true);
      delete document.documentElement.dataset.stMode;
      chrome.remove();
      mark.remove();
    };
  }, []);
  return null;
}
