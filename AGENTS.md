# Fotografía — instrucciones del proyecto

Aplicar las [instrucciones corporativas](../../../AGENTS.md) y la [política de contexto mínimo suficiente](../../../knowledge/protocols/POLITICA-CONTEXT-ENGINEERING.md): explorar solo archivos necesarios, reutilizar evidencias y pruebas vigentes, control de progreso de ~20 llamadas, traspasos breves y razonamiento medio habitual de Codex. Si no hay progreso verificable, detener la exploración y comunicar el bloqueo, tras llevar cualquier operación crítica iniciada a un punto seguro. Seguridad, calidad y puertas N3 se conservan íntegramente.

Consultar selectivamente el estado y documentación del módulo afectado y las notas aprobadas del Brain corporativo y de este proyecto, si están disponibles. Una consulta RAG solo si falta contexto relevante, por el alias autorizado `rag-fotografia` y el comando existente `forge-rag-ask --limit 3`; sin reintentos, datos sensibles ni otros ámbitos. No alterar permisos ni infraestructura para obtener contexto. Preservar todos los cambios previos del propietario; documentación y pruebas limitadas al alcance real.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
