# Shorts Control

A Chrome extension for YouTube Shorts: auto-scroll, playback speed and a seekable progress bar.

## Features

- **Auto-scroll** – moves to the next Short when the current one ends. Toggle it on or off anytime.
- **Playback speed** – 0.5x, 1x, 1.5x, 2x, 3x and 4x. Your speed stays the same from Short to Short.
- **Progress bar** – shows the current time, total length, speed and auto-scroll status under the video. Click or drag to seek.
- **Saved settings** – your choices are remembered across browser restarts.
- **Clean design** – ivory, navy and terracotta palette with Fraunces and DM Sans fonts.

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select this folder.
5. Open or refresh a YouTube Shorts page.

## Usage

Click the extension icon in the toolbar to open the settings:

| Setting | What it does |
| --- | --- |
| Auto-scroll | Goes to the next Short when one ends |
| Progress bar | Shows or hides the bar under the video |
| Playback speed | Sets the speed for every Short |

## Files

```
├── manifest.json   Extension manifest (Manifest V3)
├── content.js      Runs on YouTube: speed, auto-scroll, progress bar
├── popup.html      Settings window
├── popup.css       Settings window styles
├── popup.js        Saves and loads settings
├── icons/          Extension icons
└── fonts/          Fraunces and DM Sans (SIL Open Font License)
```

## Notes

- Auto-scroll uses YouTube's own "next" button. If YouTube changes its page layout, it may stop working until the extension is updated.
- This project is not affiliated with or endorsed by YouTube or Google.

## License

The code is released under the [MIT License](LICENSE).
The fonts are licensed under the SIL Open Font License 1.1 – see [`fonts/OFL-Fraunces.txt`](fonts/OFL-Fraunces.txt) and [`fonts/OFL-DMSans.txt`](fonts/OFL-DMSans.txt).

---

hseyinmax
