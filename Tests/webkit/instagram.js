const seen = (id) => document.getElementById(id).getBoundingClientRect().height > 0;
const ids = ["inicio", "reels", "explorar", "normal", "anuncio", "sugerida", "otra", "cuenta", "gente", "pie"];
const expect = (hidden, when) => ids.forEach((id) => check(seen(id) !== hidden.includes(id), `${when}: ${id} ${seen(id) ? "se ve" : "no se ve"}`));
const groups = { reels: ["reels"], suggested: ["sugerida", "gente"], ads: ["anuncio"] };
await until(() => !seen("sugerida"), 3);
expect(Object.values(groups).flat(), "todo encendido");
// Con display:none Instagram pierde el sitio y la página salta arriba.
for (const id of ["anuncio", "sugerida"]) check(getComputedStyle(document.getElementById(id)).display !== "none", `${id} sin posición`);
const off = { reels: false, suggested: false, ads: false };
await configure({ instagram: off });
expect([], "todo apagado");
for (const [key, hidden] of Object.entries(groups)) {
  await configure({ instagram: { ...off, [key]: true } });
  expect(hidden, `solo ${key}`);
}
// Al desplazarse llegan publicaciones nuevas, con la etiqueta en inglés.
await configure({ instagram: { ...off, suggested: true } });
const late = document.createElement("article");
late.id = "nueva";
late.innerHTML = '<div><a href="/mia/">mia</a><a href="/p/AAAAAAAAAA4/"><time>1 h</time></a><span>Suggested for you</span></div><div class="medio"></div>';
lista.append(late);
await sleep(100);
late.append(document.createElement("section"));
await sleep(100);
check(!seen("nueva"), "una publicación sugerida nueva se ve");

// Selector: la publicación elegida se oculta sin perder su posición.
await configure({ instagram: off });
await message("pick");
const target = document.querySelector("#otra .medio");
const { x, y } = target.getBoundingClientRect();
const at = { bubbles: true, cancelable: true, composed: true, clientX: x + 20, clientY: y + 20 };
target.dispatchEvent(new PointerEvent("pointermove", at));
target.dispatchEvent(new MouseEvent("click", at));
await sleep(700);
check(!seen("otra") && seen("normal"), "la publicación elegida no se oculta");
check(getComputedStyle(otra).display !== "none", "la elegida pierde su posición");
