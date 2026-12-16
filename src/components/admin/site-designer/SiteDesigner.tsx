"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Inspector } from "./Inspector";
import { deviceWidth, devices, isSafeImageUrl, type Device, type Rule, type SiteDoc } from "@/modules/site-design/design";
import { elementByKey, imageDefaults, locales, sections, siteElements, type SiteLocale } from "@/modules/site-design/schema";
import { publishSiteDraft, restoreSiteVersion, saveSiteDraft } from "@/modules/site-design/actions";
import type { EditorState } from "@/modules/site-design/queries";

type Props = {
  initial: EditorState;
  locale: string;
  defaults: Record<SiteLocale, Record<string, string>>;
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function withRule(doc: SiteDoc, key: string, device: Device, patch: Partial<Record<keyof Rule, unknown>>): SiteDoc {
  const rule: Record<string, unknown> = { ...doc.layout[key]?.[device] };
  for (const [prop, value] of Object.entries(patch)) {
    if (value === undefined) delete rule[prop];
    else rule[prop] = value;
  }
  const byDevice = { ...doc.layout[key] };
  if (Object.keys(rule).length) byDevice[device] = rule as Rule;
  else delete byDevice[device];
  const layout = { ...doc.layout };
  if (Object.keys(byDevice).length) layout[key] = byDevice;
  else delete layout[key];
  return { ...doc, layout };
}

export function SiteDesigner({ initial, locale, defaults }: Props) {
  const t = useTranslations("admin.site");
  const format = useFormatter();
  const startLocale = (locales as readonly string[]).includes(locale) ? (locale as SiteLocale) : "es";

  const [doc, setDoc] = useState<SiteDoc>(initial.draft);
  const [saved, setSaved] = useState<SiteDoc>(initial.draft);
  const [state, setState] = useState(initial);
  const [past, setPast] = useState<SiteDoc[]>([]);
  const [future, setFuture] = useState<SiteDoc[]>([]);
  const [device, setDevice] = useState<Device>("desktop");
  const [editLocale, setEditLocale] = useState<SiteLocale>(startLocale);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [fit, setFit] = useState(true);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const docRef = useRef(doc);
  docRef.current = doc;
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 900, height: 640 });
  const coalesce = useRef<{ tag: string; at: number } | null>(null);
  const dragBase = useRef<SiteDoc | null>(null);
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const dirty = !same(doc, saved);
  const unpublished = !same(saved, state.published ?? { v: 1, layout: {}, text: {}, images: {} });

  const commit = useCallback((next: SiteDoc, tag?: string) => {
    const now = Date.now();
    const merge = tag && coalesce.current?.tag === tag && now - coalesce.current.at < 900;
    coalesce.current = tag ? { tag, at: now } : null;
    if (!merge) {
      setPast((p) => [...p.slice(-99), docRef.current]);
      setFuture([]);
    }
    setDoc(next);
  }, []);

  const undo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([doc, ...future]);
    setDoc(previous);
    coalesce.current = null;
  };
  const redo = () => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast([...past, doc]);
    setDoc(next);
    coalesce.current = null;
  };

  // Vista previa: mensajes validados por origen y por ventana.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      const data = event.data as { source?: string; type?: string; key?: unknown; x?: unknown; y?: unknown; final?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "ready") setReady(true);
      if (data.type === "select" && typeof data.key === "string" && elementByKey.has(data.key)) setSelected(data.key);
      if (
        data.type === "move" &&
        typeof data.key === "string" &&
        elementByKey.has(data.key) &&
        Number.isFinite(data.x) &&
        Number.isFinite(data.y)
      ) {
        const clamp = (n: number) => Math.max(-1600, Math.min(1600, Math.round(n)));
        const next = withRule(docRef.current, data.key, deviceRef.current, {
          x: clamp(data.x as number),
          y: clamp(data.y as number),
        });
        if (!dragBase.current) dragBase.current = docRef.current;
        if (data.final) {
          const base = dragBase.current;
          dragBase.current = null;
          setPast((p) => [...p.slice(-99), base]);
          setFuture([]);
        }
        setDoc(next);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const post = useCallback((message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ source: "site-design", ...message }, window.location.origin);
  }, []);
  useEffect(() => {
    if (ready) post({ type: "doc", doc, device });
  }, [doc, device, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "select", key: selected });
  }, [selected, ready, post]);
  useEffect(() => setReady(false), [editLocale]);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setStageSize({ width: node.clientWidth, height: node.clientHeight }));
    observer.observe(node);
    setStageSize({ width: node.clientWidth, height: node.clientHeight });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const scale = fit ? Math.min(1, (stageSize.width - 2) / deviceWidth[device]) : 1;
  const selectedElement = selected ? elementByKey.get(selected) : undefined;

  const list = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sections
      .map((section) => ({
        section,
        items: siteElements.filter((element) => {
          if (element.section !== section) return false;
          if (!needle) return true;
          const label =
            element.kind === "text" ? defaults[editLocale][element.key] : t(`images.${element.key}`);
          return label.toLowerCase().includes(needle) || t(`sections.${section}`).toLowerCase().includes(needle);
        }),
      }))
      .filter((group) => group.items.length);
  }, [query, defaults, editLocale, t]);

  const report = (result: Awaited<ReturnType<typeof saveSiteDraft>>, success: string, adopt = false) => {
    if (!result.ok) {
      setNotice({ tone: "error", text: t(`errors.${result.error}`) });
      return null;
    }
    setState(result.state);
    setSaved(result.state.draft);
    if (adopt) {
      setDoc(result.state.draft);
      setPast([]);
      setFuture([]);
    }
    setNotice({ tone: "ok", text: success });
    return result.state;
  };

  const save = () =>
    startTransition(async () => {
      report(await saveSiteDraft(state.revision, doc), t("savedNotice"));
    });

  const publish = () => {
    if (!window.confirm(t("publishConfirm"))) return;
    startTransition(async () => {
      let revision = state.revision;
      if (dirty) {
        const savedState = report(await saveSiteDraft(revision, doc), t("savedNotice"));
        if (!savedState) return;
        revision = savedState.revision;
      }
      report(await publishSiteDraft(revision), t("publishedNotice"));
    });
  };

  const restore = (id: string) => {
    if (dirty && !window.confirm(t("restoreConfirm"))) return;
    startTransition(async () => {
      report(await restoreSiteVersion(state.revision, id), t("restoredNotice"), true);
    });
  };

  const setText = (key: string, value: string) => {
    const texts = { ...doc.text, [editLocale]: { ...doc.text[editLocale], [key]: value } };
    commit({ ...doc, text: texts }, `text:${key}:${editLocale}`);
  };
  const setImage = (key: string, value: string) => {
    const images = { ...doc.images };
    if (value.trim() === "") delete images[key];
    else images[key] = value.trim();
    commit({ ...doc, images }, `image:${key}`);
  };
  const resetElement = (key: string) => {
    const layout = { ...doc.layout };
    delete layout[key];
    commit({ ...doc, layout });
  };

  // `images` guarda solo URL válidas; mientras se escribe una incompleta, se muestra sin aplicarla.
  const imageValue = (key: string) => doc.images[key] ?? "";
  const imageInvalid = selectedElement && selectedElement.kind !== "text" && imageValue(selectedElement.key) !== "" && !isSafeImageUrl(imageValue(selectedElement.key));

  const frameHeight = Math.max(420, stageSize.height) / scale;

  return (
    <div className="grid gap-4" data-testid="site-designer">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t("devices.label")} className="flex gap-1">
          {devices.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={device === d}
              className={`ds-button-secondary ds-focus !px-3 !py-2 text-xs ${device === d ? "!border-sand !text-sand" : ""}`}
              onClick={() => setDevice(d)}
            >
              {t(`devices.${d}`)}
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("language")} className="flex gap-1">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={editLocale === l}
              className={`ds-button-secondary ds-focus !px-3 !py-2 text-xs uppercase ${editLocale === l ? "!border-sand !text-sand" : ""}`}
              onClick={() => setEditLocale(l)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <button type="button" className="ds-button-secondary ds-focus !px-3 !py-2 text-xs" onClick={undo} disabled={!past.length}>
            {t("undo")}
          </button>
          <button type="button" className="ds-button-secondary ds-focus !px-3 !py-2 text-xs" onClick={redo} disabled={!future.length}>
            {t("redo")}
          </button>
          <button type="button" className="ds-button-secondary ds-focus !px-3 !py-2 text-xs" onClick={() => setFit((v) => !v)}>
            {fit ? t("actualSize") : t("fitView")}
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/60" role="status">
            {dirty ? t("unsaved") : unpublished ? t("draftPending") : t("upToDate")}
          </span>
          <button type="button" className="ds-button-secondary ds-focus !py-2 text-xs" onClick={save} disabled={pending || !dirty}>
            {t("saveDraft")}
          </button>
          <button type="button" className="ds-button ds-focus !py-2 text-xs" onClick={publish} disabled={pending || (!dirty && !unpublished)}>
            {t("publish")}
          </button>
        </div>
      </div>

      {notice && (
        <p role="status" aria-live="polite" className={`text-sm ${notice.tone === "error" ? "text-red-300" : "text-sand"}`}>
          {notice.text}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[250px_minmax(0,1fr)_300px]">
        <aside className="order-2 grid content-start gap-3 xl:order-1" aria-label={t("elements")}>
          <input
            className="input-field !py-2"
            type="search"
            value={query}
            placeholder={t("search")}
            aria-label={t("search")}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="grid max-h-[60vh] gap-3 overflow-auto pr-1">
            {list.map((group) => (
              <section key={group.section} className="grid gap-1">
                <h3 className="section-label">{t(`sections.${group.section}`)}</h3>
                {group.items.map((element) => (
                  <button
                    key={element.key}
                    type="button"
                    aria-pressed={selected === element.key}
                    onClick={() => setSelected(element.key)}
                    className={`ds-focus truncate border px-2 py-1.5 text-left text-xs ${
                      selected === element.key ? "border-sand text-sand" : "border-white/10 text-white/70 hover:border-white/30"
                    }`}
                  >
                    {element.kind === "text"
                      ? doc.text[editLocale]?.[element.key] || defaults[editLocale][element.key]
                      : t(`images.${element.key}`)}
                  </button>
                ))}
              </section>
            ))}
          </div>
          <p className="text-xs text-white/40">{t("portfolioNote")}</p>
        </aside>

        <div className="order-1 min-w-0 xl:order-2">
          <div
            ref={stage}
            className={`relative h-[70vh] min-h-[420px] border border-white/10 bg-black/40 ${fit ? "overflow-hidden" : "overflow-auto"}`}
          >
            {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-white/50">{t("loadingPreview")}</p>}
            <div style={{ width: deviceWidth[device] * scale, height: frameHeight * scale, margin: "0 auto" }}>
              <iframe
                key={editLocale}
                ref={frame}
                title={t("previewTitle")}
                src={`/${editLocale}/site-preview`}
                className="block border-0 bg-black"
                style={{
                  width: deviceWidth[device],
                  height: frameHeight,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                }}
              />
            </div>
          </div>
        </div>

        <aside className="order-3 grid content-start gap-4" aria-label={t("inspector")}>
          {selectedElement ? (
            <>
              <Inspector
                element={selectedElement}
                layout={doc.layout}
                device={device}
                text={doc.text[editLocale]?.[selectedElement.key] ?? ""}
                originalText={defaults[editLocale][selectedElement.key] ?? ""}
                imageUrl={imageValue(selectedElement.key)}
                originalImage={imageDefaults[selectedElement.key] ?? ""}
                onRule={(patch) => commit(withRule(doc, selectedElement.key, device, patch), `rule:${selectedElement.key}:${device}:${Object.keys(patch).join()}`)}
                onText={(value) => setText(selectedElement.key, value)}
                onImage={(value) => setImage(selectedElement.key, value)}
                onReset={() => resetElement(selectedElement.key)}
              />
              {imageInvalid && <p className="text-xs text-red-300">{t("imageInvalid")}</p>}
            </>
          ) : (
            <p className="text-sm text-white/50">{t("selectPrompt")}</p>
          )}

          <section className="grid gap-2 border-t border-white/10 pt-4" aria-label={t("history")}>
            <h3 className="section-label">{t("history")}</h3>
            {state.versions.length === 0 && <p className="text-xs text-white/40">{t("noHistory")}</p>}
            {state.versions.map((version) => (
              <div key={version.id} className="flex items-center justify-between gap-2 text-xs text-white/60">
                <time dateTime={version.createdAt}>
                  {format.dateTime(new Date(version.createdAt), { dateStyle: "medium", timeStyle: "short" })}
                </time>
                <button type="button" className="ds-button-secondary ds-focus !px-2 !py-1 text-xs" onClick={() => restore(version.id)} disabled={pending}>
                  {t("restore")}
                </button>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
