// Ajustes y valores por defecto, compartidos por las páginas y la ventana emergente.
const YOUTUBE_DEFAULTS = {
  chat: true,
  shorts: true,
  posts: true,
  more: true,
  homeChips: true,
  searchChips: true,
  create: true,
  mic: true,
  audio: true,
  original: true, // Títulos, portadas y descripciones sin traducir
  captions: true,
  captionLang: say("es", "en"),
  ads: true,
  premium: true, // Avisos para contratar Premium
  skipAds: true,
  sponsors: true, // Patrocinios dentro del vídeo, según SponsorBlock
  quality: "hd1080", // Máxima resolución que se pide; "auto" = la decide YouTube
  relatedLimit: "40", // Vídeos recomendados a partir de los cuales no se cargan más; "" = sin límite
  noAutoplay: true,
  channelSpeed: true,
  speeds: {}, // Velocidad de cada canal: { id del canal: velocidad }; sin entrada = 1
  font: "", // Familia de Google Fonts; vacío = la de YouTube
  hidden: [], // Elementos ocultados a mano: { selector, label, off }; off = guardado, pero visible
  // Sugerencias, apagadas por defecto
  promos: false,
  endscreen: false,
  comments: false,
  related: false,
  shortsAsVideo: false,
};

const SITE_DEFAULTS = {
  youtube: YOUTUBE_DEFAULTS,
  x: { trends: true, follow: true, ads: true, premium: true, download: true, font: "", hidden: [] },
  instagram: { reels: true, suggested: true, ads: true, download: true, font: "", hidden: [] },
};

// Los de YouTube se guardan sueltos, como siempre; los de otro sitio, juntos en una clave con su nombre.
async function readSettings(store, site, defaults = SITE_DEFAULTS[site]) {
  if (site === "youtube") return store.get(defaults);
  return { ...defaults, ...(await store.get({ [site]: {} }))[site] };
}

// `change` son los valores nuevos o una función que los calcula a partir de los actuales.
// Los cambios van de uno en uno para que dos seguidos no se pisen.
let lastWrite = Promise.resolve();
function writeSettings(store, site, change) {
  const write = lastWrite.then(async () => {
    const values = typeof change === "function" ? change(await readSettings(store, site)) : change;
    if (site === "youtube") return store.set(values);
    const saved = (await store.get({ [site]: {} }))[site];
    return store.set({ [site]: { ...saved, ...values } });
  });
  lastWrite = write.catch(() => {});
  return write;
}

// La API clásica acepta pesos que la familia no tenga; la nueva (css2) devuelve un error.
// Con `text` solo se descargan las letras indicadas.
function googleFontsUrl(families, text) {
  const url = new URL("https://fonts.googleapis.com/css?display=swap");
  url.searchParams.set("family", families.map((name) => `${name}:300,400,500,600,700`).join("|"));
  if (text) url.searchParams.set("text", text);
  return url.href;
}

// Los archivos que describe una hoja de Google Fonts; si vienen por alfabetos, solo los latinos.
function fontFaces(css) {
  const blocks = [...css.matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*{([^}]+)}/g)];
  return blocks
    .filter(([, subset]) => !subset || subset.startsWith("latin"))
    .map(([, , rules]) => ({
      url: rules.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1],
      weight: rules.match(/font-weight:\s*([^;]+);/)?.[1],
      unicodeRange: rules.match(/unicode-range:\s*([^;]+);/)?.[1],
    }))
    .filter(({ url }) => url);
}
