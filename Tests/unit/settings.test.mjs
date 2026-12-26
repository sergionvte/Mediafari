import assert from "node:assert/strict";
import test from "node:test";
import { fakeStore, load, plain } from "./load.mjs";

const { readSettings, writeSettings } = load(["i18n.js", "settings.js"], ["readSettings", "writeSettings"]);

test("YouTube conserva sus claves", async () => {
  const store = fakeStore({ font: "Urbanist", hidden: [{ selector: "a" }] });
  assert.equal((await readSettings(store, "youtube")).font, "Urbanist");
  await writeSettings(store, "x", { font: "Inter" });
  assert.deepEqual(store.data, { font: "Urbanist", hidden: [{ selector: "a" }], x: { font: "Inter" } });
  await writeSettings(store, "youtube", { font: "" });
  assert.equal(store.data.font, "");
  assert.equal((await readSettings(store, "x")).font, "Inter");
});

test("un ajuste nuevo toma su valor por defecto sin borrar los guardados", async () => {
  const store = fakeStore({ x: { trends: false } });
  assert.deepEqual(plain(await readSettings(store, "x", { trends: true, ads: true })), { trends: false, ads: true });
});

test("dos cambios seguidos no se pisan", async () => {
  const store = fakeStore({});
  const add = (selector) => writeSettings(store, "x", ({ hidden }) => ({ hidden: [...hidden, { selector }] }));
  await Promise.all([add("a"), add("b"), writeSettings(store, "x", { ads: false })]);
  assert.deepEqual(store.data.x, { hidden: [{ selector: "a" }, { selector: "b" }], ads: false });
});

test("un cambio que falla no bloquea los siguientes", async () => {
  const store = fakeStore({});
  await assert.rejects(writeSettings(store, "x", () => { throw new Error("no"); }));
  await writeSettings(store, "x", { ads: false });
  assert.deepEqual(store.data.x, { ads: false });
});
