v1.dispatchEvent(new Event("loadedmetadata"));
const host = await until(() => document.querySelector("#bueno calma-video"), 3);
host.shadowRoot.querySelector(".download").click();
check(await until(() => /\d %/.test(host.shadowRoot.querySelector("span").textContent), 15), "no muestra el progreso");
check(await until(() => host.dataset.state === "saved", 40), `queda en ${host.dataset.state}`);
await sleep(1500);
