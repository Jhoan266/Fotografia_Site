"use client";
import { paletteIssues, type PaletteValues } from "@/modules/palette/palette";
import { presets, roleDefaults, roles } from "@/modules/palette/roles";

const hex = /^#[0-9a-f]{6}$/i;

export function PaletteForm({ values, onChange }: { values: Record<string, string>; onChange: (next: Record<string, string>) => void }) {
  const complete = roles.every((r) => hex.test(values[r.key] ?? ""));
  const issues = complete ? paletteIssues(values as unknown as PaletteValues) : [];
  const set = (key: string, value: string) => onChange({ ...values, [key]: value });
  return (
    <>
      <p className="st-eyebrow">Diseño global</p>
      <h2>Paleta de colores</h2>
      <p style={{ color: "var(--st-muted)", fontSize: 14 }}>
        Cambia los colores de toda la web y de los paneles (estudio, administración y galerías de clientes). Verás el resultado al instante aquí y en la vista previa;
        solo cambia la web pública al publicar.
      </p>
      <div role="group" aria-label="Paletas listas" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        {presets.map((preset) => (
          <button key={preset.name} type="button" className="st-btn ghost small" onClick={() => onChange({ ...preset.values })}>
            <span aria-hidden style={{ display: "inline-flex", gap: 2 }}>
              {[preset.values.paper, preset.values.forest, preset.values.accent].map((c) => (
                <i key={c} style={{ width: 10, height: 10, borderRadius: 2, background: c, border: "1px solid #0003" }} />
              ))}
            </span>
            {preset.name}
          </button>
        ))}
      </div>
      {roles.map((role) => {
        const value = values[role.key] ?? roleDefaults[role.key];
        const valid = hex.test(value);
        return (
          <label key={role.key}>
            <span style={{ color: "var(--st-ink)", fontWeight: 500 }}>{role.label}</span>
            <span style={{ fontSize: 12.5 }}>{role.help}</span>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="color"
                aria-label={`Color: ${role.label}`}
                value={valid ? value : roleDefaults[role.key]}
                onChange={(e) => set(role.key, e.target.value)}
                style={{ width: 52, height: 40, padding: 2, border: "1px solid #c4d0b7", borderRadius: 4, background: "none", cursor: "pointer" }}
              />
              <input
                type="text"
                aria-label={`Código del color: ${role.label}`}
                aria-invalid={!valid || undefined}
                value={value}
                maxLength={7}
                spellCheck={false}
                onChange={(e) => set(role.key, e.target.value.startsWith("#") ? e.target.value : "#" + e.target.value)}
              />
              <button type="button" className="st-btn ghost small" disabled={value.toLowerCase() === roleDefaults[role.key]} onClick={() => set(role.key, roleDefaults[role.key])}>
                Original
              </button>
            </span>
          </label>
        );
      })}
      {!complete && <p style={{ color: "var(--st-danger)", fontSize: 13 }}>Cada color debe tener el formato #rrggbb.</p>}
      {issues.map((issue) => (
        <p key={issue.text} role="alert" style={{ color: issue.blocking ? "var(--st-danger)" : "#8a6a1c", fontSize: 13, marginTop: 10 }}>
          {issue.blocking ? "No se puede guardar: " : "Aviso: "}
          {issue.text}
        </p>
      ))}
    </>
  );
}
