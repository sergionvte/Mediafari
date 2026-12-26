// X: lo que shared.js, picker.js y los botones de vídeo necesitan saber de este sitio.
const SITE = {
  id: "x",

  // Autor e identificador de la publicación, para el nombre del archivo.
  post(video, url) {
    const link = video.closest("article")?.querySelector('a[href*="/status/"]:has(time)');
    const [, author, id] = (link?.getAttribute("href") ?? location.pathname).match(/^\/([^/]+)\/status\/(\d+)/) ?? [];
    // Los anuncios no enlazan a la publicación: queda el identificador del vídeo.
    return { author: author ?? "", id: id ?? url.match(/\/(\d{10,})\//)?.[1] ?? "" };
  },
};
