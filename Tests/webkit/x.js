const seen = (id) => document.getElementById(id).getBoundingClientRect().height > 0;
const expect = (hidden, when) => {
  for (const { id } of document.querySelectorAll("header [id], main [id]")) check(seen(id) !== hidden.includes(id), `${when}: ${id} ${seen(id) ? "se ve" : "no se ve"}`);
};
const groups = { trends: ["tendencias"], follow: ["seguir"], ads: ["anuncio"], premium: ["premium-menu", "oferta", "oferta2"] };
await until(() => !seen("anuncio"), 3);
expect(Object.values(groups).flat(), "todo encendido");
const off = Object.fromEntries(Object.keys(groups).map((key) => [key, false]));
await configure({ x: off });
expect([], "todo apagado");
for (const [key, ids] of Object.entries(groups)) {
  await configure({ x: { ...off, [key]: true } });
  expect(ids, `solo ${key}`);
}
await configure({ x: { ...off, font: "Inter" } });
check(getComputedStyle(document.querySelector("article")).fontFamily.includes("Inter"), "no se aplica la fuente");
check(await until(() => document.fonts.check('16px "Inter"') && [...document.fonts].some((font) => font.family.replaceAll('"', "") === "Inter"), 8), "la fuente no se descarga");

// Selector: un botón se oculta en todas las publicaciones; una publicación, solo ella.
const pick = async (el) => {
  await message("pick");
  const { x, y, width, height } = el.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, clientX: x + width / 2, clientY: y + height / 2 };
  el.dispatchEvent(new PointerEvent("pointermove", at));
  return { click: async () => { el.dispatchEvent(new MouseEvent("click", at)); await sleep(700); dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); } };
};
await configure({ x: off });
const bookmark = await pick(document.querySelector("#normal [data-testid=bookmark]"));
dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true })); // De la publicación al botón
await bookmark.click();
const marks = [...document.querySelectorAll("[data-testid=bookmark]")];
check(marks.every((mark) => !mark.offsetHeight), "el botón elegido sigue en alguna publicación");
check(document.querySelector("[data-testid=like]").offsetHeight, "se ocultó otro botón");
await configure({ x: off });
await (await pick(document.querySelector("#normal [data-testid=tweetText]"))).click();
check(!seen("normal") && seen("con-video") && seen("anuncio"), "la publicación elegida no se oculta sola");
