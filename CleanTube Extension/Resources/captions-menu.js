// Menú de subtítulos del reproductor: solo español e inglés, y «Más idiomas» para ver el resto.
(() => {
  const say = (spanish, english) => (navigator.language.startsWith("es") ? spanish : english);
  const labelOf = (item) => item.querySelector(".ytp-menuitem-label")?.textContent.trim() ?? "";
  const languageOf = (code) => code.split("-")[0];
  const isLatin = (code) => /^es-(419|MX|US)$/.test(code);

  // Nombres que se quedan en la lista. De cada idioma basta con los subtítulos hechos a mano,
  // si los hay; y el español de España sobra cuando también está el latino.
  function namesToKeep(tracks) {
    const keep = [];
    for (const language of ["es", "en"]) {
      const all = tracks.filter(({ code }) => languageOf(code) === language);
      const manual = all.filter(({ auto }) => !auto);
      const best = manual.length ? manual : all;
      const latin = best.some(({ code }) => isLatin(code));
      keep.push(...best.filter(({ code }) => !(latin && code === "es-ES")).map(({ name }) => name));
    }
    return keep;
  }

  // Idiomas que muestra el panel, o null si no es uno de los dos de subtítulos.
  function languagesIn(panel, player) {
    const labels = [...panel.querySelectorAll(".ytp-menuitem")].map(labelOf);
    const tracks = (player.getOption?.("captions", "tracklist", { includeAsr: true }) ?? []).map(
      ({ languageCode, displayName, kind }) => ({ code: languageCode, name: displayName, auto: kind === "asr" })
    );
    if (tracks.length && tracks.every(({ name }) => labels.includes(name))) return tracks;
    const translations = (player.getOption?.("captions", "translationLanguages") ?? []).map(
      ({ languageCode, languageName }) => ({ code: languageCode, name: languageName })
    );
    return translations.length && translations.length === labels.length ? translations : null;
  }

  function reset(panel) {
    panel.classList.remove("cleantube-short");
    panel.querySelector(".cleantube-more")?.remove();
    panel.querySelectorAll(".cleantube-extra").forEach((item) => item.classList.remove("cleantube-extra"));
  }

  function shorten(panel, player) {
    reset(panel); // YouTube reutiliza el panel cada vez que se abre.
    const languages = languagesIn(panel, player);
    if (!languages) return;
    const keep = namesToKeep(languages);
    const names = new Set(languages.map(({ name }) => name));
    const extra = [...panel.querySelectorAll(".ytp-menuitem")].filter((item) => {
      const name = labelOf(item);
      return names.has(name) && !keep.includes(name) && item.getAttribute("aria-checked") !== "true";
    });
    if (!keep.length || extra.length < 2) return;

    extra.forEach((item) => item.classList.add("cleantube-extra"));
    const more = document.createElement("div");
    more.className = "ytp-menuitem cleantube-more";
    more.tabIndex = 0;
    more.setAttribute("role", "menuitemradio"); // Con este papel YouTube lo alinea con los demás.
    more.setAttribute("aria-checked", "false");
    const label = document.createElement("div");
    label.className = "ytp-menuitem-label";
    label.textContent = say("Más idiomas", "More languages");
    more.append(label);
    more.addEventListener("click", (event) => {
      event.stopPropagation();
      reset(panel);
      extra[0].focus();
    });
    panel.querySelector(".ytp-panel-menu").append(more);
    panel.classList.add("cleantube-short");
    // El menú tiene una altura fija: se ajusta a lo que ha quedado, sin salirse del reproductor.
    const { style } = panel.closest(".ytp-settings-menu");
    style.setProperty("--cleantube-max", `${player.clientHeight - 74}px`);
    style.setProperty("--cleantube-height", `${panel.offsetHeight}px`);
  }

  // Las flechas de YouTube tropezarían con los idiomas escondidos.
  function onKey(event) {
    const panel = event.target.closest?.(".ytp-panel.cleantube-short");
    if (!panel) return;
    const items = [...panel.querySelectorAll(".ytp-menuitem:not(.cleantube-extra)")];
    const index = items.indexOf(event.target);
    if (index < 0) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) items[(index + step + items.length) % items.length].focus();
    else if (["Enter", " "].includes(event.key) && event.target.matches(".cleantube-more")) event.target.click();
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // El menú se crea con el reproductor: se empieza a vigilar la primera vez que se usa.
  const watched = new WeakSet();
  function watch() {
    const player = document.querySelector("#movie_player");
    const menu = player?.querySelector(".ytp-settings-menu");
    if (!menu || watched.has(menu)) return;
    watched.add(menu);
    new MutationObserver((changes) => {
      for (const node of changes.flatMap(({ addedNodes }) => [...addedNodes])) {
        if (node.matches?.(".ytp-panel")) shorten(node, player);
      }
    }).observe(menu, { childList: true, subtree: true });
    menu.querySelectorAll(".ytp-panel").forEach((panel) => shorten(panel, player));
  }

  document.addEventListener("click", watch, true);
  window.addEventListener("keydown", (event) => { watch(); onKey(event); }, true);
})();
