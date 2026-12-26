import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./load.mjs";

const { bestX, bestInstagram } = load(["media.js"], ["bestX", "bestInstagram"], { document: { addEventListener() {} } });
const { isMediaUrl } = load(["i18n.js", "download.js"], ["isMediaUrl"]);

const mp4 = (bitrate) => ({ bitrate, content_type: "video/mp4", url: `https://video.twimg.com/${bitrate}.mp4` });
const hls = { content_type: "application/x-mpegURL", url: "https://video.twimg.com/a.m3u8" };

test("en X se elige la mayor calidad en MP4", () => {
  assert.equal(bestX({ variants: [hls, mp4(256000), mp4(25128000), mp4(832000)] }).url, mp4(25128000).url);
  assert.equal(bestX({ variants: [{ content_type: "video/mp4", url: "https://video.twimg.com/gif.mp4" }] }).url, "https://video.twimg.com/gif.mp4");
});

test("un directo no tiene descarga", () => {
  assert.equal(bestX({ variants: [hls] }), null);
  assert.equal(bestX({}), null);
});

test("en Instagram se prefiere la alta definición", () => {
  assert.equal(bestInstagram({ hdSrc: "https://a.fbcdn.net/hd.mp4", sdSrc: "https://a.fbcdn.net/sd.mp4" }).url, "https://a.fbcdn.net/hd.mp4");
  assert.equal(bestInstagram({ hdSrc: null, sdSrc: "https://a.fbcdn.net/v.mp4" }).url, "https://a.fbcdn.net/v.mp4");
  assert.equal(bestInstagram({ hdSrc: null, sdSrc: null }), null);
});

test("solo se aceptan los servidores de vídeo conocidos", () => {
  for (const good of ["https://video.twimg.com/a/b.mp4?tag=29", "https://instagram.fzmm2-1.fna.fbcdn.net/v.mp4?x=1", "https://scontent.cdninstagram.com/v.mp4"])
    assert.ok(isMediaUrl(good), good);
  for (const bad of [
    "http://video.twimg.com/a.mp4", "https://video.twimg.com.evil.com/a.mp4", "https://evil.com/a.mp4#video.twimg.com",
    "https://evilfbcdn.net/a.mp4", "https://user@evil.com/a.mp4", "https://video.twimg.com/a.m3u8", "javascript:alert(1)", "", undefined,
  ]) assert.ok(!isMediaUrl(bad), String(bad));
});
