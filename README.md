<div align="center">

# Qraft

**Make styled QR codes that never expire, right in your browser.**

[![Live](https://img.shields.io/badge/Live-qraft.pambudi.dev-1e3a8a?style=flat-square)](https://qraft.pambudi.dev)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

[Open the app](https://qraft.pambudi.dev) · [Features](#features) · [How it works](#how-it-works) · [Run locally](#run-locally)

<img src="app/opengraph-image.png" alt="Qraft: styled QR codes that never expire" width="720">

</div>

---

Qraft makes static QR codes. The content is stored in the code itself, so it keeps working forever, with no account, no ads and no tracking. Everything runs on your device: nothing you type or upload is sent to a server.

## Features

- QR codes for links, plain text and WiFi networks (scan to join)
- Dot colour or a two-colour gradient, any background or a transparent one
- Six dot shapes and three corner styles
- Your logo in the middle, with error correction raised to H for it
- A scan check that reads the code back and tells you how to fix it when it may not scan
- Download as PNG (512, 1024 or 2048 px) or SVG, copy the image, or share it from your phone, right under the preview
- Saved styles, an automatic draft, and a history of up to 200 codes, kept only in your browser
- Installs as an app and works offline; pull down on a phone to refresh
- Works on phones and laptops: swipe between sections on a phone, one scrolling page beside the preview on a wider screen
- Works from the keyboard: arrow keys in every choice, and focus stays inside an open sheet or dialog
- Light and dark themes that can follow the system, English and Bahasa Indonesia
- Liquid glass header and tab bar with real lens refraction in Chromium browsers (blur elsewhere), tunable in Settings

## How it works

```mermaid
flowchart LR
    A[Content: link, text, WiFi] --> B[qr-code-styling<br/>pattern + style]
    B --> C[Preview + scan check]
    C --> D[PNG / SVG, copy, share]
    D --> E[History in IndexedDB]
```

- The site is a Next.js static export: Vercel only serves files, there is no server code.
- [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) draws the code; [jsQR](https://github.com/cozmo/jsQR) reads it back in a Web Worker for the scan check.
- Logos are stored in your browser and never leave the device.
- A service worker caches the app after the first visit, so it works offline.

## Run locally

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Start the dev server and open `http://localhost:3000`:

   ```bash
   npm run dev
   ```

3. Check types and lint:

   ```bash
   npm run typecheck && npm run lint
   ```

`npm run build` writes the static site to `out/`.

## Tech stack

- Next.js 16 (static export), React 19, TypeScript
- qr-code-styling, jsQR, idb
- Figtree, in the style of [pambudi.dev](https://pambudi.dev)

## Privacy

Qraft has no backend, no analytics and no cookies. History, saved styles and drafts live in your browser's IndexedDB and are removed when you clear the site's data.

## License

[MIT](LICENSE)
