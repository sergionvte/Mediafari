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

// onProgress recibe de 0 a 1, o null si el servidor no dice el tamaño. Falla si el archivo no llega entero.
async function download(url, { onProgress = () => {}, signal } = {}) {
  const response = await fetch(url, { signal, credentials: "omit" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (response.headers.get("content-type")?.startsWith("text/")) throw new Error("No es un vídeo");
  const total = Number(response.headers.get("content-length")) || null;
  const chunks = [];
  let received = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onProgress(total && Math.min(received / total, 1));
  }
  if (!received || (total && received !== total)) throw new Error("Descarga incompleta");
  return new Blob(chunks, { type: "video/mp4" });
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
