// Sube el volumen por encima del 100 %. Se ejecuta en el contexto de la página.
// Safari no deja amplificar directamente el sonido de YouTube (Web Audio recibe silencio), así que se
// guarda una copia del audio que YouTube descarga, se decodifica aparte y se reproduce amplificada y
// sincronizada con el vídeo. Si algo no encaja, vuelve a sonar el original.
(() => {
  const say = (spanish, english) => (navigator.language.startsWith("es") ? spanish : english);
  const LEVELS = [1, 1.5, 2, 3, 4];
  const RATES = [48000, 44100]; // Cada una con su salida: así no hay que convertir y no quedan chasquidos
  const AHEAD = 4; // Segundos preparados: en una pestaña oculta los temporizadores van más lentos
  const PREROLL = 0.08; // El decodificador necesita unos paquetes previos para sonar bien
  const MAX_DRIFT = 0.05;
  const MAX_SOURCES = 4;
  const SILENT = 0.001; // Inaudible, pero no cero: Safari pausa los vídeos sin sonido al ocultar la pestaña
  const LIMIT_DB = -8;
  const LIMIT_RATIO = 20;
  // El limitador añade por su cuenta una ganancia fija (la define el estándar): se descuenta antes de entrar.
  const MAKEUP = 10 ** ((LIMIT_DB * (1 - 1 / LIMIT_RATIO) * 0.6) / 20);

  // --- Copia del audio que descarga YouTube (WebM con Opus; MP4 con AAC en los directos) ---

  const trackOfSource = new WeakMap(); // MediaSource → pista
  const trackOfBuffer = new WeakMap(); // SourceBuffer → pista
  const sourceOfUrl = new Map();

  const ID = { segment: 0x18538067, cluster: 0x1f43b675, tracks: 0x1654ae6b, time: 0xe7, group: 0xa0, block: 0xa1, simpleBlock: 0xa3 };
  const OPENED = new Set([ID.segment, ID.cluster, ID.group]); // Se leen por dentro

  function newTrack(type) {
    const codec = type.match(/codecs="?([\w.]+)/)?.[1];
    const read = type.startsWith("audio/webm") && codec === "opus" ? readWebm
      : type.startsWith("audio/mp4") && codec?.startsWith("mp4a.40.") ? readMp4 : null;
    return read && { codec, read, packets: [], config: null, pending: new Uint8Array(0) };
  }

  // Lee una cabecera de elemento: { id, size, start }, o null si aún no ha llegado entera.
  function readHeader(bytes, at) {
    const idLength = Math.clz32(bytes[at]) - 23;
    const sizeAt = at + idLength;
    if (!(sizeAt < bytes.length)) return null;
    const sizeLength = Math.clz32(bytes[sizeAt]) - 23;
    const start = sizeAt + sizeLength;
    if (start > bytes.length) return null;
    if (idLength > 4 || sizeLength > 8) throw new Error("WebM no válido");
    let id = 0;
    for (let i = at; i < sizeAt; i++) id = id * 256 + bytes[i];
    let size = bytes[sizeAt] & (0xff >> sizeLength);
    for (let i = sizeAt + 1; i < start; i++) size = size * 256 + bytes[i];
    return { id, size, start };
  }

  function addPacket(track, packet) {
    const { packets } = track;
    const index = firstPacketFrom(packets, packet.time - 0.001);
    // Al cambiar de calidad se repite un tramo: vale el más reciente.
    const repeated = packets[index] && packets[index].time < packet.time + 0.001;
    if (index === packets.length) packets.push(packet);
    else packets.splice(index, repeated ? 1 : 0, packet);
  }

  function firstPacketFrom(packets, time) {
    let low = 0;
    let high = packets.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (packets[middle].time < time) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  function readTracks(track, content) {
    // CodecPrivate: empieza por «OpusHead»; ahí está el número de canales.
    const at = String.fromCharCode(...content).indexOf("OpusHead");
    if (at < 0) return;
    const description = content.slice(at, at + 19 + (content[at + 18] ? 2 + content[at + 9] : 0));
    track.config = { codec: "opus", sampleRate: 48000, numberOfChannels: content[at + 9], description };
  }

  // Los dos lectores reciben lo que hay hasta ahora y devuelven hasta dónde han podido leer.
  function readWebm(track, bytes, offset) {
    let at = 0;
    while (at < bytes.length) {
      const header = readHeader(bytes, at);
      if (!header) break;
      const { id, size, start } = header;
      if (OPENED.has(id)) {
        at = start;
        continue;
      }
      const end = start + size;
      if (end > bytes.length) break;
      if (id === ID.time) {
        track.clusterTime = bytes.subarray(start, end).reduce((total, byte) => total * 256 + byte, 0);
      } else if (id === ID.tracks) {
        readTracks(track, bytes.subarray(start, end));
      } else if (id === ID.simpleBlock || id === ID.block) {
        // Pista (1 byte), tiempo relativo (2, con signo), indicadores (1) y el paquete.
        const relative = ((bytes[start + 1] << 24) >> 16) | bytes[start + 2];
        addPacket(track, { time: (track.clusterTime + relative) / 1000 + offset, data: bytes.slice(start + 4, end) });
      }
      at = end;
    }
    return at;
  }

  // Cajas MP4 de un tramo: [{ type, start, end, view }]; se detiene en la primera incompleta.
  function boxesIn(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const boxes = [];
    for (let at = 0; at + 8 <= bytes.length; ) {
      const size = view.getUint32(at);
      if (size < 8) throw new Error("MP4 no válido");
      if (at + size > bytes.length) break;
      const content = bytes.subarray(at + 8, at + size);
      boxes.push({
        type: String.fromCharCode(...bytes.subarray(at + 4, at + 8)),
        start: at,
        end: at + size,
        content,
        view: new DataView(content.buffer, content.byteOffset, content.byteLength),
      });
      at += size;
    }
    return boxes;
  }
  const boxAt = (bytes, path) =>
    path.reduce((parent, type) => parent && boxesIn(parent.content).find((box) => box.type === type), { content: bytes });

  function readMp4(track, bytes, offset) {
    const boxes = boxesIn(bytes);
    let done = 0;
    for (const [index, box] of boxes.entries()) {
      if (box.type === "moof") {
        if (boxes[index + 1]?.type !== "mdat") break; // Faltan sus datos
        if (track.config) readFragment(track, bytes, box, offset);
      } else if (box.type === "moov") {
        readInit(track, box.content);
      }
      done = box.end;
    }
    return done;
  }

  function readInit(track, moov) {
    const { view: mdhd } = boxAt(moov, ["trak", "mdia", "mdhd"]);
    track.timescale = mdhd.getUint32(mdhd.getUint8(0) ? 20 : 12);
    const trex = boxAt(moov, ["mvex", "trex"]);
    track.defaults = trex ? { duration: trex.view.getUint32(12), size: trex.view.getUint32(16) } : {};
    const { content: stsd, view } = boxAt(moov, ["trak", "mdia", "minf", "stbl", "stsd"]);
    // stsd: 8 bytes, y la entrada mp4a: 8 de cabecera y 28 de datos fijos.
    const numberOfChannels = view.getUint16(8 + 24);
    const sampleRate = view.getUint16(8 + 32);
    const { content: esds } = boxesIn(stsd.subarray(8 + 36)).find(({ type }) => type === "esds");
    // Descriptor 5: la configuración del decodificador AAC. Va dentro del 4, tras 13 bytes fijos.
    let at = 4;
    const open = () => {
      const tag = esds[at++];
      let size = 0;
      do size = size * 128 + (esds[at] & 0x7f);
      while (esds[at++] & 0x80);
      return { tag, size };
    };
    if (open().tag !== 3) throw new Error("esds no válido");
    at += 3;
    if (open().tag !== 4) throw new Error("esds no válido");
    at += 13;
    const { size } = open();
    track.config = { codec: track.codec, sampleRate, numberOfChannels, description: esds.slice(at, at + size) };
  }

  function readFragment(track, bytes, moof, offset) {
    const { view: tfhd } = boxAt(moof.content, ["traf", "tfhd"]);
    const { view: tfdt } = boxAt(moof.content, ["traf", "tfdt"]);
    const { view: trun } = boxAt(moof.content, ["traf", "trun"]);
    const flags = (view) => view.getUint32(0) & 0xffffff;
    let { duration, size } = track.defaults;
    let at = 8;
    if (flags(tfhd) & 0x1) at += 8;
    if (flags(tfhd) & 0x2) at += 4;
    if (flags(tfhd) & 0x8) duration = tfhd.getUint32(at), (at += 4);
    if (flags(tfhd) & 0x10) size = tfhd.getUint32(at);

    let time = tfdt.getUint8(0) ? Number(tfdt.getBigUint64(4)) : tfdt.getUint32(4);
    const has = flags(trun);
    at = 8;
    let from = moof.end + 8;
    if (has & 0x1) from = moof.start + trun.getInt32(at), (at += 4);
    if (has & 0x4) at += 4;
    for (let left = trun.getUint32(4); left > 0; left--) {
      let length = size;
      let lasts = duration;
      if (has & 0x100) lasts = trun.getUint32(at), (at += 4);
      if (has & 0x200) length = trun.getUint32(at), (at += 4);
      if (has & 0x400) at += 4;
      if (has & 0x800) at += 4;
      addPacket(track, { time: time / track.timescale + offset, data: bytes.slice(from, from + length) });
      from += length;
      time += lasts;
    }
  }

  function readChunk(track, chunk, offset) {
    const bytes = new Uint8Array(track.pending.length + chunk.length);
    bytes.set(track.pending);
    bytes.set(chunk, track.pending.length);
    track.pending = bytes.slice(track.read(track, bytes, offset));
  }

  function capture(buffer, data) {
    const track = trackOfBuffer.get(buffer);
    if (!track || track.broken) return;
    try {
      const chunk = ArrayBuffer.isView(data)
        ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
        : new Uint8Array(data);
      readChunk(track, chunk, buffer.timestampOffset);
      // Se olvida lo mismo que YouTube ya ha olvidado.
      if (buffer.buffered.length) {
        track.packets.splice(0, firstPacketFrom(track.packets, buffer.buffered.start(0) - 1));
      }
    } catch {
      track.broken = true;
      track.packets = [];
    }
  }

  function wrap(object, name, before, after) {
    const original = object[name];
    object[name] = function (...args) {
      before?.(this, args);
      const result = original.apply(this, args);
      after?.(this, args, result);
      return result;
    };
  }

  for (const Source of [window.MediaSource, window.ManagedMediaSource]) {
    if (!Source || !Object.hasOwn(Source.prototype, "addSourceBuffer")) continue;
    wrap(Source.prototype, "addSourceBuffer", null, (source, [type], buffer) => {
      const track = newTrack(type);
      if (!track) return;
      trackOfSource.set(source, track);
      trackOfBuffer.set(buffer, track);
    });
  }
  if (window.SourceBuffer) {
    wrap(SourceBuffer.prototype, "appendBuffer", (buffer, [data]) => capture(buffer, data));
    wrap(SourceBuffer.prototype, "abort", (buffer) => {
      const track = trackOfBuffer.get(buffer);
      if (track) track.pending = new Uint8Array(0);
    });
  }
  wrap(URL, "createObjectURL", null, (_, [object], url) => {
    if (!window.MediaSource || !(object instanceof MediaSource || (window.ManagedMediaSource && object instanceof ManagedMediaSource))) return;
    sourceOfUrl.set(url, object);
    if (sourceOfUrl.size > MAX_SOURCES) sourceOfUrl.delete(sourceOfUrl.keys().next().value);
  });

  // --- Reproducción amplificada ---

  let level = 1;
  const outputs = new Map(); // Frecuencia → { context, master }
  let context = null; // Los de la pista que suena
  let master = null;
  let video = null;
  let session = null; // Reproducción en curso; se rehace al pausar, saltar o desajustarse
  let timer = null;

  const nativeVolume = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "volume");
  const volumes = new WeakMap(); // Volumen que YouTube cree tener, mientras el real está casi a cero

  function takeOver(element) {
    if (volumes.has(element)) return;
    volumes.set(element, nativeVolume.get.call(element));
    Object.defineProperty(element, "volume", {
      configurable: true,
      get: () => volumes.get(element),
      set: (value) => {
        nativeVolume.set.call(element, value); // Valida el valor
        volumes.set(element, nativeVolume.get.call(element));
        applyVolume();
      },
    });
  }

  function applyVolume() {
    if (!video) return;
    const volume = volumes.get(video);
    const real = session?.audible ? Math.min(SILENT, volume) : volume;
    if (Math.abs(nativeVolume.get.call(video) - real) > 1e-6) nativeVolume.set.call(video, real);
    if (master) master.gain.value = video.muted ? 0 : volume * level * MAKEUP;
  }

  function createOutput(sampleRate) {
    const context = new AudioContext({ sampleRate, latencyHint: "playback" });
    const master = context.createGain();
    // Limitador: sube lo flojo sin que lo fuerte se rompa.
    const limiter = new DynamicsCompressorNode(context, {
      threshold: LIMIT_DB,
      knee: 0,
      ratio: LIMIT_RATIO,
      attack: 0.002,
      release: 0.2,
    });
    master.connect(limiter).connect(context.destination);
    return { context, master };
  }

  const currentTrack = () => {
    const track = trackOfSource.get(sourceOfUrl.get(video?.currentSrc));
    return track?.packets.length && track.config && outputs.has(track.config.sampleRate) ? track : null;
  };

  function stopSession() {
    if (!session) return;
    const old = session;
    session = null;
    old.nodes.forEach((node) => node.stop());
    if (old.decoder.state !== "closed") old.decoder.close();
    applyVolume();
  }

  const latency = () => context.outputLatency || context.baseLatency || 0;
  // Instante del reloj de audio que corresponde al segundo 0 del vídeo.
  const clockBase = () => context.currentTime - latency() - video.currentTime;

  function startSession(track) {
    const { sampleRate } = track.config;
    ({ context, master } = outputs.get(sampleRate));
    if (context.state !== "running") return;
    const now = video.currentTime;
    const first = firstPacketFrom(track.packets, now - PREROLL);
    if (!(track.packets[first]?.time < now + 0.1)) return;
    const own = {
      track,
      base: Math.round(clockBase() * sampleRate) / sampleRate,
      fedUntil: track.packets[first].time - 0.001,
      nodes: new Set(),
      waiting: [], // AudioBuffer aún sin programar
      frames: 0,
      nextTime: null,
      audible: false,
      drifts: [],
    };
    own.decoder = new AudioDecoder({
      output: (data) => {
        if (session === own) receive(own, data);
        data.close();
      },
      error: () => {
        track.broken = true;
        if (session === own) stopSession();
      },
    });
    own.decoder.configure(track.config);
    session = own;
    feed(own);
  }

  function feed(own) {
    const { packets } = own.track;
    const limit = video.currentTime + AHEAD;
    for (let i = firstPacketFrom(packets, own.fedUntil + 0.001); i < packets.length; i++) {
      const { time, data } = packets[i];
      if (time > limit || time - own.fedUntil > 0.15) break; // Suficiente, o falta un trozo
      own.decoder.decode(new EncodedAudioChunk({ type: "key", timestamp: Math.round(time * 1e6), data }));
      own.fedUntil = time;
    }
  }

  function receive(own, data) {
    const channels = [];
    for (let i = 0; i < data.numberOfChannels; i++) {
      const samples = new Float32Array(data.numberOfFrames);
      data.copyTo(samples, { planeIndex: i, format: "f32-planar" });
      channels.push(samples);
    }
    own.waiting.push({ time: data.timestamp / 1e6, channels });
    own.frames += data.numberOfFrames;
    // Al principio, trozos cortos para empezar cuanto antes.
    if (own.frames >= context.sampleRate * (own.audible ? 0.2 : 0.04)) schedule(own);
  }

  function schedule(own) {
    if (!own.frames) return;
    const { waiting, frames } = own;
    own.waiting = [];
    own.frames = 0;
    const buffer = context.createBuffer(waiting[0].channels.length, frames, context.sampleRate);
    let at = 0;
    for (const { channels } of waiting) {
      channels.forEach((samples, i) => buffer.copyToChannel(samples, i, at));
      at += channels[0].length;
    }
    // Los tiempos vienen redondeados: si es continuación del trozo anterior, se pega sin hueco.
    const time = Math.abs(waiting[0].time - own.nextTime) < 0.01 && own.nextTime !== null ? own.nextTime : waiting[0].time;
    own.nextTime = time + buffer.duration;

    const late = context.currentTime - (own.base + time);
    if (late >= buffer.duration) return;
    const node = new AudioBufferSourceNode(context, { buffer });
    node.connect(master);
    node.addEventListener("ended", () => own.nodes.delete(node));
    own.nodes.add(node);
    if (late > 0) node.start(0, late);
    else node.start(own.base + time);
    if (!own.audible) {
      own.audible = true;
      applyVolume();
    }
  }

  function tick() {
    if (level === 1) return;
    const current = document.querySelector("#movie_player video");
    if (current !== video) {
      stopSession();
      video = current;
      if (video) takeOver(video);
    }
    if (!video) return;
    showLevel();
    const track = currentTrack();
    const playing = !video.paused && !video.seeking && video.readyState > 2 && video.playbackRate === 1;
    if (!track || !playing) return stopSession();
    if (!session || session.track !== track) {
      stopSession();
      return startSession(track);
    }

    session.drifts = [...session.drifts.slice(-4), clockBase() - session.base];
    const drift = [...session.drifts].sort((a, b) => a - b)[session.drifts.length >> 1];
    const drifted = session.drifts.length === 5 && Math.abs(drift) > MAX_DRIFT;
    const dry = session.audible && session.base + session.nextTime < context.currentTime + 0.05;
    if (drifted || dry) {
      stopSession();
      return startSession(track);
    }
    schedule(session);
    feed(session);
  }

  for (const type of ["pause", "seeking", "waiting", "ratechange", "emptied", "ended"]) {
    document.addEventListener(type, ({ target }) => target === video && stopSession(), true);
  }
  for (const type of ["playing", "seeked"]) document.addEventListener(type, tick, true);
  document.addEventListener("volumechange", ({ target }) => target === video && applyVolume(), true);

  // --- Botón ---

  let button = null;

  function unavailable() {
    if (!video?.currentSrc || video.readyState < 3) return "";
    if (video.playbackRate !== 1) return say("solo a velocidad normal", "only at normal speed");
    return currentTrack() ? "" : say("no disponible en este vídeo", "not available for this video");
  }

  function showLevel() {
    const reason = level > 1 ? unavailable() : "";
    const text = say(`${level * 100} %`, `${level * 100}%`);
    const name = say("Amplificar sonido", "Boost volume");
    const title = reason ? `${name}: ${reason}` : name;
    // Se llama a menudo: sin cambios no se toca la página, para no despertar a quien la vigila.
    if (button.title === title && button.textContent === text) return;
    button.firstChild.textContent = text;
    button.classList.toggle("cleantube-on", level > 1 && !reason);
    button.classList.toggle("cleantube-unavailable", Boolean(reason));
    button.title = title;
    button.setAttribute("aria-label", `${title}, ${text}`);
  }

  function changeLevel() {
    level = LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length];
    if (level > 1) {
      // Aquí, porque Safari solo permite crear salidas de audio al pulsar algo.
      for (const rate of RATES) if (!outputs.has(rate)) outputs.set(rate, createOutput(rate));
      for (const { context } of outputs.values()) context.resume().then(tick);
      timer ??= setInterval(tick, 200);
      tick();
      applyVolume();
    } else {
      clearInterval(timer);
      timer = null;
      stopSession();
      for (const { context } of outputs.values()) context.suspend();
    }
    showLevel();
  }

  function addButton() {
    const volume = document.querySelector("#movie_player .ytp-left-controls .ytp-volume-area");
    if (!volume || !window.AudioDecoder || volume.parentElement.querySelector(".cleantube-boost")) return;
    button = document.createElement("button");
    button.type = "button";
    button.className = "ytp-button cleantube-boost";
    button.append(document.createElement("span"));
    button.addEventListener("click", changeLevel);
    showLevel();
    volume.after(button);
  }
  for (const type of ["loadedmetadata", "playing"]) document.addEventListener(type, addButton, true);
})();
