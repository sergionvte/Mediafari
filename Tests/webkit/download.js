const host = (id) => document.querySelector(`#${id} calma-video`);
const button = (id) => host(id).shadowRoot.querySelector(".download");
const announce = () => [v1, v2, v3].forEach((video) => video.dispatchEvent(new Event("loadedmetadata")));
announce();
if (check(await until(() => host("bueno") && host("roto") && host("directo"), 3), "faltan botones")) {
  check(!button("bueno").hidden, "no ofrece la descarga");
  check(button("directo").hidden, "un directo ofrece descarga");
  const { right, top } = host("bueno").getBoundingClientRect();
  check(document.elementFromPoint(right - 10, top + 16) === host("bueno"), "la web tapa el botón");
  announce();
  check(document.querySelectorAll("#bueno calma-video").length === 1, "botón duplicado");

  // Un archivo que no existe: aviso, y listo para reintentar.
  button("roto").click();
  check(await until(() => host("roto").dataset.state === "failed", 10), `con error queda en ${host("roto").dataset.state}`);
  button("roto").click();
  check(host("roto").dataset.state === "busy", "no reintenta");
  check(clicks === 0, "pulsar el botón abre la publicación");

  // El mismo hueco pasa a mostrar un vídeo sin archivo.
  give(v2);
  await until(() => host("roto").dataset.state === "failed", 10);
  v2.dispatchEvent(new Event("playing"));
  check(button("roto").hidden, "ofrece el vídeo anterior");

  await configure({ x: { download: false } });
  check(!document.documentElement.getAttribute("data-ytl").includes("download"), "no se aplica el ajuste");
  check(button("bueno").hidden, "con la opción apagada sigue el botón");
}
