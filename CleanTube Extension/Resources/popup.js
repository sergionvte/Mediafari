const $ = (selector) => document.querySelector(selector);
const store = browser.storage.local;

addEventListener("keydown", ({ key }) => {
  if (key === "Tab" || key.startsWith("Arrow")) document.documentElement.classList.add("keyboard");
});

// El HTML está en español y lleva al lado su versión en inglés.
if (!inSpanish) {
  document.documentElement.lang = "en";
  for (const element of document.querySelectorAll("[data-en]")) element.textContent = element.dataset.en;
  for (const element of document.querySelectorAll("[data-en-label]")) {
    element.setAttribute("aria-label", element.dataset.enLabel);
    if (element.placeholder) element.placeholder = element.dataset.enLabel;
  }
}

async function askPage(type) {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return browser.tabs.sendMessage(tab.id, { type });
}

// La página abierta dice de qué sitio es; si no contesta, la extensión no funciona en ella.
let site = null;
const SITE_NAMES = { youtube: "YouTube", x: "X", instagram: "Instagram" };
const save = (change) => writeSettings(store, site, change);

// Interruptores, etiquetas e idioma
const captions = $("#captions");
const syncCaptionLang = () => {
  $('[data-key="captionLang"]').hidden = !captions.checked;
};
captions.addEventListener("change", syncCaptionLang);

askPage("site").catch(() => null).then(async (page) => {
  site = page?.id in SITE_NAMES ? page.id : null;
  document.documentElement.dataset.site = site ?? "none";
  $("#elsewhere").hidden = Boolean(site);
  if (!site) return;
  for (const part of document.querySelectorAll("[data-site]:not(html)")) {
    if (!part.dataset.site.split(" ").includes(site)) part.remove();
  }
  const settings = await readSettings(store, site);
  for (const control of document.querySelectorAll("[data-key]")) {
    const { key } = control.dataset;
    const property = control.type === "checkbox" ? "checked" : "value";
    control[property] = settings[key];
    control.addEventListener("change", () => {
      save({ [key]: control[property] });
      showCounts();
    });
  }
  if (site === "youtube") syncCaptionLang();
  $("#pick").before(...settings.hidden.map(customChip));
  showCounts();
  selectedFont = settings.font;
  showFontName();
  $("#pip").hidden = $("#groups").hidden = false;
  showPip(await askPip("pip-state"));
});

// Apartados plegables: se recuerda cuáles están abiertos.
const sections = [...document.querySelectorAll("details")];
store.get({ openSections: ["custom", "playback"] }).then(({ openSections }) => {
  for (const section of sections) {
    section.open = openSections.includes(section.dataset.section);
    section.querySelector("summary").addEventListener("click", () => {
      // El clic llega antes de que el apartado cambie.
      const open = sections.filter((other) => (other === section ? !other.open : other.open));
      store.set({ openSections: open.map(({ dataset }) => dataset.section) });
    });
  }
});

function showCounts() {
  for (const name of ["hide", "custom"]) {
    const chips = [...document.querySelectorAll(`[data-section="${name}"] .chip input`)];
    const hidden = chips.filter(({ checked }) => checked).length;
    $(`#${name}-count`).textContent = chips.length ? say(`${hidden} de ${chips.length} ocultos`, `${hidden} of ${chips.length} hidden`) : "";
  }
}

// Elementos elegidos en la página: se muestran u ocultan sin perderlos, y × los quita de la lista.
const updateHidden = (change) => save(({ hidden }) => ({ hidden: change(hidden) }));

function customChip({ selector, label, off }) {
  const chip = document.createElement("div");
  chip.className = "chip custom";
  chip.title = label;

  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = !off;
  input.setAttribute("aria-label", label);
  input.addEventListener("change", () => {
    showCounts();
    updateHidden((list) =>
      list.map((item) => (item.selector === selector ? { ...item, off: !input.checked } : item))
    );
  });

  const name = document.createElement("span");
  name.textContent = label;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.title = say("Quitar de la lista", "Remove from the list");
  remove.setAttribute("aria-label", say(`Quitar ${label} de la lista`, `Remove ${label} from the list`));
  remove.innerHTML =
    '<svg viewBox="0 0 8 8" width="8" height="8" aria-hidden="true"><path d="m1 1 6 6m0-6-6 6"/></svg>';
  remove.addEventListener("click", async () => {
    await updateHidden((list) => list.filter((item) => item.selector !== selector));
    chip.remove();
    showCounts();
    $("#pick").focus();
  });

  chip.append(input, name, remove);
  return chip;
}

$("#pick").addEventListener("click", async () => {
  try {
    await askPage("pick");
    window.close();
  } catch {
    $("#pick-error").hidden = false;
  }
});

// Imagen dentro de imagen
let pipActive = false;
function showPip({ video, active }) {
  pipActive = active;
  $("#pip").disabled = !video;
  $("#pip span").textContent = !video
    ? say("Abre un vídeo para usar PiP", "Open a video to use PiP")
    : active
      ? say("Cerrar PiP", "Close PiP")
      : say("Abrir en PiP", "Open in PiP");
}
const askPip = (type) => askPage(type).catch(() => null).then((state) => state ?? { video: false, active: false });

$("#pip").addEventListener("click", async () => {
  const state = await askPip("pip");
  if (state.video && state.active !== pipActive) return window.close();
  showPip(state);
  $("#pip-note").textContent = say(
    "Safari pide un clic en la página: usa el botón PiP del reproductor.",
    "Safari needs a click on the page: use the PiP button in the player."
  );
  $("#pip-note").hidden = !state.video;
});

// Fuentes
const PAGE_SIZE = 30;
const fontList = $("#font-list");
let selectedFont = "";
let matches = [];
let shown = 0;

const ownFont = () => say(`La de ${SITE_NAMES[site]}`, `${SITE_NAMES[site]}’s own`);
function showFontName() {
  $("#font-name").textContent = selectedFont || ownFont();
}

// Descarga solo las letras de los nombres, para verlos con su propia fuente.
function loadPreviews(families) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = googleFontsUrl(families, [...new Set(families.join(""))].sort().join(""));
  document.head.append(link);
}

function fontRow(family) {
  const row = document.createElement("label");
  row.className = "font";
  row.innerHTML =
    '<input type="radio" name="font"><span></span><svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true"><path d="m1.5 6.5 3.5 4 7.5-9"/></svg>';
  const input = row.querySelector("input");
  const name = row.querySelector("span");
  name.textContent = family || ownFont();
  if (family) name.style.fontFamily = `"${CSS.escape(family)}", system-ui`;
  input.checked = family === selectedFont;
  input.addEventListener("change", () => {
    selectedFont = family;
    showFontName();
    save({ font: family });
  });
  return row;
}

function showMore() {
  const page = matches.slice(shown, shown + PAGE_SIZE);
  if (!page.length) return;
  shown += page.length;
  const families = page.filter(Boolean);
  if (families.length) loadPreviews(families);
  fontList.append(...page.map(fontRow));
}

// Primero el nombre exacto, luego los que empiezan igual; dentro de cada grupo, los más usados.
function rank(family, query) {
  const name = family.toLowerCase();
  return name === query ? 0 : name.startsWith(query) ? 1 : 2;
}

function searchFonts() {
  const query = $("#search").value.trim().toLowerCase();
  // Sin búsqueda, primero la del sitio y la elegida.
  matches = query
    ? GOOGLE_FONTS.filter((family) => family.toLowerCase().includes(query)).sort(
        (a, b) => rank(a, query) - rank(b, query)
      )
    : [...new Set(["", selectedFont, ...GOOGLE_FONTS])];
  shown = 0;
  fontList.replaceChildren();
  fontList.scrollTop = 0;
  showMore();
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.textContent = say(
      "Ninguna fuente se llama así. Prueba con otra parte del nombre.",
      "No font has that name. Try another part of the name."
    );
    fontList.append(empty);
  }
}

let searchTimer;
$("#search").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(searchFonts, 150);
});
fontList.addEventListener("scroll", () => {
  if (fontList.scrollTop + fontList.clientHeight > fontList.scrollHeight - 300) showMore();
});

function showView(fonts) {
  // Misma altura en ambas vistas: la ventana no salta al cambiar.
  if (fonts) $("#fonts").style.height = `${$("#home").offsetHeight}px`;
  $("#home").hidden = fonts;
  $("#fonts").hidden = !fonts;
}
$("#open-fonts").addEventListener("click", () => {
  showView(true);
  $("#search").value = "";
  searchFonts();
  $("#search").focus();
});
$("#back").addEventListener("click", () => {
  showView(false);
  $("#open-fonts").focus();
});
