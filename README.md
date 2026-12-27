<p align="center">
  <img src="docs/imagenes/icono.png" width="112" alt="Mediafari icon">
</p>

<h1 align="center">Mediafari</h1>

<p align="center">YouTube, X and Instagram, your way, in Safari.</p>

<p align="center">English · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="docs/imagenes/popup.png" width="340" alt="Mediafari popup with the PiP button and the playback settings">
</p>

Mediafari (formerly CleanTube and Calma) is a Safari extension for Mac that lets you customize YouTube, X and Instagram: it removes distractions and adds what’s missing. Everything can be turned on or off separately, and changes apply instantly. It’s available in English and Spanish, and follows Safari’s language.

## What it does

### YouTube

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

### X and Instagram

| Section | X | Instagram |
|---|---|---|
| **Hide** | Trends, who to follow, ads and Premium offers | Reels in the menu, suggested posts and accounts, and ads |
| **On videos** | Download and PiP buttons | Download and PiP buttons |
| **Chosen by you** | Any element on the page | Any element on the page |
| **Font** | Any Google Fonts family | Any Google Fonts family |

**Download** saves the video as MP4, in the best quality the site offers, to Safari’s downloads folder. Each site has its own settings, and the popup shows those of the site you’re on.

The toolbar icon is a closed eye. It opens halfway, in purple, on the sites where Mediafari works.

> [!IMPORTANT]
> Download only videos that are yours or that you have permission to save. X and Instagram may restrict downloads in their terms.

## Installation

You need **macOS 26 or later**. Tested on macOS 27.3 with Safari 27.

### From source (recommended)

You need Xcode (tested with version 27.3) and an Apple account added in **Xcode → Settings → Accounts**, with an *Apple Development* certificate. A free account works.

```bash
git clone https://github.com/sergionvte/Mediafari.git
```

```bash
Mediafari/Tools/install.sh
```

The script builds the extension, copies it to `/Applications` and opens it. Then:

1. In **Safari → Settings → Extensions**, turn on Mediafari.
2. Allow it on `youtube.com`, `x.com` and `instagram.com`, or only on the ones you want.
3. Quit Safari with ⌘Q and open it again.

### From a release

1. Download `Mediafari-X.Y.Z.zip` and its `.sha256` from [Releases](https://github.com/sergionvte/Mediafari/releases).
2. Check that the file arrived intact with `shasum -a 256 -c Mediafari-X.Y.Z.zip.sha256`.
3. Unzip it, move `Mediafari.app` to Applications and open it.
4. In **Safari → Settings → Advanced**, turn on the features for web developers. Then, in **Settings → Developer**, turn on **Allow unsigned extensions**.
5. Turn on Mediafari in **Settings → Extensions**.

> [!IMPORTANT]
> Releases have a local signature, with no identity (*ad hoc*), and **aren’t notarized by Apple**. macOS may block them when you open them, and Safari turns unsigned extensions off again every time it quits. For daily use, install it from source.

## Privacy

Mediafari doesn’t collect data and has no server of its own. Settings are stored on your Mac. It only connects to:

- **YouTube**, to get the original titles.
- **X and Instagram**, to save a video when you press Download. It comes straight from their servers.
- **[SponsorBlock](https://sponsor.ajay.app)**, to find out where the sponsors are. It sends 4 characters of a hash, not the video you’re watching. Turn it off with “Skip in-video sponsors”.
- **Google Fonts**, only if you choose a font or open the font list.

## Known limitations

- Volume above 100% only works at normal speed.
- The PiP button in the popup may fail if you opened the video from a direct link; the one in the player always works.
- Description snippets in search are still translated.
- YouTube videos can’t be downloaded, and neither can live streams.
- On X and Instagram, the chosen font only covers the Latin alphabet.
- Instagram’s suggested posts are only recognized with Instagram in Spanish or English.
- X may still show accounts to follow between posts.
- These sites change often: an option may stop working until the extension is updated.

## Development

The extension’s code is in `CleanTube Extension/Resources`, in JavaScript and CSS with no dependencies. Comments are in Spanish.

| File | What it does |
|---|---|
| `i18n.js`, `_locales/` | Spanish or English, depending on Safari’s language |
| `settings.js` | Settings and default values |
| `shared.js` | What every site shares: settings, font, hidden elements and PiP |
| `content.js`, `content.css` | YouTube’s options |
| `sites/` | X’s and Instagram’s options |
| `video-buttons.*` | Download and PiP buttons on X and Instagram |
| `media.js`, `download.js` | Find the video file and save it |
| `player.js` | Audio, subtitles, quality, speed, ads and sponsors |
| `original.js` | Original titles, thumbnails and descriptions |
| `captions-menu.js` | Short subtitles menu |
| `boost.js` | Volume above 100% |
| `related.js` | Recommended videos limit |
| `pip.js` | PiP button |
| `picker.js` | Picker for hiding elements |
| `background.js` | Toolbar icon |
| `popup.*`, `fonts.js` | Extension popup and font list |

`Tools/test.sh` runs the tests; it needs Node, Xcode and an internet connection.

To publish a version, change `version` in `manifest.json`, add its section to [CHANGELOG.md](CHANGELOG.md), push the changes to `main` and run `Tools/release.sh --publicar`.

## Credits and license

Sponsored segments come from [SponsorBlock](https://sponsor.ajay.app), licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Mediafari isn’t affiliated with YouTube, Google, X or Instagram.

No license has been chosen yet. As long as there’s no `LICENSE` file, all rights are reserved.

---

One of [my tools](https://github.com/sergionvte/tools).
