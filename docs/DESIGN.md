# GALA — Hall of Fame · Design Brief v1.0
**De:** Líder de diseño y frontend · **Para:** Equipo de desarrollo
**Estado de la web:** EN PRODUCCIÓN (`gala.marcos-gaitan.workers.dev`) · **Repo:** `github.com/MarcosGr14/Gala`
**Stack actual:** Vanilla JavaScript + Vite + Dexie/IndexedDB + Vitest. Routing por hash (`#home`, `#gala`, `#profile/song/<id>`…). Sincronización en la nube + login (se ve "Cloud archive · Synced" y "Sign out").

> Este documento es la única fuente de verdad visual. Si algo no está aquí, se pregunta antes de inventarlo.

---

## 0. Misión en una frase

Convertir Gala en **el portal oficial de premios del K-pop de Marcos**: la seriedad de los **Grammys**, la lectura de datos de **Billboard** y la energía pop de **MTV**, con alma coreana, juvenil, "pretty", minimalista y elegante.

**Palabras guía:** editorial · ceremonial · brillante · limpio · coreano · coleccionable.
**Palabras prohibidas:** genérico · "dashboard" · plantilla · neón gamer · gradiente morado-azul de IA · glassmorphism por todos lados.

---

## 1. Reglas de oro (no negociables)

1. **Cero funciones eliminadas.** Todo lo que el usuario puede hacer hoy debe seguir funcionando igual: crear/editar/archivar, Register Award, Gala con selector de año y modo presentación (← → y Esc), perfiles, Records, Admin, backups/restauración, sync, login, fallback de monogramas.
2. **No tocar la lógica.** Prohibido modificar `src/services`, `src/data`, esquema de Dexie (`KPopGalaDatabase`, schema v2), reglas de conteo (README § Counting rules) ni formato de backup. Todo el trabajo va en `src/css`, `src/components` (solo markup/clases/animación) y `src/views` (solo presentación).
3. **No romper rutas ni IDs.** Los hashes (`#home`, `#gala`, `#profile/...`) y los selectores que usan los tests (`test/`) se mantienen. Si hay que renombrar una clase, se deja la anterior como alias hasta la fase final.
4. **Cambio por fases, detrás de bandera.** Nada de "big bang". Ver § 12. Cada fase se despliega sola y es reversible.
5. **`npm test` y `npm run build` en verde en cada PR.**
6. **Accesibilidad intacta:** foco visible, navegación por teclado (autocomplete, diálogos, presentación), contraste AA mínimo, y `prefers-reduced-motion` respetado en TODA animación.
7. **Rendimiento:** LCP < 2.5 s en móvil, animaciones solo con `transform`/`opacity`, 60 fps, sin librerías pesadas. Presupuesto extra de JS para visuales: **≤ 60 KB gzip**.
8. **Imágenes externas pueden fallar.** El fallback (monograma) debe verse igual de premium que una foto real.

---

## 2. Auditoría de lo que existe (inventario que se debe conservar)

### 2.1 Navegación actual
`Home · Gala · Artists · Groups · Actors · Dramas · Categories · Records · Admin · Sign out` + sello "EST. 2024" + marca "KPOP GALA / HALL OF FAME" con estrella de 4 puntas + estado "Cloud archive · Synced".

### 2.2 Vistas y funciones
| Vista | Qué hace hoy | Mantener |
|---|---|---|
| **Home** | Hero "KPOP GALA Hall of Fame." con tarjeta destacada (spotlight: *Blue Valentine · Album of the Year · 2026*), "The latest chapter." (3 tarjetas recientes, enlace *View seasons*), "Top groups", récords, artistas top. **Todo sale de datos reales, no hay ganadores de ejemplo.** | Datos reales siempre |
| **Gala** | Selector de año, sección "Daesangs." (tarjetas oscuras con borde dorado), luego grilla de categorías por tipo (Music, Entertainment, Performance, Fashion…). Modo presentación con teclado. | Año, presentación, teclado |
| **Artists / Groups / Actors** | Directorios y perfiles; Legacy de grupo (directo + miembros elegibles, sin duplicar). | Reglas de conteo |
| **Dramas** | Directorio de dramas/documentales. | Todo |
| **Categories** | Reglas configurables por categoría. | Todo |
| **Records** | Estadísticas e históricos (win rate, mejor temporada, rankings con empates compartidos). | Todo |
| **Admin** | Formularios de creación, editor buscable, archivar/desarchivar, Register Award con diálogo (crear ganadores sin perder contexto), backups, restore con vista previa, recovery points. | Todo, estilo sobrio |
| **Perfiles** | Canciones, álbumes, MVs, performances, outfits, documentales: `#profile/<tipo>/<id>`. | Rutas |

### 2.3 Patrones visuales que ya funcionan (se conservan como ADN)
- Fondo **crema cálido** (no blanco puro) → se queda.
- Tipografía **serif de contraste (Playfair-like) en itálica con color de acento** para la palabra emocional ("*Fame.*") → se queda y se vuelve firma de marca.
- **Arco** en la imagen del hero (esquinas superiores redondas) → se queda; es nuestro "ventanal coreano".
- **Estrella de 4 puntas** como logo → se queda y se vuelve el elemento gráfico recurrente.
- **Tarjetas Daesang oscuras con texto dorado** → se queda como "la categoría suprema".
- **Imágenes letterbox con fondo desenfocado** (las portadas cuadradas rellenan el marco con blur) → se mantiene la técnica, se mejora (§ 8.3).
- Etiquetas pill rosa claro por categoría → se mantienen, afinadas.

### 2.4 Problemas a resolver (lo que hoy resta "wow")
1. Se siente **archivo/portafolio**, no **ceremonia**: poco ritmo, mismas tarjetas repetidas.
2. Jerarquía plana: todos los premios pesan igual; los Daesang no se sienten sagrados.
3. Casi **cero movimiento**: sin transiciones de ruta, sin respuesta a acciones.
4. Colección de grillas idénticas → monotonía. Falta variación de escala (hero gigante, bandas de color, números).
5. Mucho espacio vacío sin intención (zonas largas en blanco).
6. Imágenes de portadas muy dispares (cuadradas, manga, MV con logo JYP) sin tratamiento unificador.
7. El nav con 10 ítems en línea es largo; en móvil hay que resolverlo con menú propio.
8. Falta un **momento memorable** al entrar (hoy abre directo al contenido).

---

## 3. Concepto creativo: **"Red Carpet × Hanji"**

Un pasillo de premios (alfombra roja, flashes, estatuillas, telón) filtrado por la estética coreana contemporánea (papel hanji, sellos rojos, arcos, hangul como textura gráfica, pétalos). Es el cruce de las 3 referencias:

| Referencia | Qué tomamos | Qué NO |
|---|---|---|
| **Aurora** (crema + teal + rojo) | Mega-título tipográfico ancho, bandas de color a sangre, banda de **números** ("Numbers that tell our story"), estrella de 4 puntas, líneas finas y etiquetas diminutas en mayúsculas con tracking, cortes entre secciones | Sus renders 3D abstractos; no somos agencia |
| **Blue Square** (teatro oscuro) | **Carrusel coverflow 3D de pósters** ("What's ON"), modo oscuro con conmutador, cuadrícula de iconos de servicios (para accesos rápidos), hero a pantalla completa con crossfade y contador | Su negro total plano; usamos tinta con calidez |
| **Korean Wave Fest** (rojo/negro) | Tipografía gigante que **se cruza con la imagen**, recorte circular con **marco de selección y esquinas** (crop marks), tarjetas negras con una roja de énfasis, pétalos rojos, arquitectura tradicional (pabellón) como fondo, contraste rojo-negro-blanco | Sus fotos con look generado por IA; usar solo fotos reales de la base de datos o ilustración vectorial propia |

**Regla de mezcla:** el 70 % de cada pantalla es crema/tinta limpio (elegante); el 30 % es **un golpe de color** (rojo profundo, teal o dorado) bien colocado. Nunca todo a la vez.

---

## 4. Tokens de diseño

Implementar en `src/css/tokens.css` como variables CSS. Nombres nuevos conviviendo con los viejos (alias) hasta migrar.

### 4.1 Color

```css
:root {
  /* Superficies */
  --gl-paper:        #F6F1E9;  /* fondo principal (hanji cálido) */
  --gl-paper-2:      #EFE8DC;  /* bandas y secciones alternas */
  --gl-card:         #FFFDF9;  /* tarjetas claras */
  --gl-ink:          #15110F;  /* texto y fondos oscuros (tinta, no negro puro) */
  --gl-ink-2:        #231D19;  /* tarjetas oscuras */
  --gl-ink-3:        #3A322C;  /* bordes sobre oscuro */

  /* Marca */
  --gl-crimson:      #A3122F;  /* ROJO dancheong profundo: acento principal */
  --gl-crimson-hot:  #D1264A;  /* hover / brillo / foco */
  --gl-rose:         #F4CDD6;  /* pills y fondos suaves "pretty" */
  --gl-blush:        #FBE9EC;  /* hover de pills / fondos muy suaves */

  /* Prestigio */
  --gl-gold:         #C9A24B;  /* Daesang, sellos, estrella */
  --gl-gold-hi:      #F0D48A;  /* brillo foil */
  --gl-gold-lo:      #8F6F25;

  /* Contraste frío (uso puntual, 1 banda por pantalla máx.) */
  --gl-teal:         #0F3F40;  /* bandas teal tipo Aurora */
  --gl-teal-hi:      #1C6B6B;

  /* Texto */
  --gl-text:         #1B1613;
  --gl-text-2:       #5E544C;  /* secundario */
  --gl-text-3:       #8C8176;  /* terciario / metadatos */
  --gl-line:         #E1D8CA;  /* líneas finas sobre claro */

  /* Estado */
  --gl-ok:   #2E7D5B;  --gl-warn: #B7791F;  --gl-err: #B3261E;
}
```

**Proporciones por pantalla:** paper 60 % · ink 15 % · crimson 10 % · gold 5 % · teal 5 % · rose 5 %.
**Prohibido:** degradados morado→azul, neones saturados, sombras negras duras, grises fríos.

#### Modo oscuro "Backstage" (conmutador estilo Blue Square)
```css
:root[data-theme="dark"] {
  --gl-paper:#110E0D; --gl-paper-2:#181312; --gl-card:#1D1716;
  --gl-ink:#F6F1E9;   --gl-text:#F1EAE0; --gl-text-2:#B9AEA3; --gl-text-3:#857A70;
  --gl-line:#2E2623;  --gl-rose:#3A1A22; --gl-blush:#2A141A;
}
```
El rojo y el dorado se mantienen. Respetar `prefers-color-scheme` por defecto y guardar la elección del usuario en `localStorage` con try/catch.

### 4.2 Gradientes permitidos (solo estos)
```css
--gl-foil: linear-gradient(115deg,#8F6F25 0%,#F0D48A 35%,#C9A24B 55%,#F0D48A 75%,#8F6F25 100%);
--gl-fade-ink: linear-gradient(to top, rgba(21,17,15,.88), rgba(21,17,15,0));
--gl-curtain: linear-gradient(180deg,#A3122F 0%,#6E0B20 100%);
```

### 4.3 Espaciado, radios, sombras, bordes
```css
--sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px;
--sp-6:32px; --sp-7:48px; --sp-8:64px; --sp-9:96px; --sp-10:140px;

--r-xs:6px; --r-sm:10px; --r-md:16px; --r-lg:24px; --r-arch:999px 999px 24px 24px; /* arco */
--r-pill:999px;

--sh-1: 0 1px 2px rgba(21,17,15,.06), 0 4px 14px rgba(21,17,15,.05);
--sh-2: 0 10px 30px rgba(60,30,20,.12);
--sh-gold: 0 0 0 1px rgba(201,162,75,.5), 0 14px 40px rgba(201,162,75,.18);
--sh-red:  0 12px 34px rgba(163,18,47,.28);
```
Sombras siempre **cálidas** (tinte marrón/rojizo), nunca negro puro.

### 4.4 Layout
- Contenedor: `max-width: 1260px`, padding lateral `clamp(20px, 5vw, 72px)`.
- Grid de 12 columnas, gap 24 px (16 px móvil).
- Breakpoints: `560 / 820 / 1100 / 1440`.
- Separación vertical entre secciones: `clamp(72px, 10vw, 140px)`. **Nada de vacíos accidentales**: cada sección tiene un título, un número de sección (`01 / 02 / 03`) y una línea fina superior.

---

## 5. Tipografía

| Rol | Fuente | Uso |
|---|---|---|
| **Display grotesk** | **Archivo** (variable, ejes ancho y peso; Expanded/ExtraBold) | Mega-títulos, números gigantes, nombre del premio en hero |
| **Serif editorial** | **Playfair Display** (ya en uso) en *itálica* | La palabra emocional del título, nombres de ganadores en tarjetas Daesang |
| **Texto/UI** | **DM Sans** (ya en uso) | Párrafos, botones, nav, formularios |
| **Coreano** | **Noto Serif KR** (títulos decorativos) y **Noto Sans KR** (microtextos) | Hangul decorativo y etiquetas dobles |
| **Etiquetas/datos** | DM Sans en MAYÚSCULAS, tracking `.14em`, 11–12 px | Kickers, años, "EST. 2024" |

Cargar con `font-display: swap`, subconjunto latino + hangul de las palabras usadas (≤ 30 sílabas, subset por `text=`), y **fallbacks locales** (`system-ui`, `Georgia`, `"Apple SD Gothic Neo"`, `"Malgun Gothic"`).

### Escala (fluida)
```css
--fs-mega:  clamp(64px, 13vw, 200px);  /* weight 800, line-height .85, tracking -0.03em, Archivo expanded */
--fs-h1:    clamp(44px, 7vw, 104px);
--fs-h2:    clamp(32px, 4.4vw, 64px);
--fs-h3:    clamp(22px, 2.2vw, 30px);
--fs-body:  17px;  /* 1.6 */
--fs-small: 14px;
--fs-label: 11.5px; /* uppercase, .14em */
```

### Reglas
- Mega-títulos **en mayúsculas, apretados**; la palabra clave en *Playfair itálica color crimson* (como "Hall of *Fame.*").
- Un solo título "mega" por pantalla.
- Hangul como **textura**, nunca como traducción obligatoria: `시상식` (ceremonia), `대상` (Daesang), `명예의 전당` (Hall of Fame), `올해의 앨범` (Álbum del año). Usar solo palabras correctas; **pasarlas por una persona hablante antes de publicar**.

---

## 6. Elementos gráficos (kit de marca)

Todos en **SVG propio** (`public/brand/`), monocolor con `currentColor`. Sin clipart, sin stock de IA.

1. **Estrella de 4 puntas (`sparkle`)** — logo y viñeta. Tamaños 10/16/28/64/160 px. Rota lento (60 s) en el hero; en hover da un giro de 90°.
2. **Sello rojo (`seal`)** — cuadrado redondeado rojo con 2–4 caracteres hangul/hanja en blanco (estilo 인장), ligeramente rotado (−4°). Se usa en: tarjeta destacada ("대상"), "EST. 2024", firma de temporada ("2026 시즌"). Aparece con efecto *stamp* (§ 9).
3. **Marcas de recorte (`crop-marks`)** — esquinas en L finas (como en Korean Wave Fest) alrededor de imágenes protagonistas y modales. Dan sensación de "producción/TV".
4. **Marco de selección (`select-frame`)** — rectángulo con 8 puntos de control sobre el recorte circular del perfil del artista (guiño editorial a la referencia).
5. **Arco (`arch`)** — máscara con `border-radius: 999px 999px 24px 24px` para imágenes hero y portadas de temporada.
6. **Patrón dancheong lineal (`dancheong-rule`)** — franja delgada (6–10 px) de rombos y líneas rojo/teal/dorado como separador de secciones. Una sola, nunca saturar.
7. **Pétalos (`petal`)** — forma de pétalo de flor de cerezo/camelia en rosa y rojo para partículas (§ 9.4).
8. **Textura hanji** — ruido de papel muy sutil (SVG `feTurbulence` o PNG ≤ 20 KB, opacidad .04–.06) sobre `--gl-paper`.
9. **Cinta numerada** — `01`, `02`… en Archivo grande semitransparente detrás de los títulos de sección.
10. **Foil dorado** — `--gl-foil` con shimmer (§ 9.3) para texto/bordes Daesang.
11. **Estatuilla** (opcional, fase 4) — silueta vectorial propia de una estrella/trofeo para estados vacíos y modal de ganador.

> Sin emojis como iconografía. Iconos de línea 1.5 px, un solo set (por ejemplo Lucide, copiado como SVG inline, no librería completa).

---

## 7. Componentes (especificación)

### 7.1 Header / Nav
- Alto 72 px, fondo `--gl-paper` con borde inferior `--gl-line`; al hacer scroll baja a 60 px y gana blur sutil (`backdrop-filter: blur(10px)`, solo aquí).
- Izquierda: sparkle + `KPOP GALA` + `HALL OF FAME` (label).
- Centro: enlaces; el activo con **subrayado crimson que se desliza** entre ítems (indicador único animado con `transform`).
- Derecha: **conmutador claro/oscuro** (sol/luna estilo Blue Square), sello `EST. 2024`, estado de sync (`● Synced` con punto verde que pulsa suave; si falla, ámbar con tooltip).
- **Móvil:** botón menú → panel a pantalla completa en `--gl-curtain` (rojo) con enlaces enormes en Archivo y un sparkle gigante de fondo; entrada con *stagger* de 40 ms.
- Agrupar: `Gala · Artists · Groups · Actors · Dramas · Categories · Records` visibles; `Admin` y `Sign out` pasan a un menú de cuenta (avatar/monograma) **sin cambiar sus rutas**.

### 7.2 Botones
| Tipo | Estilo | Hover |
|---|---|---|
| Primario | Fondo `--gl-ink`, texto paper, radio 10 px, flecha `↗` | Fondo se llena de crimson desde la izquierda (clip-path), flecha se desplaza 3 px en diagonal, sombra roja |
| Secundario | Texto con subrayado 2 px | Subrayado crece de izquierda a derecha |
| Fantasma sobre oscuro | Borde dorado 1 px | Relleno dorado translúcido + brillo |
| **Magnético** (solo CTAs del hero) | El botón sigue al cursor ≤ 8 px | Vuelve con *spring* |
Todos: `:active` escala .97; `:focus-visible` anillo 2 px crimson-hot offset 3 px.

### 7.3 Pills de categoría
`ENTERTAINMENT · MUSIC · PERFORMANCE · FASHION`… Fondo `--gl-rose`, texto crimson, 11 px mayúsculas. Cada tipo gana un **mini-icono** de línea. Hover: fondo `--gl-blush` + el icono hace *wiggle* 8°. Click (si filtra) → pill se "rellena" y las tarjetas reordenan con FLIP (§ 9.2).

### 7.4 Tarjeta de premio estándar (`AwardCard`)
Estructura: imagen (ratio 4:3) → pill + año → nombre del premio (DM Sans 600, 22 px) → ganador (texto secundario).
- Imagen con **tratamiento unificado**: fondo desenfocado de la propia portada + imagen *contain* centrada; ligera viñeta; **crop-marks** en esquinas que aparecen en hover.
- **Hover:** elevación 6 px, sombra `--sh-2`, la imagen hace *zoom* 1.04, aparece un chip "View ↗" abajo a la derecha.
- **Tilt 3D** sutil (±5°) siguiendo el cursor en escritorio, con brillo especular que se mueve (`radial-gradient` variable CSS `--mx/--my`).
- **Flip de tarjeta** (opcional pero deseado): al hacer click en el icono ↻ la tarjeta gira (rotateY 180°) y muestra el reverso: **nominados, año, votos/estadística rápida y enlace al perfil**. *No sustituye al click normal que va al perfil.*

### 7.5 Tarjeta Daesang (`DaesangCard`) — la joya
- Fondo `--gl-ink-2`, borde 1 px foil dorado, esquinas con crop-marks doradas.
- Título del premio en **Playfair itálica dorada**; ganador en blanco cálido.
- **Sello 대상** rotado en la esquina superior derecha.
- Hover: el borde recorre un **barrido de luz** (shimmer foil), la estrella dorada gira, las partículas de polvo dorado suben (≤ 12).
- **Click → Modal de ganador** (§ 7.9).
- Layout especial: la primera tarjeta (Album of the Year) ocupa **2 columnas × 2 filas** con la portada enorme; el resto en grilla. Esto rompe la monotonía y da jerarquía.

### 7.6 Hero de Home (rediseño)
Composición editorial, no centrada:
```
[kicker]  ● THE OFFICIAL ARCHIVE · 2024 — PRESENT                 [sello 2026 시즌]
KPOP                                    ┌──────────────┐
GALA   ← mega, Archivo expanded         │  ARCO imagen │  ← spotlight (Album of the Year)
Hall of *Fame.*  ← Playfair crimson     │  con crop    │
subtítulo + CTAs (Explore ↗ · Meet →)   └──────────────┘
```
- El mega-título **se solapa con el arco de imagen** (texto por delante, estilo Korean Wave Fest) con `mix-blend-mode` solo si el contraste lo permite; si no, sombra fina.
- Banda inferior **marquee** muy lenta: `ALBUM OF THE YEAR ✦ 올해의 앨범 ✦ BEST FAN CHOICE ✦ 대상 ✦ …` alimentada por las categorías reales.
- Debajo del hero: **banda de números** (fondo `--gl-crimson`, estilo Aurora): `N Seasons · N Artists · N Groups · N Awards given`, con *count-up* al entrar en viewport. **Los números salen de los datos reales (snapshot de estadísticas), nunca inventados.**

### 7.7 Carrusel "Now Showing" (coverflow 3D, estilo Blue Square)
Para "The latest chapter." y el histórico por temporada: pósters verticales 3:4 con perspectiva (`perspective: 1400px`, rotateY ±22°, escala .86, opacidad .6 en laterales). Arrastrar/teclas ← →/rueda. El central muestra título, año y categoría debajo. Autoplay opcional pausable. En móvil, scroll-snap horizontal simple.

### 7.8 Perfil de artista / grupo / obra
- Cabecera con **recorte circular + select-frame** del artista (foto) sobre un bloque crimson o teal; nombre en Archivo gigante recortado por el borde.
- Fila de **stat tiles** (Wins, Daesangs, Win rate, Best season) con count-up.
- **Línea de tiempo horizontal por años** (2024 → hoy) con nodos sparkle; cada nodo abre un modal.
- Si no hay foto: monograma en círculo con serif itálica, fondo foil suave o rose — debe parecer intencional.

### 7.9 Modales (todos con el mismo lenguaje)
Base común: fondo `rgba(21,17,15,.72)` + blur 6 px, tarjeta con **crop-marks**, cierre con Esc / click fuera / botón ✕ con rotación, **focus trap**, retorno de foco, `aria-modal`.
- **Modal Ganador (Daesang):** entra como *reveal* (telón rojo que se abre en dos mitades 450 ms), estrella dorada gira, el nombre aparece letra a letra, **confeti dorado + pétalos** una sola vez, botón "Share card" (genera imagen con `canvas` de la tarjeta; solo si no complica el bundle → fase 4).
- **Modal Nominados:** lista con barras de progreso animadas (sin cambiar datos).
- **Modal confirmación (archivar/restaurar):** sobrio, sin confeti.
- **Register Award (Admin):** **NO se rediseña estructuralmente**; solo tokens, tipografía y transiciones. Debe conservar sus estados (crear ganador dentro del diálogo sin perder temporada/categoría).

### 7.10 Formularios y Admin
Estilo **sobrio y rápido**: campos 44 px, borde `--gl-line`, foco con anillo crimson, labels en mayúsculas pequeñas, autocomplete accesible con resaltado rose. Sin animaciones decorativas pesadas; solo micro-feedback (guardado ✓ que dibuja el check, toast que entra desde abajo). Es herramienta de trabajo: **claridad > espectáculo**.

### 7.11 Toasts
Esquina inferior derecha, fondo ink, borde izquierdo de 3 px (ok verde / error rojo / info dorado), entra deslizando + fade, sale a los 4 s con barra de tiempo fina.

### 7.12 Estados vacíos
Ilustración vectorial minimal (estrella + arco) y frase con personalidad: *"Nothing here yet. The next winner could be your pick."* Botón primario.

### 7.13 Footer
Banda `--gl-ink`: logo + sparkle grande semitransparente de fondo, nav secundaria, estado de sync, "Made with ♥ for the fandom", y dancheong-rule superior. Un guiño ceremonial: línea `GALA · 시상식 · 2024 — 2026`.

---

## 8. Reglas de imagen

1. **Tratamiento unificador:** capa base de la misma imagen desenfocada (`blur(28px) saturate(1.1)`), imagen principal *contain/cover* según relación, y un velo `--gl-fade-ink` en tarjetas con texto encima.
2. **Ratios fijos:** tarjetas 4:3, pósters 3:4, hero arco 4:5, avatares 1:1.
3. **Fotos reales de la base de datos** únicamente. Nada de imágenes generadas ni stock genérico.
4. **Carga:** `loading="lazy"`, `decoding="async"`, dimensiones declaradas (evitar CLS), blur-up con color dominante si está disponible.
5. **Fallo de imagen:** monograma (inicial/es en serif itálica sobre `--gl-rose` o foil). Nunca icono de imagen rota.
6. Para portadas con logos/marcas de agua (ej. MV con "JYP OFFICIAL"): recortar con `object-position` y **no** ocultar el crédito de forma engañosa; solo encuadrar.

---

## 9. Sistema de movimiento

### 9.1 Principios
- Movimiento = **respuesta a una acción** o **revelación narrativa**, no decoración constante.
- Una pantalla tiene máximo **1 animación continua** (marquee o sparkle) además de las reactivas.
- Todo envuelto en `@media (prefers-reduced-motion: reduce)` → versión estática o fade simple (≤ 150 ms). Partículas y confeti **se desactivan**.

### 9.2 Tokens
```css
--ease-out:   cubic-bezier(.16, 1, .3, 1);     /* entradas */
--ease-io:    cubic-bezier(.65, 0, .35, 1);    /* transiciones */
--ease-spring:cubic-bezier(.34, 1.56, .64, 1); /* rebote suave: hover, stamp */
--t-fast:140ms; --t-base:260ms; --t-slow:480ms; --t-reveal:800ms;
```
Reordenar listas/filtros con **FLIP** (medir → invertir → reproducir con WAAPI). Se permite **GSAP core** (+ ScrollTrigger) si simplifica; si no, `IntersectionObserver` + WAAPI. Prohibido meter frameworks de animación adicionales.

### 9.3 Catálogo de efectos (quién, cuándo, cómo)

| # | Efecto | Dónde | Detalle |
|---|---|---|---|
| 1 | **Intro de entrada** (1ª visita por sesión, saltable) | Carga inicial | Telón crimson con sparkle que se parte en dos y revela el hero (900 ms). `sessionStorage` + try/catch. Botón "Skip". No se repite al navegar |
| 2 | **Transición de ruta** | Cambio de hash | Panel crimson barre de abajo a arriba (320 ms) y la vista nueva entra con fade+translateY 16 px. El scroll vuelve arriba |
| 3 | **Reveal por scroll** | Secciones y tarjetas | Opacidad 0→1 + translateY 24→0, *stagger* 60 ms; títulos con máscara (línea sube desde su caja) |
| 4 | **Mega-título dividido** | Hero | Cada palabra sube desde una máscara con retraso escalonado; "*Fame.*" aparece al final con un trazo de subrayado dibujado |
| 5 | **Parallax suave** | Hero (arco, estrellas), bandas | Capas a velocidades distintas (±40 px). Solo `transform` |
| 6 | **Count-up** | Banda de números, stat tiles | 1.2 s, `ease-out`, formato local; salta al valor final con reduced-motion |
| 7 | **Marquee** | Debajo del hero | 60–80 s por vuelta, pausa en hover |
| 8 | **Tilt + glare** | `AwardCard`, `DaesangCard` | ±5°, brillo especular siguiendo el cursor; desactivado en táctil |
| 9 | **Flip de tarjeta** | `AwardCard` | `rotateY(180deg)`, 600 ms spring, `backface-visibility:hidden` |
| 10 | **Foil shimmer** | Texto y bordes Daesang | `background-position` animado 3 s en hover |
| 11 | **Stamp del sello** | Sello 대상 / temporada | Entra a escala 1.6 y opacidad 0 → 1 con rebote y ligera onda de tinta; sonido NO |
| 12 | **Telón del modal ganador** | Modal Daesang | Dos mitades rojas se abren lateralmente revelando la tarjeta |
| 13 | **Escritura letra a letra** | Nombre del ganador en modal | 30 ms por carácter |
| 14 | **Coverflow 3D** | Carrusel | Inercia + snap; teclas ← → |
| 15 | **Cursor personalizado** (solo escritorio, opcional) | Zonas de tarjetas | Círculo 56 px con texto "VIEW" / "FLIP" / "PLAY" que crece sobre elementos interactivos. **Nunca** oculta el cursor nativo en formularios/Admin |
| 16 | **Botón magnético** | CTAs del hero | Ver § 7.2 |
| 17 | **Reacción al guardar** | Admin | Check animado, toast, y la fila guardada parpadea en `--gl-blush` 600 ms |
| 18 | **Reacción al votar/registrar** (si aplica) | Register Award | Al confirmar: estrella pequeña explota en 6 chispas doradas desde el botón |
| 19 | **Indicador de nav deslizante** | Header | Un solo elemento absoluto que se mueve entre ítems |
| 20 | **Skeletons** | Cargas | Rectángulos paper-2 con brillo diagonal, nunca spinners genéricos |
| 21 | **Modo presentación (Gala)** | Presentación con teclado | Cada premio es un "slide" a pantalla completa en ink; entrada con telón, ganador con tipografía mega, confeti al revelar; ← → Esc intactos; indicador `03 / 24` |
| 22 | **Conmutador de tema** | Header | La luna/sol rotan y un círculo se expande desde el botón (clip-path) para cambiar el tema |

### 9.4 Partículas (canvas ligero)
- Un único módulo `src/components/fx/particles.js`, **un solo canvas** reutilizado, sin dependencias.
- Presets: `goldDust` (12–24 partículas lentas subiendo), `petals` (rosa/rojo con balanceo, 20 máx.), `confettiGold` (60 ráfaga única), `sparks` (6–10 radiales).
- Se pausan con `document.hidden`, se destruyen al salir de vista, y se limitan a **30 fps** en dispositivos de gama baja (`navigator.hardwareConcurrency <= 4`).
- Pétalos ambientales permitidos **solo** en: hero de Home, modal ganador, presentación. En ningún otro lado.

### 9.5 Presupuesto
- Ningún efecto bloquea la interacción ni el input de Admin.
- Si `devicePixelRatio > 2` y `hardwareConcurrency <= 4` → desactivar partículas y tilt.

---

## 10. Especificación por pantalla

### Home
1. **Hero** (§ 7.6) → 2. **Marquee** → 3. **Banda de números** (crimson) → 4. **"The latest chapter."** como coverflow o 3 tarjetas grandes con *View seasons ↗* → 5. **Daesang spotlight** (bloque ink a sangre con la tarjeta ganadora gigante + sello) → 6. **Top groups** (grilla de 4 con foto a sangre, ranking `01–04` en Archivo, hover revela miembros/wins) → 7. **Top artists** (círculos con select-frame al hover) → 8. **Records** (3 stat tiles + enlace) → 9. **Accesos rápidos** tipo Blue Square (iconos: Artists, Groups, Actors, Dramas, Categories, Records) → 10. Footer.
Todo alimentado por datos reales; si no hay datos, estado vacío elegante (nunca ejemplos falsos).

### Gala
- Cabecera: selector de año como **tabs-pill horizontales** (`2024 · 2025 · 2026`) con indicador deslizante; título gigante `GALA 2026` con el año en Playfair itálica.
- **"Daesangs."** (§ 7.5) con primera tarjeta grande.
- Resto: **filtros por tipo** (pills) + grilla con FLIP; encabezados de grupo (Music, Entertainment, Performance, Fashion) con número `01/02…` y dancheong-rule.
- Botón destacado **"Presentation mode ▶"** (conserva ← → Esc).

### Artists / Groups / Actors / Dramas
- Directorio con buscador grande arriba, filtros en pills, tarjetas tipo **photocard** (ratio 3:4, esquinas 16 px, borde fino, inicial grande en el fondo). Hover: volteo suave que muestra stats (wins/Daesangs). Orden y filtros con FLIP.
- Grupos: banda de color por grupo si existe color definido; si no, neutro.

### Categories
Tarjetas en forma de **ticket/boleto** (muescas laterales con `mask`) con nombre, tipo, reglas resumidas y número de temporadas. Edición de reglas: diseño sobrio (Admin).

### Records
Estilo **chart Billboard**: lista rankeada con números gigantes (`1, 2, 3`), indicador de empate compartido (reglas existentes), barras horizontales que se llenan al entrar, y badge dorado al #1. Posibilidad de pestañas (Wins · Daesangs · Win rate · Best season). **No cambiar el cálculo.**

### Admin / Backups / Restore
Contenedor sobrio sobre `--gl-paper-2`, tabs claras, tablas legibles (zebra suave), confirmaciones con modal sobrio. **El flujo de restore (validar → previsualizar conteos → confirmar → transacción) debe verse y comportarse igual**, solo con estilo nuevo.

### Login / Sign out
Pantalla de acceso con arco central, sparkle, título `WELCOME BACK` y campo mínimo; fondo paper con pétalos muy sutiles (≤ 8).

---

## 11. Voz y microcopy (UI en inglés, como hoy)

- Tono: orgulloso, cálido, ceremonial, con un guiño juvenil. Frases cortas.
- Ejemplos: `The artists. The moments. The legacy.` (se conserva) · `And the winner is…` (modal) · `Hall of Fame` · `Season 2026` · `Backstage` (zona Admin, como alias visual opcional) · `Nothing here yet.`
- Hangul solo en kickers, sellos y marquees; nunca en botones críticos.
- Nada de "Lorem ipsum" ni textos de relleno. Si falta contenido, estado vacío.

---

## 12. Plan por fases (cada una = PR independiente + despliegue)

| Fase | Entregable | Riesgo | Criterio de aceptación |
|---|---|---|---|
| **0. Preparación** | Rama `design/overhaul`, bandera `?theme=v2` / `localStorage.gl_v2`; capturas "antes" de todas las vistas; correr tests | Bajo | Tests verdes; capturas guardadas en `/docs/before` |
| **1. Tokens + tipografía + header** | `tokens.css`, fuentes, nuevo header/nav/conmutador, footer. Sin tocar vistas | Bajo | Todas las vistas se ven bien con tokens nuevos; rutas intactas |
| **2. Componentes base** | Botones, pills, `AwardCard`, `DaesangCard`, modales con crop-marks, toasts, estados vacíos, skeletons | Medio | Storybook-lite o página `#styleguide` (oculta) mostrando cada componente y estado |
| **3. Home y Gala** | Hero nuevo, marquee, números, coverflow, Daesang spotlight, tabs de año, modo presentación pulido | Medio | Datos reales, sin ejemplos; modo presentación con ← → Esc; Lighthouse móvil ≥ 85 |
| **4. Perfiles, directorios, Records, Categories** | Photocards, perfiles con select-frame, Records tipo Billboard | Medio | Reglas de conteo sin cambios (tests pasan); monogramas correctos |
| **5. Movimiento avanzado** | Intro, transición de ruta, partículas, tilt, flip, cursor, share card | Medio-alto | `prefers-reduced-motion` verificado; 60 fps en un móvil de gama media |
| **6. Admin** | Solo estilo sobrio coherente | Bajo | Register Award, restore y backups funcionan igual |
| **7. Limpieza** | Quitar alias antiguos, bandera v2 pasa a default, documentar | Bajo | Sin CSS muerto; build ligero |

**Reversión:** cada fase se puede apagar quitando la bandera. Marcos prueba en `?theme=v2` antes de que sea el diseño por defecto.

---

## 13. Qué NO hacer (look de IA / "random")

- ❌ Gradientes morado-azul, aurora/blobs borrosos, orbes flotantes.
- ❌ Glassmorphism en todas las tarjetas (solo header al hacer scroll y velo de modales).
- ❌ Emojis como iconos, tarjetas con sombra enorme idéntica repetida infinitamente.
- ❌ Centrar todo; usar composición editorial asimétrica con escala dramática.
- ❌ Mezclar más de 3 colores fuertes en una pantalla.
- ❌ Partículas por todas partes, parallax mareante, animaciones que se repiten sin parar.
- ❌ Estereotipos orientalistas: nada de fuentes "estilo chino/chopsuey", dragones, bambú genérico, kanji decorativos incorrectos. La referencia es **Corea contemporánea**: tipografía limpia, hangul real, sellos, dancheong sutil, hanji, arcos.
- ❌ Texto en hangul inventado o traducido con traductor sin revisar.
- ❌ Copiar literalmente cualquier referencia: Aurora, Blue Square y Korean Wave Fest son **inspiración de estructura y ritmo**, no plantillas.
- ❌ Fotos generadas por IA; solo material de la base de datos de Marcos.

---

## 14. Checklist de QA por PR

**Regresión funcional**
- [ ] `npm test` y `npm run build` en verde
- [ ] Todas las rutas hash cargan (`#home`, `#gala`, `#profile/<tipo>/<id>`, directorios, records, admin)
- [ ] Crear/editar/archivar/desarchivar conserva IDs y relaciones
- [ ] Register Award: buscar, crear ganador dentro del diálogo sin perder contexto
- [ ] Modo presentación: ← → Esc
- [ ] Backup exportar / restaurar con vista previa y rollback
- [ ] Login/sign out y estado "Synced"
- [ ] Imágenes rotas → monograma

**Diseño**
- [ ] Solo tokens (`var(--gl-*)`), sin colores sueltos
- [ ] Tipografías correctas y con fallback
- [ ] Alineación a la rejilla; sin vacíos accidentales
- [ ] Modo claro y oscuro revisados
- [ ] Móvil 360/390/430, tablet 820, escritorio 1366/1920

**Movimiento y rendimiento**
- [ ] `prefers-reduced-motion` desactiva partículas/tilt/parallax
- [ ] Solo `transform`/`opacity`; sin layout thrash
- [ ] LCP < 2.5 s móvil, CLS < 0.05
- [ ] Peso extra de JS visual ≤ 60 KB gzip

**Accesibilidad**
- [ ] Contraste AA (texto sobre crimson y sobre foil comprobado)
- [ ] Focus trap y retorno de foco en modales
- [ ] `aria-label` en iconos, `alt` en imágenes
- [ ] Todo operable con teclado

---

## 15. Entregables esperados del equipo

1. Rama con PRs por fase y capturas antes/después en cada PR.
2. `docs/DESIGN.md` (este documento copiado) + `docs/CHANGELOG-design.md`.
3. Página oculta `#styleguide` con todos los componentes y estados.
4. `public/brand/` con los SVG (sparkle, seal, crop-marks, petal, dancheong-rule, arch).
5. Informe corto de rendimiento (Lighthouse móvil) al cerrar las fases 3 y 5.

---

## 16. Nota de verificación para el equipo

Este brief se redactó revisando el README del repositorio y las capturas de la web en producción. **El código fuente de `src/css` y `src/views` no pudo leerse en la revisión**, así que antes de la Fase 1:

1. Auditar los nombres reales de clases/variables existentes y mapearlos a los tokens `--gl-*` (tabla de equivalencias en el primer PR).
2. Confirmar qué hace exactamente el flujo de login/sync en la nube (no aparece en el README) y no tocarlo.
3. Confirmar cuáles fuentes se cargan hoy (se ven Playfair Display y DM Sans) y mantener las que ya funcionan.
4. Reportar cualquier función encontrada que no esté listada en § 2 para añadirla al inventario protegido.

*Cualquier duda de criterio visual se resuelve preguntando al líder de diseño, no improvisando.*
