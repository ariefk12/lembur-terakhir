# v18.2 — release preparation, 14 November 2026

Adds a separate public-demo entry (`src/public-demo.ts`) and Vite build mode (`npm run build:demo`). The demo build replaces optional world modules with empty adapters and only retains the two allowlisted anomalies. The build fails if full-game modules leak into its module graph. Production output includes a content manifest; all 108 source anomaly IDs were checked and only the two demo IDs ship.

Public demo: 4 decisions, Indonesia/English UI and essential environmental signs, fixed onboarding route, laptop revision, wrong-choice penalty, pause, settings, local checkpoint, optional local JSON feedback. Its checkpoint/settings keys and desktop user-data directory are independent of the full game. The original internal `?demo=1` mode remains in the full internal build; it is not the public distribution artifact.

`desktop/main.cjs` wraps either distribution with Electron 45.3.2, a sandboxed renderer, a contained local protocol, and external network/navigation restrictions. `scripts/package-desktop.mjs` builds macOS arm64 and Windows x64 from an isolated temporary staging directory. It validates checksums when using runtime ZIPs cached in `.electron-cache`. No Steam credentials, upload, payments or deployment are involved.

Commands are in package.json. Windows packages require native QA. Full game remains Indonesian and needs broader story/ending and hardware validation before sale. Native macOS demo/menu/save/feedback and full-game smoke tests pass; no claim of exhaustive QA is made.

Prepared release materials are in the task workspace's `release-kit-v18.2` folder: read README.md / index.html for builds, promotional media, playtest protocol, tools, and verified limitations. The pre-edit source snapshot is in that workspace's backups folder. This project did not have Git at the start of this work.
