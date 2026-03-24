# Monarch Mind

Monarch Mind is a static web app prototype designed to feel instant, calm, and installable.

Files in this project:
- `index.html` - app shell and UI structure
- `styles.css` - full visual system and responsive layout
- `script.js` - sample data and interactions
- `manifest.webmanifest` - installable web app metadata
- `sw.js` - offline cache for the core app shell
- `assets/favicon.svg` - browser tab icon
- `assets/icon.svg` - primary install icon
- `assets/icon-maskable.svg` - maskable install icon`r`n- `assets/screenshot-home.svg` - wide manifest screenshot`r`n- `assets/screenshot-study.svg` - tall manifest screenshot`r`n- `serve.ps1` - local PowerShell server for localhost PWA testing

How to run:
1. Open `index.html` directly for a quick visual preview.
2. Run `powershell -ExecutionPolicy Bypass -File .\\serve.ps1` and open `http://localhost:4173` to enable the service worker and install prompt.

Example local server options:
- `python -m http.server 4173`
- VS Code Live Server
- Any static hosting provider

Notes:
- PWA install/offline behavior requires a served origin, not `file://`.
- The current app uses sample content and no backend yet.

