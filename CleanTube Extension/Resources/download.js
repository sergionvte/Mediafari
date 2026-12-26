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
