// YouTube: lo que shared.js y picker.js necesitan saber de este sitio, y sus ajustes propios.
const SITE = {
  id: "youtube",
  player: "#movie_player",
  // Los subtítulos conservan la fuente elegida en el reproductor.
  keepFont: ".caption-window, .caption-window *",

  // Selector visual
  cards:
    "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, ytd-playlist-video-renderer, yt-lockup-view-model",
  roots:
    "ytd-masthead, ytd-guide-renderer, ytd-mini-guide-renderer, #movie_player, ytd-watch-flexy, ytd-search, ytd-browse, ytd-app",
  // Nunca se ofrecen, ni lo que contenga el núcleo: dejarían la página inservible.
  protected: "ytd-page-manager, #movie_player, ytd-masthead, ytd-app",
  core: "#movie_player, ytd-page-manager",
  named: /^\w+[#.]/,
  cardTitle: "#video-title, h3",
  everyCard: say("en todos los vídeos", "on every video"),
  // Una tarjeta entera se recuerda por su vídeo, no por su posición.
  cardSelector(card) {
    const id = card.querySelector('a[href*="/watch?v="]')?.getAttribute("href").match(/[?&]v=([\w-]{11})/)?.[1];
    return id ? `${card.localName}:has(a[href*="v=${id}"])` : null;
  },
  rootSelector(root) {
    if (root.id === "movie_player") return "#movie_player";
    const subtype = root.getAttribute("page-subtype");
    return root.localName + (subtype ? `[page-subtype="${CSS.escape(subtype)}"]` : "");
  },

  // content.css, player.js y los demás los leen de estos atributos.
  apply(settings) {
    setAttribute("data-ytl-lang", settings.captionLang);
    setAttribute("data-ytl-quality", settings.quality);
    setAttribute("data-ytl-related", settings.relatedLimit);
    setAttribute("data-ytl-speeds", JSON.stringify(settings.speeds));
    limitRelated();
    openShortAsVideo();
  },
};

function openShortAsVideo() {
  const id = location.pathname.match(/^\/shorts\/([\w-]+)/)?.[1];
  if (id && settings.shortsAsVideo) location.replace(`/watch?v=${id}`);
}

// player.js no puede guardar nada: avisa de los cambios de velocidad con este evento.
document.addEventListener("cleantube-speed", async ({ detail }) => {
  const { channel, rate } = JSON.parse(detail);
  if (!/^UC[\w-]{22}$/.test(channel) || !(rate > 0 && rate <= 16)) return;
  await writeSettings(browser.storage.local, "youtube", ({ speeds }) => {
    if (rate === 1) delete speeds[channel];
    else speeds[channel] = rate;
    return { speeds };
  });
});

document.addEventListener("yt-navigate-finish", openShortAsVideo);
