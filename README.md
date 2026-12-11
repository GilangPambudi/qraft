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

- Works on phones and laptops: swipe between sections on a phone, two columns on a wider screen
- Light and dark themes that can follow the system
- English and Bahasa Indonesia

## How it works

```mermaid
flowchart LR
    A[Vercel<br/>static files] --> B[Your browser]
    B --> C[Qraft runs here<br/>no server code]
```

- The site is a Next.js static export: Vercel only serves files, there is no server code.
- Settings such as theme and language are kept in your browser's local storage.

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
- Figtree, in the style of [pambudi.dev](https://pambudi.dev)

## Privacy

Qraft has no backend, no analytics and no cookies.

## License

[MIT](LICENSE)
