// Ajustes y valores por defecto, compartidos por la página y la ventana emergente.
const DEFAULT_SETTINGS = {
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

// La API clásica acepta pesos que la familia no tenga; la nueva (css2) devuelve un error.
// Con `text` solo se descargan las letras indicadas.
function googleFontsUrl(families, text) {
  const url = new URL("https://fonts.googleapis.com/css?display=swap");
  url.searchParams.set("family", families.map((name) => `${name}:300,400,500,600,700`).join("|"));
  if (text) url.searchParams.set("text", text);
  return url.href;
}
