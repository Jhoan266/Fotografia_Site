"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { changeEditorial } from "@/modules/editorial/actions";
import { DesignInspector } from "./DesignInspector";
import {
  deviceWidth,
  designByKey,
  designElements,
  devices,
  layoutFromValue,
  sectionLabels,
  type Device,
  type Layout,
  type Rule,
  type Section,
} from "@/modules/editorial/design";

type History = { id: string; revision: number; action: string; date: string };
const deviceLabel: Record<Device, string> = { desktop: "Computador", tablet: "Tablet", mobile: "Móvil" };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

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

export function VisualDesigner({
  locale,
  initial,
  revision: initialRevision,
  owner,
  history,
}: {
  locale: string;
  initial: string;
  revision: number;
  owner: boolean;
  history: History[];
}) {
  const start = useMemo(() => layoutFromValue(initial) ?? {}, [initial]);
  const [layout, setLayout] = useState<Layout>(start);
  const [saved, setSaved] = useState<Layout>(start);
  const [revision, setRevision] = useState(initialRevision);
  const [past, setPast] = useState<Layout[]>([]);
  const [future, setFuture] = useState<Layout[]>([]);
  const [device, setDevice] = useState<Device>("desktop");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [fit, setFit] = useState(true);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState({ width: 900, height: 640 });

  const frame = useRef<HTMLIFrameElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const coalesce = useRef<{ tag: string; at: number } | null>(null);
  const dragBase = useRef<Layout | null>(null);
  const dirty = !same(layout, saved);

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
      const data = event.data as { source?: string; type?: string; key?: unknown; x?: unknown; y?: unknown; final?: unknown };
      if (data?.source !== "site-design") return;
      if (data.type === "ready") setReady(true);
      if (data.type === "select" && typeof data.key === "string" && designByKey.has(data.key)) setSelected(data.key);
      if (data.type === "move" && typeof data.key === "string" && designByKey.has(data.key) && typeof data.x === "number" && typeof data.y === "number") {
        const clamp = (n: number) => Math.max(-1600, Math.min(1600, Math.round(n)));
        if (!dragBase.current) dragBase.current = layoutRef.current;
        const next = withRule(layoutRef.current, data.key, deviceRef.current, { x: clamp(data.x), y: clamp(data.y) });
        if (data.final) {
          const base = dragBase.current;
          dragBase.current = null;
          setPast((p) => [...p.slice(-99), base]);
          setFuture([]);
        }
        setLayout(next);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const post = useCallback((message: Record<string, unknown>) => {
    frame.current?.contentWindow?.postMessage({ source: "site-design", ...message }, window.location.origin);
  }, []);
  useEffect(() => {
    if (ready) post({ type: "layout", layout, device });
  }, [layout, device, ready, post]);
  useEffect(() => {
    if (ready) post({ type: "select", key: selected });
  }, [selected, ready, post]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => setStage({ width: node.clientWidth, height: node.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const leave = (event: MouseEvent) => {
      if ((event.target as Element).closest("a") && !confirm("Hay cambios sin guardar. ¿Salir del diseño?"))
        event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [dirty]);

  async function act(action: "save" | "publish" | "restore", historyId?: string) {
    setBusy(true);
    try {
      const result = await changeEditorial({
        locale,
        module: "layout",
        revision,
        action,
        values: { layout: JSON.stringify(layout) },
        historyId,
      });
      if (!result.ok) {
        setStatus(result.error ?? "No se pudo guardar.");
        return;
      }
      setRevision(result.revision!);
      if (action === "restore") {
        location.reload();
        return;
      }
      if (action === "save") setSaved(layout);
      setStatus(action === "publish" ? "Diseño publicado." : "Borrador guardado.");
    } catch {
      setStatus("No se pudo conectar. Tus cambios siguen aquí.");
    } finally {
      setBusy(false);
    }
  }

  const scale = fit ? Math.min(1, (stage.width - 2) / deviceWidth[device]) : 1;
  const frameHeight = Math.max(420, stage.height) / scale;
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (Object.keys(sectionLabels) as Section[])
      .map((section) => ({
        section,
        items: designElements.filter(
          (e) => e.section === section && (!needle || e.label.toLowerCase().includes(needle) || sectionLabels[section].toLowerCase().includes(needle)),
        ),
      }))
      .filter((g) => g.items.length);
  }, [query]);
  const element = selected ? designByKey.get(selected) : undefined;
  const toggle = "btn-ghost !px-3 !py-2 text-xs";
  const pressed = "!border-sand !text-sand";

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Dispositivo" className="flex gap-1">
          {devices.map((d) => (
            <button key={d} type="button" aria-pressed={device === d} className={`${toggle} ${device === d ? pressed : ""}`} onClick={() => setDevice(d)}>
              {deviceLabel[d]}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <button type="button" className={toggle} onClick={undo} disabled={!past.length}>
            Deshacer diseño
          </button>
          <button type="button" className={toggle} onClick={redo} disabled={!future.length}>
            Rehacer diseño
          </button>
          <button type="button" className={toggle} onClick={() => setFit((v) => !v)}>
            {fit ? "Ver al 100 %" : "Encajar vista"}
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-xs text-white/60" role="status">
            Revisión {revision} · {dirty ? "Cambios sin guardar" : "Guardado"} · {owner ? "Propietario" : "Diseñador"}
          </span>
          <button type="button" className="btn-primary !py-2 text-xs" disabled={busy || !dirty} onClick={() => void act("save")}>
            Guardar borrador
          </button>
          {owner && (
            <button
              type="button"
              className="btn-ghost !py-2 text-xs"
              disabled={busy || dirty || revision === 0}
              onClick={() => {
                if (confirm("¿Publicar este diseño en la web pública?")) void act("publish");
              }}
            >
              Publicar diseño
            </button>
          )}
        </div>
      </div>
      <p role="status" className="min-h-5 text-sm text-sand">
        {status}
      </p>

      <div className="grid gap-4 xl:grid-cols-[230px_minmax(0,1fr)_290px]">
        <aside className="order-2 grid content-start gap-3 xl:order-1" aria-label="Elementos">
          <input className="input-field !py-2" type="search" aria-label="Buscar elemento" placeholder="Buscar elemento" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="grid max-h-[60vh] gap-3 overflow-auto pr-1">
            {groups.map((group) => (
              <section key={group.section} className="grid gap-1">
                <h3 className="text-xs uppercase tracking-widest text-sand">{sectionLabels[group.section]}</h3>
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={selected === item.key}
                    onClick={() => setSelected(item.key)}
                    className={`ds-focus truncate border px-2 py-1.5 text-left text-xs ${selected === item.key ? "border-sand text-sand" : "border-white/10 text-white/70"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </section>
            ))}
          </div>
        </aside>

        <div className="order-1 min-w-0 xl:order-2">
          <div ref={stageRef} className={`relative h-[70vh] min-h-[420px] border border-white/20 bg-black/30 ${fit ? "overflow-hidden" : "overflow-auto"}`}>
            {!ready && <p className="absolute inset-0 grid place-items-center text-sm text-white/60">Cargando vista previa…</p>}
            <div style={{ width: deviceWidth[device] * scale, height: frameHeight * scale, margin: "0 auto" }}>
              <iframe
                ref={frame}
                title="Vista previa del diseño"
                src={`/${locale}/studio/present?frame=1&design=1`}
                sandbox="allow-same-origin allow-scripts"
                className="block border-0 bg-white"
                style={{ width: deviceWidth[device], height: frameHeight, transform: `scale(${scale})`, transformOrigin: "top left" }}
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-white/50">Pulsa un elemento para seleccionarlo y arrástralo para moverlo. Las excepciones de tablet y móvil se definen cambiando de dispositivo.</p>
        </div>

        <aside className="order-3 grid content-start gap-4" aria-label="Propiedades">
          {element ? (
            <DesignInspector
              element={element}
              layout={layout}
              device={device}
              locale={locale}
              onRule={(patch) => commit(withRule(layout, element.key, device, patch), `${element.key}:${device}:${Object.keys(patch).join()}`)}
              onReset={() => {
                const next = { ...layout };
                delete next[element.key];
                commit(next);
              }}
            />
          ) : (
            <p className="text-sm text-white/60">Selecciona un elemento en la vista previa o en la lista.</p>
          )}
        </aside>
      </div>

      <section className="ds-card space-y-4 p-5">
        <h2 className="font-display text-xl">Historial</h2>
        {!history.length && <p>Aún no hay revisiones.</p>}
        {history.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <span>
              Revisión {item.revision} ·{" "}
              {({ save: "Guardado", publish: "Publicación", restore: "Recuperación" } as Record<string, string>)[item.action] ?? item.action} · {item.date}
            </span>
            {owner && (
              <button
                className="btn-ghost"
                disabled={busy || dirty}
                onClick={() => {
                  if (confirm("¿Recuperar esta revisión como borrador?")) void act("restore", item.id);
                }}
              >
                Recuperar como borrador
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
