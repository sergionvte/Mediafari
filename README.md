<p align="center">
  <img src="docs/imagenes/icono.png" width="112" alt="CleanTube icon">
</p>

<h1 align="center">CleanTube</h1>

<p align="center">YouTube in Safari, without the clutter.</p>

<p align="center">English · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="docs/imagenes/popup.png" width="340" alt="CleanTube popup with the PiP button and the playback settings">
</p>

CleanTube is a Safari extension for Mac that removes distractions from YouTube and adds what’s missing. Everything can be turned on or off separately, and changes apply instantly. It’s available in English and Spanish, and follows Safari’s language.

## What it does

| Section | Options |
|---|---|
| **Hide** | Shorts, sponsored results, Premium offers, Create button, microphone, “More” section, categories, video types, posts, promotions, live chat, comments, recommended videos and end screen videos |
| **Chosen by you** | Point at any element on the page to hide it. It’s remembered, and you can show it again whenever you want |
| **Skip** | Ads, as soon as YouTube allows skipping them, and sponsors inside the video |
| **Language** | Original audio, titles, thumbnails and descriptions; subtitles in Spanish or English, with a short language menu |
| **Playback** | Fixed quality, speed remembered per channel, no autoplay, and Shorts as regular videos |
| **Recommended** | Limit from 5 to 200 videos, or no limit |
| **Player** | PiP button and a button to boost the volume up to 400% |
| **Font** | More than 1,600 Google Fonts families |

## Installation

You need **macOS 26 or later**. Tested on macOS 27.3 with Safari 27.

### From source (recommended)

You need Xcode (tested with version 27.3) and an Apple account added in **Xcode → Settings → Accounts**, with an *Apple Development* certificate. A free account works.

```bash
git clone https://github.com/sergionvte/CleanTube.git
```

```bash
CleanTube/Tools/install.sh
```

The script builds the extension, copies it to `/Applications` and opens it. Then:

1. In **Safari → Settings → Extensions**, turn on CleanTube.
2. Allow it on `youtube.com`.
3. Quit Safari with ⌘Q and open it again.

### From a release

1. Download `CleanTube-X.Y.Z.zip` and its `.sha256` from [Releases](https://github.com/sergionvte/CleanTube/releases).
2. Check that the file arrived intact with `shasum -a 256 -c CleanTube-X.Y.Z.zip.sha256`.
3. Unzip it, move `CleanTube.app` to Applications and open it.
4. In **Safari → Settings → Advanced**, turn on the features for web developers. Then, in **Settings → Developer**, turn on **Allow unsigned extensions**.
5. Turn on CleanTube in **Settings → Extensions**.

> [!IMPORTANT]
> Releases have a local signature, with no identity (*ad hoc*), and **aren’t notarized by Apple**. macOS may block them when you open them, and Safari turns unsigned extensions off again every time it quits. For daily use, install it from source.

## Privacy

CleanTube doesn’t collect data and has no server of its own. Settings are stored on your Mac. It only connects to:

- **YouTube**, to get the original titles.
- **[SponsorBlock](https://sponsor.ajay.app)**, to find out where the sponsors are. It sends 4 characters of a hash, not the video you’re watching. Turn it off with “Skip in-video sponsors”.
- **Google Fonts**, only if you choose a font or open the font list.

## Known limitations

- Volume above 100% only works at normal speed.
- The PiP button in the popup may fail if you opened the video from a direct link; the one in the player always works.
- Description snippets in search are still translated.
- YouTube changes often: an option may stop working until the extension is updated.

## Development

The extension’s code is in `CleanTube Extension/Resources`, in JavaScript and CSS with no dependencies. Comments are in Spanish.

| File | What it does |
|---|---|
| `i18n.js`, `_locales/` | Spanish or English, depending on Safari’s language |
| `settings.js` | Settings and default values |
| `content.js`, `content.css` | Apply the settings to the page |
| `player.js` | Audio, subtitles, quality, speed, ads and sponsors |
| `original.js` | Original titles, thumbnails and descriptions |
| `captions-menu.js` | Short subtitles menu |
| `boost.js` | Volume above 100% |
| `related.js` | Recommended videos limit |
| `pip.js` | PiP button |
| `picker.js` | Picker for hiding elements |
| `popup.*`, `fonts.js` | Extension popup and font list |

To publish a version, change `version` in `manifest.json`, add its section to [CHANGELOG.md](CHANGELOG.md), push the changes to `main` and run `Tools/release.sh --publicar`.

## Credits and license

Sponsored segments come from [SponsorBlock](https://sponsor.ajay.app), licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). CleanTube isn’t affiliated with YouTube or Google.

No license has been chosen yet. As long as there’s no `LICENSE` file, all rights are reserved.
