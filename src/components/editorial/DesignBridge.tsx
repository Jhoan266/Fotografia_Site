"use client";
import { useEffect, useRef } from "react";
import { designByKey, designCSS, effective, parseLayout, type Device, type Layout } from "@/modules/editorial/design";

const editable = "[data-design-key], [data-content-key]";
const sectionAnchors: Record<string, string> = {
  hero: "public-hero-title",
  nav: "public-header",
  services: "servicios",
  portfolio: "portafolio",
  experience: "galeria-privada",
  about: "sobre-mi",
  process: "proceso",
  contact: "contacto",
  footer: "pie-de-pagina",
};
const editorCSS = `
html[data-st-mode=edit]{scroll-padding-block:var(--studio-header-height,0px) 4px}
html[data-st-mode=edit] #editorial-page *{animation:none!important}
html[data-st-mode=edit] #editorial-page :is(${editable}){cursor:pointer}
html[data-st-mode=edit] #editorial-page :is(${editable}):is(:hover,:focus-visible){outline:1px dashed #315c49;outline-offset:3px}
html[data-st-mode=edit] #editorial-page [data-st-selected=true]{outline:2px solid #337958!important;outline-offset:3px}
html[data-st-mode=edit] #editorial-page [data-st-pan=true]{cursor:grab;touch-action:none}
`;

type Drag = {
  pointer: number;
  key: string;
  target: HTMLElement;
  sx: number;
  sy: number;
  bx: number;
  by: number;
  moved: boolean;
  focal?: { x: number; y: number };
};

/** El iframe solo intercambia datos con su ventana contenedora y del mismo origen. */
export function DesignBridge({ layout, onContent }: { layout: Layout; onContent: (module: string, values: Record<string, string>) => void }) {
  const current = useRef(layout);

  useEffect(() => {
    const page = document.getElementById("editorial-page");
    if (!page) return;
    const live = document.getElementById("site-design-live");
    const chrome = document.createElement("style");
    chrome.textContent = editorCSS;
    document.head.append(chrome);
    const header = page.querySelector<HTMLElement>("#public-header");
    const headerObserver = new ResizeObserver(() => {
      document.documentElement.style.setProperty("--studio-header-height", `${header?.offsetHeight ?? 0}px`);
    });
    if (header) headerObserver.observe(header);
    let device: Device = "desktop";
    let mode = "edit";
    let selected: HTMLElement[] = [];
    let selection: { key?: string; path?: string } = {};
    let panKey: string | undefined;
    let drag: Drag | null = null;
    let dragged = false;
    let lastPicked: HTMLElement | undefined;
    document.documentElement.dataset.stMode = mode;

    const send = (message: Record<string, unknown>) =>
      window.parent.postMessage({ source: "site-design", ...message }, window.location.origin);

    function find(key: unknown, path: unknown) {
      if (typeof key === "string" && designByKey.has(key)) {
        return Array.from(page!.querySelectorAll<HTMLElement>(`[data-design-key="${CSS.escape(key)}"]`));
      }
      if (typeof path === "string" && path.length <= 160) {
        return Array.from(page!.querySelectorAll<HTMLElement>(`[data-content-key="${CSS.escape(path)}"]`));
      }
      return [];
    }

    function paint() {
      for (const element of selected) delete element.dataset.stSelected;
      selected = find(selection.key, selection.path);
      if (mode === "edit") for (const element of selected) element.dataset.stSelected = "true";
    }

    function enhanceNodes() {
      for (const element of page!.querySelectorAll<HTMLElement>(editable)) {
        if (mode === "edit" && !element.closest("a,button,input,select,textarea,[tabindex],[aria-hidden=true]")) {
          element.tabIndex = 0;
          element.dataset.stTab = "true";
        }
      }
      for (const element of page!.querySelectorAll<HTMLElement>("[data-st-pan]")) delete element.dataset.stPan;
      if (mode === "edit" && panKey) for (const element of find(panKey, undefined)) element.dataset.stPan = "true";
      paint();
    }

    function clearKeyboardStops() {
      for (const element of page!.querySelectorAll("[data-st-tab]")) {
        element.removeAttribute("tabindex");
        element.removeAttribute("data-st-tab");
      }
    }

    function cancelDrag() {
      if (drag?.moved) send({ type: "drag-cancel" });
      drag = null;
      dragged = false;
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const data = event.data;
      if (data?.source !== "site-design") return;
      if (data.type === "init") send({ type: "ready" });
      if (data.type === "mode" && (data.mode === "edit" || data.mode === "preview")) {
        const returningToEdit = mode === "preview" && data.mode === "edit";
        mode = data.mode;
        document.documentElement.dataset.stMode = mode;
        if (mode === "preview") {
          clearKeyboardStops();
          cancelDrag();
        } else if (returningToEdit) {
          page.querySelector<HTMLDialogElement>("dialog[open]")?.close();
          document.getElementById("portafolio")?.dispatchEvent(new Event("studio:show-all"));
        }
        enhanceNodes();
      }
      if (data.type === "panmode") {
        panKey = data.on && typeof data.key === "string" ? data.key : undefined;
        enhanceNodes();
      }
      if (data.type === "layout") {
        if (data.device === "desktop" || data.device === "tablet" || data.device === "mobile") {
          if (device !== data.device) cancelDrag();
          device = data.device;
        }
        const next = parseLayout(data.layout);
        if (!next) return;
        current.current = next;
        if (live) live.textContent = designCSS(next);
      }
      if (data.type === "palette" && typeof data.css === "string" && data.css.length < 200000 && /^[\w\s:;#.,()-]*$/.test(data.css.replace(/[{}]/g, ""))) {
        const element = document.getElementById("palette-draft");
        if (element) element.textContent = data.css;
      }
      if (data.type === "content" && typeof data.module === "string" && data.values && typeof data.values === "object" && !Array.isArray(data.values)) {
        const entries = Object.entries(data.values);
        if (entries.length <= 100 && entries.every(([, value]) => typeof value === "string" && value.length <= 4000)) {
          onContent(data.module, data.values as Record<string, string>);
        }
      }
      if (data.type === "select") {
        selection = { key: data.key, path: data.path };
        paint();
      }
      if (data.type === "reveal") {
        const target = find(data.key, data.path).find((element) => element.getClientRects().length > 0);
        const section = typeof data.section === "string" && Object.hasOwn(sectionAnchors, data.section)
          ? document.getElementById(sectionAnchors[data.section])?.closest("section,footer,header") : null;
        if (target) target.scrollIntoView({ block: "nearest", inline: "nearest" });
        else section?.scrollIntoView({ block: "start" });
      }
      if (data.type === "ensure-visible" && mode === "edit") {
        const targets = find(data.key, data.path).filter((element) => element.getClientRects().length > 0);
        const target = lastPicked && targets.includes(lastPicked) ? lastPicked : targets[0];
        if (target && !header?.contains(target)) target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      }
    };

    function pick(element: HTMLElement, keyboard = false) {
      lastPicked = element;
      send({ type: "select", key: element.dataset.designKey, path: element.dataset.contentKey, keyboard });
    }

    const onDown = (event: PointerEvent) => {
      if (mode !== "edit" || event.button !== 0 || !event.isPrimary || !(event.target instanceof HTMLElement)) return;
      dragged = false;
      const field = event.target.closest<HTMLElement>(editable);
      if (!field) return;
      const key = field.dataset.designKey;
      if (!key || !designByKey.has(key)) return;
      const pan = panKey === key || event.altKey;
      if (event.pointerType === "touch" && !pan) return;
      const rule = effective(current.current, key, device);
      const picture = field instanceof HTMLImageElement ? field : field.querySelector("img");
      const base = { pointer: event.pointerId, key, target: field, sx: event.clientX, sy: event.clientY, moved: false };
      if (pan && designByKey.get(key)?.kind === "image" && picture?.naturalWidth) {
        const box = picture.getBoundingClientRect();
        const fit = getComputedStyle(picture).objectFit;
        const scale = fit === "contain" ? Math.min(box.width / picture.naturalWidth, box.height / picture.naturalHeight) : Math.max(box.width / picture.naturalWidth, box.height / picture.naturalHeight);
        const x = box.width - picture.naturalWidth * scale;
        const y = box.height - picture.naturalHeight * scale;
        drag = { ...base, bx: rule.focalX ?? 50, by: rule.focalY ?? 50, focal: { x: Math.abs(x) > 1 ? 100 / x : 0, y: Math.abs(y) > 1 ? 100 / y : 0 } };
      } else {
        drag = { ...base, bx: rule.x ?? 0, by: rule.y ?? 0 };
      }
    };

    function report(event: PointerEvent, final: boolean) {
      if (!drag || event.pointerId !== drag.pointer) return;
      const dx = event.clientX - drag.sx;
      const dy = event.clientY - drag.sy;
      if (!drag.moved && (final || Math.hypot(dx, dy) < 4)) return;
      if (!drag.moved) pick(drag.target);
      drag.moved = true;
      dragged = true;
      send({
        type: drag.focal ? "focal" : "move", key: drag.key,
        x: drag.bx + dx * (drag.focal?.x ?? 1), y: drag.by + dy * (drag.focal?.y ?? 1), final,
      });
    }

    const onMove = (event: PointerEvent) => report(event, false);
    const onUp = (event: PointerEvent) => {
      report(event, true);
      if (drag?.pointer === event.pointerId) drag = null;
    };
    const onClick = (event: MouseEvent) => {
      if (mode !== "edit" || !(event.target instanceof Element) || !page.contains(event.target) || event.target.closest(".public-menu-toggle")) return;
      const target = event.target.closest<HTMLElement>(editable) ??
        event.target.closest("a,button")?.querySelector<HTMLElement>(editable);
      event.preventDefault();
      event.stopPropagation();
      if (target && !dragged) pick(target, event.detail === 0);
      dragged = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || mode !== "edit") return;
      if (event.key === "Escape") send({ type: "escape" });
      if ((event.key === "Enter" || event.key === " ") && event.target instanceof HTMLElement && event.target.dataset.stTab) {
        event.preventDefault();
        pick(event.target, true);
      }
    };

    const observer = new MutationObserver((records) => {
      if (records.some(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes].some((node) => node instanceof Element))) {
        enhanceNodes();
      }
    });
    observer.observe(page, { childList: true, subtree: true });
    enhanceNodes();
    window.addEventListener("message", onMessage);
    window.addEventListener("blur", cancelDrag);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", cancelDrag);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey);
    document.addEventListener("dragstart", preventNativeDrag);
    send({ type: "ready" });

    function preventNativeDrag(event: DragEvent) {
      if (mode === "edit" && event.target instanceof Element && page!.contains(event.target)) event.preventDefault();
    }

    return () => {
      observer.disconnect();
      headerObserver.disconnect();
      window.removeEventListener("message", onMessage);
      window.removeEventListener("blur", cancelDrag);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", cancelDrag);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("dragstart", preventNativeDrag);
      delete document.documentElement.dataset.stMode;
      document.documentElement.style.removeProperty("--studio-header-height");
      clearKeyboardStops();
      chrome.remove();
    };
  }, [onContent]);
  return null;
}
