"use client";

import { independentPhotos, photoValue } from "@/modules/editorial/design";
import { photoShapes, type Values } from "@/modules/editorial/schema";
import { AssetUpload, assetURL, type Asset } from "./AssetPicker";

export function PhotoFields({ photo, values, assets, onChange, onUpload, showShape }: {
  photo: string;
  values: Values;
  assets: Asset[];
  onChange: (field: string, value: string) => void;
  onUpload: (asset: Asset) => void;
  showShape?: boolean;
}) {
  const image = photo + "Image";
  const alt = photo + "Alt";
  const span = photo + "Span";
  const canInherit = Object.hasOwn(independentPhotos, photo);
  return (
    <fieldset className="st-photo-controls">
      <legend>Cambiar fotografía</legend>
      <label>
        <span>Elegir de la biblioteca</span>
        <select value={assets.some(({ id }) => assetURL(id) === values[image]) ? values[image] : ""} onChange={(event) => {
          if (event.target.value) onChange(image, event.target.value);
        }}>
          <option value="">Selecciona una fotografía…</option>
          {assets.filter(({ mime }) => mime.startsWith("image/")).map(({ id, filename }) => <option key={id} value={assetURL(id)}>{filename}</option>)}
        </select>
      </label>
      <AssetUpload kind="image" onUpload={(asset) => { onUpload(asset); onChange(image, assetURL(asset.id)); }} />
      <label>
        <span>Dirección de la foto</span>
        <input type="text" value={values[image] ?? ""} placeholder={photoValue(values, photo, "Image")} onChange={(event) => onChange(image, event.target.value)} />
      </label>
      <label>
        <span>Texto alternativo (español)</span>
        <input type="text" value={values[alt] ?? ""} placeholder={photoValue(values, photo, "Alt")} onChange={(event) => onChange(alt, event.target.value)} />
      </label>
      {(["En", "Fr"] as const).map((suffix) => (
        <label key={suffix}>
          <span>Texto alternativo ({suffix === "En" ? "English" : "Français"})</span>
          <input type="text" value={values[alt + suffix] ?? ""} placeholder="Vacío: se usa la traducción original o el español" onChange={(event) => onChange(alt + suffix, event.target.value)} />
        </label>
      ))}
      {photo === "logo" && values[image] && <button className="st-btn ghost small" type="button" onClick={() => onChange(image, "")}>Quitar logo y usar el nombre en texto</button>}
      {canInherit && values[image] && <button className="st-btn ghost small" type="button" onClick={() => onChange(image, "")}>Usar foto original</button>}
      {showShape && Object.hasOwn(values, span) && (
        <label>
          <span>Forma en el mosaico clásico y el muro</span>
          <select value={values[span]} onChange={(event) => onChange(span, event.target.value)}>
            {photoShapes.map(([id, name]) => <option value={id} key={id}>{name}</option>)}
          </select>
        </label>
      )}
    </fieldset>
  );
}
