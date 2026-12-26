v1.dispatchEvent(new Event("loadedmetadata"));
const host = await until(() => document.querySelector("#bueno calma-video"), 3);
const label = host.shadowRoot.querySelector("span");
const texts = []; // Con buena conexión los estados pasan muy deprisa: se anotan todos.
new MutationObserver(() => texts.push(label.textContent)).observe(label, { childList: true, characterData: true, subtree: true });
host.shadowRoot.querySelector(".download").click();
await until(() => /Guardado|Saved|No se pudo|Couldn/.test(texts.at(-1)) || texts.some((text) => /Guardado|Saved/.test(text)), 40);
check(texts.some((text) => /\d %/.test(text)), "no muestra el progreso");
check(texts.some((text) => /Guardado|Saved/.test(text)), `no se guarda: ${texts.at(-1)}`);
await sleep(1500);
