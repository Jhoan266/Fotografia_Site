# Diseño del sitio (editor visual de la portada)

Editor visual por elemento con borradores y publicación, sobre Next.js + Prisma. Ruta: `/{locale}/admin/site`.

## Qué permite
- Editar textos (es/en/fr), la fotografía principal y la de «Sobre mí» (URL https; vacío = original).
- Ajustar por elemento: tamaño, interlineado, alineación, fuente, color, cursiva, ancho/alto, desplazamiento X/Y, ajuste (`cover`/`contain`) y punto de enfoque. Valores por dispositivo (computador 1440, tablet 820, móvil 390); tablet hereda de computador y móvil de tablet.
- Seleccionar y arrastrar sobre la vista previa; deshacer/rehacer; restablecer elemento; ver al 100 % / encajar.
- Guardar = borrador. **Publicar** es la única acción que cambia la web pública. Historial de 20 publicaciones, recuperables como borrador. Control de revisión (conflicto si otra sesión cambió el borrador).

## Arquitectura
- `src/modules/site-design/`: `schema.ts` (elementos editables), `design.ts` (validación, herencia, CSS, textos), `queries.ts`, `actions.ts` (solo ADMIN).
- Documento JSON `{v, layout, text, images}` en `SiteDocument` (borrador + publicado + revisión) y `SiteDocumentVersion` (historial). Migración `20261217000000_site_design` (con RLS).
- Sin CSS/HTML libre: solo claves declaradas y rangos validados en servidor; el CSS se genera únicamente de ellas.
- Portada pública = `HomeView` con el diseño publicado (si la BD falla, usa el diseño original). Vista previa `/{locale}/site-preview` (solo ADMIN, noindex, `X-Frame-Options: SAMEORIGIN`; el resto sigue en `DENY`) con `PreviewBridge`, que solo acepta mensajes del mismo origen y de la ventana padre.
- Nuevos elementos: marcar con `data-design-key` y añadirlos a `schema.ts` (los textos deben existir en `messages/*.json`; lo comprueba `tests/site-design.test.ts`).

## Alcance
No incluye la galería del portafolio (se gestiona aparte), roles múltiples (solo ADMIN) ni subida de imágenes propias (URL https).

## Despliegue
Aplicar la migración (`prisma migrate deploy`, ya incluido en `build:hostinger`). Sin publicación, la web conserva exactamente su aspecto actual.
