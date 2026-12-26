// Límite de recomendados: deja a la vista los primeros y esconde el resto. Solo cuentan los que se ven,
// porque puede haber otros ocultos por el usuario, por ser Shorts o por el propio YouTube.
const RELATED = "ytd-watch-next-secondary-results-renderer";
const RELATED_CARDS = "yt-lockup-view-model, ytd-compact-video-renderer";
const EXTRA = "data-cleantube-extra";
let relatedFrame = 0;

function limitRelated() {
  // Se ejecuta justo antes de pintar: los que sobran no llegan a verse.
  relatedFrame ||= requestAnimationFrame(() => {
    relatedFrame = 0;
    const list = document.querySelector(RELATED);
    if (!list?.offsetHeight) return;
    const limit = Number(settings.relatedLimit) || Infinity;
    list.querySelectorAll(`[${EXTRA}]`).forEach((card) => card.removeAttribute(EXTRA));
    const visible = [...list.querySelectorAll(RELATED_CARDS)].filter((card) => card.offsetHeight);
    visible.slice(limit).forEach((card) => card.setAttribute(EXTRA, ""));
  });
}

// La lista aparece al abrir el primer vídeo y YouTube la reutiliza en los siguientes.
const relatedLists = document.getElementsByTagName(RELATED);
new MutationObserver((_, waiting) => {
  if (!relatedLists.length) return;
  waiting.disconnect();
  new MutationObserver(limitRelated).observe(relatedLists[0], {
    subtree: true,
    childList: true,
    attributeFilter: ["href", "hidden"],
  });
  limitRelated();
}).observe(document, { subtree: true, childList: true });
document.addEventListener("yt-navigate-finish", limitRelated);
