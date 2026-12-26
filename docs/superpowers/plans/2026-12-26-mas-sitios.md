# Calma en X e Instagram: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ocultar distracciones, cambiar la fuente, usar PiP y descargar vídeos en X e Instagram con la misma extensión, sin alterar YouTube.

**Architecture:** Un archivo por sitio describe sus opciones y reglas. `shared.js` aplica en cualquier sitio lo común: ajustes, fuente, elementos elegidos y PiP. La descarga se parte en dos: `media.js` (contexto de la página) localiza el MP4 en los datos de React, y `download.js` (contexto aislado) valida la dirección, pinta el botón y guarda el archivo.

**Tech Stack:** Safari Web Extension MV3, JavaScript y CSS sin dependencias, `node --test`, WebKit para las pruebas en página.

**Spec:** `docs/superpowers/specs/2026-12-26-mas-sitios-design.md`

## Global Constraints

- macOS 26 o posterior; identificador `com.personal.cleantube` sin cambios.
- Las claves guardadas de YouTube conservan nombre y valor. Los ajustes nuevos van en las claves `x` e `instagram`.
- YouTube no carga ningún archivo de X ni de Instagram.
- Textos con `say(español, inglés)` o `data-en`. Comentarios en español.
- Para ocultar: `data-testid`, `role`, `href` o texto de etiqueta; nunca clases generadas.
- Nombre del archivo: `autor - id.mp4`. Calidad: la mayor disponible en MP4.
- Ventana: 340 px de ancho y 600 px de alto como máximo.
- No se envían datos fuera de los propios sitios. Sin permisos nuevos aparte de los dos sitios.
- Nada se publica ni se sube sin que Sergio lo pida.

## Review Focus

1. Publicación con varios vídeos o una cita con vídeo: cada botón descarga el suyo (Task 3).
2. El sitio recicla el mismo `<video>` al desplazarse o cambiar de reel: se descarga el que se ve, no el anterior (Task 3).
3. Dirección caducada o red cortada a mitad: aviso claro, botón listo para reintentar y ningún archivo a medias (Task 4).
4. La página falsifica la dirección del vídeo: solo se aceptan los servidores conocidos (Task 3).
5. Una publicación normal contiene «Publicidad» o «Ad» en su texto: no se oculta (Tasks 5 y 6).

## Archivos

En `CleanTube Extension/Resources/`:

| Archivo | Responsabilidad |
|---|---|
| `sites/x.js`, `sites/x.css` | Opciones, reglas y anuncios de X |
| `sites/instagram.js`, `sites/instagram.css` | Lo mismo para Instagram |
| `shared.js` | Ajustes por sitio, fuente, elementos elegidos, PiP y mensajes de la ventana |
| `media.js` | Contexto de la página: localizar el MP4 |
| `download.js`, `download.css` | Validar, botón, progreso y guardado |
| `content.js` | Queda solo lo propio de YouTube |
| `picker.js` | Recibe del sitio las tarjetas, raíces y zonas protegidas |
| `popup.html`, `popup.js` | Muestran el apartado del sitio abierto |

En `Tests/`: `unit/*.test.mjs`, `pages/*.html` y `webkit/run.swift` (el probador usado hasta ahora, hoy fuera del repositorio).

---

### Task 1: Pruebas dentro del repositorio

**Files:** Create `Tests/webkit/run.swift`, `Tests/webkit/youtube.js`, `Tools/test.sh`

**Interfaces:**
- Produces: `Tools/test.sh` ejecuta `node --test Tests/unit` y después las pruebas de WebKit; termina en 0 si todo pasa. `run <extensión> <url|popup> <prueba.js> <ajustes|->` imprime `OK` o `FALLO: motivo`.

- [ ] Copiar el probador y convertir en aserciones lo que ya se comprobaba en YouTube: límite de recomendados exacto con 5 y con dos ocultos, botones de PiP y volumen, idioma de los subtítulos, y ventana de 340 px.
- [ ] Ejecutar `Tools/test.sh` sobre la 1.13.0. Expected: todo `OK`. Es la referencia para YouTube.
- [ ] Commit: `Pruebas dentro del repositorio`.

### Task 2: Separar lo común

**Files:** Create `shared.js`, `Tests/unit/settings.test.mjs`; Modify `content.js`, `settings.js`, `picker.js`, `manifest.json`, proyecto de Xcode

**Interfaces:**
- Produces:
  - `SITE = { id, cards, roots, protected, defaults, apply(settings) }`, definido por cada sitio antes de `shared.js`.
  - `readSettings(): Promise<object>` y `writeSettings(change: object): Promise<void>`: en YouTube usan las claves sueltas; en los demás, el objeto guardado en `SITE.id`.
  - Mensaje `{type: "site"}` → `{id: "youtube" | "x" | "instagram"}`; `pick`, `pip` y `pip-state` siguen igual.
  - `startPicking({save, undo})` usa `SITE.cards`, `SITE.roots` y `SITE.protected`.

- [ ] Prueba que falla:

```js
test("YouTube conserva sus claves", async () => {
  const store = fakeStore({ font: "Urbanist", hidden: [{ selector: "a" }] });
  assert.equal((await readSettings(store, "youtube")).font, "Urbanist");
  await writeSettings(store, "x", { font: "Inter" });
  assert.deepEqual(store.data, { font: "Urbanist", hidden: [{ selector: "a" }], x: { font: "Inter" } });
});
test("un ajuste nuevo toma su valor por defecto sin borrar los guardados", async () => {
  const store = fakeStore({ x: { trends: false } });
  assert.deepEqual(await readSettings(store, "x", { trends: true, ads: true }), { trends: false, ads: true });
});
```

- [ ] Mover el código común; dos escrituras seguidas no deben pisarse (cola de promesas en `writeSettings`).
- [ ] Ejecutar `Tools/test.sh`. Expected: las pruebas de YouTube dan lo mismo que en Task 1.
- [ ] Commit: `Separa lo común de lo específico de YouTube`.

### Task 3: Localizar el vídeo

**Files:** Create `media.js`, `Tests/unit/media.test.mjs`, `Tests/pages/media.html`

**Interfaces:**
- Produces:
  - `bestX(info): {url, bytes?} | null`: mayor `bitrate` entre las variantes `video/mp4` de `video_info`.
  - `bestInstagram(data): {url} | null`: `hdSrc`, y si falta `sdSrc`.
  - `isMediaUrl(url): boolean`: `https:`, ruta terminada en `.mp4` y servidor `video.twimg.com`, `*.fbcdn.net` o `*.cdninstagram.com`.
  - Evento `calma-find` sobre un `<video>` → `media.js` responde en el mismo elemento con `calma-found`, `detail` = JSON `{url}` o `{}`. Se busca en cada petición; no se guarda.

- [ ] Pruebas que fallan:

```js
assert.equal(bestX({ variants: [hls, mp4(256000), mp4(25128000), mp4(832000)] }).url, mp4(25128000).url);
assert.equal(bestX({ variants: [hls] }), null); // directo
assert.equal(bestInstagram({ hdSrc: null, sdSrc: "https://a.fbcdn.net/v.mp4" }).url, "https://a.fbcdn.net/v.mp4");
assert.ok(isMediaUrl("https://video.twimg.com/a/b.mp4?tag=29"));
for (const bad of ["http://video.twimg.com/a.mp4", "https://video.twimg.com.evil.com/a.mp4", "https://evil.com/a.mp4#video.twimg.com", "javascript:alert(1)"])
  assert.ok(!isMediaUrl(bad));
```

- [ ] Buscar desde el `<video>` hacia fuera por `__reactFiber$…` y `memoizedProps`; parar en el primer resultado y no pasar del `article` del vídeo, para no tomar el de una publicación vecina.
- [ ] En `media.html`: dos vídeos en un mismo artículo devuelven direcciones distintas; al cambiar los datos de un `<video>` reciclado, devuelve la nueva.
- [ ] Ejecutar `Tools/test.sh`. Expected: `OK`. Commit: `Localiza el MP4 en X e Instagram`.

### Task 4: Botón Descargar

**Files:** Create `download.js`, `download.css`, `Tests/unit/download.test.mjs`, `Tests/pages/download.html`

**Interfaces:**
- Consumes: eventos `calma-find` y `calma-found`, `isMediaUrl`.
- Produces: `fileName(author, id): string`; `download(url, {onProgress, signal}): Promise<Blob>`; `SITE.post(video): {author, id}`, que cada sitio implementa.

- [ ] Pruebas que fallan:

```js
assert.equal(fileName("SpaceX", "2135"), "SpaceX - 2135.mp4");
assert.equal(fileName("a/b:c", "1"), "a-b-c - 1.mp4");
assert.equal(fileName("", "1"), "video - 1.mp4");
```

- [ ] Botón en la esquina superior derecha del vídeo, visible al pasar el cursor o con el foco del teclado. Solo aparece si se encontró un MP4. Pulsarlo no abre la publicación ni pausa el vídeo.
- [ ] Estados: «Descargar» / «Download», porcentaje (o «Descargando…» si el servidor no da el tamaño), «Guardado» / «Saved», «No se pudo. Reintentar» / «Couldn’t download. Retry». Pulsar durante la descarga la cancela.
- [ ] Leer por partes, comprobar que lo recibido coincide con `Content-Length` y entregar un `Blob` con `<a download>`. Al reintentar se vuelve a pedir la dirección.
- [ ] En `download.html`, con un servidor local: descarga completa con el mismo SHA-256; corte a la mitad → estado de error y ningún archivo; respuesta 403 → error y reintento correcto.
- [ ] Ejecutar `Tools/test.sh`. Expected: `OK`. Commit: `Botón para descargar vídeos`.

### Task 5: X

**Files:** Create `sites/x.js`, `sites/x.css`, `Tests/pages/x.html`, `Tests/unit/x.test.mjs`; Modify `manifest.json`, `popup.html`, `popup.js`

**Interfaces:**
- Consumes: `SITE` y `writeSettings` (Task 2), `SITE.post` (Task 4).
- Produces: ajustes `x = {trends: true, follow: true, ads: true, premium: true, download: true, font: "", hidden: []}`; en la ventana, `<section data-site="x">`.

**Requisito:** Sergio con la sesión iniciada en el navegador integrado.

- [ ] Con la sesión, comprobar los puntos de apoyo previstos y anotar los reales en `x.css`: `[data-testid="trend"]`, `[data-testid="UserCell"]` fuera de listas de seguidores, `[data-testid="placementTracking"]` y `a[href*="premium"]`. Guardar en `x.html` solo la estructura, con textos inventados: nada de la cuenta entra en el repositorio.
- [ ] Prueba que falla: `isAd(article)` es verdadero con la etiqueta suelta «Anuncio», «Promocionado», «Ad» o «Promoted», y falso si esas palabras están en el texto de la publicación o en el nombre del autor.
- [ ] Ocultar sin dejar huecos y sin romper la carga al desplazarse. La celda se esconde; no se borra.
- [ ] La ventana pide `{type: "site"}`, muestra solo ese apartado y, sin respuesta, dice «Calma funciona en YouTube, X e Instagram.» / «Calma works on YouTube, X and Instagram.»
- [ ] Comprobar en la web real, en español e inglés: cada opción encendida y apagada, 50 publicaciones desplazándose, cambio de página sin recargar, fuente, selector, PiP y una descarga revisada con `ffprobe`.
- [ ] Ejecutar `Tools/test.sh`. Expected: `OK`. Commit: `Calma en X`.

### Task 6: Instagram

**Files:** Create `sites/instagram.js`, `sites/instagram.css`, `Tests/pages/instagram.html`, `Tests/unit/instagram.test.mjs`; Modify `manifest.json`, `popup.html`

**Interfaces:**
- Consumes: lo mismo que Task 5.
- Produces: ajustes `instagram = {reels: true, suggested: true, ads: true, download: true, font: "", hidden: []}`; `<section data-site="instagram">`.

**Requisito:** Sergio con la sesión iniciada en el navegador integrado.

- [ ] Con la sesión, comprobar y anotar: `a[href="/reels/"]` en el menú, `a[href="/explore/people/"]` y su bloque, y la etiqueta «Publicidad» / «Sponsored» de la cabecera de `article`. Misma regla de privacidad que en X.
- [ ] Prueba que falla: `isAd` e `isSuggested` son verdaderos solo con la etiqueta de la cabecera, y falsos con esa palabra en el pie de foto.
- [ ] Ocultar Reels quita el acceso del menú y los reels sugeridos en Inicio. Un reel abierto desde un enlace o un mensaje se sigue viendo.
- [ ] El botón Descargar no tapa el de sonido ni los de la columna de un reel.
- [ ] Repetir las comprobaciones de Task 5 en la web real, con un reel y una publicación de varios vídeos.
- [ ] Ejecutar `Tools/test.sh`. Expected: `OK`. Commit: `Calma en Instagram`.

### Task 7: Nombre, documentación e instalación

**Files:** Modify `manifest.json`, `_locales/*`, `popup.html`, textos de la app, `Tools/*.sh`, `README.md`, `README.es.md`, `CHANGELOG.md`, proyecto de Xcode

- [ ] «Calma» en todo lo visible; versión `2.0.0`. `Tools/install.sh` instala `Calma.app` y retira `/Applications/CleanTube.app` solo si su identificador es `com.personal.cleantube`.
- [ ] Actualizar los README con los sitios, los límites y el aviso de descargar solo contenido propio o autorizado.
- [ ] Ejecutar `Tools/test.sh` y `Tools/release.sh`, instalar y comprobar que los ajustes de YouTube siguen ahí.
- [ ] Pasar la revisión final de toda la rama.
- [ ] Commit: `Calma 2.0.0`. Renombrar el repositorio, subir y publicar quedan a la espera de que Sergio lo pida.
