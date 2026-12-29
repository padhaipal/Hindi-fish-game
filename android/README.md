# 📱 Offline Android app

All the Hindi games in one Android app that works with **no internet** once
installed: the six main games (fish, blocks, memory, word train, pond hop,
lekhan), every per-letter journey (`/letter/<id>`, 42 letters), every
per-matra journey (`/matra/<id>`, 9 matras), the letter set, the TB game, and
the **ALfA English games** (`alfa-english/`), and the **maths games** with the
Hindi and English races, sports and battles (`maths-games/`). Every audio clip, picture and
video is inside the app. The APK is about **21 MB**.

App-only changes (the website is unchanged): the end-of-game "back to WhatsApp"
buttons become **🏠 मुख्य मेनू**, every Hindi game page has a 🏠 button
(bottom-left) back to the main menu, the main menu links to the English games,
and the English menu has a **मुख्य मेनू** button back. These are switched on by
`NEXT_PUBLIC_OFFLINE_APP`, `NEXT_PUBLIC_ENGLISH_URL` and
`NEXT_PUBLIC_MAIN_MENU_URL`, which only `build-apk.sh` sets.

## How it works

- `STATIC_EXPORT=1 next build` writes the site as plain files to `out/`
  (see `next.config.js`; the normal web build is unchanged).
- `build-apk.sh` copies `out/` into the app's assets. `MainActivity.java` is a
  full-screen WebView that serves those files from
  `https://appassets.androidplatform.net/…`, so every `/audio/…`, `/images/…`
  and `/_next/…` path works exactly as on the website. The English games are
  served the same way from `https://english.appassets.androidplatform.net/`
  (assets/english), so their own links work unchanged. Other hosts are blocked.
- The maths games come from `https://maths.appassets.androidplatform.net/`
  (assets/maths), built with `APP_HOME` so their menus get a 🏠 button. Playing
  a friend on another phone needs internet, so only one-phone battles and
  WhatsApp challenge links show there.
- **Speech:** Android's WebView has no `speechSynthesis`, which the letter and
  matra games use for sounds that have no recording. `web/android-tts.js` (added
  to every page) passes those to the phone's own text-to-speech engine. For it
  to work offline, the phone needs a **Hindi voice downloaded**: Settings →
  Text-to-speech → Speech Services by Google → Install voice data → हिन्दी.
- The writing game's word levels still try the online handwriting check first
  and fall back to the on-device check when offline, as on the web.
- Analytics are off in the app.

## Build

```bash
android/build-apk.sh        # → android/build/padhaipal-hindi-games.apk
```

Needs Node, a JDK and an Android SDK (platform + build-tools; `ANDROID_HOME`).
No Gradle. The **Android app (offline APK)** GitHub Action runs the same script
and attaches the APK to the run.

**Signing:** set `KEYSTORE`, `KEYSTORE_PASS`, `KEY_ALIAS` to use your key (in
the Action: secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`,
alias `padhaipal`). Otherwise a key is made at `android/keystore.jks`. Always
sign updates with the same key, or phones must uninstall the old app first
(which wipes its saved progress). Bump `versionCode` in `AndroidManifest.xml`
for each release.
