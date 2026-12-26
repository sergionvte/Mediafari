// Se ejecuta en el contexto de la página para poder usar la API del reproductor.
(() => {
  const say = (spanish, english) => (navigator.language.startsWith("es") ? spanish : english);
  const RETRY_MS = 500;
  const MAX_TRIES = 20;
  let currentId = null; // Vídeo ya tratado: solo actuamos una vez, para respetar los cambios manuales.
  let timer = null;

  const setting = (name) => document.documentElement.getAttribute(name) ?? "";
  const enabled = (key) => setting("data-ytl").split(" ").includes(key);
  const inAd = (player) => player.classList.contains("ad-showing");

  // El id de la pista lleva unas etiquetas en base64: «acont=original» o «acont=dubbed».
  function isOriginal(track) {
    const tags = String(track?.id ?? "").split(";")[1];
    if (!tags) return false;
    try {
      return atob(tags.replace(/-/g, "+").replace(/_/g, "/")).includes("original");
    } catch {
      return false;
    }
  }

  // Devuelve true cuando ya no queda nada por hacer.
  function applyAudio(player) {
    const original = (player.getAvailableAudioTracks?.() ?? []).find(isOriginal);
    if (!original || player.getAudioTrack()?.id === original.id) return true;
    player.setAudioTrack(original);
    return false;
  }

  // En español se prefiere el latino al de España.
  const SPANISH = ["es-419", "es-MX", "es-US", "es"];
  const variantRank = ({ languageCode }) => (SPANISH.indexOf(languageCode) + 1 || SPANISH.length + 1);

  function pickCaption(tracks, lang) {
    const languages = lang === "en" ? ["en", "es"] : ["es", "en"];
    for (const language of languages) {
      const matches = tracks
        .filter((t) => t.languageCode.split("-")[0] === language)
        .sort((a, b) => variantRank(a) - variantRank(b));
      const best = matches.find((t) => t.kind !== "asr") ?? matches[0];
      if (best) return best;
    }
    // Ni español ni inglés: traducción automática al idioma preferido.
    const source = tracks.find((t) => t.kind !== "asr") ?? tracks[0];
    const languageName = lang === "en" ? "English" : "Español";
    return { ...source, translationLanguage: { languageCode: lang, languageName } };
  }

  function applyCaptions(player) {
    player.loadModule?.("captions");
    const tracks = player.getOption?.("captions", "tracklist", { includeAsr: true }) ?? [];
    if (!tracks.length) return false;
    const wanted = pickCaption(tracks, setting("data-ytl-lang"));
    const active = player.getOption("captions", "track");
    if (
      active?.languageCode === wanted.languageCode &&
      (active.kind ?? "") === (wanted.kind ?? "") &&
      active.translationLanguage?.languageCode === wanted.translationLanguage?.languageCode
    ) {
      return true;
    }
    player.setOption("captions", "track", wanted);
    return false;
  }

  // La mejor resolución disponible que no supere la elegida.
  const QUALITIES = ["hd2160", "hd1440", "hd1080", "hd720", "large", "medium", "small", "tiny"];

  function applyQuality(player) {
    const wanted = setting("data-ytl-quality");
    if (!QUALITIES.includes(wanted)) return true;
    const available = player.getAvailableQualityLevels?.() ?? [];
    const best = QUALITIES.slice(QUALITIES.indexOf(wanted)).find((level) => available.includes(level));
    if (!best) return false;
    if (player.getPreferredQuality?.() === best) return true;
    player.setPlaybackQualityRange(best, best);
    return false;
  }

  function applyAutoplay() {
    if (!enabled("noAutoplay")) return true;
    const toggle = document.querySelector("#movie_player .ytp-autonav-toggle-button");
    if (toggle?.getAttribute("aria-checked") === "false") return true;
    toggle?.closest("button")?.click();
    return false;
  }

  // Canal del vídeo actual; null si aún no se sabe o es un directo.
  function channelOf(player) {
    const details = player.getPlayerResponse?.()?.videoDetails;
    return details?.videoId === player.getVideoData().video_id && !details.isLive ? details.channelId : null;
  }

  function applySpeed(player) {
    if (!enabled("channelSpeed")) return true;
    const channel = channelOf(player);
    if (channel) player.setPlaybackRate(JSON.parse(setting("data-ytl-speeds") || "{}")[channel] ?? 1);
    if (player.cleantubeListening) return true;
    player.cleantubeListening = true;
    player.addEventListener("onPlaybackRateChange", (rate) => {
      // Al cargar otro vídeo YouTube arrastra la velocidad anterior: eso no lo ha elegido nadie.
      if (!enabled("channelSpeed") || inAd(player) || player.getVideoData().video_id !== currentId) return;
      const current = channelOf(player);
      if (!current) return;
      const detail = JSON.stringify({ channel: current, rate });
      document.dispatchEvent(new CustomEvent("cleantube-speed", { detail }));
    });
    return true;
  }

  function start() {
    const player = document.querySelector("#movie_player");
    const id = player?.getVideoData?.()?.video_id;
    if (!id || id === currentId || inAd(player)) return;
    currentId = id;
    clearTimeout(timer);

    let tries = 0;
    let audioDone = !enabled("audio");
    let pending = [applySpeed, applyQuality, applyAutoplay];
    const step = () => {
      if (player.getVideoData().video_id !== id) return;
      if (inAd(player)) {
        currentId = null; // Se reintenta al empezar el vídeo.
        return;
      }
      // Primero el audio: cambiarlo puede reiniciar los subtítulos.
      audioDone ||= applyAudio(player);
      const captionsDone = audioDone && (!enabled("captions") || applyCaptions(player));
      pending = pending.filter((apply) => !apply(player));
      if (!(captionsDone && !pending.length) && ++tries < MAX_TRIES) timer = setTimeout(step, RETRY_MS);
    };
    step();
  }

  // YouTube ignora los clics simulados en «Omitir», así que, en cuanto el botón
  // aparece, se adelanta el anuncio hasta el final.
  let stuck = 0;
  function skipAd() {
    if (!document.querySelector("#movie_player.ad-showing") || !enabled("skipAds")) return;
    const button = document.querySelector(
      "#movie_player.ad-showing :is(.ytp-skip-ad-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button)"
    );
    if (!button?.checkVisibility()) return;
    const video = document.querySelector("#movie_player video");
    if (!(video?.duration > 0)) return; // Entre dos anuncios aún no hay nada cargado.
    // Un instante antes del final: saltar al final exacto a veces reinicia el anuncio.
    const end = video.duration - 0.1;
    if (end - video.currentTime > 0.5) {
      video.currentTime = end;
      stuck = 0;
    } else if (++stuck % 4 === 0) {
      video.currentTime = video.duration; // Lleva 2 s parado en el final sin darse por terminado.
    }
  }
  setInterval(skipAd, 500);

  // Patrocinios dentro del vídeo (datos de sponsor.ajay.app, el servicio de SponsorBlock).
  let sponsors = { id: null, segments: [] };

  async function loadSponsors(id) {
    sponsors = { id, segments: [] };
    try {
      // Solo se envían 4 caracteres del hash: el servicio no sabe qué vídeo es.
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
      const prefix = [...new Uint8Array(hash, 0, 2)].map((n) => n.toString(16).padStart(2, "0")).join("");
      const query = new URLSearchParams({ categories: '["sponsor"]', actionTypes: '["skip"]' });
      const response = await fetch(`https://sponsor.ajay.app/api/skipSegments/${prefix}?${query}`, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) return;
      const found = (await response.json()).find(({ videoID }) => videoID === id);
      if (found && sponsors.id === id) sponsors.segments = found.segments.map(({ segment }) => segment);
    } catch {
      // Sin conexión o servicio caído: el vídeo se ve entero.
    }
  }

  function skipSponsor({ target: video }) {
    const player = video.closest?.("#movie_player");
    if (!player || !currentId || !enabled("sponsors") || inAd(player)) return;
    if (sponsors.id === currentId && !sponsors.segments.length) return; // Nada que saltar
    if (player.getVideoData().video_id !== currentId) return;
    if (sponsors.id !== currentId) {
      loadSponsors(currentId);
      return;
    }
    const now = video.currentTime;
    const index = sponsors.segments.findIndex(([from, to]) => now >= from && now < to - 0.5);
    if (index < 0) return;
    // Cada tramo se salta una sola vez, para poder volver atrás y verlo.
    const [[from, to]] = sponsors.segments.splice(index, 1);
    player.seekTo(Math.min(to, video.duration - 0.1), true);
    showToast(player, () => player.seekTo(from, true));
  }

  function showToast(player, undo) {
    player.querySelector(".cleantube-toast")?.remove();
    const toast = document.createElement("div");
    toast.className = "cleantube-toast";
    toast.setAttribute("role", "status");
    const button = document.createElement("button");
    button.textContent = say("Verlo", "Watch it");
    button.addEventListener("click", (event) => {
      event.stopPropagation(); // Que el reproductor no se pause.
      undo();
      toast.remove();
    });
    toast.append(say("Patrocinio saltado", "Sponsor skipped"), button);
    player.append(toast);
    setTimeout(() => toast.remove(), 6000);
  }

  // Al cambiar la calidad en la ventana de CleanTube se aplica al vídeo abierto.
  let lastQuality = null;
  new MutationObserver(() => {
  const say = (spanish, english) => (navigator.language.startsWith("es") ? spanish : english);
    const quality = setting("data-ytl-quality");
    if (quality === lastQuality) return;
    lastQuality = quality;
    const player = document.querySelector("#movie_player");
    if (!currentId || !player || inAd(player)) return;
    if (quality === "auto") player.setPlaybackQualityRange("auto", "auto");
    else applyQuality(player);
  }).observe(document.documentElement, { attributeFilter: ["data-ytl-quality"] });

  document.addEventListener("timeupdate", skipSponsor, true);
  // Los eventos multimedia no se propagan, pero sí se capturan desde el documento.
  document.addEventListener("playing", start, true);
})();
