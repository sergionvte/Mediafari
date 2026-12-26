const root = document.documentElement;
const visible = () =>
  [...document.querySelectorAll("ytd-watch-next-secondary-results-renderer :is(yt-lockup-view-model, ytd-compact-video-renderer)")].filter((card) => card.offsetHeight);

check(await until(() => document.querySelector(".cleantube-pip"), 12), "falta el botón de PiP");
check(await until(() => document.querySelector(".cleantube-boost"), 12), "falta el botón de volumen");
check(root.getAttribute("data-ytl-lang") === (navigator.language.startsWith("es") ? "es" : "en"), "idioma de los subtítulos");
check(root.getAttribute("data-ytl").split(" ").includes("shorts"), "no se aplican los ajustes");

if (check(await until(() => visible().length === 5, 40), `con límite 5 se ven ${visible().length}`)) {
  // Con dos ocultos a mano deben seguir viéndose cinco.
  const ids = visible().slice(0, 2).map((card) => card.querySelector('a[href*="/watch?v="]').href.match(/v=([\w-]{11})/)[1]);
  await configure({ hidden: ids.map((id) => ({ selector: `yt-lockup-view-model:has(a[href*="v=${id}"])`, label: id })) });
  check(await until(() => visible().length === 5, 5), `con dos ocultos se ven ${visible().length}`);
  check(!visible().some((card) => ids.some((id) => card.innerHTML.includes(`v=${id}`))), "se ve un vídeo oculto");
}

// Selector visual: ocultar una tarjeta y deshacerlo.
await configure({ hidden: [] });
await message("pick");
const card = visible()[0];
card.scrollIntoView({ block: "center" });
await sleep(300);
const { x, y, width } = card.getBoundingClientRect();
const at = { bubbles: true, cancelable: true, composed: true, clientX: x + width / 2, clientY: y + 20 };
card.dispatchEvent(new PointerEvent("pointermove", at));
card.dispatchEvent(new MouseEvent("click", at));
check(await until(() => !card.offsetHeight, 5), "el selector no oculta la tarjeta");
check(location.pathname === "/watch", "el clic del selector abrió el vídeo");
await configure({ hidden: [] });
check(await until(() => card.offsetHeight, 5), "la tarjeta no vuelve");
dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

await configure({ font: "Urbanist" });
check(getComputedStyle(document.querySelector("ytd-app")).fontFamily.includes("Urbanist"), "no se aplica la fuente");
