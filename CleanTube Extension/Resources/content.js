// Refleja los ajustes como atributos de <html>; content.css y player.js los leen de ahí.
let settings = { ...DEFAULT_SETTINGS };
const customStyle = document.createElement("style");
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";

// Los subtítulos conservan la fuente elegida en el reproductor.
function fontRule(font) {
  return `html *:not(.caption-window, .caption-window *) {
    font-family: "${CSS.escape(font)}", Roboto, Arial, sans-serif !important;
  }`;
}

function applyFont({ font }) {
  if (!font) return fontLink.remove();
  const url = googleFontsUrl([font]);
  if (fontLink.href !== url) fontLink.href = url;
  if (!fontLink.isConnected) document.documentElement.append(fontLink);
}

// Escribir en la página cuesta aunque el valor sea el mismo: solo se escribe lo que cambia.
function setAttribute(name, value) {
  const root = document.documentElement;
  if (root.getAttribute(name) !== value) root.setAttribute(name, value);
}

function applySettings() {
  const active = Object.keys(settings).filter((key) => settings[key] === true);
  setAttribute("data-ytl", active.join(" "));
  setAttribute("data-ytl-lang", settings.captionLang);
  setAttribute("data-ytl-quality", settings.quality);
  setAttribute("data-ytl-related", settings.relatedLimit);
  setAttribute("data-ytl-speeds", JSON.stringify(settings.speeds));
  // Una regla por elemento: si una deja de ser válida, no afecta a las demás.
  const rules = settings.hidden
    .filter(({ off }) => !off)
    .map(({ selector }) => `${selector} { display: none !important; }`);
  if (settings.font) rules.push(fontRule(settings.font));
  const css = rules.join("\n");
  if (customStyle.textContent !== css) customStyle.textContent = css;
  if (!customStyle.isConnected) document.documentElement.append(customStyle);
  applyFont(settings);
  limitRelated();
  openShortAsVideo();
}

function openShortAsVideo() {
  const id = location.pathname.match(/^\/shorts\/([\w-]+)/)?.[1];
  if (id && settings.shortsAsVideo) location.replace(`/watch?v=${id}`);
}

applySettings(); // Valores por defecto al instante, para evitar parpadeos.
browser.storage.local.get(DEFAULT_SETTINGS).then((stored) => {
  settings = stored;
  applySettings();
});

browser.storage.onChanged.addListener((changes) => {
  for (const [key, { newValue }] of Object.entries(changes)) {
    settings[key] = newValue ?? DEFAULT_SETTINGS[key];
  }
  applySettings();
});

async function updateHidden(change) {
  const { hidden } = await browser.storage.local.get({ hidden: [] });
  await browser.storage.local.set({ hidden: change(hidden) });
}

// El vídeo que se está viendo: el del reproductor, o el de Shorts o la miniatura en marcha.
function currentVideo() {
  const videos = [...document.querySelectorAll("video")].filter((video) => video.readyState > 0);
  return (
    videos.find((video) => video.webkitPresentationMode === "picture-in-picture") ??
    videos.find((video) => !video.paused) ??
    videos.find((video) => video.closest("#movie_player") && video.checkVisibility())
  );
}

const pipState = () => {
  const video = currentVideo();
  return { video: Boolean(video), active: video?.webkitPresentationMode === "picture-in-picture" };
};

async function togglePip() {
  const { active } = pipState();
  currentVideo()?.webkitSetPresentationMode(active ? "inline" : "picture-in-picture");
  // El cambio no es inmediato; si Safari lo rechaza, tampoco avisa.
  for (let i = 0; i < 10 && pipState().active === active; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return pipState();
}

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "pip-state") return Promise.resolve(pipState());
  if (message.type === "pip") return togglePip();
  if (message.type !== "pick") return;
  startPicking({
    save: (item) =>
      updateHidden((list) => [...list.filter((other) => other.selector !== item.selector), item]),
    undo: (selector) => updateHidden((list) => list.filter((item) => item.selector !== selector)),
  });
});

// player.js no puede guardar nada: avisa de los cambios de velocidad con este evento.
document.addEventListener("cleantube-speed", async ({ detail }) => {
  const { channel, rate } = JSON.parse(detail);
  if (!/^UC[\w-]{22}$/.test(channel) || !(rate > 0 && rate <= 16)) return;
  const { speeds } = await browser.storage.local.get({ speeds: {} });
  if (rate === 1) delete speeds[channel];
  else speeds[channel] = rate;
  await browser.storage.local.set({ speeds });
});

document.addEventListener("yt-navigate-finish", openShortAsVideo);
