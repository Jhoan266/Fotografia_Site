"use client";
import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { designByKey } from "@/modules/editorial/design";
import { entryByKey, studioEntries } from "@/modules/editorial/pages";
import { fieldLabel, locales, type ModuleKey } from "@/modules/editorial/schema";
import { moduleElements, selectionId, type CanvasSelection } from "@/modules/editorial/canvas";

export function StudioNav({ locale, owner, selection, pinned, onPin, onClose, onSelect, team }: {
  locale: string;
  owner: boolean;
  selection: CanvasSelection;
  pinned: boolean;
  onPin: () => void;
  onClose: () => void;
  onSelect: (selection: CanvasSelection) => void;
  team: ReactNode;
}) {
  const tree = useRef<HTMLElement>(null);
  const current = selectionId(selection);

  useEffect(() => {
    const row = tree.current?.querySelector('[aria-current="true"]');
    for (let parent = row?.parentElement; parent && parent !== tree.current; parent = parent.parentElement) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
    }
  }, [current]);

  function row(target: CanvasSelection, label: string) {
    return (
      <button
        key={selectionId(target)}
        type="button"
        aria-current={current === selectionId(target) ? "true" : undefined}
        onClick={() => onSelect(target)}
      >
        {label}
      </button>
    );
  }

  function branch(module: ModuleKey) {
    const entry = entryByKey.get(module)!;
    return (
      <details className="st-tree-branch" key={module}>
        <summary>{entry.label}</summary>
        <div>
          {row({ module }, `Ajustes de ${entry.label}`)}
          {moduleElements(locale, module).map((target) => row(
            target, designByKey.get(target.key ?? "")?.label ?? fieldLabel(target.content!.field),
          ))}
        </div>
      </details>
    );
  }

  return (
    <>
      <div className="st-drawer-head">
        <h2 id="st-structure-title">Estructura</h2>
        <button type="button" className="st-canvas-button" aria-pressed={pinned} onClick={onPin}>{pinned ? "Desfijar" : "Fijar"}</button>
        <button type="button" className="st-canvas-button st-icon" aria-label="Cerrar estructura" onClick={onClose}>×</button>
      </div>
      <div className="st-tree-scroll">
        <nav ref={tree} className="st-tree" aria-label="Estructura de la web">
          <h3>Páginas</h3>
          <details open>
            <summary>Portada</summary>
            <div className="st-tree-page">
              {branch("nav")}
              {studioEntries.filter(({ group }) => group === "pages").map(({ key }) => branch(key))}
              {branch("footer")}
            </div>
          </details>
          <h3>Ajustes globales</h3>
          {studioEntries.filter(({ group, key }) => group === "settings" && key !== "nav" && key !== "footer").map(({ key, label }) => key === "media" || key === "channels" ? branch(key) : row({ module: key }, label))}
        </nav>
        {team}
      </div>
      <div className="st-workspace-links">
        <div aria-label="Idioma del contenido" role="group">
          {locales.map((language) => <Link key={language} href={`/${language}/studio?module=${selection.module}`} aria-current={language === locale ? "true" : undefined}>{language.toUpperCase()}</Link>)}
        </div>
        <Link href={`/${locale}/studio/present`}>Presentar web</Link>
        <Link href={`/${locale}`}>Web publicada</Link>
        <Link href={`/${locale}/${owner ? "admin" : "app"}`}>Volver al panel</Link>
      </div>
    </>
  );
}
