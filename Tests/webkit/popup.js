const site = await until(() => document.documentElement.dataset.site, 5);
await sleep(600);
const spanish = navigator.language.startsWith("es");
const { scrollWidth, scrollHeight } = document.documentElement;
check(scrollWidth === 340, `ancho ${scrollWidth}`);
check(scrollHeight <= 600, `alto ${scrollHeight}`);
document.querySelectorAll("details").forEach((section) => (section.open = true));
const overflowing = [...document.querySelectorAll("#home *")]
  .filter((el) => el.offsetWidth && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline")
  .map((el) => el.id || el.className || el.localName);
check(!overflowing.length, `se desborda: ${overflowing.join(", ")}`);
check(document.documentElement.lang === (spanish ? "es" : "en"), "idioma");

const text = document.querySelector("#home").innerText;
const has = (...words) => words.forEach((word) => check(text.includes(word), `falta «${word}»`));
const lacks = (...words) => words.forEach((word) => check(!text.includes(word), `sobra «${word}»`));
const keys = [...document.querySelectorAll("[data-key]")].map((control) => control.dataset.key).join();
if (site === "youtube") {
  has(...(spanish ? ["Shorts", "Reproducción", "La de YouTube"] : ["Shorts", "Playback", "YouTube’s own"]));
  lacks("Reels", spanish ? "Tendencias" : "Trends");
} else if (site === "x") {
  check(keys === "trends,follow,ads,premium,download", keys);
  has(...(spanish ? ["Tendencias", "4 de 4", "Descargar", "La de X"] : ["Trends", "4 of 4", "Download", "X’s own"]));
  document.querySelector("[data-key=trends]").click();
  check(await until(async () => (await browser.storage.local.get("x")).x?.trends === false, 3), "no se guarda");
  check(!("trends" in (await browser.storage.local.get())), "se guarda fuera de su sitio");
} else if (site === "instagram") {
  check(keys === "reels,suggested,ads,download", keys);
  has("Reels", spanish ? "3 de 3" : "3 of 3", spanish ? "La de Instagram" : "Instagram’s own");
} else {
  has(...(spanish ? ["Funciona en YouTube, X e Instagram"] : ["works on YouTube, X and Instagram"]));
  lacks(spanish ? "Ocultar" : "Hide");
  check(!document.querySelector("#open-fonts")?.offsetHeight, "sobran opciones");
}
