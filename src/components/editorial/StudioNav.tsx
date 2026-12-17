"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

type Entry = { key: string; label: string; group: "pages" | "settings" };

export function StudioNav({ locale, entries, back, backLabel }: { locale: string; entries: Entry[]; back: string; backLabel: string }) {
  const params = useSearchParams();
  const current = params.get("module") ?? "";
  const [query, setQuery] = useState("");
  const needle = query.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const visible = entries.filter((e) => !needle || e.label.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(needle));
  const link = (href: string, label: string, active: boolean) => (
    <Link key={href} href={href} aria-current={active ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <>
      <input type="search" aria-label="Buscar una página o ajuste" placeholder="Buscar página o ajuste…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <nav className="st-nav" aria-label="Páginas de tu web">
        {link(`/${locale}/studio`, "Vista general", !current)}
        {(["pages", "settings"] as const).map((group) => {
          const items = visible.filter((e) => e.group === group);
          return items.length ? (
            <div key={group}>
              <h2>{group === "pages" ? "Páginas de la web" : "Marca y ajustes"}</h2>
              {items.map((e) => link(`/${locale}/studio?module=${e.key}`, e.label, current === e.key))}
            </div>
          ) : null;
        })}
        {!visible.length && <p style={{ padding: "8px 12px", fontSize: 13 }}>Sin resultados.</p>}
      </nav>
      <div className="st-langs" role="group" aria-label="Idioma">
        {["es", "en", "fr"].map((l) => (
          <Link key={l} href={`/${l}/studio${current ? `?module=${current}` : ""}`} aria-current={l === locale}>
            {l.toUpperCase()}
          </Link>
        ))}
      </div>
      <div className="st-side-foot">
        <Link href={`/${locale}/studio/present`}>Presentar web</Link>
        <Link href={`/${locale}`}>Ver web publicada</Link>
        <Link href={back}>{backLabel}</Link>
      </div>
    </>
  );
}
