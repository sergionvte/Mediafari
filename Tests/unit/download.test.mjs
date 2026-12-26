import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import test, { after, before } from "node:test";
import { load } from "./load.mjs";

const { fileName, download } = load(["i18n.js", "download.js"], ["fileName", "download"], { fetch, Blob, setTimeout });
const file = randomBytes(300_000);
let server, base, tries = 0, drops = 0;

before(async () => {
  server = createServer((request, response) => {
    if (request.url === "/caida.mp4" && drops-- > 0) return response.destroy();
    if (["/ok.mp4", "/caida.mp4"].includes(request.url)) return response.writeHead(200, { "content-length": file.length, "content-type": "video/mp4" }).end(file);
    if (request.url === "/sin-tamano.mp4") return response.writeHead(200).end(file);
    if (request.url === "/no.mp4") return ++tries === 1 ? response.writeHead(403).end("no") : response.writeHead(200, { "content-length": file.length }).end(file);
    if (request.url === "/html.mp4") return response.writeHead(200, { "content-type": "text/html" }).end("<p>Inicia sesión");
    const from = Number(request.headers.range?.match(/^bytes=(\d+)-$/)?.[1]);
    if (request.url === "/reanudable.mp4" && from) {
      const end = Math.min(from + 100_000, file.length); // Se corta otra vez antes de terminar
      response.writeHead(206, { "content-length": file.length - from });
      return response.write(file.subarray(from, end), () => (end === file.length ? response.end() : setTimeout(() => response.destroy(), 50)));
    }
    response.writeHead(200, { "content-length": file.length });
    response.write(file.subarray(0, 100_000), () => {
      if (request.url !== "/lento.mp4") setTimeout(() => response.destroy(), 50);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); });

const hash = (data) => createHash("sha256").update(data).digest("hex");

test("el nombre lleva autor e identificador, sin caracteres problemáticos", () => {
  assert.equal(fileName("SpaceX", "2135"), "SpaceX - 2135.mp4");
  assert.equal(fileName("a/b:c", "1"), "a-b-c - 1.mp4");
  assert.equal(fileName("", "1"), "video - 1.mp4");
  assert.equal(fileName("../../x", "1"), "x - 1.mp4");
  assert.equal(fileName("ana", ""), "ana.mp4");
  assert.ok(fileName("a".repeat(400), "1").length < 200);
});

test("descarga el archivo completo e informa del progreso", async () => {
  const progress = [];
  const blob = await download(`${base}/ok.mp4`, { onProgress: (value) => progress.push(value) });
  assert.equal(hash(Buffer.from(await blob.arrayBuffer())), hash(file));
  assert.equal(blob.type, "video/mp4");
  assert.equal(progress.at(-1), 1);
  assert.ok(progress.every((value, i) => i === 0 || value >= progress[i - 1]));
});

test("sin tamaño conocido también descarga, con progreso indeterminado", async () => {
  const progress = [];
  const blob = await download(`${base}/sin-tamano.mp4`, { onProgress: (value) => progress.push(value) });
  assert.equal(blob.size, file.length);
  assert.ok(progress.every((value) => value === null));
});

test("si la conexión se corta, sigue desde donde iba", async () => {
  const progress = [];
  const blob = await download(`${base}/reanudable.mp4`, { onProgress: (value) => progress.push(value) });
  assert.equal(hash(Buffer.from(await blob.arrayBuffer())), hash(file));
  assert.ok(progress.every((value, i) => i === 0 || value >= progress[i - 1]));
});

test("si la conexión falla antes de empezar, lo vuelve a intentar", async () => {
  drops = 1;
  assert.equal((await download(`${base}/caida.mp4`)).size, file.length);
});

test("una descarga cortada que no se puede reanudar falla en lugar de dar un archivo a medias", async () => {
  await assert.rejects(download(`${base}/cortado.mp4`));
});

test("un rechazo falla y el reintento funciona", async () => {
  await assert.rejects(download(`${base}/no.mp4`));
  assert.equal((await download(`${base}/no.mp4`)).size, file.length);
});

test("una página web no se guarda como vídeo", async () => {
  await assert.rejects(download(`${base}/html.mp4`));
});

test("se puede cancelar", async () => {
  const cancel = new AbortController();
  setTimeout(() => cancel.abort(), 100);
  await assert.rejects(download(`${base}/lento.mp4`, { signal: cancel.signal }), { name: "AbortError" });
});
