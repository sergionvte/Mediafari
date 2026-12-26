// Devuelve títulos, portadas y descripciones a su idioma original.
// Se ejecuta en el contexto de la página para poder leer los datos del reproductor.
(() => {
  const TITLES = [
    "#video-title",
    ".ytLockupMetadataViewModelTitle",
    ".shortsLockupViewModelHostMetadataTitle",
    "ytd-channel-video-player-renderer #title a",
    ".ytp-modern-videowall-still-info-title",
    ".ytp-ce-video-title",
  ].join(", ");
  const CARDS =
    "ytd-video-renderer, ytd-rich-item-renderer, ytd-grid-video-renderer, ytd-compact-video-renderer, ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer, yt-lockup-view-model, .ytp-ce-element";
  const VIDEO_LINK = 'a[href*="/watch?v="], a[href*="/shorts/"]';
  const MAX_REQUESTS = 6;
  const PAUSE_MS = 60_000;

  const titles = new Map(); // id → título original, o null si YouTube no lo da
  const queue = new Set();
  let requests = 0;
  let pausedUntil = 0;

  const enabled = () =>
    (document.documentElement.getAttribute("data-ytl") ?? "").split(" ").includes("original");
  const clean = (text) => text.replace(/\s+/g, " ").trim();
  const watchedId = () =>
    location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null;

  // Títulos: oEmbed, el servicio público de YouTube, siempre responde con el original.
  function requestTitles() {
    while (requests < MAX_REQUESTS && queue.size && Date.now() > pausedUntil) {
      const [id] = queue;
      queue.delete(id);
      requests++;
      fetchTitle(id).finally(() => {
        requests--;
        schedule();
      });
    }
  }

  async function fetchTitle(id) {
    const url = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    try {
      const response = await fetch(`/oembed?format=json&url=${url}`, { cache: "force-cache" });
      if (response.ok) titles.set(id, clean((await response.json()).title));
      else if (response.status === 429 || response.status >= 500) pausedUntil = Date.now() + PAUSE_MS;
      else titles.set(id, null); // Privado o sin permiso para insertarse
    } catch {
      pausedUntil = Date.now() + PAUSE_MS;
    }
  }

  const linkOf = (title) =>
    title.closest("a[href]") ?? title.querySelector("a[href]") ?? title.closest(CARDS)?.querySelector(VIDEO_LINK);

  function videoIdOf(link) {
    const url = link && new URL(link.href);
    // Una lista o un mix enlaza a su primer vídeo, pero su título es el de la lista.
    if (!url || (url.searchParams.has("list") && !url.searchParams.has("index"))) return null;
    return url.searchParams.get("v") ?? url.pathname.match(/^\/shorts\/([\w-]{11})/)?.[1];
  }

  // Cambia el texto sin tocar los nodos, que son de YouTube. Devuelve el texto anterior.
  function setText(element, text) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
    const old = clean(nodes.map((node) => node.data).join(""));
    if (!old || old === text) return null;
    nodes.forEach((node, index) => (node.data = index ? "" : text));
    for (const labelled of [element, element.closest("a"), element.closest("h3"), element.querySelector("a")]) {
      for (const name of ["title", "aria-label"]) {
        const value = labelled?.getAttribute(name);
        if (value?.includes(old)) labelled.setAttribute(name, value.replace(old, () => text));
      }
    }
    return old;
  }

  // Títulos ya correctos: no se vuelven a examinar mientras no cambien su texto o su enlace.
  const checked = new WeakMap();
  const isChecked = (element) => {
    const last = checked.get(element);
    return last?.link.isConnected && last.link.getAttribute("href") === last.href && last.text === element.textContent;
  };

  function fixTitles() {
    for (const element of document.querySelectorAll(TITLES)) {
      if (isChecked(element) || !element.checkVisibility()) continue;
      const link = linkOf(element);
      const id = videoIdOf(link);
      if (!id) continue;
      const original = titles.get(id);
      if (original) setText(element, original);
      else if (original === undefined) queue.add(id);
      if (original !== undefined) {
        checked.set(element, { link, href: link.getAttribute("href"), text: element.textContent });
      }
    }
    requestTitles();
  }

  // Portadas: las traducidas están en /vi_lc/ y terminan en _idioma.
  const originalImage = (url) =>
    url.replace(/\/vi_lc\/([\w-]{11})\/[^?"')]*(\?[^"')]*)?/, "/vi/$1/hq720.jpg");

  function fixImages() {
    for (const image of document.querySelectorAll('img[src*="/vi_lc/"]')) {
      const src = originalImage(image.src);
      image.addEventListener(
        "load",
        () => {
          // Si no existe en esa resolución, YouTube envía una imagen gris de 120 píxeles.
          if (image.src === src && image.naturalWidth <= 120) image.src = src.replace("hq720", "mqdefault");
        },
        { once: true }
      );
      image.src = src;
    }
    for (const element of document.querySelectorAll('[style*="/vi_lc/"]')) {
      element.style.backgroundImage = originalImage(element.style.backgroundImage).replace("hq720", "mqdefault");
    }
  }

  // Página del vídeo
  let translatedTitle = null;

  function fixWatchPage() {
    const id = watchedId();
    const details = document.querySelector("#movie_player")?.getPlayerResponse?.()?.videoDetails;
    const current = id && details?.videoId === id ? details : null;
    if (current) titles.set(id, clean(current.title));

    const heading = id && document.querySelector("ytd-watch-metadata h1 yt-formatted-string");
    const original = titles.get(id);
    if (heading && original) {
      translatedTitle = setText(heading, original) ?? translatedTitle;
      if (translatedTitle && document.title.includes(translatedTitle)) {
        document.title = document.title.replace(translatedTitle, () => original);
      }
    }
    fixDescription(current);
  }

  const letters = (text) => text.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 25);

  function fixDescription(details) {
    const box = document.querySelector("ytd-watch-metadata #description-inline-expander");
    if (!box) return;
    const places = ["#expanded", "#snippet-text"].map((selector) => box.querySelector(selector));
    const shown = letters(box.querySelector("#snippet-text > yt-attributed-string")?.textContent ?? "");
    const original = details?.shortDescription ?? "";
    // Se compara siempre: YouTube puede actualizar su descripción después de que pongamos la nuestra.
    const translated = shown && original && !places.includes(null) && letters(original) !== shown;
    const ours = box.querySelectorAll(".cleantube-description");
    if (translated && ours[0]?.dataset.id === details.videoId) return;
    ours.forEach((element) => element.remove());
    box.toggleAttribute("data-cleantube", Boolean(translated));
    if (!translated) return;

    for (const place of places) {
      const element = document.createElement("span");
      element.className = "cleantube-description";
      element.dataset.id = details.videoId;
      element.append(...linkify(original, details.videoId));
      place.append(element);
    }
  }

  // Enlaces, etiquetas y minutos vuelven a poder pulsarse.
  function linkify(text, id) {
    return text.split(/(https?:\/\/\S+|#[\p{L}\p{N}_]+|\b(?:\d+:)?\d{1,2}:\d{2}\b)/u).map((part, index) => {
      if (index % 2 === 0) return part;
      const link = document.createElement("a");
      link.textContent = part;
      if (part.startsWith("http")) {
        link.href = part;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else if (part.startsWith("#")) {
        link.href = `/hashtag/${encodeURIComponent(part.slice(1))}`;
      } else {
        const seconds = part.split(":").reduce((total, value) => total * 60 + Number(value), 0);
        link.href = `/watch?v=${id}&t=${seconds}s`;
        link.addEventListener("click", (event) => {
          event.preventDefault();
          document.querySelector("#movie_player").seekTo(seconds, true);
        });
      }
      return link;
    });
  }

  let timer = null;
  function schedule() {
    timer ??= setTimeout(() => {
      timer = null;
      if (!enabled()) return;
      fixImages();
      fixWatchPage();
      fixTitles();
    }, document.hidden ? 2000 : 100); // Sin prisa en una pestaña de fondo
  }

  // Los controles del reproductor cambian sin parar (tiempo, subtítulos) y no llevan títulos.
  const IGNORED = ".ytp-chrome-bottom, .ytp-chrome-controls, .caption-window, .ytp-tooltip";
  const matters = ({ target }) => !(target.closest ? target : target.parentElement)?.closest(IGNORED);

  new MutationObserver((changes) => {
    if (timer === null && changes.some(matters)) schedule();
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["href", "src", "data-ytl"],
  });
  document.addEventListener("yt-navigate-finish", schedule);
  document.addEventListener("loadeddata", schedule, true);
})();
