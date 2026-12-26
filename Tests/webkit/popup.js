await sleep(600);
const { scrollWidth, scrollHeight } = document.documentElement;
check(scrollWidth === 340, `ancho ${scrollWidth}`);
check(scrollHeight <= 600, `alto ${scrollHeight}`);
const overflowing = [...document.querySelectorAll("#home *")]
  .filter((el) => el.offsetWidth && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline")
  .map((el) => el.id || el.className || el.localName);
check(!overflowing.length, `se desborda: ${overflowing.join(", ")}`);
check(document.documentElement.lang === (navigator.language.startsWith("es") ? "es" : "en"), "idioma");
