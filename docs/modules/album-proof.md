# Revisión colaborativa de una maqueta de álbum

El fotógrafo prepara hasta veinte páginas (una o dos fotos activas por página) con un título y textos opcionales. Compartir crea una versión nueva e inmutable: no cambia las páginas de una versión anterior ni su aprobación. Las revisiones previas se conservan en DB; la interfaz muestra la última, sin historial navegable todavía.

El cliente ve la propuesta únicamente dentro de su galería entregada y no caducada. Puede recorrer páginas, comentar cada una y aprobar explícitamente esa versión. La aprobación bloquea comentarios; una nueva revisión necesita otra aprobación y no hereda comentarios de la anterior. Acceso directo desde la cabecera de galería. Las fotografías usan las vistas grandes protegidas existentes.

Guardado exclusivo ADMIN y revisión exclusiva CLIENT propietario, con origen obligatorio, cuerpos acotados, límites de frecuencia, comprobación de fotos activas y bloqueo transaccional de Project. Las revisiones obsoletas devuelven conflicto; imágenes en papelera/ajenas nunca se muestran, y si falta alguna no se puede aprobar. Las imágenes de una propuesta se intersectan con las fotos autorizadas al renderizar. Textos escapados, sin HTML interpretado.

Migración aditiva 20261206020000_album_proof, número 18. AlbumProof y AlbumProofComment con RLS y relaciones de borrado en cascada. No modifica fotos, permisos, pedidos ni selecciones. Hasta 200 comentarios por versión, 1000 caracteres por comentario, 500 por texto de página.

Es una maqueta digital de revisión, no un diseñador de imprenta, pedido, cobro ni promesa de producción/envío. Crear una propuesta en un borrador no publica la galería. No se crean álbumes automáticamente sin fotografías ni una propuesta preparada por el fotógrafo.

Pruebas: tests/album-proof.test.ts y flujo ampliado en tests/admin-docker-smoke.mjs para propiedad, origen, publicación, comentarios, aprobación idempotente, conflicto concurrente, conservación de aprobaciones, versiones obsoletas y caducidad.

Validación 06/12/2026: CI 47703749172 completa (verify, restore, app-smoke), cuatro pruebas de reglas y 34 controles en Hostinger correctos. Build 01a24d42-7b0e-70c7-bc9e-04a4af67829c completado; commit funcional e6a6e0d. Datos temporales retirados. Evidencia: docs/verification/album-proof-2026-12-06.json. Revisión visual escritorio/móvil pendiente por indisponibilidad del visor; SSR ES/EN/FR sí comprobado.
