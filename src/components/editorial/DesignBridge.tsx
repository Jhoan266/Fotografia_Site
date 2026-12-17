"use client";
import { useEffect, useRef } from "react";
import { designByKey, designCSS, effective, type Device, type Layout } from "@/modules/editorial/design";

const EDITOR_CSS = `
#editorial-page [data-design-key]{cursor:move;-webkit-user-select:none;user-select:none}
#editorial-page [data-design-key]:hover{outline:1px dashed rgba(197,163,125,.9);outline-offset:3px}
#editorial-page *{animation:none!important}
`;
const key = (value: string) => CSS.escape(value);

/**
 * Puente entre la vista previa y el diseñador. Solo acepta mensajes de la ventana
 * que contiene el iframe y de nuestro propio origen. Nunca guarda ni publica.
 */
export function DesignBridge({ layout }: { layout: Layout }) {
  const current = useRef<Layout>(layout);
  const selected = useRef<string | null>(null);
  const device = useRef<Device>("desktop");

  useEffect(() => {
    const live = document.getElementById("site-design-live");
    const chrome = document.createElement("style");
    const mark = document.createElement("style");
    chrome.textContent = EDITOR_CSS;
    document.head.append(chrome, mark);
    const paint = () => {
      mark.textContent = selected.current
        ? `#editorial-page [data-design-key="${key(selected.current)}"]{outline:2px solid #c5a37d!important;outline-offset:3px}`
        : "";
    };
    const send = (message: Record<string, unknown>) =>
      window.parent.postMessage({ source: "site-design", ...message }, window.location.origin);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { source?: string; type?: string; layout?: unknown; key?: unknown; device?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "layout" && data.layout && typeof data.layout === "object") {
        if (data.device === "desktop" || data.device === "tablet" || data.device === "mobile") device.current = data.device;
        current.current = data.layout as Layout;
        if (live) live.textContent = designCSS(current.current);
      }
      if (data.type === "select") {
        selected.current = typeof data.key === "string" && designByKey.has(data.key) ? data.key : null;
        paint();
        if (selected.current)
          document
            .querySelector(`#editorial-page [data-design-key="${key(selected.current)}"]`)
            ?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };

    let drag: { key: string; sx: number; sy: number; bx: number; by: number; moved: boolean } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const el = (event.target as HTMLElement).closest<HTMLElement>("#editorial-page [data-design-key]");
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
      chrome.remove();
      mark.remove();
    };
  }, []);
  return null;
}
