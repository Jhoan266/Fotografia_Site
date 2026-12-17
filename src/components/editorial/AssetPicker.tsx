"use client";

import { useState } from "react";
import { fontCatalog, type FontId } from "@/modules/editorial/fonts";

export type Asset = { id: string; filename: string; mime: string };
export const assetURL = (id: string) => "/api/editorial/assets/" + id;

export function AssetUpload({ kind, onUpload }: { kind: "image" | "font"; onUpload: (asset: Asset) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("kind", kind);
      const response = await fetch("/api/editorial/assets", { method: "POST", body });
      if (!response.ok) throw new Error();
      onUpload(await response.json() as Asset);
    } catch {
      setError(kind === "font" ? "No se pudo subir la fuente. Usa un archivo WOFF2 de hasta 2 MiB." : "No se pudo subir la foto. Usa JPEG, PNG o WebP de hasta 10 MiB.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <label>
        <span>{kind === "font" ? "Subir fuente WOFF2" : "Subir fotografía"}</span>
        <input type="file" disabled={busy} accept={kind === "font" ? ".woff2" : "image/jpeg,image/png,image/webp"} onChange={(event) => {
          void upload(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
      </label>
      {busy && <p role="status">Subiendo…</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function FontPicker({ label, value, assets, onChange, onUpload }: {
  label: string;
  value: string;
  assets: Asset[];
  onChange: (font?: FontId) => void;
  onUpload: (asset: Asset) => void;
}) {
  const selected = ({ inherit: "", Georgia: "georgia", Arial: "arial", Verdana: "verdana" } as Record<string, string>)[value] ?? value;
  return (
    <>
      <label>
        <span>{label}</span>
        <select aria-label={label} value={selected} onChange={(event) => onChange((event.target.value || undefined) as FontId | undefined)}>
          <option value="">Original</option>
          {Object.entries(fontCatalog).map(([id, [name]]) => <option value={id} key={id}>{name}</option>)}
          {selected.startsWith("asset-") && !assets.some(({ id }) => "asset-" + id === selected) && <option value={selected}>Fuente seleccionada</option>}
          {assets.filter(({ mime }) => mime === "font/woff2").map(({ id, filename }) => <option value={"asset-" + id} key={id}>{filename}</option>)}
        </select>
      </label>
      <AssetUpload kind="font" onUpload={(asset) => { onUpload(asset); onChange(`asset-${asset.id}`); }} />
    </>
  );
}
