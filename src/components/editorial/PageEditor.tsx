"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { changeEditorial, changeEditorialBatch } from "@/modules/editorial/actions";
import { canvasSelection, selectionId, selectionPath, type CanvasSelection } from "@/modules/editorial/canvas";
import { designByKey, designElements, imageFields, layoutFromValue, limits, sectionsOf, type Device, type Layout, type Rule } from "@/modules/editorial/design";
import { entryByKey } from "@/modules/editorial/pages";
import type { ModuleKey, Values } from "@/modules/editorial/schema";
import { isPalette, paletteCSS } from "@/modules/palette/palette";
import { LivePreview } from "./LivePreview";
import { StudioInspector, type History, type InspectorTab } from "./StudioInspector";
import { StudioNav } from "./StudioNav";
import type { Asset } from "./AssetPicker";

type DraftRow = { values: Values; revision: number };
type DraftRows = Record<string, DraftRow>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const emptyLayout: Layout = {};

function withRule(layout: Layout, key: string, device: Device, patch: Partial<Record<keyof Rule, unknown>>): Layout {
  const rule = { ...layout[key]?.[device], ...patch };
  const clean = Object.fromEntries(Object.entries(rule).filter(([, value]) => value !== undefined)) as Rule;
  const byDevice = { ...layout[key] };
  if (Object.keys(clean).length) byDevice[device] = clean;
  else delete byDevice[device];
  const next = { ...layout };
  if (Object.keys(byDevice).length) next[key] = byDevice;
  else delete next[key];
  return next;
}

export function PageEditor(props: {
  locale: string;
  owner: boolean;
  initialModule: ModuleKey;
  initialTab: InspectorTab;
  rows: DraftRows;
  history: Record<string, History[]>;
  publishedMedia: Values;
  publishedLayout: string;
  assets: Asset[];
  team: ReactNode;
}) {
  const router = useRouter();
  const { locale, owner } = props;
  const [saved, setSaved] = useState(props.rows);
  const [values, setValues] = useState(() => Object.fromEntries(Object.entries(props.rows).map(([key, row]) => [key, row.values])));
  const [layout, setLayout] = useState(() => layoutFromValue(props.rows.layout.values.layout) ?? emptyLayout);
  const [past, setPast] = useState<Layout[]>([]);
  const [future, setFuture] = useState<Layout[]>([]);
  const [assets, setAssets] = useState(props.assets);
  const [device, setDevice] = useState<Device>("desktop");
  const [selection, setSelection] = useState<CanvasSelection>(() => (
    props.initialTab === "appearance"
      ? canvasSelection(locale, designElements.find((item) => item.section === props.initialModule)?.key, undefined)
      : undefined
  ) ?? { module: props.initialModule });
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [quiet, setQuiet] = useState(false);
  const [nav, setNav] = useState<"closed" | "hover" | "open">("closed");
  const [pinned, setPinned] = useState(false);
  const [inspector, setInspector] = useState(() => props.initialModule !== "hero" || props.initialTab !== "content");
  const [pan, setPan] = useState(false);
  const [ready, setReady] = useState(0);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [status, setStatus] = useState({ text: "", error: false });

  const frame = useRef<HTMLIFrameElement>(null);
  const navButton = useRef<HTMLButtonElement>(null);
  const inspectorButton = useRef<HTMLButtonElement>(null);
  const layoutRef = useRef(layout);
  const running = useRef(false);
  const coalesce = useRef<{ tag: string; at: number } | null>(null);
  const dragBase = useRef<Layout | null>(null);
  const lastSent = useRef<{ incarnation: number; values: Record<string, Values> } | null>(null);
  const pendingReveal = useRef<CanvasSelection | null>(props.initialModule === "hero" ? null : selection);
  const panels = mode === "edit" && !quiet;

  const layoutValue = JSON.stringify(layout);
  const savedLayout = layoutFromValue(saved.layout.values.layout) ?? emptyLayout;
  const changed = Object.keys(values).filter((key) => key === "layout" ? !same(layout, savedLayout) : !same(values[key], saved[key].values));
  const dirty = changed.length > 0;
  const say = (text: string, error = false) => setStatus({ text, error });
  const registerAsset = (asset: Asset) => setAssets((current) => [asset, ...current.filter(({ id }) => id !== asset.id)]);
  const setModule = (module: ModuleKey, next: Values) => setValues((current) => ({ ...current, [module]: next }));
  const setField = (module: ModuleKey, field: string, value: string) => setValues((current) => ({ ...current, [module]: { ...current[module], [field]: value } }));

  const post = useCallback((message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ source: "site-design", ...message }, window.location.origin);
  }, []);

  useEffect(() => {
    const width = window.innerWidth;
    if (width < 1080) setDevice(width < 650 ? "mobile" : "tablet");
    else setInspector(true);
    post({ type: "init" });
  }, [post]);

  const applyLayout = useCallback((next: Layout) => {
    layoutRef.current = next;
    setLayout(next);
  }, []);

  const commit = (next: Layout, tag?: string) => {
    if (same(next, layoutRef.current)) return;
    const now = Date.now();
    const previous = coalesce.current;
    const merge = tag && previous?.tag === tag && now - previous.at < 900;
    coalesce.current = tag ? { tag, at: now } : null;
    const base = layoutRef.current;
    if (!merge) {
      setPast((items) => [...items.slice(-99), base]);
      setFuture([]);
    }
    applyLayout(next);
  };

  function moveHistory(direction: "undo" | "redo") {
    const target = direction === "undo" ? past.at(-1) : future[0];
    if (!target) return;
    if (direction === "undo") {
      setPast(past.slice(0, -1));
      setFuture([layout, ...future]);
    } else {
      setPast([...past, layout]);
      setFuture(future.slice(1));
    }
    coalesce.current = null;
    applyLayout(target);
  }

  const closeNav = useCallback(() => {
    setNav("closed");
    setPinned(false);
    navButton.current?.focus();
  }, []);
  const closeInspector = useCallback(() => {
    setInspector(false);
    inspectorButton.current?.focus();
  }, []);

  const closePanel = useCallback(() => {
    if (panels && nav !== "closed") closeNav();
    else if (panels && inspector) closeInspector();
  }, [panels, nav, inspector, closeNav, closeInspector]);

  const select = useCallback((target: CanvasSelection, reveal: boolean) => {
    if (selectionId(selection) !== selectionId(target)) {
      setSelection(target);
      setPan(false);
    }
    setInspector(true);
    if (!pinned) setNav("closed");
    if (reveal) {
      if (!ready) pendingReveal.current = target;
      else post({ type: "reveal", key: target.key, path: selectionPath(target), section: target.module });
    }
  }, [selection, pinned, ready, post]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data;
      if (data?.source !== "site-design") return;
      if (data.type === "ready") {
        setReady((version) => version + 1);
        return;
      }
      if (data.type === "escape") return closePanel();
      if (mode !== "edit" || restoring) return;
      if (data.type === "select") {
        const target = canvasSelection(locale, data.key, data.path);
        if (target) {
          select(target, false);
          if (data.keyboard === true && panels) requestAnimationFrame(() => {
            document.getElementById("st-inspector-title")?.focus({ preventScroll: true });
          });
        }
        return;
      }
      if (data.type === "drag-cancel") {
        if (dragBase.current) applyLayout(dragBase.current);
        dragBase.current = null;
        return;
      }
      const element = typeof data.key === "string" ? designByKey.get(data.key) : undefined;
      if (!element || !["move", "focal"].includes(data.type) || !Number.isFinite(data.x) || !Number.isFinite(data.y)) return;
      const focal = data.type === "focal";
      if (focal && element.kind !== "image") return;
      const [min, max] = focal ? limits.focalX : limits.x;
      const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
      const base = dragBase.current ?? layoutRef.current;
      dragBase.current = base;
      const next = withRule(layoutRef.current, element.key, device, focal ? { focalX: clamp(data.x), focalY: clamp(data.y) } : { x: clamp(data.x), y: clamp(data.y) });
      applyLayout(next);
      if (data.final === true) {
        dragBase.current = null;
        coalesce.current = null;
        if (!same(next, base)) {
          setPast((items) => [...items.slice(-99), base]);
          setFuture([]);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [locale, device, mode, panels, restoring, select, applyLayout, closePanel]);

  useEffect(() => {
    if (!ready) return;
    post({ type: "mode", mode });
    if (mode !== "edit" && dragBase.current) {
      applyLayout(dragBase.current);
      dragBase.current = null;
    }
  }, [mode, ready, post, applyLayout]);
  useEffect(() => {
    if (ready) post({ type: "panmode", on: pan && mode === "edit", key: selection.key });
  }, [pan, mode, selection.key, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "layout", layout, device });
  }, [layout, device, ready, post]);
  useEffect(() => {
    if (!ready) return;
    post({ type: "select", key: selection.key, path: selectionPath(selection) });
    const target = pendingReveal.current;
    if (target) {
      post({ type: "reveal", key: target.key, path: selectionPath(target), section: target.module });
      pendingReveal.current = null;
    }
  }, [selection, ready, post]);
  useEffect(() => {
    const node = frame.current;
    if (!node || !ready || !panels || !inspector) return;
    const narrow = window.matchMedia("(max-width: 760px)");
    const observer = new ResizeObserver(() => {
      if (narrow.matches) post({ type: "ensure-visible", key: selection.key, path: selectionPath(selection) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [selection, ready, panels, inspector, post]);
  useEffect(() => {
    if (!ready) return;
    const previous = lastSent.current?.incarnation === ready ? lastSent.current.values : {};
    for (const [module, next] of Object.entries(values)) {
      if (module === "layout" || module === "palette" || previous[module] === next) continue;
      post({ type: "content", module, values: next });
    }
    lastSent.current = { incarnation: ready, values };
  }, [ready, values, post]);
  useEffect(() => {
    if (ready && isPalette(values.palette)) post({ type: "palette", css: paletteCSS(values.palette) });
  }, [values.palette, ready, post]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const leave = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a[href]:not([href^='#'])") && !confirm("Hay cambios sin guardar. ¿Salir del estudio?")) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);

  function pendingFor(module: ModuleKey) {
    const elements = sectionsOf(designElements, entryByKey.get(module)?.appearance ?? []);
    const published = layoutFromValue(props.publishedLayout) ?? emptyLayout;
    return {
      layout: elements.some(({ key }) => !same(layout[key], published[key])),
      media: elements.some(({ key }) => imageFields[key] && ["Image", "Alt", "AltEn", "AltFr", "Span"].some((suffix) => {
        const field = imageFields[key] + suffix;
        return values.media[field] !== props.publishedMedia[field];
      })),
    };
  }

  function canPublish(module: ModuleKey) {
    const pending = pendingFor(module);
    return saved[module].revision > 0 || changed.includes(module) || pending.layout || pending.media;
  }

  async function save(): Promise<DraftRows | null> {
    if (!changed.length) return saved;
    const changes = changed.map((module) => ({
      module, revision: saved[module].revision, values: module === "layout" ? { layout: layoutValue } : values[module],
    }));
    const result = await changeEditorialBatch({ locale, action: "save", changes });
    if (!result.ok) {
      say(result.error, true);
      return null;
    }
    const next = { ...saved };
    for (const item of changes) next[item.module] = { values: item.values, revision: result.revisions[item.module] };
    setSaved(next);
    return next;
  }

  async function write(operation: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await operation();
    } catch {
      say("No se pudo completar la operación. Puedes descargar el borrador.", true);
      setRestoring(false);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function saveClick() {
    void write(async () => {
      if (!await save()) return;
      say("Borrador guardado.");
      router.refresh();
    });
  }

  function publish(module: ModuleKey) {
    const entry = entryByKey.get(module)!;
    if (!owner || !confirm(`¿Publicar «${entry.label}» en la web pública? Los cambios pendientes se guardarán como borrador antes de publicar.`)) return;
    const pending = pendingFor(module);
    void write(async () => {
      const next = await save();
      if (!next) return;
      const changes = [
        ...(next[module].revision > 0 ? [{ module, revision: next[module].revision }] : []),
        ...(pending.layout ? [{ module: "layout", revision: next.layout.revision }] : []),
        ...(pending.media ? [{ module: "media", revision: next.media.revision }] : []),
      ];
      const result = await changeEditorialBatch({ locale, action: "publish", scope: entry.appearance?.length ? module : undefined, changes });
      if (!result.ok) {
        say(result.error, true);
        router.refresh();
        return;
      }
      setSaved(Object.fromEntries(Object.entries(next).map(([key, row]) => [key, { ...row, revision: result.revisions[key] ?? row.revision }])));
      say(`«${entry.label}» publicado.`);
      router.refresh();
    });
  }

  function restore(module: ModuleKey, id: string) {
    if (!owner || dirty || !confirm("¿Recuperar esta revisión como borrador?")) return;
    void write(async () => {
      setRestoring(true);
      const result = await changeEditorial({ locale, module, revision: saved[module].revision, action: "restore", historyId: id });
      if (!result.ok) {
        say(result.error ?? "No se pudo recuperar.", true);
        setRestoring(false);
        return;
      }
      const url = new URL(window.location.href);
      url.searchParams.set("module", selection.module);
      url.searchParams.set("tab", "history");
      window.location.replace(url);
    });
  }

  function download() {
    const modules = Object.fromEntries(Object.entries(values).map(([key, fields]) => [
      key, { revision: saved[key].revision, values: key === "layout" ? { layout: layoutValue } : fields },
    ]));
    const blob = new Blob([JSON.stringify({ locale, modules }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fotografia-${locale}-borrador.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="st-root st-workspace" data-panels={panels} onKeyDown={(event) => {
      if (event.key === "Escape" && !event.defaultPrevented) closePanel();
    }}>
      <a className="st-skip" href="#st-canvas">Saltar al lienzo</a>
      <header className="st-workspace-bar">
        <h1>Estudio <span>Fotografía</span></h1>
        {mode === "edit" && (
          <div className="st-workspace-panels" aria-label="Paneles" role="group">
            {panels && <>
              <button ref={navButton} type="button" className="st-canvas-button" aria-expanded={nav !== "closed"} aria-controls="st-structure" onClick={() => nav === "open" ? closeNav() : setNav("open")}>Estructura</button>
              <button ref={inspectorButton} type="button" className="st-canvas-button" aria-expanded={inspector} aria-controls="st-properties" onClick={() => setInspector(!inspector)}>Propiedades</button>
            </>}
            <button type="button" className="st-canvas-button" aria-pressed={quiet} onClick={() => setQuiet(!quiet)}>{quiet ? "Mostrar paneles" : "Ocultar paneles"}</button>
          </div>
        )}
        <div className="st-workspace-mode" role="group" aria-label="Modo del lienzo">
          <button type="button" className="st-canvas-button" aria-pressed={mode === "edit"} onClick={() => setMode("edit")}>Editar</button>
          <button type="button" className="st-canvas-button" aria-pressed={mode === "preview"} onClick={() => setMode("preview")}>Previsualizar</button>
        </div>
        <div className="st-workspace-save">
          <span className="st-workspace-state"><span className="st-dot" data-dirty={dirty} />{dirty ? "Cambios sin guardar" : "Borrador"}</span>
          <button type="button" className="st-btn st-save-button" disabled={busy || !dirty} onClick={saveClick}>Guardar borrador</button>
        </div>
      </header>
      <div className="st-workspace-body" data-inspecting={panels && inspector} inert={restoring}>
        <LivePreview
          ref={frame} locale={locale} device={device} onDevice={setDevice} ready={ready > 0}
          onLoad={() => post({ type: "init" })}
          hint={mode === "preview" ? "Vista previa interactiva" : "Selecciona un elemento del lienzo"}
          tools={mode === "edit" && <>
            <button type="button" className="st-canvas-button st-icon" disabled={!past.length} aria-label="Deshacer diseño" onClick={() => moveHistory("undo")}>↶</button>
            <button type="button" className="st-canvas-button st-icon" disabled={!future.length} aria-label="Rehacer diseño" onClick={() => moveHistory("redo")}>↷</button>
            <button type="button" className="st-canvas-button st-download" aria-label="Descargar borrador" title="Descargar borrador" onClick={download}>
              <span className="st-download-icon" aria-hidden="true">↓</span>
              <span className="st-download-label">Descargar borrador</span>
            </button>
          </>}
        />
        {panels && <div className="st-edge-trigger" aria-hidden="true" onPointerEnter={(event) => {
          if (event.pointerType === "mouse" && nav === "closed") setNav("hover");
        }} />}
        <aside id="st-structure" className="st-drawer st-structure" hidden={!panels || nav === "closed"} aria-labelledby="st-structure-title"
          onPointerLeave={() => { if (nav === "hover" && !pinned) setNav("closed"); }}
          onFocusCapture={() => { if (nav === "hover") setNav("open"); }}>
          <StudioNav locale={locale} owner={owner} selection={selection} pinned={pinned}
            onPin={() => { setPinned(!pinned); setNav("open"); }} onClose={closeNav}
            onSelect={(target) => {
              select(target, true);
              if (!pinned) inspectorButton.current?.focus();
            }} team={props.team} />
        </aside>
        <aside id="st-properties" className="st-drawer st-properties" hidden={!panels || !inspector} aria-labelledby="st-inspector-title">
          <StudioInspector
            key={selectionId(selection)} selection={selection} initialTab={selection.module === props.initialModule && !selection.key && !selection.content ? props.initialTab : "content"}
            values={values} revisions={Object.fromEntries(Object.entries(saved).map(([key, row]) => [key, row.revision]))} history={props.history}
            owner={owner} busy={busy} dirty={dirty} layout={layout} device={device} pan={pan} assets={assets}
            onClose={closeInspector} onPan={setPan} onChange={setField} onValues={setModule} onUpload={registerAsset}
            onRule={(key, patch) => commit(withRule(layoutRef.current, key, device, patch), `${key}:${device}:${Object.keys(patch).join()}`)}
            onReset={(key) => {
              const next = { ...layoutRef.current };
              delete next[key];
              commit(next);
            }}
            onRestore={restore} onPublish={publish} canPublish={canPublish} onStatus={say}
          />
        </aside>
      </div>
      <div className="st-workspace-feedback" role="status" data-error={status.error}>{status.text}</div>
    </main>
  );
}
