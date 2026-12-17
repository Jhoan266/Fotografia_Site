# Estudio de contenido de Fotografia

El estudio se agrega en /es/studio, /en/studio y /fr/studio. El administrador
encuentra el acceso en la barra lateral de su panel. La cuenta ADMIN representa
al propietario. Puede habilitar cuentas individuales existentes como
disenadores desde el apartado Acceso de disenadores del estudio.

## Uso

1. Elige el idioma y modulo. Los campos corresponden a las secciones existentes
   de la portada. Busca por etiqueta y edita texto, imagen, texto alternativo,
   datos de contacto, SEO o fuentes aprobadas.
2. Guarda el borrador o pulsa Guardar y ver cambios. El guardado compara la
   revision del editor con la del servidor. Si hay conflicto, el texto pendiente
   permanece en el navegador. Descargar cambios genera una copia JSON local.
3. Revisa la misma portada con borradores en escritorio, tablet y movil.
4. El propietario publica la revision guardada. Recuperar una version del
   historial crea un borrador y requiere publicar despues para cambiar la web.

Cada idioma guarda borrador y publicacion por separado. El historial muestra
las 50 entradas recientes y conserva las anteriores en PostgreSQL. Los cambios
de publicacion se leen sin cache en las siguientes solicitudes.

## Biblioteca

En Imagenes puedes subir JPEG, PNG o WebP de hasta 10 MiB y 64 megapixeles.
El servidor corrige orientacion y genera WebP sin metadatos. Copia la direccion
de la carga al campo de imagen correspondiente y guarda el modulo.

Las imagenes del borrador requieren sesion del estudio. Cuando el propietario
publica un modulo de imagenes que referencia una carga, la web puede mostrarla
publicamente. La biblioteca editorial y la boveda del cliente usan rutas y
permisos separados. Las 50 cargas recientes se muestran como accesos rapidos.

## Recorrido y lanzamiento

Presentar web abre la portada con el borrador y permite usar los filtros y
fichas del portafolio. Incluye muestras con busqueda, favoritas y seleccion
en memoria, y un formulario que valida datos ficticios. El recorrido exige
sesion y bloquea enlaces externos y envios reales. El menu permite volver al
editor y usar pantalla completa.

Publicacion del sitio permite elegir Web completa o Proximamente y habilitar
el contacto con un control independiente. La vista privada muestra la web
completa aunque la portada publica este en Proximamente.

## Despliegue y verificacion

Aplica prisma migrate deploy antes de iniciar la version. build:hostinger ya
incluye ese paso. La base y los archivos editoriales se incluyen en las copias
existentes de PostgreSQL y del almacenamiento.

tests/admin-docker-smoke.mjs cubre cuentas distintas, borrador privado,
publicacion autorizada, conflictos concurrentes, restauracion, imagenes privadas,
modo de lanzamiento y cabeceras de previsualizacion, junto con los paneles
actuales. Se necesitan las credenciales ficticias y Docker aislado descritos en
README.md. El documento CASALTO se adapta a las secciones de esta web, usando
PostgreSQL como almacen editorial.

## Estructura del estudio (estilo panel de Casalto)

`/es/studio` abre una vista general con las páginas y los ajustes. Cada página
(Inicio, Servicios, Portafolio, Sobre mí, Proceso, Contacto) y cada ajuste se
edita a pantalla dividida: formulario a la izquierda y **vista previa en
directo** a la derecha (Ordenador 1440, Tablet 820, Móvil 390; ver al 100 % o
encajar). Pulsar un texto o una foto en la vista previa abre su campo, y lo que
se escribe se ve al instante sin guardar. Pestañas por página: **Textos e
imágenes**, **Apariencia** e **Historial**. Una barra fija permite **Guardar
borrador** y, al propietario, **Publicar**. Las cuentas de diseñador se habilitan
desde la vista general.

Los colores del estudio salen de variables CSS (`.st-root` en
`src/app/studio.css`) con la paleta verde y crema de la web.

## Apariencia (diseño visual por elemento)

La pestaña Apariencia de cada página permite ajustar cada elemento de la portada
sin cambiar sus textos ni fotografías, que se siguen editando en la pestaña de
textos. Por elemento: tamaño, interlineado, alineación, fuente, color, cursiva,
ancho, posición (X/Y, también arrastrando sobre la vista previa) y, en
fotografías, alto, ajuste (`cover`/`contain`) y punto de enfoque. Los valores se
definen por dispositivo (tablet hereda del computador y móvil de tablet). Hay
deshacer, rehacer y restablecer elemento. El archivo original de cada fotografía
no se modifica.

Se guarda en un módulo propio (`layout`, JSON validado en servidor: sin CSS, HTML
ni selectores libres; solo claves declaradas en `src/modules/editorial/design.ts`
y rangos fijos). Tiene su propio borrador, publicación e historial, y «Publicar»
en una página publica sus textos y su apariencia. La portada pública genera el
CSS únicamente para esas claves. La vista previa solo acepta mensajes del mismo
origen y de la ventana que la contiene y no guarda ni publica nada por sí sola.

Para añadir un elemento: marcarlo con `data-design-key` en la portada y
declararlo en `designElements`. `tests/editorial-design.test.ts` comprueba que
todos los elementos declarados existen en el marcado. No requiere migración.

## Paleta de colores (web y paneles)

`/es/studio?module=palette` permite cambiar los colores de **toda la web y de los
paneles** (estudio, administración y galerías de clientes) desde seis roles: fondo
claro, color principal, color secundario, acento, texto secundario y líneas, y fondo
oscuro de paneles. Hay paletas listas y «Original» por rol. El cambio se ve al
instante en el propio estudio y en la vista previa, y solo llega a la web pública al
publicar. Es un ajuste global: se guarda una sola vez (idioma `es`) y vale para
todos los idiomas, con su propio borrador, historial y publicación.

Cómo funciona: cada color de las hojas de estilo es `var(--c-<hex>, <hex>)` (con el
valor original como respaldo) y `src/modules/palette/catalog.json` asigna cada color
a un rol. Al cambiar un rol, cada color de su familia se desplaza en OKLab lo mismo
que se movió el rol, conservando sus matices y contrastes. La paleta publicada se
sirve en `/palette.css` (vacío si no se personalizó) y el borrador solo se aplica
dentro del estudio y la vista previa. Los rojos de errores y avisos no cambian. Los
colores de marca de Tailwind (`sand`, `ink`, `mist`, `paper`) siguen la misma paleta.

Seguridad y legibilidad: el servidor solo acepta seis valores `#rrggbb` y rechaza
paletas ilegibles (contraste mínimo 4,5:1 entre fondo claro y principal/oscuro, 3:1
del acento sobre el fondo oscuro); otros avisos no impiden guardar.

Al escribir CSS nuevo con colores, ejecutar `npx tsx scripts/palette-build.ts`
(idempotente) para que sigan la paleta; `tests/palette.test.ts` falla si queda algún
color sin envolver.
