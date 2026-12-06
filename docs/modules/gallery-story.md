# Presentación narrativa de la entrega

El fotógrafo activa una presentación opcional desde el detalle de sesión: título (140 caracteres), introducción personal (2000) y hasta ocho fotografías con pie opcional (240). Puede ordenar o retirar imágenes sin modificar el orden ni eliminar fotos de la galería. Para activarla se exige una introducción y al menos una imagen.

La galería del cliente presenta esa introducción y un recorrido manual por la selección, con botones anterior/siguiente y contador accesible. No hay reproducción automática, audio, pantalla obligatoria ni bloqueo de acceso a la galería completa. Las imágenes se muestran completas, sin recorte, mediante la ruta de vista previa grande ya protegida; se mantienen marcas de agua y permisos de descarga.

## Seguridad

- Guardado exclusivo ADMIN verificado y origen obligatorio válido. JSON limitado a 24 KiB y 15 segundos; 60 peticiones/minuto por administrador.
- Validación de tipos, longitudes, identificadores duplicados y máximo de imágenes. Todas deben pertenecer a la sesión y estar fuera de la papelera.
- Revisión optimista y bloqueo transaccional de Project: dos guardados sobre la misma revisión no se sobrescriben.
- Al renderizar se intersecta de nuevo la selección con las fotos autorizadas de la galería: referencias obsoletas, ajenas o en papelera nunca se entregan. Si no queda ninguna imagen, se omite la presentación.
- La autorización de la galería se comprueba antes de renderizar la presentación. Compartir un recorrido previo no expone esta entrega.
- Textos planos escapados; no HTML, enlaces interpretados ni carga de recursos externos a partir del contenido.

Migración aditiva `20261206010000_gallery_story`, número 17. Campos Project.storyEnabled=false, storyTitle, storyIntro, storyItems y storyVersion. No activa presentaciones anteriores, no modifica archivos ni cambia el estado de entrega.

Pruebas: `tests/gallery-story.test.ts` y ampliación de `tests/admin-docker-smoke.mjs` para origen/permisos, fotos ajenas/papelera, límites, publicación/caducidad, texto escapado, conflictos y retirada. ES/EN/FR. La revisión visual del cuestionario #52 seguía pendiente por fallo del visor al iniciar este módulo.

Publicado el 06/12/2026: build `01a24d2b-70d6-705e-901b-64a8ff7d8e7e`, commit funcional `a185182`. CI `47701158138` y 25 controles en Hostinger correctos. Evidencia: `docs/verification/gallery-story-2026-12-06.json`. Fixtures retiradas. Revisión visual y navegación gráfica pendientes por fallo del visor; no se certifica apariencia móvil/escritorio.
