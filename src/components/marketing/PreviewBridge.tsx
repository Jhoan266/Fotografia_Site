"use client";

import { useEffect, useRef } from "react";
import { designCSS, effective, imageSource, type Device, type SiteDoc } from "@/modules/site-design/design";
import { elementByKey, imageDefaults, type SiteLocale } from "@/modules/site-design/schema";

type Props = { doc: SiteDoc; locale: string; defaults: Record<string, string> };

const EDITOR_CSS = `
[data-site-design] [data-design-key]{cursor:move;-webkit-user-select:none;user-select:none}
[data-site-design] [data-design-key]:hover{outline:1px dashed rgba(197,163,125,.8);outline-offset:3px}
[data-site-design] a,[data-site-design] button{cursor:move}
[data-site-design] *{animation:none!important}
`;

function target(key: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-site-design] [data-design-key="${CSS.escape(key)}"]`);
}

/**
 * Puente entre la portada y el diseñador. Solo acepta mensajes de la ventana que contiene
 * el iframe y de nuestro propio origen; nunca guarda ni publica nada por sí mismo.
 */
export function PreviewBridge({ doc, locale, defaults }: Props) {
  const current = useRef<SiteDoc>(doc);
  const selected = useRef<string | null>(null);
  const device = useRef<Device>("desktop");

  useEffect(() => {
    const live = document.getElementById("site-design-live");
    const chrome = document.createElement("style");
    const mark = document.createElement("style");
    chrome.textContent = EDITOR_CSS;
    document.head.append(chrome, mark);

    const paintSelection = () => {
      mark.textContent = selected.current
        ? `[data-site-design] [data-design-key="${CSS.escape(selected.current)}"]{outline:2px solid #c5a37d!important;outline-offset:3px}`
        : "";
    };

    const render = (next: SiteDoc) => {
      current.current = next;
      if (live) live.textContent = designCSS(next.layout);
      const texts = next.text[locale as SiteLocale] ?? {};
      for (const [key, original] of Object.entries(defaults)) {
        const element = target(key);
        if (!element) continue;
        const holder = element.querySelector<HTMLElement>("[data-design-text]") ?? element;
        const value = texts[key] ?? original;
        if (holder.textContent !== value) holder.textContent = value;
      }
      const hero = target("hero.image");
      if (hero) hero.style.backgroundImage = `url(${imageSource(next, "hero.image", imageDefaults["hero.image"])})`;
      const about = target("about.image")?.querySelector("img");
      if (about) about.src = imageSource(next, "about.image", imageDefaults["about.image"]);
      paintSelection();
    };

    const send = (message: Record<string, unknown>) =>
      window.parent.postMessage({ source: "site-design", ...message }, window.location.origin);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data as { source?: string; type?: string; doc?: unknown; key?: unknown; device?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "doc" && data.doc && typeof data.doc === "object") {
        if (data.device === "desktop" || data.device === "tablet" || data.device === "mobile")
          device.current = data.device;
        render(data.doc as SiteDoc);
      }
      if (data.type === "select") {
        selected.current = typeof data.key === "string" && elementByKey.has(data.key) ? data.key : null;
        paintSelection();
        if (selected.current) target(selected.current)?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };

    let drag: { key: string; startX: number; startY: number; baseX: number; baseY: number; moved: boolean } | null = null;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const el = (event.target as HTMLElement).closest<HTMLElement>("[data-site-design] [data-design-key]");
      const key = el?.dataset.designKey;
      if (!el || !key || !elementByKey.has(key)) return;
      event.preventDefault();
      selected.current = key;
      paintSelection();
      send({ type: "select", key });
      const rule = effective(current.current.layout, key, device.current);
      const kind = elementByKey.get(key)?.kind;
      if (kind === "background") return;
      drag = { key, startX: event.clientX, startY: event.clientY, baseX: rule.x ?? 0, baseY: rule.y ?? 0, moved: false };
    };
    const onMove = (event: PointerEvent) => {
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      send({ type: "move", key: drag.key, x: drag.baseX + Math.round(dx), y: drag.baseY + Math.round(dy), final: false });
    };
    const onUp = (event: PointerEvent) => {
      if (drag?.moved) {
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        send({ type: "move", key: drag.key, x: drag.baseX + Math.round(dx), y: drag.baseY + Math.round(dy), final: true });
      }
      drag = null;
    };
    const blockClicks = (event: Event) => {
      if ((event.target as HTMLElement).closest("[data-site-design]")) event.preventDefault();
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    document.addEventListener("click", blockClicks, true);
    document.addEventListener("submit", blockClicks, true);
    render(current.current);
    send({ type: "ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("click", blockClicks, true);
      document.removeEventListener("submit", blockClicks, true);
      chrome.remove();
      mark.remove();
    };
  }, [locale, defaults]);

  return null;
}
