"use client";
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { deviceWidth, devices, type Device } from "@/modules/editorial/design";

const labels: Record<Device, string> = { desktop: "Ordenador", tablet: "Tablet", mobile: "Móvil" };

export const LivePreview = forwardRef<
  HTMLIFrameElement,
  { locale: string; device: Device; onDevice: (d: Device) => void; ready: boolean; hint: string; onLoad: () => void; tools: ReactNode }
>(function LivePreview({ locale, device, onDevice, ready, hint, onLoad, tools }, frame) {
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
  const scale = fit ? Math.min(1, Math.max(1, size.width) / deviceWidth[device]) : 1;
  const height = Math.max(1, size.height) / scale;
  return (
    <section className="st-live" id="st-canvas" tabIndex={-1} aria-label="Lienzo de la portada">
      <div className="st-live-tools">
        <div className="st-device-group" role="group" aria-label="Dispositivo">
          {devices.map((d) => (
            <button key={d} type="button" className="st-canvas-button" aria-pressed={device === d} onClick={() => onDevice(d)}>{labels[d]}</button>
          ))}
        </div>
        <div className="st-device-group" role="group" aria-label="Herramientas del lienzo">
          <button type="button" className="st-canvas-button" aria-pressed={!fit} aria-label={fit ? "Ver al cien por cien" : "Encajar vista"} onClick={() => setFit((v) => !v)}>{Math.round(scale * 100)} %</button>
          {tools}
        </div>
      </div>
      <div ref={stage} className="st-live-stage" aria-busy={!ready}>
        {!ready && <p className="st-loading">Cargando vista previa…</p>}
        <div className="st-paper" style={{ width: deviceWidth[device] * scale, height: height * scale }}>
          <iframe
            ref={frame}
            title="Vista previa de la página"
            src={`/${locale}/studio/present?frame=1&design=1`}
            sandbox="allow-same-origin allow-scripts"
            onLoad={onLoad}
            style={{ width: deviceWidth[device], height, transform: `scale(${scale})`, transformOrigin: "top left" }}
          />
        </div>
      </div>
      <div className="st-live-info"><span>{hint}</span><span>{deviceWidth[device]} px</span></div>
    </section>
  );
});
