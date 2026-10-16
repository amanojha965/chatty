# Chatty Frontend

React 18 + Vite client application for the Chatty real-time messaging platform.

## Development Scripts

```shell
# Start Vite dev server (proxies /api in axios client to http://localhost:5001/api)
npm run dev

# Run ESLint across src/
npm run lint

# Build production bundle to dist/
npm run build

# Preview built bundle locally
npm run preview
```

## Directory Layout

- `src/components/` — Chat workspace UI (`Sidebar`, `ChatHeader`, `ChatContainer`, `MessageInput`, `Navbar`, skeletons)
- `src/pages/` — Route views (`HomePage`, `LoginPage`, `SignUpPage`, `ProfilePage`, `SettingsPage`)
- `src/store/` — Zustand state stores
- `src/lib/` — Axios client configuration and date/validation utilities
- `src/constants/` — Shared theme list, upload limits, and emoji presets
