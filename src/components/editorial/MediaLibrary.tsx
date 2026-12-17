"use client";
import { useState } from "react";

export function MediaLibrary({ assets, onStatus }: { assets: { id: string; filename: string }[]; onStatus: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/editorial/assets", { method: "POST", body });
      if (!response.ok) {
        onStatus("No se pudo subir la imagen. Usa JPEG, PNG o WebP, máximo 10 MiB.");
        return;
      }
      const data = await response.json();
      onStatus("Imagen subida. Copia esta dirección en el campo de la fotografía y guarda el borrador.");
      await navigator.clipboard.writeText(data.url).catch(() => undefined);
      setUrl(data.url);
    } catch {
      onStatus("No se pudo subir la imagen.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="st-panel st-panel-pad st-lib" style={{ marginTop: 22 }}>
      <h2 className="st-section-h" style={{ marginTop: 0 }}>Biblioteca de imágenes</h2>
      <input aria-label="Subir imagen editorial" disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void upload(e.target.files?.[0])} style={{ marginTop: 12 }} />
      {url && <input aria-label="Dirección de imagen subida" readOnly className="st-input" style={{ marginTop: 10 }} value={url} onFocus={(e) => e.target.select()} />}
      <ul>
        {assets.map((asset) => (
          <li key={asset.id}>
            <p style={{ margin: "0 0 4px", fontSize: 13 }}>{asset.filename}</p>
            <input readOnly aria-label={asset.filename} className="st-input" value={"/api/editorial/assets/" + asset.id} onFocus={(e) => e.target.select()} />
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 13, color: "var(--st-muted)" }}>Las imágenes se hacen públicas al publicar el módulo que las utiliza.</p>
    </section>
  );
}
