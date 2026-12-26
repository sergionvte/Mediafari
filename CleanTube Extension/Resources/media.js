// X e Instagram, en el contexto de la página: localiza el MP4 de un vídeo en los datos que React guarda
// en sus elementos. download.js pregunta con «calma-find» y recibe «calma-found» en el mismo vídeo.
// Se busca cada vez: estas webs reciclan el mismo <video> para otras publicaciones.
function bestX({ variants }) {
  const files = (variants ?? []).filter((file) => file.content_type === "video/mp4" && file.url);
  return files.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0))[0] ?? null;
}

function bestInstagram({ hdSrc, sdSrc }) {
  const url = hdSrc || sdSrc;
  return url ? { url } : null;
}

(() => {
  const MAX_DEPTH = 5;
  const MAX_OBJECTS = 5000;

  // Todos los MP4 descritos en las propiedades de un componente, sin entrar en los componentes que contiene.
  function filesIn(props) {
    const seen = new Set();
    const urls = new Set();
    const visit = (value, depth) => {
      if (!value || typeof value !== "object" || value instanceof Node) return;
      if (depth > MAX_DEPTH || seen.has(value) || seen.size > MAX_OBJECTS) return;
      seen.add(value);
      const file = Array.isArray(value.variants) ? bestX(value) : "hdSrc" in value || "sdSrc" in value ? bestInstagram(value) : null;
      if (file) urls.add(file.url);
      for (const key of Object.keys(value)) {
        if (key !== "children" && !key.startsWith("_")) visit(value[key], depth + 1);
      }
    };
    visit(props, 0);
    return [...urls];
  }

  function find(video) {
    let element = video;
    let key;
    while (element && !(key = Object.keys(element).find((name) => name.startsWith("__reactFiber$")))) element = element.parentElement;
    const post = video.closest("article");
    // En X la portada lleva el mismo identificador que el archivo: evita confundirlo con el de una cita.
    const id = video.poster.match(/_thumb\/([\w-]+)/)?.[1];
    for (let fiber = element?.[key]; fiber && !(post && fiber.stateNode === post); fiber = fiber.return) {
      const urls = filesIn(fiber.memoizedProps).filter((url) => !id || url.includes(id));
      if (urls.length) return urls.length === 1 ? urls[0] : null;
    }
    return null;
  }

  document.addEventListener("calma-find", ({ target }) => {
    if (!(target instanceof HTMLVideoElement)) return;
    let url = null;
    try {
      url = find(target);
    } catch {} // Si la web cambia sus datos, simplemente no hay botón.
    target.dispatchEvent(new CustomEvent("calma-found", { detail: JSON.stringify(url ? { url } : {}) }));
  });
})();
