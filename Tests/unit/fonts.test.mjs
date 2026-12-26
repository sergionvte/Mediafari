import assert from "node:assert/strict";
import test from "node:test";
import { load, plain } from "./load.mjs";

const { fontFaces } = load(["i18n.js", "settings.js"], ["fontFaces"]);
const face = (subset, weight, url, range) => `/* ${subset} */
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url(${url}) format('woff2');
  unicode-range: ${range};
}
`;

test("de la hoja de Google Fonts se toman las variantes latinas", () => {
  const css = face("cyrillic", 400, "https://fonts.gstatic.com/c.woff2", "U+0301") + face("latin-ext", 400, "https://fonts.gstatic.com/e.woff2", "U+0100-02BA") + face("latin", 700, "https://fonts.gstatic.com/l.woff2", "U+0000-00FF, U+0131");
  assert.deepEqual(plain(fontFaces(css)), [
    { url: "https://fonts.gstatic.com/e.woff2", weight: "400", unicodeRange: "U+0100-02BA" },
    { url: "https://fonts.gstatic.com/l.woff2", weight: "700", unicodeRange: "U+0000-00FF, U+0131" },
  ]);
});

test("una hoja sin subconjuntos se toma entera y otros servidores se descartan", () => {
  const plainFace = "@font-face { font-family: 'A'; font-weight: 400; src: url(https://fonts.gstatic.com/a.ttf) format('truetype'); }";
  assert.deepEqual(plain(fontFaces(plainFace)), [{ url: "https://fonts.gstatic.com/a.ttf", weight: "400" }]);
  assert.deepEqual(plain(fontFaces(plainFace.replace("fonts.gstatic.com", "evil.com"))), []);
});
