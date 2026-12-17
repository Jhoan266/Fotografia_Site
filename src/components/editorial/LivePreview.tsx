"use client";
import { forwardRef, useEffect, useRef, useState } from "react";
import { deviceWidth, devices, type Device } from "@/modules/editorial/design";

const labels: Record<Device, string> = { desktop: "Ordenador", tablet: "Tablet", mobile: "Móvil" };

export const LivePreview = forwardRef<
  HTMLIFrameElement,
  { locale: string; device: Device; onDevice: (d: Device) => void; ready: boolean; hint: string }
>(function LivePreview({ locale, device, onDevice, ready, hint }, frame) {
  const [fit, setFit] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 900, height: 640 });
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, []);
  const scale = fit ? Math.min(1, Math.max(1, size.width - 2) / deviceWidth[device]) : 1;
  const height = Math.max(420, size.height) / scale;
  return (
    <div className="st-panel st-preview">
      <div className="st-preview-bar">
        <div role="group" aria-label="Dispositivo" style={{ display: "flex", gap: 6 }}>
          {devices.map((d) => (
            <button key={d} type="button" className="st-btn ghost small" aria-pressed={device === d} onClick={() => onDevice(d)}>
              {labels[d]}
            </button>
          ))}
        </div>
        <button type="button" className="st-btn ghost small" onClick={() => setFit((v) => !v)}>
          {Math.round(scale * 100)} % · {fit ? "Ver al 100 %" : "Encajar vista"}
        </button>
      </div>
      <div ref={stage} className="st-stage" data-fit={fit}>
        {!ready && <p className="st-loading">Cargando vista previa…</p>}
        <div style={{ width: deviceWidth[device] * scale, height: height * scale, margin: "0 auto" }}>
          <iframe
            ref={frame}
            title="Vista previa de la página"
            src={`/${locale}/studio/present?frame=1&design=1`}
            sandbox="allow-same-origin allow-scripts"
            style={{ width: deviceWidth[device], height, transform: `scale(${scale})`, transformOrigin: "top left" }}
          />
        </div>
      </div>
      <p className="st-hint">
        {hint} · Vista en directo · {deviceWidth[device]} px
      </p>
    </div>
  );
});
