<p align="center">
  <img src="docs/imagenes/icono.png" width="112" alt="Icono de CleanTube">
</p>

<h1 align="center">CleanTube</h1>

<p align="center">YouTube en Safari, sin lo que sobra.</p>

<p align="center"><a href="README.md">English</a> · Español</p>

<p align="center">
  <img src="docs/imagenes/ventana.png" width="340" alt="Ventana de CleanTube con el botón de PiP y los ajustes de reproducción">
</p>

CleanTube es una extensión de Safari para Mac que quita distracciones de YouTube y añade lo que le falta. Todo se activa o se quita por separado, y los cambios se ven al momento. Está en español e inglés, y sigue el idioma de Safari.

## Qué hace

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

## Instalación

Necesitas **macOS 26 o posterior**. Está probada en macOS 27.3 con Safari 27.

### Desde el código (recomendado)

Hacen falta Xcode (probado con la versión 27.3) y una cuenta de Apple añadida en **Xcode → Settings → Accounts**, con un certificado *Apple Development*. Sirve una cuenta gratuita.

```bash
git clone https://github.com/sergionvte/CleanTube.git
```

```bash
CleanTube/Tools/install.sh
```

El script compila la extensión, la copia en `/Applications` y la abre. Después:

1. En **Safari → Ajustes → Extensiones**, activa CleanTube.
2. Dale permiso para `youtube.com`.
3. Cierra Safari con ⌘Q y vuelve a abrirlo.

### Desde una release

1. Descarga `CleanTube-X.Y.Z.zip` y su `.sha256` desde [Releases](https://github.com/sergionvte/CleanTube/releases).
2. Comprueba que el archivo llegó bien con `shasum -a 256 -c CleanTube-X.Y.Z.zip.sha256`.
3. Descomprímelo, mueve `CleanTube.app` a Aplicaciones y ábrela.
4. En **Safari → Ajustes → Avanzado**, activa las funciones para desarrolladores web. Luego, en **Ajustes → Desarrollador**, activa **Permitir extensiones sin firmar**.
5. Activa CleanTube en **Ajustes → Extensiones**.

> [!IMPORTANT]
> Las releases llevan una firma local, sin identidad (*ad hoc*), y **no están notarizadas por Apple**. macOS puede bloquearlas al abrirlas, y Safari vuelve a desactivar las extensiones sin firmar cada vez que se cierra. Para usarla a diario, instálala desde el código.

## Privacidad

CleanTube no recoge datos ni tiene servidor propio. Los ajustes se guardan en tu Mac. Solo se conecta a:

- **YouTube**, para pedir los títulos originales.
- **[SponsorBlock](https://sponsor.ajay.app)**, para saber dónde están los patrocinios. Envía 4 caracteres de un hash, no el vídeo que ves. Se apaga con «Saltar patrocinios del vídeo».
- **Google Fonts**, solo si eliges una fuente o abres la lista de fuentes.

## Límites conocidos

- El volumen por encima del 100 % solo funciona a velocidad normal.
- El botón de PiP de la ventana puede fallar si abriste el vídeo desde un enlace directo; el del reproductor funciona siempre.
- Los fragmentos de descripción de la búsqueda siguen traducidos.
- YouTube cambia a menudo: una opción puede dejar de funcionar hasta que se actualice la extensión.

## Desarrollo

El código de la extensión está en `CleanTube Extension/Resources`, en JavaScript y CSS sin dependencias:

| Archivo | Qué hace |
|---|---|
| `i18n.js`, `_locales/` | Español o inglés, según el idioma de Safari |
| `settings.js` | Ajustes y valores por defecto |
| `content.js`, `content.css` | Aplican los ajustes a la página |
| `player.js` | Audio, subtítulos, calidad, velocidad, anuncios y patrocinios |
| `original.js` | Títulos, portadas y descripciones originales |
| `captions-menu.js` | Menú de subtítulos corto |
| `boost.js` | Volumen por encima del 100 % |
| `related.js` | Límite de recomendados |
| `pip.js` | Botón de PiP |
| `picker.js` | Selector para ocultar elementos |
| `popup.*`, `fonts.js` | Ventana de la extensión y lista de fuentes |

Para publicar una versión, cambia `version` en `manifest.json`, añade su sección a [CHANGELOG.md](CHANGELOG.md), sube los cambios a `main` y ejecuta `Tools/release.sh --publicar`.

## Créditos y licencia

Los tramos patrocinados vienen de [SponsorBlock](https://sponsor.ajay.app), con licencia [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). CleanTube no tiene relación con YouTube ni con Google.

Todavía no se ha elegido una licencia. Mientras no haya un archivo `LICENSE`, se reservan todos los derechos.
