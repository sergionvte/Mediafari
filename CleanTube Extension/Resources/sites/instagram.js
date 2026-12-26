// Instagram: lo que shared.js, picker.js y los botones de vídeo necesitan saber de este sitio.
const POST_LINK = /^\/(?:([\w.]+)\/)?(?:p|reels?)\/([\w-]{8,})/;
const USER_LINK = /^\/([\w.]+)\/(?:reels\/)?$/;

// Lo mismo que hace instagram.css con anuncios y sugerencias.
const COLLAPSED =
  "height: 0 !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: hidden !important; visibility: hidden !important";

const SITE = {
  id: "instagram",
  embedFonts: true,

  // Selector visual
  cards: "article",
  roots: "main, body",
  protected: "main, body",
  core: "main",
  named: /\[|:has\(/,
  cardTitle: "a[href]:not(:has(img))", // El autor
  everyCard: say("en todas las publicaciones", "on every post"),
  cardSelector(card) {
    const id = [...card.querySelectorAll("a[href]")].map((link) => new URL(link.href).pathname.match(POST_LINK)?.[2]).find(Boolean);
    return id ? `article:has(a[href*="/${id}/"])` : null;
  },
  rootSelector: (root) => root.localName,
  // Una publicación sin caja (display: none) descoloca a Instagram, que salta al principio: se deja con altura cero.
  hideRule: (selector) => (selector.startsWith("article:has(") ? COLLAPSED : null),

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

// Las publicaciones sugeridas solo se distinguen por su etiqueta, que va antes de los botones de la
// publicación. El pie de foto, donde alguien podría escribir lo mismo, va después.
const SUGGESTED = /^(Sugerencias? para ti|Suggested for you)$/;
function isSuggested(post) {
  const actions = post.querySelector("section");
  return [...post.querySelectorAll("span")].some(
    (label) =>
      !label.children.length &&
      SUGGESTED.test(label.textContent.trim()) &&
      label.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING
  );
}

// Se marcan en cuanto están completas, antes de que lleguen a pintarse.
new MutationObserver(() => {
  for (const post of document.querySelectorAll("article:not([data-calma]):has(section)")) {
    post.dataset.calma = isSuggested(post) ? "suggested" : "post";
  }
}).observe(document, { subtree: true, childList: true });
