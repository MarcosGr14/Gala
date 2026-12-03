# Gala · fases 0 a 7

La rama local `design/overhaul` parte de `6238862`. Desde la Fase 7,
`/#home` abre el diseño nuevo. `/?theme=v2#home` sigue siendo un
enlace válido. `/?theme=v1#home` abre el diseño clásico mientras ese
parámetro esté presente. La preferencia claro/oscuro se guarda en
`localStorage.gl_color` y, en su ausencia, sigue el modo del sistema.

## Fase 0

- Capturas iniciales en [before](before/) de las nueve vistas principales, la
  pantalla de acceso y ejemplos de perfiles y detalle de categoría.
- La captura inicial de Admin se conserva localmente. La pantalla de acceso
  se capturó con el build unificado en modo v1 y una API local de prueba.
- `npm test` y `npm run build` en verde antes de añadir el diseño.

## Fase 1

| CSS existente | Equivalencia activa en v2 |
|---|---|
| `--color-bg`, `--color-surface`, `--border` | `--gl-paper`, `--gl-card`, `--gl-line` |
| `--text-primary`, `--text-secondary` | `--gl-text`, `--gl-text-2` |
| `--color-primary`, `--color-primary-hover` | `--gl-accent-text` (`--gl-crimson` en claro), `--gl-crimson-hot` |
| `--color-daesang-bg`, `--color-daesang-text`, `--color-daesang-accent` | `--gl-ink-2`, `--gl-paper-light`, `--gl-gold` |
| `--pink`, `--cyan`, `--violet`, `--yellow`, `--color-secondary` | `--gl-rose`, `--gl-teal-soft`, `--gl-paper-2`, `--gl-gold-hi`, `--gl-teal` |
| `--font-body`, `--font-display` | `--gl-font-ui` (DM Sans), `--gl-font-serif` (Playfair Display). Archivo se usa vía `--gl-font-display` |
| `--radius-card`, `--shadow-card`, `--nav-height` | `--gl-radius-md`, `--gl-shadow-1`, `--gl-nav-height` |
| `--surface` en la cobertura de Admin | `--gl-card` |
| `.site-header`, `.brand`, `.header-edition`, `.site-footer`, `.tmdb-attribution` | Clases existentes con estilos v2 |
| `.cloud-sync-status` | Conserva el anuncio original. La cabecera y el pie reflejan el estado |
| `.page`, `.card-grid`, `.entity-grid`, `.award-card`, `.daesang`, `.modal`, `.entity-form`, `.autocomplete` | Clases existentes con alias de tema y ajustes de contraste |

El marco común usa Archivo en la marca y el menú móvil. Conserva DM Sans
para controles y Playfair Display para el catálogo. El único texto coreano
incorporado al marco es `시상식`, tomado del brief, con el subconjunto de tres
sílabas servido por Google Fonts y fallbacks locales. Ver las [capturas de
la vista previa](after/).

El Worker valida el login con una cookie firmada. Sin sesión el sitio consulta
el archivo público. Con sesión el cliente sincroniza Dexie con D1 mediante
revisiones y conserva el flujo de recuperación de conflictos. El marco
actualiza sus indicadores a partir del estado existente y conserva el botón
original de salida. El logout borra la cookie y ejecuta el retorno a Home del
servicio existente.

La importación de metadatos, el formato documental vinculado y la acreditación
de premios por subunidad forman parte del inventario protegido.

## Verificación

- 111 pruebas pasan. También pasan `npm run build` y `npm run build:unified`.
- En Chromium, el modo v2 cargó las nueve rutas principales y once detalles.
  Se comprobaron los anchos 360, 390, 430, 819, 820, 1099, 1100, 1366 y 1920
  px en Home, la navegación móvil con teclado, el tema persistente y el
  retorno a v1. La presentación conserva las flechas y Escape.
- En la API local de prueba, se confirmó el estado Synced en cabecera y pie,
  la ubicación de Sign out y el retorno a Home desde una URL sin parámetro.
  Con un parámetro `?theme=` en la URL, v1 y v2 cerraron la sesión y volvieron
  a mostrar el acceso en `#admin`. El comportamiento de salida se mantiene
  en el servicio existente.
- Quedan para revisión manual la autenticación y recuperación de conflictos
  contra un entorno autorizado, las operaciones de escritura y restauración,
  Safari/iOS, las fuentes con red lenta, Lighthouse móvil y la revisión del
  saludo en coreano previa a publicación.

## Fase 2 · Componentes base

- La guía se abre en `/?theme=v2&styleguide=1` sin fragmento en la URL.
  Usa resultados del archivo para mostrar las tarjetas. Los controles de
  ejemplo solo prueban la interfaz.
- Botones, etiquetas, tarjetas, diálogos, avisos y estados de carga y vacío
  reciben el nuevo estilo en v2. Las tarjetas mantienen el marco 4:3 y el
  encuadre de imagen completa. El botón de detalles de Daesang se sitúa
  debajo de la foto y abre los perfiles enlazados al resultado original.
- Las animaciones de carga y avisos respetan `prefers-reduced-motion`.
  Los efectos avanzados del brief siguen en sus fases correspondientes.
- En Chromium se comprobaron los temas claro y oscuro, 390 y 1366 px, los
  tres avisos, el cierre del diálogo con Escape y al pulsar fuera, y el
  retorno de foco. El recorrido de presentación con flechas y Escape
  también pasó. Los 75 resultados del año de la prueba seguían visibles
  tanto en v1 como en v2.
- Pruebas finales: 111 en verde, build estándar y unificado en verde. La
  comprobación de Safari/iOS y las escrituras de Admin quedan pendientes.
- Capturas: [guía de componentes](after/phase-2-components.jpg) y [diálogo
  de Daesang en móvil](after/phase-2-winner-mobile-dark.jpg).

## Fase 3 · Home y Gala

- Home destaca el Álbum del Año de la última edición cuando hay un ganador
  registrado. La banda de categorías se puede pausar. Las cifras, el
  carrusel y los rankings salen del archivo actual.
- Gala conserva los enlaces directos de cada edición. Los filtros por
  familia actúan sobre los premios regulares. El Daesang principal tiene
  un espacio propio y las tarjetas regulares mantienen un tamaño uniforme.
- La presentación ocupa la pantalla y mantiene los tres pasos por premio.
  Las flechas avanzan o retroceden. Escape cierra y devuelve el foco.
- Las fotos fuera de pantalla se solicitan al acercarse a ellas. Los
  rankings de Home se calculan al desplazarse hacia su sección. Los
  módulos de Admin y del editor se cargan al abrirlos.
- Vista previa local: `/?theme=v2#home` y `/?theme=v2#gala`.
  Capturas de [Home](after/phase-3-home-desktop.jpg) y
  [Gala móvil](after/phase-3-gala-mobile-dark.jpg).

### Verificación de la Fase 3

Pasaron 111 pruebas, el build estándar y el unificado. En Chromium se
comprobaron 360, 390, 430, 820 y 1366 px, la navegación del carrusel, los
rankings tras desplazarse, filtros, enlaces de edición y las teclas de
presentación. También se abrieron Register Award y el editor de grupos
con una sesión simulada y una copia pública de solo lectura.

Lighthouse 13.6.0, perfil móvil predeterminado, build unificado local
con gzip y una copia del archivo público:

| Pantalla | Rendimiento | LCP | CLS | Transferencia |
|---|---:|---:|---:|---:|
| Home | 86/100 | 3.2 s | 0 | 443 KiB |
| Gala | 87/100 | 3.2 s | 0.005 | 443 KiB |

Ambas pantallas alcanzan el mínimo de 85 de la fase. El LCP queda por
encima de los 2.5 s del brief. Pendientes de verificar en un entorno
autorizado: rendimiento de producción, Safari/iOS y guardado en Admin.

## Fase 4 · Perfiles, directorios, Categories y Records

- Los perfiles tienen cabecera editorial, métricas alineadas y una línea
  de tiempo que abre los premios de cada edición. Los resultados se toman
  del historial existente, incluidos los créditos del grupo y sus
  subunidades. Se conserva el acceso al editor.
- Los directorios usan tarjetas 3:4 con la foto completa, carga diferida
  y estadísticas al recibir foco o cursor. Los botones de filtro usan
  las mismas opciones del selector anterior y conservan el estado de
  búsqueda y ordenación.
- Categories muestra boletos con las reglas y el número de temporadas
  con resultados. El historial conserva su búsqueda, filtro y orden.
- Records añade accesos a Wins, Daesangs y Best season, barras relativas
  al máximo visible y etiquetas de empate. Los filtros caben en dos
  columnas en móvil y el buscador ocupa una fila completa.

Pasaron las 111 pruebas, el build estándar y el unificado. En Chromium
se comprobó el filtro de subunidades, la doble clasificación de
Take a Hike!, el modal por edición y su retorno de foco, el historial
de Best Documentary y la apertura del editor con una sesión simulada.
Se compararon las primeras 12 filas del ranking general en v1 y v2:
coincidieron posiciones y conteos. Quedan pendientes Safari/iOS y
las escrituras de Admin en un entorno autorizado.

Capturas: [directorio](after/phase-4-groups.jpg), [perfil](after/phase-4-profile.jpg),
[boletos](after/phase-4-categories.jpg) y [Records en móvil](after/phase-4-records-mobile.jpg).

## Fases 5 y 6 · Movimiento y Admin

- Telón saltable en la primera entrada a Home por sesión. Las transiciones
  de ruta no se ejecutan al abrir Admin. Los efectos viajan detrás de v2.
- Las tarjetas de Gala tienen un reverso con la edición y los nominados
  cuando el archivo los expone. El enlace a la categoría y el teclado se
  conservan. La inclinación se limita al puntero preciso.
- El diálogo de Daesang y la revelación en presentación usan telón y
  partículas breves. La tarjeta de premio se genera como PNG con los
  datos del resultado. Hay descarga cuando no existe el diálogo nativo
  para compartir archivos.
- Admin conserva su estructura. Se ajustaron la jerarquía de botones,
  las filas, los campos y los diálogos. La restauración existente sigue
  disponible en la edición local y mantiene la vista previa.
- En Chromium se verificaron el reverso y su retorno de foco, la
  descarga PNG, las flechas y Escape, Register Award a 390 px y la
  exportación de un respaldo de prueba. La vista de restauración mostró
  16 colecciones y la cancelación conservó el archivo. No se ejecutó una
  restauración real.
- Se comprobó la rama JavaScript de movimiento reducido para la entrada,
  el cambio de vista y las partículas. Falta medir cuadros por segundo
  en un móvil físico de gama media y probar el menú nativo de compartir
  en iOS y Android.

Evidencia: [tarjeta PNG](after/phase-5-award-card.png),
[Register Award en móvil](after/phase-6-register-mobile.jpg) y
[vista de restauración](after/phase-6-restore-preview.jpg).

Lighthouse móvil (build unificado local con gzip y archivo público) dio
92/100 en Home y 90/100 en Gala. El LCP fue 2.8 s en ambas vistas, frente
a la meta de 2.5 s. Pasaron las 111 pruebas, el build estándar y el
unificado. La rama de diseño sigue en vista previa local.

## Fase 7 · Limpieza y diseño predeterminado

- El diseño nuevo abre sin parámetros y conserva la preferencia
  claro/oscuro. `?theme=v2` sigue funcionando para enlaces previos.
  `?theme=v1` permite abrir el diseño clásico de forma explícita.
  La antigua bandera `gl_v2` ya no se consulta.
- Las hojas usan los tokens `--gl-*` directamente. Se retiraron los alias y
  los tokens sin referencias. El diseño clásico tiene sus propios valores
  de respaldo con esos mismos nombres.
- Directorios, perfiles, Categories y Records se cargan al abrirlos.
  En el build unificado, el JavaScript inicial pasó de 62.60 a 52.23 kB gzip
  y el CSS de 16.50 a 15.94 kB gzip.
- Pasaron 111 pruebas, el build estándar y el build unificado. En Chromium
  se verificaron el diseño predeterminado, la presentación por teclado,
  los directorios, los perfiles, Categories, Records y Admin. También
  se comprobó la apertura clásica y la persistencia del tema.
- El acceso desde GitHub Pages conserva la consulta y la ruta hash al
  redirigir a Cloudflare. Inicio anticipa la conexión al CDN de portadas.
- Quedan las comprobaciones de Safari/iOS, de compartir de forma nativa
  y de FPS en un móvil físico.

Lighthouse móvil local con el build unificado, v2 por defecto y gzip:
Home 94/100 (LCP 2.8 s, CLS 0.008), Gala 94/100 (LCP 2.8 s, CLS 0.005).
La meta de LCP de 2.5 s sigue pendiente.
