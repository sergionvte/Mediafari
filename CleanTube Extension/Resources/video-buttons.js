// X e Instagram: botones de Descargar y PiP sobre cada vídeo.
const VIDEO_BUTTONS = `
  <style>
    :host { all: initial; }
    div { display: flex; gap: 6px; }
    button { display: flex; align-items: center; justify-content: center; gap: 6px; box-sizing: border-box; min-width: 32px; height: 32px; margin: 0; padding: 0 8px;
      border: 0; border-radius: 16px; background: rgb(0 0 0 / 65%); color: #fff; font: 600 13px/1 -apple-system, system-ui, sans-serif;
      font-variant-numeric: tabular-nums; white-space: nowrap; cursor: pointer; }
    button:hover { background: rgb(0 0 0 / 82%); }
    button:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
    [hidden] { display: none; }
    svg { flex: none; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .solid { fill: currentColor; stroke: none; }
  </style>
  <div>
    <button class="download" type="button" hidden>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8m-3.2-3L8 10.2 11.2 7M2.5 13.5h11"/></svg><span role="status"></span>
    </button>
    <button class="pip" type="button">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 12.5h-3A1.5 1.5 0 0 1 2 11V4.5A1.5 1.5 0 0 1 3.5 3h9A1.5 1.5 0 0 1 14 4.5V6"/><rect class="solid" x="8.5" y="8" width="6.5" height="5.5" rx="1"/></svg>
    </button>
  </div>`;

const TEXT = {
  idle: say("Descargar", "Download"),
  busy: say("Descargando…", "Downloading…"),
  saved: say("Guardado", "Saved"),
  failed: say("No se pudo. Reintentar", "Couldn’t download. Retry"),
};

// El contenedor más exterior del mismo tamaño que el vídeo: queda por encima de los controles de la web.
// Nunca abarca dos vídeos, como pasaría en un carrusel.
function frameOf(video) {
  const { offsetWidth: width, offsetHeight: height } = video;
  let frame = video.parentElement;
  for (let node = frame; node && node.localName !== "article" && node !== document.body; node = node.parentElement) {
    if (Math.abs(node.offsetWidth - width) > 2 || Math.abs(node.offsetHeight - height) > 2) break;
    if (node.querySelectorAll("video").length > 1) break;
    if (getComputedStyle(node).position !== "static") frame = node;
  }
  return frame;
}

function addButtons(video) {
  const frame = frameOf(video);
  const host = document.createElement("calma-video");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = VIDEO_BUTTONS;
  const downloadButton = root.querySelector(".download");
  const label = downloadButton.querySelector("span");
  const pipButton = root.querySelector(".pip");
  pipButton.title = say("Imagen dentro de imagen (PiP)", "Picture in Picture (PiP)");
  pipButton.setAttribute("aria-label", pipButton.title);
  let cancel = null;

  function show(text, state) {
    label.textContent = text;
    host.dataset.state = state;
    downloadButton.title = state === "busy" ? say("Cancelar la descarga", "Cancel download") : "";
  }
  show(TEXT.idle, "idle");

  // La web puede cambiar el vídeo del mismo hueco por otro, o quitarlo.
  const current = () => (video.isConnected ? video : frame.querySelector("video"));
  host.refresh = () => {
    const found = current();
    downloadButton.hidden = !cancel && !(settings.download && found && findFile(found));
  };

  async function start() {
    const target = current();
    cancel = new AbortController();
    show(TEXT.busy, "busy");
    try {
      const url = target && findFile(target);
      if (!url) throw new Error("Vídeo no encontrado");
      const { author, id } = SITE.post(target, url);
      const blob = await download(url, {
        signal: cancel.signal,
        onProgress: (value) => show(value === null ? TEXT.busy : `${Math.floor(value * 100)} %`, "busy"),
      });
      saveFile(blob, fileName(author, id));
      show(TEXT.saved, "saved");
      setTimeout(() => host.dataset.state === "saved" && show(TEXT.idle, "idle"), 3000);
    } catch (error) {
      if (error.name === "AbortError") show(TEXT.idle, "idle");
      else show(TEXT.failed, "failed");
    } finally {
      cancel = null;
    }
  }
  downloadButton.addEventListener("click", () => (cancel ? cancel.abort() : start()));
  pipButton.addEventListener("click", () => {
    const target = current();
    const active = target?.webkitPresentationMode === "picture-in-picture";
    target?.webkitSetPresentationMode(active ? "inline" : "picture-in-picture");
  });

  // Que pulsar aquí no abra la publicación ni pause el vídeo.
  for (const type of ["click", "dblclick", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "keydown", "keyup"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
  frame.append(host);
  return host;
}

const videoButtons = new WeakMap();
function refreshButtons({ target: video }) {
  if (!(video instanceof HTMLVideoElement) || !video.parentElement) return;
  let host = videoButtons.get(video);
  if (!host?.isConnected) {
    host = frameOf(video).querySelector(":scope > calma-video") ?? addButtons(video);
    videoButtons.set(video, host);
  }
  host.refresh();
}
// Los eventos multimedia no se propagan, pero sí se capturan desde el documento.
for (const type of ["loadedmetadata", "playing"]) document.addEventListener(type, refreshButtons, true);

// Al cambiar la opción en la ventana, los botones ya puestos se enteran al momento.
SITE.apply = () => document.querySelectorAll("calma-video").forEach((host) => host.refresh?.());
