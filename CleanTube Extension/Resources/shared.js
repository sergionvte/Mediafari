// Lo común a todos los sitios: ajustes, fuente, elementos ocultos, PiP y mensajes de la ventana.
// Cada sitio define antes SITE. Los ajustes activos se reflejan en <html data-ytl="…"> para el CSS.
const store = browser.storage.local;
let settings = { ...SITE_DEFAULTS[SITE.id] };
const customStyle = document.createElement("style");
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";

function fontRule(font) {
  const except = SITE.keepFont ? `:not(${SITE.keepFont})` : "";
  return `html *${except} {
    font-family: "${CSS.escape(font)}", Roboto, Arial, sans-serif !important;
  }`;
}

// X e Instagram bloquean las fuentes de otros servidores: aquí las descarga la extensión y las registra ella.
let embeddedFont = "";
async function embedFont(font) {
  if (font === embeddedFont) return;
  embeddedFont = font;
  const answer = await fetch(googleFontsUrl([font]));
  const faces = fontFaces(await answer.text());
  // Las fuentes variables usan el mismo archivo para todos los grosores.
  const files = new Map();
  for (const { url } of faces) {
    if (!files.has(url)) files.set(url, fetch(url).then((file) => file.arrayBuffer()));
  }
  await Promise.all(
    faces.map(async ({ url, weight, unicodeRange }) => {
      const face = new FontFace(font, await files.get(url), { weight, ...(unicodeRange && { unicodeRange }) });
      document.fonts.add(await face.load());
    })
  );
}

function applyFont({ font }) {
  if (SITE.embedFonts) {
    if (font) embedFont(font).catch(() => (embeddedFont = "")); // Sin conexión queda la de reserva.
    return;
  }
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
  // Una regla por elemento: si una deja de ser válida, no afecta a las demás.
  const rules = settings.hidden
    .filter(({ off }) => !off)
    .map(({ selector }) => `${selector} { ${SITE.hideRule?.(selector) ?? "display: none !important"}; }`);
  if (settings.font) rules.push(fontRule(settings.font));
  const css = rules.join("\n");
  if (customStyle.textContent !== css) customStyle.textContent = css;
  if (!customStyle.isConnected) document.documentElement.append(customStyle);
  applyFont(settings);
  SITE.apply?.(settings);
}

async function loadSettings() {
  settings = await readSettings(store, SITE.id);
  applySettings();
}

applySettings(); // Valores por defecto al instante, para evitar parpadeos.
loadSettings();
browser.storage.onChanged.addListener((changes) => {
  const own = SITE.id === "youtube" ? SITE_DEFAULTS.youtube : { [SITE.id]: true };
  if (Object.keys(changes).some((key) => key in own)) loadSettings();
});

const updateHidden = (change) => writeSettings(store, SITE.id, ({ hidden }) => ({ hidden: change(hidden) }));

// El icono de la barra se entreabre; también al volver atrás, que no carga la página de nuevo.
const showActive = () => browser.runtime.sendMessage({ type: "active" }).catch(() => {});
showActive();
window.addEventListener("pageshow", ({ persisted }) => persisted && showActive());

// El vídeo que se está viendo: el que está en PiP, el que se reproduce o el que queda a la vista.
function currentVideo() {
  const videos = [...document.querySelectorAll("video")].filter((video) => video.readyState > 0);
  return (
    videos.find((video) => video.webkitPresentationMode === "picture-in-picture") ??
    videos.find((video) => !video.paused) ??
    videos.find((video) => (!SITE.player || video.closest(SITE.player)) && video.checkVisibility())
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
  if (message.type === "site") return Promise.resolve({ id: SITE.id });
  if (message.type === "pip-state") return Promise.resolve(pipState());
  if (message.type === "pip") return togglePip();
  if (message.type !== "pick") return;
  startPicking({
    save: (item) =>
      updateHidden((list) => [...list.filter((other) => other.selector !== item.selector), item]),
    undo: (selector) => updateHidden((list) => list.filter((item) => item.selector !== selector)),
  });
});
