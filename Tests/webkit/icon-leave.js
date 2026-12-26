// De un sitio compatible a otra web, en la misma pestaña: el ojo se vuelve a cerrar.
const isOpen = async (expected) => check(await until(async () => (await icon()) === expected, 5), `en ${location.host} el icono no es ${expected}`);
if (location.host === "x.com") {
  if (await isOpen("color")) {
    location.href = "https://example.com/";
    await sleep(20_000);
    check(false, "no cambia de página");
  }
} else await isOpen("gris");
