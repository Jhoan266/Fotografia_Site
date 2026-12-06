# Mosaico responsive del portafolio

PR #55 sobre `client/album-proof` (#54); rama `marketing/portfolio-masonry`, commit funcional `9e2fa31`. Sustituye la cuadrícula de filas fijas por columnas masonry, con altura de tarjeta según su encuadre (`wide`, `normal`, `tall`). Cada filtro usa hasta tres columnas según el número de fotos. En móvil se adapta a dos columnas y, bajo 380 px, a una. Mantiene todas las fotos; no hay límite que oculte contenido.

Validación: `npm run typecheck`, `npm run lint`, CI 47705478293 (verify/restore/app-smoke). Desplegado en Hostinger mediante `fotografia_20261206_portfolio_masonry.zip`, build `01a24d52-d695-70cb-b4b6-f3cf18997554`. La web respondió HTTP 200 y sirvió el mosaico SSR y sus reglas CSS para tres/dos/una columna. Revisión visual manual pendiente por indisponibilidad de la automatización del navegador.
