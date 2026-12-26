// Descarga de vídeos en X e Instagram.

// La dirección llega desde la página, que podría falsearla: solo valen los servidores de vídeo de estos sitios.
function isMediaUrl(address) {
  const url = URL.parse(address);
  return (
    url?.protocol === "https:" &&
    url.pathname.endsWith(".mp4") &&
    /^video\.twimg\.com$|\.(fbcdn\.net|cdninstagram\.com)$/.test(url.hostname)
  );
}

function fileName(author, id) {
  const clean = (text) => text.replace(/[/\\:*?"<>|\x00-\x1f]+/g, "-").replace(/^[-.\s]+|[-.\s]+$/g, "").slice(0, 80);
  return `${[clean(author) || "video", clean(id)].filter(Boolean).join(" - ")}.mp4`;
}

const RETRIES = 3;

// onProgress recibe de 0 a 1, o null si el servidor no dice el tamaño. Si la conexión se corta, sigue desde
// donde iba; si no puede, falla: nunca entrega un archivo a medias.
async function download(url, { onProgress = () => {}, signal } = {}) {
  const chunks = [];
  let received = 0;
  let total = null;

  async function receive() {
    const response = await fetch(url, { signal, credentials: "omit", ...(received && { headers: { Range: `bytes=${received}-` } }) });
    if (received ? response.status !== 206 : !response.ok) throw new Error(`HTTP ${response.status}`);
    if (response.headers.get("content-type")?.startsWith("text/")) throw new Error("No es un vídeo");
    total ??= Number(response.headers.get("content-length")) || null;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      chunks.push(value);
      received += value.length;
      onProgress(total && Math.min(received / total, 1));
    }
  }

  for (let tries = 0; ; ) {
    const before = received;
    let failure = null;
    try {
      await receive();
    } catch (error) {
      failure = error;
    }
    if (!failure && received && (!total || received === total)) return new Blob(chunks, { type: "video/mp4" });
    failure ??= new Error("Descarga incompleta");
    if (received > before) tries = 0; // Avanza: los intentos solo cuentan si no llega nada.
    const rejected = /^(HTTP|No es)/.test(failure.message);
    const canResume = !rejected && (!received || (total && received < total));
    if (signal?.aborted || !canResume || ++tries > RETRIES) throw failure;
    await new Promise((resolve) => setTimeout(resolve, 500 * tries));
  }
}

// Pregunta a media.js por el archivo del vídeo que se ve ahora mismo.
function findFile(video) {
  let url = null;
  const listen = ({ detail }) => {
    try {
      url = JSON.parse(detail).url;
    } catch {}
  };
  video.addEventListener("calma-found", listen, { once: true });
  video.dispatchEvent(new CustomEvent("calma-find", { bubbles: true }));
  video.removeEventListener("calma-found", listen);
  return isMediaUrl(url) ? url : null;
}

function saveFile(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
