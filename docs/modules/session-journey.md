# Recorrido privado de la sesión

Primer módulo de acompañamiento del cliente antes de la entrega. El fotógrafo activa un recorrido por sesión, elige Preparación / La sesión / Edición y añade una nota personal, el próximo paso y una fecha orientativa opcional. Se edita dentro del detalle de sesión, sin sustituir sus herramientas actuales.

El portal incluye una sección «Mi sesión» con etapas accesibles, indicaciones y fecha orientativa. Entregar la galería activa automáticamente «Tu galería» y confirmar la selección activa «Selección confirmada». Esa última etapa no significa que exista un álbum impreso o enviado. Las fechas pasadas se muestran como estimaciones que requieren actualización, sin cuenta atrás ni promesa de cumplimiento.

## Privacidad y compatibilidad

- Migración aditiva `20261205010000_session_journey`; 15 migraciones en total. Los proyectos existentes empiezan con `journeyVisible=false`.
- Compartir el recorrido permite leer únicamente título, fecha, etapa y textos expresamente destinados al cliente. No comparte fotos, notas internas, contactos, claves ni datos de otros clientes.
- La consulta exige CLIENT propietario y excluye sesiones archivadas o caducadas. La entrega de fotos mantiene sus permisos independientes.
- Guardado exclusivo ADMIN con sesión verificada, origen exacto y validación de fase, longitudes y fecha de calendario. No permite fijar estados finales mediante el formulario.
- Textos planos escapados por React; no HTML ni enlaces interpretados. Nota hasta 2000 caracteres; próximo paso hasta 600.
- Retirar la visibilidad oculta el recorrido en nuevas consultas; no revoca galerías ya entregadas ni altera selecciones existentes.
- ES/EN/FR y navegación por anclas con foco, manteniendo las otras secciones del cliente.

## Verificación

`tests/session-journey.test.ts` cubre opt-in, límites, calendario, fases y separación de permisos. La CI incorpora estas pruebas y amplía `tests/admin-docker-smoke.mjs` con guardado real del Server Action, rechazo anónimo/CLIENT/origen ajeno, aislamiento entre clientes, escape de texto, protección de borradores, archivo, caducidad y retirada de publicación.

No incluye reservas, mensajes automáticos, cuestionarios, notificaciones ni pagos. La fecha es manual y orientativa. El fotógrafo mantiene el contenido y la etapa previos a la entrega.

Publicado el 05/12/2026 en Hostinger, build `01a243bb-a845-7037-b52b-6139e6117bf6`, commit funcional `3102d00`. CI `47458180086` correcta. Seis pruebas de reglas y 18 comprobaciones en Hostinger aprobadas; evidencia en `docs/verification/session-journey-2026-12-05.json`. Fixtures retiradas.
