# CleanTube en más sitios: X e Instagram

Estado: aprobado el 2026-12-26.

## Para qué

Tener en X e Instagram la misma experiencia limpia que ya hay en YouTube, y poder guardar vídeos de esos dos sitios sin pasar por webs llenas de anuncios. Es para uso personal, en un repositorio público.

## Qué se verá

La ventana de la extensión muestra solo las opciones del sitio abierto. En YouTube queda igual que ahora.

| Apartado | X | Instagram |
|---|---|---|
| **Ocultar** | Tendencias, «A quién seguir», anuncios, avisos de Premium | Reels, sugerencias, anuncios |
| **Elegido por ti** | Sí, con su propia lista | Sí, con su propia lista |
| **Vídeo** | PiP y Descargar | PiP y Descargar |
| **Fuente** | Sí, propia del sitio | Sí, propia del sitio |

```
┌───────────────────────────────┐
│          Abrir en PiP         │
│ Ocultar        3 de 4 ocultos ›│
│ Elegido por ti               ›│
│ Fuente            La de X    ›│
└───────────────────────────────┘
```

**Descargar** es un botón sobre cada vídeo, dentro de la página.
- Guarda el MP4 de mayor calidad que ofrezca el sitio en la carpeta de descargas de Safari.
- Nombre: `autor - id de la publicación.mp4`.
- Mientras trabaja muestra el progreso. Si falla, dice por qué y permite reintentar.
- Si el sitio no ofrece un archivo descargable, el botón no aparece.

En una página de otro sitio, la ventana indica en qué sitios funciona.

## Qué no incluye

- Descarga en YouTube. Se valoró y se deja para más adelante.
- Twitch: después, y sin descarga.
- Saltar anuncios, patrocinios, calidad, velocidad o volumen fuera de YouTube.
- Descarga de fotos, historias, directos ni varias publicaciones a la vez.
- Contenido de pago o con protección anticopia. Solo se descarga lo que la página ya está mostrando en la sesión del usuario.

## Qué sería un fracaso

- Perder o cambiar los ajustes actuales de YouTube.
- Que YouTube vaya más lento por código de los otros sitios.
- Ocultar de más: es preferible que se escape un anuncio a que desaparezca una publicación normal.
- Enviar datos fuera de los propios sitios.

## Cómo se construye

**Opciones para la descarga en YouTube**
- **A.** Guardar lo que se reproduce: sin instalar nada, pero lenta y frágil.
- **B.** App de Mac con `yt-dlp`: rápida, pero exige instalar y actualizar otra herramienta, y va contra las normas de YouTube.
- **C.** Sin descarga. **Elegida por Sergio**, por el momento.

**Una extensión o varias.** Una sola: comparte selector, fuentes, PiP, textos y ventana, y se instala una vez. Varias extensiones duplicarían todo eso.

**Decisiones técnicas** (propuestas mías)
- Cada sitio declara sus propios scripts y estilos en el manifiesto. Así YouTube no carga nada de X ni de Instagram.
- Lo común (textos, selector, fuentes, PiP, elementos ocultos) se separa de lo específico de YouTube.
- Los ajustes de YouTube conservan sus claves. Los nuevos se guardan aparte, por sitio.
- Se conserva el identificador interno `com.personal.cleantube`, para no perder los ajustes guardados.
- Para ocultar se usan atributos estables y enlaces, no clases generadas. Los anuncios se reconocen por su etiqueta en español e inglés.
- Safari no ofrece la API de descargas. Se localiza el MP4 en los datos que recibe la página, se baja desde la propia página y se guarda como archivo.
- Textos en español e inglés, como el resto.
- Safari pedirá permiso para los sitios nuevos.

## Orden de trabajo

1. **Prueba de descarga** en X y en Instagram, desechable. Si en uno no es viable, ese sitio sale sin el botón y se avisa antes de seguir.
2. Separar lo común sin cambiar nada en YouTube.
3. X.
4. Instagram.
5. Cambio de nombre, README y publicación, cuando Sergio lo pida.

X e Instagram muestran casi todo solo con la sesión iniciada. Para probarlos hará falta que Sergio la inicie en el navegador integrado; Claude no introduce contraseñas ni publica, sigue o da «me gusta».

## Resultado de la prueba de descarga (2026-12-26)

Hecha sin sesión, con publicaciones públicas. Viable en los dos sitios.

- **X:** React guarda en el reproductor `media.video_info` con todas las calidades. Dos vídeos leídos: 4K, H.264 y AAC, con la duración correcta. En los directos no hay esos datos, así que no saldrá el botón.
- **Instagram:** React guarda `implementations[].data.hdSrc`. Un reel leído: 720 × 1280, H.264 y AAC, con la duración correcta.
- Los dos servidores dejan leer el archivo desde la página, sin pedir permisos nuevos para ellos.
- Falta comprobarlo dentro de Safari y con la sesión iniciada.
- Un minuto en 4K ocupa unos 140 MB.

## Cómo se comprueba

- YouTube: repetir las pruebas actuales y comparar ajustes antes y después.
- X e Instagram: cada opción encendida y apagada, en español e inglés, al navegar sin recargar y con la lista creciendo.
- Descarga: el archivo se abre, tiene imagen y sonido, y dura lo mismo que el original.
- La ventana mantiene 340 px de ancho y no pasa de 600 px de alto.

## Nombre

«Tube» deja de encajar. El nuevo nombre es **Calma**. El repositorio se renombraría y GitHub redirige los enlaces antiguos.
