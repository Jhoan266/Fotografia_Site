"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { changeEditorial, changeEditorialBatch } from "@/modules/editorial/actions";
import { fieldLabel, photoShapes, portfolioTemplates, type Values } from "@/modules/editorial/schema";
import {
  designByKey,
  designElements,
  imageFields,
  layoutFromValue,
  sectionLabels,
  sectionsOf,
  type Device,
  type Layout,
  type Rule,
  type Section,
} from "@/modules/editorial/design";
import { DesignInspector } from "./DesignInspector";
import { LivePreview } from "./LivePreview";
import { MediaLibrary } from "./MediaLibrary";
import { FontPicker, type Asset } from "./AssetPicker";
import { PhotoFields } from "./PhotoFields";
import { PaletteForm } from "./PaletteForm";
import { isPalette, paletteCSS } from "@/modules/palette/palette";
import { entryByKey } from "@/modules/editorial/pages";
import { findTextTarget, moduleOfElement, textFieldOf, type Lookup, type Region } from "@/modules/editorial/navigation";

type History = { id: string; revision: number; action: string; date: string };
type Tab = "text" | "appearance" | "history";
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const actionLabel: Record<string, string> = { save: "Guardado", publish: "Publicación", restore: "Recuperación" };
const options: Record<string, [string, string][]> = {
  publicMode: [["live", "Web completa"], ["coming-soon", "Próximamente"]],
  contactEnabled: [["true", "Habilitado"], ["false", "Deshabilitado"]],
};

const textField = textFieldOf;

function withRule(layout: Layout, key: string, device: Device, patch: Partial<Record<keyof Rule, unknown>>): Layout {
  const rule: Record<string, unknown> = { ...layout[key]?.[device] };
  for (const [prop, value] of Object.entries(patch)) {
    if (value === undefined) delete rule[prop];
    else rule[prop] = value;
  }
  const byDevice = { ...layout[key] };
  if (Object.keys(rule).length) byDevice[device] = rule as Rule;
  else delete byDevice[device];
  const next = { ...layout };
  if (Object.keys(byDevice).length) next[key] = byDevice;
  else delete next[key];
  return next;
}

export function PageEditor(props: {
  locale: string;
  entry: { key: string; label: string; description: string; appearance?: Section[]; global?: boolean };
  values: Values;
  revision: number;
  layoutValue: string | null;
  layoutRevision: number;
  owner: boolean;
  history: { text: History[]; layout: History[]; media: History[] };
  media: { values: Values; revision: number } | null;
  publishedMedia?: Values;
  publishedLayout?: string;
  assets: Asset[];
  initialTab: Tab;
  lookup: Lookup;
  initialField?: string;
  initialSelect?: string;
}) {
  const router = useRouter();
  const { locale, entry, owner } = props;
  const hasAppearance = Boolean(entry.appearance?.length);
  const startLayout = useMemo(() => layoutFromValue(props.layoutValue ?? "{}") ?? {}, [props.layoutValue]);

  const [tab, setTab] = useState<Tab>(props.initialTab === "appearance" && !hasAppearance ? "text" : props.initialTab);
  const [values, setValues] = useState<Values>(props.values);
  const [savedValues, setSavedValues] = useState<Values>(props.values);
  const [baseValues] = useState<Values>(props.values);
  const [media, setMedia] = useState<Values>(props.media?.values ?? {});
  const [savedMedia, setSavedMedia] = useState(media);
  const [mediaRevision, setMediaRevision] = useState(props.media?.revision ?? 0);
  const [assets, setAssets] = useState(props.assets);
  const [revision, setRevision] = useState(props.revision);
  const [layout, setLayout] = useState<Layout>(startLayout);
  const [savedLayout, setSavedLayout] = useState<Layout>(startLayout);
  const [layoutRevision, setLayoutRevision] = useState(props.layoutRevision);
  const [past, setPast] = useState<Layout[]>([]);
  const [future, setFuture] = useState<Layout[]>([]);
  const [device, setDevice] = useState<Device>("desktop");
  const [selected, setSelected] = useState<string | null>(null);
  const [pan, setPan] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<{ text: string; tone: "ok" | "error" }>({ text: "", tone: "ok" });
  const [busy, setBusy] = useState(false);

  const frame = useRef<HTMLIFrameElement>(null);
  const fields = useRef<Record<string, HTMLElement | null>>({});
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const valuesRef = useRef(values);
  valuesRef.current = values;
  const coalesce = useRef<{ tag: string; at: number } | null>(null);
  const dragBase = useRef<Layout | null>(null);
  const lookupRef = useRef(props.lookup);
  lookupRef.current = props.lookup;
  const navigating = useRef(false);
  const goToRef = useRef<(module: string, extra: { field?: string; select?: string }) => void>(() => {});

  const dirtyText = !same(values, savedValues);
  const dirtyLayout = !same(layout, savedLayout);
  const dirtyMedia = !same(media, savedMedia);
  const dirty = dirtyText || dirtyLayout || dirtyMedia;
  const elements = useMemo(() => sectionsOf(designElements, entry.appearance ?? []), [entry.appearance]);

  const publishedLayout = useMemo(() => layoutFromValue(props.publishedLayout ?? "{}") ?? {}, [props.publishedLayout]);
  const pendingDesign = elements.some(({ key }) => !same(layout[key], publishedLayout[key]));
  const pendingPhotos = elements.some(({ key }) => {
    const photo = imageFields[key];
    return photo && ["Image", "Alt", "AltEn", "AltFr", "Span"].some((suffix) => {
      const field = photo + suffix;
      return media[field] !== props.publishedMedia?.[field];
    });
  });
  const registerAsset = (asset: Asset) => setAssets((current) => [asset, ...current.filter(({ id }) => id !== asset.id)]);

  const say = (text: string, tone: "ok" | "error" = "ok") => setStatus({ text, tone });

  const commit = useCallback((next: Layout, tag?: string) => {
    const now = Date.now();
    const merge = Boolean(tag && coalesce.current?.tag === tag && now - coalesce.current.at < 900);
    coalesce.current = tag ? { tag, at: now } : null;
    if (!merge) {
      setPast((p) => [...p.slice(-99), layoutRef.current]);
      setFuture([]);
    }
    setLayout(next);
  }, []);
  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([layout, ...future]);
    setLayout(previous);
    coalesce.current = null;
  };
  const redo = () => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast([...past, layout]);
    setLayout(next);
    coalesce.current = null;
  };

  // Mensajes de la vista previa: solo de nuestro iframe y mismo origen.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { source?: string; type?: string; key?: unknown; x?: unknown; y?: unknown; final?: unknown; text?: unknown; src?: unknown; region?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "ready") setReady(true);
      const item = typeof data.key === "string" ? elements.find(({ key }) => key === data.key) : undefined;
      if (item && (data.type === "select" || (data.type === "pick" && item.kind === "image"))) {
        setQuery("");
        setSelected(item.key);
        if (item.kind === "image") setTab("appearance");
        window.requestAnimationFrame(() => document.getElementById("st-inspector")?.scrollIntoView({ block: "nearest" }));
        return;
      }
      if (data.type === "select" && !item) {
        const other = typeof data.key === "string" ? moduleOfElement(data.key) : undefined;
        if (other && other !== entry.key) goToRef.current(other, { select: data.key as string });
        else say("Ese elemento no se puede ajustar desde aquí.", "error");
      }
      if (data.type === "move" && item && typeof data.x === "number" && Number.isFinite(data.x) && typeof data.y === "number" && Number.isFinite(data.y)) {
        const clamp = (n: number) => Math.max(-1600, Math.min(1600, Math.round(n)));
        if (!dragBase.current) dragBase.current = layoutRef.current;
        const next = withRule(layoutRef.current, item.key, deviceRef.current, { x: clamp(data.x), y: clamp(data.y) });
        if (data.final) {
          const base = dragBase.current;
          dragBase.current = null;
          setPast((p) => [...p.slice(-99), base]);
          setFuture([]);
        }
        setLayout(next);
      }
      if (data.type === "focal" && item && item.kind === "image" && typeof data.x === "number" && Number.isFinite(data.x) && typeof data.y === "number" && Number.isFinite(data.y)) {
        const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
        if (!dragBase.current) dragBase.current = layoutRef.current;
        const next = withRule(layoutRef.current, item.key, deviceRef.current, { focalX: clamp(data.x), focalY: clamp(data.y) });
        if (data.final) {
          const base = dragBase.current;
          dragBase.current = null;
          setPast((p) => [...p.slice(-99), base]);
          setFuture([]);
        }
        setLayout(next);
      }
      if (data.type === "pick") {
        const current = valuesRef.current;
        const isImage = typeof data.src === "string" && data.src !== "";
        const needle = isImage ? (data.src as string) : typeof data.text === "string" ? data.text.trim() : "";
        if (!needle && !item) return;
        const key = typeof data.key === "string" ? data.key : undefined;
        const other = key && !item ? moduleOfElement(key) : undefined;
        if (key && other && other !== entry.key) {
          // Elemento con diseño propio que pertenece a otra página: se abre sola, con su campo o su ajuste.
          const field = designByKey.get(key)?.kind === "image" ? undefined : textField(key, lookupRef.current[other] ?? {});
          goToRef.current(other, field ? { field } : { select: key });
          return;
        }
        // Texto sin diseño propio (menú, pie, etc.): se busca entre todas las páginas, empezando por la zona pulsada.
        const region: Region = data.region === "nav" || data.region === "footer" ? data.region : undefined;
        const found = !item && !isImage ? findTextTarget({ ...lookupRef.current, [entry.key]: current }, needle, entry.key, region) : undefined;
        if (found && found.module !== entry.key) {
          goToRef.current(found.module, { field: found.field });
          return;
        }
        const hit =
          (item ? textField(item.key, current) : undefined) ??
          found?.field ??
          Object.keys(current).find((k) => baseValues[k] === needle || current[k] === needle) ??
          Object.keys(current).find((k) => baseValues[k] && needle.includes(baseValues[k]) && baseValues[k].length > 3);
        if (hit) {
          setActiveField(hit);
          setQuery("");
          window.setTimeout(() => {
            const el = fields.current[hit];
            el?.scrollIntoView({ block: "center", behavior: "smooth" });
            el?.focus({ preventScroll: true });
          }, 50);
        } else say("No encuentro el campo de ese texto o foto. Búscalo en el menú de la izquierda.", "error");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [elements, baseValues, entry.key]);

  const post = useCallback((message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ source: "site-design", ...message }, window.location.origin);
  }, []);
  useEffect(() => {
    if (ready) post({ type: "mode", mode: tab === "appearance" ? "appearance" : "text" });
  }, [tab, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "panmode", on: pan && tab === "appearance" });
  }, [pan, tab, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "layout", layout, device });
  }, [layout, device, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "select", key: selected });
  }, [selected, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "content", module: entry.key, values });
  }, [values, entry.key, ready, post]);
  useEffect(() => {
    if (ready && props.media) post({ type: "content", module: "media", values: media });
  }, [media, props.media, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "section", section: entry.appearance?.[0] });
  }, [ready, entry.appearance, post]);

  // Paleta: se aplica al instante a este panel y a la vista previa.
  useEffect(() => {
    if (entry.key !== "palette" || !isPalette(values)) return;
    const css = paletteCSS(values);
    const own = document.getElementById("palette-draft");
    if (own) own.textContent = css;
    if (ready) post({ type: "palette", css });
  }, [values, entry.key, ready, post]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const leave = (event: MouseEvent) => {
      const link = (event.target as Element).closest("a");
      if (link && !link.closest("[data-st-safe]") && !confirm("Hay cambios sin guardar. ¿Salir de esta página?")) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);

  async function call(module: string, action: "save" | "publish" | "restore", rev: number, payload?: Values, historyId?: string) {
    return changeEditorial({ locale: entry.global ? "es" : locale, module, revision: rev, action, values: payload, historyId });
  }

  async function save() {
    const changes = [
      ...(dirtyText ? [{ module: entry.key, revision, values }] : []),
      ...(dirtyLayout ? [{ module: "layout", revision: layoutRevision, values: { layout: JSON.stringify(layout) } }] : []),
      ...(dirtyMedia ? [{ module: "media", revision: mediaRevision, values: media }] : []),
    ];
    const next = { rev: revision, layRev: layoutRevision, mediaRev: mediaRevision };
    if (!changes.length) return next;
    const result = await changeEditorialBatch({ locale: entry.global ? "es" : locale, action: "save", changes });
    if (!result.ok) { say(result.error, "error"); return null; }
    if (dirtyText) {
      next.rev = result.revisions[entry.key];
      setRevision(next.rev);
      setSavedValues(values);
    }
    if (dirtyLayout) {
      next.layRev = result.revisions.layout;
      setLayoutRevision(next.layRev);
      setSavedLayout(layout);
    }
    if (dirtyMedia) {
      next.mediaRev = result.revisions.media;
      setMediaRevision(next.mediaRev);
      setSavedMedia(media);
    }
    return next;
  }

  /** Abre otra página del estudio sin perder nada: antes guarda el borrador si hay cambios. */
  async function goTo(module: string, extra: { field?: string; select?: string }) {
    if (navigating.current || busy) return;
    navigating.current = true;
    try {
      const label = entryByKey.get(module)?.label ?? module;
      if (dirty) {
        say(`Guardando tu borrador y abriendo «${label}»…`);
        setBusy(true);
        const saved = await save();
        setBusy(false);
        if (!saved) return;
      } else say(`Abriendo «${label}»…`);
      const query = new URLSearchParams({ module });
      if (extra.field) {
        query.set("field", extra.field);
        query.set("tab", "text");
      }
      if (extra.select) {
        query.set("select", extra.select);
        query.set("tab", "appearance");
      }
      router.push(`/${locale}/studio?${query}`);
    } finally {
      navigating.current = false;
    }
  }
  goToRef.current = goTo;

  // Al llegar desde otra página, se abre directamente el campo o el elemento pulsado.
  useEffect(() => {
    if (props.initialSelect && elements.some(({ key }) => key === props.initialSelect)) {
      setSelected(props.initialSelect);
      setTab("appearance");
    }
    const field = props.initialField;
    if (field && Object.hasOwn(props.values, field)) {
      setActiveField(field);
      window.setTimeout(() => {
        const el = fields.current[field];
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      }, 150);
    }
    // Solo al abrir la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function publish() {
    if (!confirm("¿Publicar los cambios de esta página en la web pública?")) return;
    setBusy(true);
    try {
      const saved = await save();
      if (!saved) return;
      let published = "Página publicada.";
      const changes = [
        ...(saved.rev > 0 ? [{ module: entry.key, revision: saved.rev }] : []),
        ...(pendingDesign ? [{ module: "layout", revision: saved.layRev }] : []),
        ...(pendingPhotos ? [{ module: "media", revision: saved.mediaRev }] : []),
      ];
      if (changes.length) {
        const r = await changeEditorialBatch({ locale: entry.global ? "es" : locale, action: "publish", scope: hasAppearance ? entry.key : undefined, changes });
        if (!r.ok) { say(r.error, "error"); return; }
        setRevision(r.revisions[entry.key] ?? saved.rev);
        setLayoutRevision(r.revisions.layout ?? saved.layRev);
        setMediaRevision(r.revisions.media ?? saved.mediaRev);
        if (r.translation === "ok") published = "Página publicada y traducida al inglés y al francés.";
        else if (r.translation === "nokey") published = "Página publicada. Falta la clave del traductor (DEEPL_API_KEY): el inglés y el francés no se tradujeron.";
        else if (r.translation === "failed") published = "Página publicada, pero no se pudo traducir al inglés y al francés. Quedan como estaban.";
      }
      say(published);
      router.refresh();
    } catch {
      say("No se pudo conectar. Tus cambios siguen aquí.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function saveClick() {
    setBusy(true);
    try {
      if (await save()) {
        say("Borrador guardado.");
        router.refresh();
      }
    } catch {
      say("No se pudo conectar. Puedes descargar tus cambios.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function restore(module: string, rev: number, historyId: string) {
    if (!confirm("¿Recuperar esta revisión como borrador?")) return;
    setBusy(true);
    try {
      const r = await call(module, "restore", rev, undefined, historyId);
      if (!r.ok) { say(r.error ?? "No se pudo recuperar.", "error"); return; }
      location.reload();
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ locale, module: entry.key, revision, values, layout, ...(props.media ? { media, mediaRevision } : {}) }, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = entry.key + "-borrador.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const shown = Object.keys(values).filter((key) => fieldLabel(key).toLowerCase().includes(query.toLowerCase()));
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (entry.appearance ?? []).map((section) => ({
      section,
      items: elements.filter((e) => e.section === section && (!needle || e.label.toLowerCase().includes(needle))),
    })).filter((g) => g.items.length);
  }, [elements, entry.appearance, query]);
  const element = selected ? designByKey.get(selected) : undefined;
  const selectedPhoto = element && imageFields[element.key];
  const selectedText = element?.kind === "text" ? textField(element.key, values) : undefined;
  const hint = tab === "appearance" ? "Pulsa un elemento para ajustarlo y arrástralo para moverlo" : "Pulsa un texto o una foto para editarlo";
  const tabs: [Tab, string][] = [["text", entry.key === "media" ? "Imágenes" : entry.key === "palette" ? "Colores" : "Textos e imágenes"], ...(hasAppearance ? ([["appearance", "Apariencia"]] as [Tab, string][]) : []), ["history", "Historial"]];
  const revisionText = `Revisión ${revision}${hasAppearance ? ` · Apariencia ${layoutRevision}` : ""}`;

  return (
    <div className="st-content">
      <div className="st-head">
        <div>
          <p className="st-eyebrow">Estudio / {entry.label}</p>
          <h1 className="st-title">
            {entry.label}
            <span className="st-badge">{dirty ? "Cambios sin guardar" : "Borrador"}</span>
          </h1>
          <p className="st-lead">{entry.description}</p>
        </div>
        <a className="st-btn ghost" data-st-safe href={`/${locale}/studio/present`}>
          Presentar web ↗
        </a>
      </div>

      <ol className="st-steps" aria-label="Cómo editar">
        <li><b>1</b> Elige una parte</li>
        <li><b>2</b> Cambia el texto, la foto o su apariencia</li>
        <li><b>3</b> Guarda y publica</li>
      </ol>

      <div className="st-tabs">
        <div className="st-tablist" role="tablist" aria-label="Herramientas de edición">
          {tabs.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className="st-tab" onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="st-tools">
          {hasAppearance && (
            <>
              <button type="button" className="st-btn ghost small" onClick={undo} disabled={!past.length} aria-label="Deshacer diseño">↶ Deshacer</button>
              <button type="button" className="st-btn ghost small" onClick={redo} disabled={!future.length} aria-label="Rehacer diseño">↷ Rehacer</button>
            </>
          )}
          <span>{revisionText}</span>
          <button type="button" className="st-btn ghost small" onClick={download}>Descargar borrador</button>
        </div>
      </div>
      <p role="status" className="st-status" data-tone={status.tone}>{status.text}</p>

      {tab === "history" ? (
        <div className="st-split" style={{ gridTemplateColumns: "1fr" }}>
          <div className="st-panel st-panel-pad st-history">
            {([["Textos e imágenes", entry.key, revision, props.history.text], ...(hasAppearance ? [["Apariencia", "layout", layoutRevision, props.history.layout], ["Fotografías", "media", mediaRevision, props.history.media]] : [])] as [string, string, number, History[]][]).map(([title, module, rev, rows]) => (
              <section key={module}>
                <h2 className="st-section-h" style={{ marginTop: 0 }}>{title}</h2>
                {!rows.length && <p>Aún no hay revisiones.</p>}
                {rows.map((item) => (
                  <div className="row" key={item.id}>
                    <span>Revisión {item.revision} · {actionLabel[item.action] ?? item.action} · {item.date}</span>
                    {owner && <button className="st-btn ghost small" disabled={busy || dirty} onClick={() => void restore(module, rev, item.id)}>Recuperar como borrador</button>}
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>
      ) : (
        <div className="st-split">
          <div className="st-panel st-form st-panel-pad">
            {entry.key === "palette" ? (
              <PaletteForm values={values} onChange={setValues} />
            ) : tab === "text" ? (
              <>
                <p className="st-eyebrow">Dale tu voz</p>
                <h2>¿Qué quieres cambiar?</h2>
                <p style={{ color: "var(--st-muted)", fontSize: 14 }}>Haz el cambio aquí o pulsa un texto o una foto en la vista de la derecha. Los cambios se ven al instante.</p>
                <label>
                  <span>Buscar un texto o una foto</span>
                  <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar…" />
                </label>
                {shown.map((key) => {
                  if (entry.key === "design") {
                    return <FontPicker key={key} label={fieldLabel(key)} value={values[key]} assets={assets} onUpload={registerAsset} onChange={(font) => setValues((current) => ({ ...current, [key]: font ?? "inherit" }))} />;
                  }
                  const select = entry.key === "launch" ? options[key] : key === "template" ? portfolioTemplates : key.endsWith("Span") && entry.key === "media" ? photoShapes : null;
                  return (
                    <label key={key} data-active={activeField === key}>
                      <span>{fieldLabel(key)}</span>
                      {select ? (
                        <select ref={(el) => { fields.current[key] = el; }} value={values[key]} onChange={(e) => setValues((c) => ({ ...c, [key]: e.target.value }))} onFocus={() => setActiveField(key)}>
                          {select.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      ) : (
                        <textarea ref={(el) => { fields.current[key] = el; }} maxLength={4000} value={values[key]} onChange={(e) => setValues((c) => ({ ...c, [key]: e.target.value }))} onFocus={() => setActiveField(key)} />
                      )}
                    </label>
                  );
                })}
                {!shown.length && <p>No hay campos con ese nombre.</p>}
              </>
            ) : (
              <div className="st-appearance">
                <div>
                  <p className="st-eyebrow">Apariencia</p>
                  <h2>Ajusta cada elemento</h2>
                </div>
                {entry.key === "portfolio" && (
                  <label>
                    <span>Plantilla del portafolio</span>
                    <select value={values.template} onChange={(event) => setValues((current) => ({ ...current, template: event.target.value }))}>
                      {portfolioTemplates.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                    <small>{portfolioTemplates.find(([id]) => id === values.template)?.[2]}</small>
                  </label>
                )}
                <input type="search" aria-label="Buscar elemento" placeholder="Buscar elemento…" value={query} onChange={(e) => setQuery(e.target.value)} />
                <div className="st-elements">
                  {groups.map((g) => (
                    <div key={g.section}>
                      <h3>{sectionLabels[g.section]}</h3>
                      {g.items.map((item) => (
                        <button key={item.key} type="button" aria-pressed={selected === item.key} onClick={() => setSelected(item.key)} style={{ width: "100%", marginTop: 4 }}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
                {element ? (
                  <div id="st-inspector">
                  <DesignInspector
                    key={element.key + device}
                    assets={assets}
                    onUpload={registerAsset}
                    element={element}
                    layout={layout}
                    device={device}
                    pan={pan}
                    onPan={setPan}
                    onRule={(patch) => commit(withRule(layoutRef.current, element.key, device, patch), `${element.key}:${device}:${Object.keys(patch).join()}`)}
                    onReset={() => {
                      const next = { ...layout };
                      delete next[element.key];
                      commit(next);
                    }}
                  >
                    {selectedText && <label>
                      <span>{fieldLabel(selectedText)}</span>
                      <textarea maxLength={4000} value={values[selectedText]} onChange={(event) => {
                        const value = event.target.value;
                        setValues((current) => ({ ...current, [selectedText]: value }));
                      }} />
                    </label>}
                    {selectedPhoto && (
                      <PhotoFields photo={selectedPhoto} values={media} assets={assets} onUpload={registerAsset}
                        showShape={element.section === "portfolio"}
                        onChange={(field, value) => setMedia((current) => ({ ...current, [field]: value }))} />
                    )}
                  </DesignInspector>
                  </div>
                ) : (
                  <p style={{ color: "var(--st-muted)", fontSize: 14 }}>Selecciona un elemento en la vista previa o en la lista.</p>
                )}
              </div>
            )}
          </div>
          <LivePreview ref={frame} locale={locale} device={device} onDevice={setDevice} ready={ready} hint={hint} />
        </div>
      )}

      {entry.key === "media" && tab === "text" && <MediaLibrary assets={assets.filter(({ mime }) => mime.startsWith("image/"))} onStatus={(t) => say(t)} />}

      <div className="st-bar" role="region" aria-label="Guardar y publicar">
        <div>
          <strong><span className="st-dot" data-dirty={dirty} />{dirty ? "Cambios sin guardar" : "Todo en su sitio"}</strong>
          <small>{owner ? "Propietario · puedes editar y publicar" : "Diseñador · puedes editar y guardar borradores"}</small>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="st-btn ghost" disabled={busy || !dirty} onClick={() => void saveClick()}>Guardar borrador</button>
          {owner && <button type="button" className="st-btn" disabled={busy || (!dirty && revision === 0 && !pendingDesign && !pendingPhotos)} onClick={() => void publish()}>Publicar</button>}
        </div>
      </div>
    </div>
  );
}
