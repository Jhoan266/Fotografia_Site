# Cuestionario privado de preparación

El fotógrafo activa el cuestionario dentro del recorrido de una sesión. El cliente comparte expectativas (obligatorias), momentos importantes, estilo y dudas. Los textos se envían únicamente al pulsar Compartir, sin autosave, correo ni notificaciones. Cada campo admite 1200 caracteres.

Solo el propietario CLIENT puede guardar, con origen exacto y mientras el recorrido esté compartido, el cuestionario habilitado, la sesión en DRAFT, la fase en PREPARATION/SESSION y sin caducar. En edición o tras entregar queda en consulta; ocultar el recorrido, archivar o caducar impide su lectura desde el portal. Desactivar el cuestionario tampoco serializa respuestas al cliente; el fotógrafo conserva su revisión interna.

La revisión del fotógrafo aparece en el detalle de sesión con fecha y versión. No puede enviar respuestas en nombre del cliente. El control de versión y el bloqueo de la fila Project evitan sobrescribir una edición concurrente o de otra pestaña. Un conflicto exige refrescar antes de volver a guardar. Hay límite de 20 intentos válidos de formato por cliente/minuto. Los textos son planos, escapados, sin HTML ejecutable ni búsqueda de enlaces externos.

Migración aditiva `20261206000000_session_preparation` (16 en total): Project.preparationEnabled=false y SessionPreparation con RLS, relación de borrado en cascada y revisión. No modifica acceso a fotos ni publica galerías. No se activan cuestionarios en sesiones anteriores.

Pruebas: `tests/session-preparation.test.ts` y ampliación de `tests/admin-docker-smoke.mjs` para guardado real, aislamiento, revisión del fotógrafo, texto escapado, conflictos concurrentes y cierres. Traducciones ES/EN/FR.

Publicado el 06/12/2026: build `01a24d1e-90cf-72e7-8886-2d014fffaea2`, commit funcional `7019bee`. CI `47699674624` y 28 controles en Hostinger correctos. Evidencia: `docs/verification/session-preparation-2026-12-06.json`. Fixtures retiradas. Revisión visual pendiente porque el visor no arranca; no se ha certificado apariencia móvil/escritorio.
