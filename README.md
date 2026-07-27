# Notification Bridge

A personal utility that remotely mirrors the notifications from an Android phone kept at home
to a private web dashboard — including automatic OTP detection, so you can grab a verification
code without touching the phone.

- **Android app**: single-screen, headless after setup. Captures notifications via
  `NotificationListenerService`, queues them offline in Room, and syncs them with WorkManager.
- **Backend**: Vercel Functions + Turso (SQLite). No user accounts anywhere — the phone
  identifies itself with a self-generated UUID.
- **Dashboard**: React + Vite + Tailwind. Protected by a single access-key lock (not a login
  system) since it displays OTPs.

## Folder structure

```
android/            Android Studio project (Kotlin, Jetpack Compose, MVVM)
dashboard/           Vercel project: React dashboard (src/) + serverless API (api/)
db/                  Turso schema + migrations (source of truth for the database)
README.md            You are here
```

## 1. Set up the database (Turso)

```bash
curl -sSfL https://get.tur.so/install.sh | bash   # install the Turso CLI
turso auth login
turso db create notification-bridge
turso db shell notification-bridge < db/schema.sql

turso db show notification-bridge --url            # -> TURSO_DATABASE_URL
turso db tokens create notification-bridge          # -> TURSO_AUTH_TOKEN
```

See `db/migrations/README.md` for applying future schema changes.

## 2. Deploy the backend + dashboard (Vercel)

The dashboard (`dashboard/`) and the API (`dashboard/api/`) are one Vercel project — the
React app and the serverless functions deploy together from the same root.

```bash
cd dashboard
npm install
npx vercel link      # first time only
```

Set these environment variables on the Vercel project (Project Settings → Environment Variables),
or copy `dashboard/.env.example` to `.env.local` for local development:

| Variable | Description |
|---|---|
| `TURSO_DATABASE_URL` | from `turso db show ... --url` |
| `TURSO_AUTH_TOKEN` | from `turso db tokens create ...` |
| `DASHBOARD_API_KEY` | a long random string — the password that unlocks the dashboard |
| `CRON_SECRET` | a long random string — protects the hourly retention-cleanup cron |
| `VITE_API_BASE_URL` | leave empty (frontend and API share an origin) |

Generate strong random values, e.g. `openssl rand -hex 32`.

Deploy:

```bash
npx vercel deploy --prod
```

This also registers the hourly cleanup cron declared in `dashboard/vercel.json`
(`/api/cron/cleanup`), which enforces each device's auto-delete retention setting.

### Local dashboard development

```bash
cd dashboard
npm run dev          # Vite dev server on :5173
npx vercel dev        # in another terminal, serves /api on :3000 (Vite proxies /api to it)
```

## 3. Build and install the Android app

You need [Android Studio](https://developer.android.com/studio) (it bundles the Android SDK
and a compatible JDK). No standalone Android SDK install is required.

1. Open the `android/` folder as a project in Android Studio and let it sync.
2. Set your deployed backend URL. Either:
   - Edit the default in `android/app/build.gradle.kts` (`apiBaseUrl` in `defaultConfig`), or
   - Pass it at build time: `./gradlew assembleDebug -PapiBaseUrl=https://your-app.vercel.app`
3. Connect a phone via USB with Developer Options + USB debugging enabled (or use a Wi-Fi ADB
   connection), and hit **Run ▶** in Android Studio. It builds, installs, and launches directly.

### Getting a standalone APK (to sideload without Android Studio's Run button)

- In Android Studio: **Build → Build Bundle(s)/APK(s) → Build APK(s)**. Output:
  `android/app/build/outputs/apk/debug/app-debug.apk`.
- Or from a terminal (needs Android Studio's SDK/JDK on your PATH):
  ```bash
  cd android
  ./gradlew assembleDebug
  ```
- Transfer the APK to the phone and install it (you'll need to allow "install from unknown
  sources" for whichever app you use to open it).

For a real release build (signed, minified), configure a signing config in
`android/app/build.gradle.kts` and run `./gradlew assembleRelease`.

### First-run permission walkthrough

1. Launch the app. It shows one screen: Notification Access status, Server status, Device
   Name, Device ID, Last Sync Time, and a button.
2. Tap **Open Notification Access Settings**, find "Notification Bridge" in the list, and
   enable it. Android will show a warning about the sensitivity of this permission — that's
   expected, since it's exactly what lets the app read notifications.
3. Return to the app (or just wait — it re-checks on resume). Once granted, the app is fully
   headless: it registers itself with the backend, starts capturing notifications, and needs
   no further interaction.
4. **Recommended**: disable battery optimization for the app (Settings → Apps → Notification
   Bridge → Battery → Unrestricted). Some phone manufacturers (Xiaomi, Huawei, Samsung, etc.)
   aggressively kill background listener services otherwise, which is an OEM-level limitation
   outside the app's control.

The device shows up on the dashboard's **Devices** page as soon as it registers.

## How it fits together

- The Android app never has a login screen. It generates a UUID on first launch, stores it
  permanently, and sends it as `X-Device-UUID` on every request. The backend maps that UUID to
  a device row — that's the entire "auth" model for the phone.
- The dashboard is protected separately: a single `DASHBOARD_API_KEY` you set as an env var.
  The first time you open the dashboard it asks for that key once and remembers it in the
  browser. This is a lock, not an account system — anyone with the key (or access to that
  browser's storage) can see everything, which is the accepted tradeoff for a personal,
  single-owner tool. Treat the key like a password.
- Per-app notification rules (**Settings** page) are enforced **on the phone**, before a
  notification is ever queued or uploaded — the app pulls its settings from the backend every
  15 minutes (WorkManager's minimum periodic interval) and immediately after boot/service
  restart. A newly-disabled app can take up to ~15 minutes to actually stop uploading; that's
  a deliberate tradeoff for battery/network efficiency, not a bug.
- Apps appear in the Settings page automatically once they've sent their first notification
  (no `QUERY_ALL_PACKAGES` permission needed) — you can also add a package name manually to
  pre-configure it (e.g. disable it) before its first notification arrives.
- Auto-delete retention is enforced server-side by an hourly Vercel Cron job, not on the phone.

## Known limitations

- The dashboard's browser-storage-based key is not real per-user authentication. Don't put
  this dashboard's URL somewhere untrusted.
- Android's notification-listener permission has no change callback — the app re-checks it
  every time you bring it to the foreground.
- Background execution reliability depends on the phone's manufacturer battery-optimization
  behavior; see the permission walkthrough above.
