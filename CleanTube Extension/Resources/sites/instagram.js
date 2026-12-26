// Instagram: lo que shared.js, picker.js y los botones de vídeo necesitan saber de este sitio.
const POST_LINK = /^\/(?:([\w.]+)\/)?(?:p|reels?)\/([\w-]{8,})/;
const USER_LINK = /^\/([\w.]+)\/(?:reels\/)?$/;

const SITE = {
  id: "instagram",
  embedFonts: true,

  // Autor e identificador de la publicación, para el nombre del archivo.
  post(video) {
    const paths = (element) => [...element.querySelectorAll("a[href]")].map((link) => new URL(link.href).pathname);
    // En el visor de reels no hay <article>: se sale del vídeo hasta encontrar al autor.
    let area = video.closest("article") ?? video.parentElement;
    while (area.parentElement && !paths(area).some((path) => USER_LINK.test(path))) area = area.parentElement;
    const links = paths(area);
    const post = links.map((path) => path.match(POST_LINK)).find(Boolean) ?? location.pathname.match(POST_LINK);
    const user = links.map((path) => path.match(USER_LINK)?.[1]).find(Boolean);
    return { author: user ?? post?.[1] ?? "", id: post?.[2] ?? "" };
  },
};
