// Selector visual: se señala un elemento, se resalta todo lo que se ocultaría y un clic lo guarda.
const CARDS =
  "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, ytd-playlist-video-renderer, yt-lockup-view-model";
const ROOTS =
  "ytd-masthead, ytd-guide-renderer, ytd-mini-guide-renderer, #movie_player, ytd-watch-flexy, ytd-search, ytd-browse, ytd-app";
// Nunca se ofrecen: dejarían la página inservible.
const PROTECTED = "ytd-page-manager, #movie_player, ytd-masthead, ytd-app";
const MAX_BOXES = 80;

const quoted = (value) => `"${CSS.escape(value)}"`;
const outerCard = (el) => {
  let card = el.closest(CARDS);
  while (card?.parentElement.closest(CARDS)) card = card.parentElement.closest(CARDS);
  return card;
};
const videoId = (card) =>
  card.querySelector('a[href*="/watch?v="]')?.getAttribute("href").match(/[?&]v=([\w-]{11})/)?.[1];

// Texto fijo que identifica a un botón o enlace. Los que llevan cifras cambian («32 mil Me gusta»).
function stableAttribute(el) {
  const href = el.getAttribute("href");
  if (href && /^\/[\w@/.-]+$/.test(href) && href !== "/watch") return `[href=${quoted(href)}]`;
  for (const name of ["target-id", "tab-title", "title", "aria-label"]) {
    const value = el.getAttribute(name);
    if (value && !/\d/.test(value)) return `[${name}=${quoted(value)}]`;
  }
  return "";
}

function token(el, insideCard) {
  let base = el.localName;
  const playerClass = [...el.classList].find((name) => name.startsWith("ytp-"));
  if (/^[a-z][\w-]*$/i.test(el.id)) base += `#${el.id}`;
  else if (playerClass) base += `.${playerClass}`;

  const twins = [...el.parentElement.children].filter((other) => other.matches(base));
  if (twins.length < 2) return base;

  if (!insideCard) {
    for (const source of [el, ...el.querySelectorAll("a, button, [title]")]) {
      const attribute = stableAttribute(source);
      if (!attribute) continue;
      const own = source === el ? attribute : `:has(${source.localName}${attribute})`;
      if (twins.filter((twin) => twin.matches(base + own)).length === 1) return base + own;
    }
  }
  const sameTag = [...el.parentElement.children].filter((other) => other.localName === el.localName);
  return `${base}:nth-of-type(${sameTag.indexOf(el) + 1})`;
}

function selectorFor(el) {
  const card = outerCard(el);
  // Una tarjeta entera se recuerda por su vídeo, no por su posición.
  if (card === el) {
    const id = videoId(card);
    return id ? `${card.localName}:has(a[href*="v=${id}"])` : null;
  }
  const root = card ?? el.closest(ROOTS);
  if (!root || root === el) return null;
  const subtype = root.getAttribute("page-subtype");
  const scope =
    root.id === "movie_player" ? "#movie_player" : root.localName + (subtype ? `[page-subtype=${quoted(subtype)}]` : "");

  // La ruta más corta que solo señala a este elemento dentro de su zona. Debe empezar en algo con
  // nombre propio (id, clase del reproductor o etiqueta de YouTube): «div > div» abarcaría de más.
  let path = "";
  for (let node = el; node !== root; node = node.parentElement) {
    const part = token(node, Boolean(card));
    path = part + (path && ` > ${path}`);
    if (!node.localName.includes("-") && !/^\w+[#.]/.test(part)) continue;
    const found = root.querySelectorAll(path);
    if (found.length === 1 && found[0] === el) return `${scope} ${path}`;
  }
  return `${scope} > ${path}`;
}

function labelFor(el) {
  const card = outerCard(el);
  const titled = card === el ? el.querySelector("#video-title, h3") : el;
  const text =
    titled?.getAttribute("aria-label") ||
    titled?.getAttribute("title") ||
    titled?.textContent ||
    el.querySelector("[aria-label]")?.getAttribute("aria-label") ||
    el.id ||
    el.localName;
  const short = text.replace(/\s+/g, " ").trim().slice(0, 50) || el.localName;
  return card && card !== el ? `${short} (${say("en todos los vídeos", "on every video")})` : short;
}

// Del elemento señalado hacia fuera. De varios contenedores del mismo tamaño se queda el exterior.
function levelsFrom(el) {
  const levels = [];
  let last = "";
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    if (node.matches(PROTECTED) || node.querySelector("#movie_player, ytd-page-manager")) break;
    const { x, y, width, height } = node.getBoundingClientRect();
    const size = [x, y, width, height].map(Math.round).join();
    if (width && height) {
      if (size === last) levels.pop();
      levels.push(node);
    }
    last = size;
  }
  return levels;
}

function defaultLevel(levels, pointed) {
  const card = levels.findIndex((el) => outerCard(el) === el);
  if (card >= 0) return card;
  const button = pointed.closest("a, button");
  return button ? Math.max(levels.findIndex((el) => el.contains(button)), 0) : 0;
}

let stopPicking = null;

// save({selector, label}) guarda el elemento; undo(selector) lo recupera.
function startPicking({ save, undo }) {
  stopPicking?.();
  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none";
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
    <style>
      .box { position: fixed; border: 2px solid #ff3b47; border-radius: 6px; background: rgb(255 59 71 / 22%); box-sizing: border-box; }
      .bar { position: fixed; bottom: 24px; left: 50%; translate: -50%; display: flex; align-items: center; gap: 10px;
        max-width: calc(100vw - 32px); box-sizing: border-box; padding: 10px 10px 10px 18px; border-radius: 999px;
        background: #1c1c1e; color: #fff; font: 13px/1.35 -apple-system, system-ui, sans-serif;
        box-shadow: 0 6px 28px rgb(0 0 0 / 45%), 0 0 0 1px rgb(255 255 255 / 14%); pointer-events: auto; }
      .hint { color: #a1a1a6; }
      button { font: inherit; font-weight: 600; color: #fff; background: rgb(255 255 255 / 16%); border: 0; border-radius: 999px; padding: 6px 14px; white-space: nowrap; }
      button:focus-visible { outline: 2px solid #fff; }
      button[hidden] { display: none; }
    </style>
    <div class="boxes"></div>
    <div class="bar" role="status">
      <div><div class="status">${say("Haz clic en lo que quieras ocultar", "Click what you want to hide")}</div><div class="hint">${say("↑ abarca más · ↓ abarca menos · Esc para terminar", "↑ select more · ↓ select less · Esc to finish")}</div></div>
      <button class="undo" hidden>${say("Deshacer", "Undo")}</button><button class="done">${say("Listo", "Done")}</button>
    </div>`;
  document.documentElement.append(host);
  const boxes = shadow.querySelector(".boxes");
  const status = shadow.querySelector(".status");
  const undoButton = shadow.querySelector(".undo");
  let levels = [];
  let level = 0;
  let pointed = null;
  let target = null;
  const history = [];

  function render() {
    const el = levels[level];
    const selector = el && selectorFor(el);
    target = selector ? { selector, label: labelFor(el) } : null;
    const matches = target ? [...document.querySelectorAll(selector)].slice(0, MAX_BOXES) : [];
    boxes.replaceChildren(
      ...matches.map((match) => {
        const { x, y, width, height } = match.getBoundingClientRect();
        const box = document.createElement("div");
        box.className = "box";
        box.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
        return box;
      })
    );
    if (target) status.textContent = target.label;
  }

  function point(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el || el === pointed) return;
    pointed = el;
    levels = levelsFrom(el);
    level = defaultLevel(levels, el);
    render();
  }

  const onBar = (event) => event.composedPath().includes(host);
  const block = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const handlers = {
    pointermove: (event) => !onBar(event) && point(event.clientX, event.clientY),
    click: (event) => {
      if (onBar(event)) return;
      block(event);
      point(event.clientX, event.clientY);
      if (!target) return;
      save(target);
      history.push(target.selector);
      status.textContent = `${say("Oculto", "Hidden")}: ${target.label}`;
      undoButton.hidden = false;
      boxes.replaceChildren();
      pointed = target = null;
    },
    keydown: (event) => {
      if (event.key === "Escape") stop();
      else if (event.key === "ArrowUp") level = Math.min(level + 1, levels.length - 1);
      else if (event.key === "ArrowDown") level = Math.max(level - 1, 0);
      else return;
      block(event);
      if (event.key !== "Escape") render();
    },
    scroll: () => boxes.replaceChildren(),
  };
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup"]) {
    handlers[type] = (event) => !onBar(event) && block(event);
  }

  function stop() {
    for (const [type, handler] of Object.entries(handlers)) window.removeEventListener(type, handler, true);
    host.remove();
    stopPicking = null;
  }
  for (const [type, handler] of Object.entries(handlers)) window.addEventListener(type, handler, true);
  shadow.querySelector(".done").addEventListener("click", stop);
  undoButton.addEventListener("click", () => {
    undo(history.pop());
    status.textContent = say("Recuperado", "Restored");
    undoButton.hidden = !history.length;
  });
  stopPicking = stop;
}
