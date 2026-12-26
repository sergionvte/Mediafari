// X: lo que shared.js, picker.js y los botones de vídeo necesitan saber de este sitio.
const SITE = {
  id: "x",
  embedFonts: true,

  // Selector visual
  cards: 'article[data-testid="tweet"]',
  roots: '[data-testid="primaryColumn"], [data-testid="sidebarColumn"], header[role="banner"]',
  protected: 'main, header[role="banner"], [data-testid="primaryColumn"], [data-testid="sidebarColumn"]',
  core: '[data-testid="primaryColumn"]',
  named: /\[data-testid|:has\(/,
  cardTitle: '[data-testid="tweetText"]',
  everyCard: say("en todas las publicaciones", "on every post"),
  cardSelector(card) {
    const id = card.querySelector('a[href*="/status/"]:has(time)')?.getAttribute("href").match(/\/status\/(\d+)/)?.[1];
    return id ? `[data-testid="cellInnerDiv"]:has(article a[href*="/status/${id}"])` : null;
  },
  rootSelector: (root) => (root.dataset.testid ? `[data-testid="${root.dataset.testid}"]` : 'header[role="banner"]'),

  // Autor e identificador de la publicación, para el nombre del archivo.
  post(video, url) {
    const link = video.closest("article")?.querySelector('a[href*="/status/"]:has(time)');
    const [, author, id] = (link?.getAttribute("href") ?? location.pathname).match(/^\/([^/]+)\/status\/(\d+)/) ?? [];
    // Los anuncios no enlazan a la publicación: queda el identificador del vídeo.
    return { author: author ?? "", id: id ?? url.match(/\/(\d{10,})\//)?.[1] ?? "" };
  },
};
