<p align="center">
  <img src="docs/imagenes/icono.png" width="112" alt="Icono de Mediafari">
</p>

<h1 align="center">Mediafari</h1>

<p align="center">YouTube, X e Instagram a tu gusto, en Safari.</p>

<p align="center"><a href="README.md">English</a> · Español</p>

<p align="center">
  <img src="docs/imagenes/ventana.png" width="340" alt="Ventana de Mediafari con el botón de PiP y los ajustes de reproducción">
</p>

Mediafari (antes CleanTube y Calma) es una extensión de Safari para Mac que te deja personalizar YouTube, X e Instagram: quita distracciones y añade lo que les falta. Todo se activa o se quita por separado, y los cambios se ven al momento. Está en español e inglés, y sigue el idioma de Safari.

## Qué hace

### YouTube

| Apartado | Opciones |
|---|---|
| **Ocultar** | Shorts, resultados patrocinados, avisos de Premium, botón Crear, micrófono, sección «Más», categorías, tipos de vídeo, publicaciones, promociones, chat en directo, comentarios, recomendados y vídeos al final |
| **Elegido por ti** | Señala cualquier elemento de la página para ocultarlo. Se recuerda, y puedes volver a mostrarlo cuando quieras |
| **Saltar** | Anuncios, en cuanto YouTube permite omitirlos, y patrocinios dentro del vídeo |
| **Idioma** | Audio, títulos, portadas y descripciones originales; subtítulos en español o inglés, con un menú de idiomas corto |
| **Reproducción** | Calidad fija, velocidad recordada por canal, sin reproducción automática y Shorts como vídeo normal |
| **Recomendados** | Límite de 5 a 200 vídeos, o sin límite |
| **Reproductor** | Botón de PiP y botón para subir el volumen hasta el 400 % |
| **Fuente** | Más de 1.600 familias de Google Fonts |

### X e Instagram

| Apartado | X | Instagram |
|---|---|---|
| **Ocultar** | Tendencias, a quién seguir, anuncios y avisos de Premium | Reels en el menú, publicaciones y cuentas sugeridas, y anuncios |
| **En los vídeos** | Botones de descarga y PiP | Botones de descarga y PiP |
| **Elegido por ti** | Cualquier elemento de la página | Cualquier elemento de la página |
| **Fuente** | Cualquier familia de Google Fonts | Cualquier familia de Google Fonts |

**Descargar** guarda el vídeo en MP4, con la mejor calidad que ofrece el sitio, en la carpeta de descargas de Safari. Cada sitio tiene sus ajustes, y la ventana muestra los del sitio en el que estás.

El icono de la barra es un ojo cerrado. Se entreabre, en morado, en los sitios donde Mediafari actúa.

> [!IMPORTANT]
> Descarga solo vídeos tuyos o que tengas permiso para guardar. X e Instagram pueden limitar las descargas en sus condiciones.

## Instalación

Necesitas **macOS 26 o posterior**. Está probada en macOS 27.3 con Safari 27.

### Desde el código (recomendado)

Hacen falta Xcode (probado con la versión 27.3) y una cuenta de Apple añadida en **Xcode → Settings → Accounts**, con un certificado *Apple Development*. Sirve una cuenta gratuita.

```bash
git clone https://github.com/sergionvte/Mediafari.git
```

```bash
Mediafari/Tools/install.sh
```

El script compila la extensión, la copia en `/Applications` y la abre. Después:

1. En **Safari → Ajustes → Extensiones**, activa Mediafari.
2. Dale permiso para `youtube.com`, `x.com` e `instagram.com`, o solo para los que quieras.
3. Cierra Safari con ⌘Q y vuelve a abrirlo.

### Desde una release

1. Descarga `Mediafari-X.Y.Z.zip` y su `.sha256` desde [Releases](https://github.com/sergionvte/Mediafari/releases).
2. Comprueba que el archivo llegó bien con `shasum -a 256 -c Mediafari-X.Y.Z.zip.sha256`.
3. Descomprímelo, mueve `Mediafari.app` a Aplicaciones y ábrela.
4. En **Safari → Ajustes → Avanzado**, activa las funciones para desarrolladores web. Luego, en **Ajustes → Desarrollador**, activa **Permitir extensiones sin firmar**.
5. Activa Mediafari en **Ajustes → Extensiones**.

> [!IMPORTANT]
> Las releases llevan una firma local, sin identidad (*ad hoc*), y **no están notarizadas por Apple**. macOS puede bloquearlas al abrirlas, y Safari vuelve a desactivar las extensiones sin firmar cada vez que se cierra. Para usarla a diario, instálala desde el código.

## Privacidad

Mediafari no recoge datos ni tiene servidor propio. Los ajustes se guardan en tu Mac. Solo se conecta a:

- **YouTube**, para pedir los títulos originales.
- **X e Instagram**, para guardar un vídeo cuando pulsas Descargar. Llega directamente de sus servidores.
- **[SponsorBlock](https://sponsor.ajay.app)**, para saber dónde están los patrocinios. Envía 4 caracteres de un hash, no el vídeo que ves. Se apaga con «Saltar patrocinios del vídeo».
- **Google Fonts**, solo si eliges una fuente o abres la lista de fuentes.

## Límites conocidos

- El volumen por encima del 100 % solo funciona a velocidad normal.
- El botón de PiP de la ventana puede fallar si abriste el vídeo desde un enlace directo; el del reproductor funciona siempre.
- Los fragmentos de descripción de la búsqueda siguen traducidos.
- Los vídeos de YouTube no se pueden descargar, y los directos tampoco.
- En X e Instagram, la fuente elegida solo cubre el alfabeto latino.
- Las publicaciones sugeridas de Instagram solo se reconocen con Instagram en español o inglés.
- X puede seguir mostrando cuentas para seguir entre las publicaciones.
- Estos sitios cambian a menudo: una opción puede dejar de funcionar hasta que se actualice la extensión.

## Desarrollo

El código de la extensión está en `CleanTube Extension/Resources`, en JavaScript y CSS sin dependencias:

| Archivo | Qué hace |
|---|---|
| `i18n.js`, `_locales/` | Español o inglés, según el idioma de Safari |
| `settings.js` | Ajustes y valores por defecto |
| `shared.js` | Lo común a todos los sitios: ajustes, fuente, elementos ocultos y PiP |
| `content.js`, `content.css` | Opciones de YouTube |
| `sites/` | Opciones de X y de Instagram |
| `video-buttons.*` | Botones de descarga y PiP en X e Instagram |
| `media.js`, `download.js` | Localizan el archivo del vídeo y lo guardan |
| `player.js` | Audio, subtítulos, calidad, velocidad, anuncios y patrocinios |
| `original.js` | Títulos, portadas y descripciones originales |
| `captions-menu.js` | Menú de subtítulos corto |
| `boost.js` | Volumen por encima del 100 % |
| `related.js` | Límite de recomendados |
| `pip.js` | Botón de PiP |
| `picker.js` | Selector para ocultar elementos |
| `background.js` | Icono de la barra |
| `popup.*`, `fonts.js` | Ventana de la extensión y lista de fuentes |

`Tools/test.sh` pasa las pruebas; necesita Node, Xcode y conexión a internet.

Para publicar una versión, cambia `version` en `manifest.json`, añade su sección a [CHANGELOG.md](CHANGELOG.md), sube los cambios a `main` y ejecuta `Tools/release.sh --publicar`.

## Créditos y licencia

Los tramos patrocinados vienen de [SponsorBlock](https://sponsor.ajay.app), con licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Mediafari no tiene relación con YouTube, Google, X ni Instagram.

Todavía no se ha elegido una licencia. Mientras no haya un archivo `LICENSE`, se reservan todos los derechos.

---

Una de [mis herramientas](https://github.com/sergionvte/tools/blob/main/README.es.md).
