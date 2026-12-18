"use client";
import { useState } from "react";
import { designByKey, imageFields, type Device, type Layout, type Rule } from "@/modules/editorial/design";
import { entryByKey } from "@/modules/editorial/pages";
import { fieldLabel, photoShapes, portfolioTemplates, type ModuleKey, type Values } from "@/modules/editorial/schema";
import type { CanvasSelection } from "@/modules/editorial/canvas";
import { DesignInspector } from "./DesignInspector";
import { MediaLibrary } from "./MediaLibrary";
import { FontPicker, type Asset } from "./AssetPicker";
import { PhotoFields } from "./PhotoFields";
import { PaletteForm } from "./PaletteForm";

export type History = { id: string; revision: number; action: string; date: string };
export type InspectorTab = "content" | "appearance" | "history";
const actionLabel: Record<string, string> = { save: "Guardado", publish: "Publicación", restore: "Recuperación" };
const launchOptions: Record<string, [string, string][]> = {
  publicMode: [["live", "Web completa"], ["coming-soon", "Próximamente"]],
  contactEnabled: [["true", "Habilitado"], ["false", "Deshabilitado"]],
};

function ContentInput({ module, field, values, onChange }: {
  module: ModuleKey;
  field: string;
  values: Values;
  onChange: (module: ModuleKey, field: string, value: string) => void;
}) {
  const options = module === "launch" ? launchOptions[field]
    : field === "template" && module === "portfolio" ? portfolioTemplates
    : field.endsWith("Span") && module === "media" ? photoShapes : undefined;
  return (
    <label>
      <span>{fieldLabel(field)}</span>
      {options ? (
        <select value={values[field]} onChange={(event) => onChange(module, field, event.target.value)}>
          {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      ) : <textarea maxLength={4000} value={values[field]} onChange={(event) => onChange(module, field, event.target.value)} />}
    </label>
  );
}

export function StudioInspector(props: {
  selection: CanvasSelection;
  initialTab: InspectorTab;
  values: Record<string, Values>;
  revisions: Record<string, number>;
  history: Record<string, History[]>;
  owner: boolean;
  busy: boolean;
  dirty: boolean;
  layout: Layout;
  device: Device;
  pan: boolean;
  assets: Asset[];
  onClose: () => void;
  onPan: (active: boolean) => void;
  onChange: (module: ModuleKey, field: string, value: string) => void;
  onValues: (module: ModuleKey, values: Values) => void;
  onUpload: (asset: Asset) => void;
  onRule: (key: string, patch: Partial<Record<keyof Rule, unknown>>) => void;
  onReset: (key: string) => void;
  onRestore: (module: ModuleKey, id: string) => void;
  onPublish: (module: ModuleKey) => void;
  canPublish: (module: ModuleKey) => boolean;
  onStatus: (status: string) => void;
}) {
  const { selection, values, assets, onUpload, onChange } = props;
  const { module, content } = selection;
  const entry = entryByKey.get(module)!;
  const element = designByKey.get(selection.key ?? "");
  const photo = element ? imageFields[element.key] : content?.module === "media" && content.field.endsWith("Image") ? content.field.slice(0, -5) : undefined;
  const [historyOpen, setHistoryOpen] = useState(props.initialTab === "history");
  const [query, setQuery] = useState("");
  const heading = element?.label ?? (content ? fieldLabel(content.field) : entry.label);
  const historyModules: ModuleKey[] = entry.appearance ? [module, "layout", "media"] : [module];
  if (content && !historyModules.includes(content.module)) historyModules.push(content.module);
  const publishModules = content && content.module !== module ? [module, content.module] : [module];

  const input = (target: ModuleKey, field: string) => <ContentInput key={field} module={target} field={field} values={values[target]} onChange={onChange} />;
  return (
    <>
      <div className="st-drawer-head">
        <h2 id="st-inspector-title" tabIndex={-1}>Propiedades</h2>
        <button className="st-canvas-button st-icon" type="button" aria-label="Cerrar propiedades" onClick={props.onClose}>×</button>
      </div>
      <div className="st-inspector-scroll st-form">
        <div className="st-inspector-context">
          {(element || content) && <p>{entry.label}</p>}
          <h3>{heading}</h3>
          {historyOpen && <p>Revisión actual {props.revisions[module]}</p>}
          {module === "palette" && <p>Colores comunes a toda la web.</p>}
        </div>
        <button type="button" className="st-canvas-button" aria-expanded={historyOpen} aria-controls="st-inspector-history" onClick={() => setHistoryOpen(!historyOpen)}>
          {historyOpen ? "Volver a propiedades" : "Historial"}
        </button>
        {historyOpen ? (
          <div className="st-history" id="st-inspector-history">
            {historyModules.map((key) => (
              <section key={key}>
                <h4>{key === "layout" ? "Apariencia compartida" : entryByKey.get(key)?.label}</h4>
                {!props.history[key]?.length && <p>Aún no hay revisiones.</p>}
                {props.history[key]?.map((revision) => (
                  <div className="row" key={revision.id}>
                    <span>Revisión {revision.revision} · {actionLabel[revision.action] ?? revision.action} · {revision.date}</span>
                    {props.owner && <button type="button" className="st-btn ghost small" disabled={props.busy || props.dirty} onClick={() => props.onRestore(key, revision.id)}>Recuperar como borrador</button>}
                  </div>
                ))}
              </section>
            ))}
          </div>
        ) : element ? (
          <div className="st-appearance">
            <DesignInspector
              key={element.key + props.device}
              assets={assets}
              onUpload={onUpload}
              element={element}
              layout={props.layout}
              device={props.device}
              pan={props.pan}
              onPan={props.onPan}
              onRule={(patch) => props.onRule(element.key, patch)}
              onReset={() => props.onReset(element.key)}
            >
              {content && input(content.module, content.field)}
              {photo && (
                <PhotoFields photo={photo} values={values.media} assets={assets} onUpload={onUpload}
                  showShape={element.section === "portfolio"} onChange={(field, value) => onChange("media", field, value)} />
              )}
            </DesignInspector>
          </div>
        ) : photo ? (
          <PhotoFields photo={photo} values={values.media} assets={assets} onUpload={onUpload}
            showShape={false} onChange={(field, value) => onChange("media", field, value)} />
        ) : content ? input(content.module, content.field) : module === "palette" ? (
          <PaletteForm values={values.palette} onChange={(next) => props.onValues("palette", next)} />
        ) : (
          <>
            <label>
              <span>Buscar un ajuste</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            {Object.keys(values[module]).filter((field) => fieldLabel(field).toLowerCase().includes(query.trim().toLowerCase())).map((field) => (
              module === "design"
                ? <FontPicker key={field} label={fieldLabel(field)} value={values[module][field]} assets={assets} onUpload={onUpload} onChange={(font) => onChange(module, field, font ?? "inherit")} />
                : input(module, field)
            ))}
            {module === "media" && <MediaLibrary assets={assets.filter(({ mime }) => mime.startsWith("image/"))} onStatus={props.onStatus} />}
          </>
        )}
      </div>
      {props.owner && (
        <div className="st-inspector-actions">
          {publishModules.map((key) => (
            <button type="button" className="st-btn" key={key} disabled={props.busy || !props.canPublish(key)} onClick={() => props.onPublish(key)}>
              Publicar {entryByKey.get(key)?.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
