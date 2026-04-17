# bazaar-mobile-app
Bazaar client for mobile application

## Requirements

- [Node.js](https://nodejs.org/)
- [Expo Go](https://expo.dev/go) installed on your phone

## Setup

```bash
nvm use
npm install
```

## Running the app

### Standard (same network as your phone)

```bash
npm start
```

Scan the QR code with Expo Go and that should be it.

### Clear cache (when facing unexpected bundler issues)

```bash
npm run start-no-cache
```

Clears the Metro bundler cache before starting. Use this when you change `app.config.js`, add a new native module, or encounter weird bugs that persist across restarts.

### Tunnel (WSL on Windows or different network)

```bash
npm run tunnel
```

> **Note:** The tunnel mode requires an Expo account on the machine running the dev server. Create one at [expo.dev](https://expo.dev) and run `npx expo login` before starting.
> Testers only need Expo Go on their phone — no account required.
