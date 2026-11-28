# Kismo

Kismo — mobile app prototype. Private project. All rights reserved.

## Requirements

- Node.js 22+
- npm 10+
- For iOS builds: macOS with Xcode 26+ and CocoaPods

## Run

```bash
npm ci
npm run web        # browser
npm run ios        # iOS simulator (macOS)
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

## Build

- Web: `npm run build:web` (output in `dist/`)
- iOS: see [docs/INSTALL.md](docs/INSTALL.md)
