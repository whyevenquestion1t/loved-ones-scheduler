# Loved Ones for iOS, Android, and the web preview

This is the React Native client for the Loved Ones scheduler. It lives beside the SvelteKit server and talks to the same JSON API. The native projects are a standard React Native CLI app (no Expo): TypeScript, React Navigation, and the `ios/` and `android/` projects generated for React Native 0.89.

Screens:

- **Home** explains the service and starts a message.
- **Write** collects the recipient, occasion, and send time, then shows the message before payment.
- **Letters** is the dashboard: look up an email, filter messages, send one early, or cancel it.
- **Success** confirms a scheduled message after checkout.

There is no account password. The email you type is the same key the API already uses.

## Requirements

- Node.js 22.11 or newer
- For a device build: Xcode on macOS (iOS) and Android Studio (Android)
- The SvelteKit API from the repository root, plus Postgres, when you are not using preview data

## Install

```bash
cd mobile
npm install
```

## Run on iOS

From a Mac, with Xcode installed:

```bash
cd mobile
bundle install          # first time, from the ios/ directory if you use the Gemfile
cd ios && bundle exec pod install && cd ..
npm run ios
```

React Native 0.87 and newer can also install iOS dependencies with Swift Package Manager. If `pod install` is not how this checkout was generated, open `ios/LovedOnes.xcodeproj` in Xcode and let it resolve packages, then run `npm run ios`.

The app registers the `lovedones://` URL scheme so a checkout return can reopen it.

## Run on Android

Start an emulator or plug in a device, then:

```bash
cd mobile
npm run android
```

Debug builds allow cleartext HTTP and are signed with the debug keystore. Release builds are not. To sign a release, pass `LOVEDONES_UPLOAD_STORE_FILE`, `LOVEDONES_UPLOAD_STORE_PASSWORD`, `LOVEDONES_UPLOAD_KEY_ALIAS`, and `LOVEDONES_UPLOAD_KEY_PASSWORD` as Gradle properties pointing at a keystore that stays off this repository. The Android emulator reaches the API on your computer at `http://10.0.2.2:5173`, which `index.js` selects automatically. On a physical device, set `apiBaseUrl` in `src/config.ts` to your computer's LAN address.

## Point the app at the API

By default the client calls `http://localhost:5173`. Start the SvelteKit server from the repository root (`npm install && npm run dev`) with `DATABASE_URL`, `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PUBLIC_APP_URL`, and the Twilio variables from `.env.example`.

Local origins receive CORS headers, so the web preview can call the API. Checkout accepts an optional `returnOrigin`. Localhost origins are allowed; anything else must match `PUBLIC_APP_URL`. The native app omits `returnOrigin` unless you set `webOrigin` in `src/config.ts`, and Stripe then returns to `PUBLIC_APP_URL`.

| Action | Request |
| --- | --- |
| Preview a message | `POST /api/generate-message` |
| Start checkout | `POST /api/create-payment` |
| Read a paid session | `GET /api/payment-success?session_id=` |
| List letters | `GET /api/messages?email=` |
| Cancel | `DELETE /api/messages?messageId=&email=` |
| Send now | `POST /api/messages` |

The letters screen filters All, Upcoming, Sent, and Paid on the device. Upcoming means a future message that is paid or scheduled. Send now is offered only for a future paid message. Cancel is offered for paid or scheduled messages.

## Preview data, without the API

The web preview can run with an in-memory account so every screen has real content and no Postgres, OpenAI, Stripe, or Twilio process is required. Preview mode does not send texts or charge a card. Paying in preview records the letter as paid and opens the success screen.

```bash
cd mobile/preview
npm install
npm run dev
```

Open `http://127.0.0.1:4173`. These paths are useful:

| URL | What you see |
| --- | --- |
| `/` | Home |
| `/schedule` | Empty form |
| `/schedule?filled=1` | A filled birthday for Elena |
| `/schedule/preview` | The message, before payment |
| `/dashboard?email=maya@example.com` | Maya's letters (paid, scheduled, sent, failed, cancelled, pending) |
| `/dashboard?email=ada@example.com` | An account with no letters |
| `/dashboard?email=error@example.com` | A failed load |
| `/dashboard?email=` | The email gate |
| `/success?details=1` | Payment confirmation with the message |
| `/success` | Confirmation without message details |

While `npm run dev` is running, add `source=api` to call the SvelteKit server on this machine. `api=` is accepted only for `localhost` or `127.0.0.1`. A production build ignores that query string. It stays on the sample letters unless the image was built with `VITE_API_BASE_URL` or the container sets `API_BASE_URL` (and optional `DATA_SOURCE=api` or `preview`). `?source=preview` still forces the sample account. `latency=2000` slows preview responses so the loading state stays on screen. The hosted image is described in [`deploy/README.md`](../deploy/README.md).

Maya Ellison (`maya@example.com`) is the sample account. Ada Moreno has no messages. Noah Pell has only a cancelled message, so the Sent filter is empty.

## Web preview build

The preview is Vite plus `react-native-web`. It is a separate package under `mobile/preview` and is not part of the native dependency tree.

```bash
cd mobile/preview
npm run typecheck
npm run build
npm run preview
```

`npm run build` typechecks, then writes a static site to `mobile/preview/dist`.

## Checks

From `mobile/`:

```bash
npm run typecheck
npm test
npm run test:coverage
npm run lint
npm run bundle:ios
npm run bundle:android
npm run web:typecheck
npm run web:build
```

`npm test` runs Jest and Testing Library. The screen tests use the in-memory preview account, so they do not call the SvelteKit server. `npm run test:coverage` prints a coverage summary.

`bundle:ios` and `bundle:android` run Metro (`react-native bundle`) and must finish with no errors. They do not compile the native Xcode or Gradle projects.

## End-to-end tests

Playwright runs the preview at a 390×844 phone viewport. The dev server starts and stops with the suite. Install the Chromium browser once:

```bash
cd mobile/preview
npm install
npx playwright install chromium
npm run test:e2e
```

From `mobile/`, `npm run test:e2e` runs that same script. The tests cover home, the write form and its validation, preview and preview checkout, the letters filters and dialogs, and the success screen. They fail if the page throws or logs a console error.

## Fonts

Fraunces (Undercase Type) and Source Sans 3 (Adobe) are shipped under the SIL Open Font License. The license texts are in `assets/fonts/`. The files are linked into the iOS and Android projects. On the web preview they are loaded with `@font-face`.

## Project layout

```
mobile/
  index.js                 native entry
  ios/                     Xcode project
  android/                 Gradle project
  src/
    App.tsx                providers and navigation
    api/                   typed client, live fetch, preview store
    domain/                validation, filters, formatting
    screens/               Home, Write, Letters, Success
    navigation/            native stack, tabs, linking
  preview/                 Vite + react-native-web (dev only)
```
