// Botón de PiP en el reproductor: Safari solo garantiza el PiP si el clic se hace en la propia página.
(() => {
  const SVG = "http://www.w3.org/2000/svg";

  function createButton(player) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ytp-button cleantube-pip";
    button.title = say("Imagen dentro de imagen (PiP)", "Picture in Picture (PiP)");
    button.setAttribute("aria-label", button.title);

    const icon = document.createElementNS(SVG, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "24");
    icon.setAttribute("height", "24");
    const frame = document.createElementNS(SVG, "path");
    frame.setAttribute("d", "M10 19H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4");
    const inset = document.createElementNS(SVG, "rect");
    for (const [name, value] of Object.entries({ x: 12, y: 12, width: 10, height: 8, rx: 1.5 })) {
      inset.setAttribute(name, value);
    }
    icon.append(frame, inset);
    button.append(icon);

    button.addEventListener("click", () => {
      const video = player.querySelector("video");
      const active = video?.webkitPresentationMode === "picture-in-picture";
      video?.webkitSetPresentationMode(active ? "inline" : "picture-in-picture");
    });
    return button;
  }

  function addButton() {
    const player = document.querySelector("#movie_player");
    const before = player?.querySelector(".ytp-size-button") ?? player?.querySelector(".ytp-fullscreen-button");
    if (before && !player.querySelector(".cleantube-pip")) before.before(createButton(player));
  }

  // Los eventos multimedia no se propagan, pero sí se capturan desde el documento.
  for (const type of ["loadedmetadata", "playing"]) document.addEventListener(type, addButton, true);
})();
