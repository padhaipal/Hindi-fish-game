#!/usr/bin/env bash
# Build the offline PadhaiPal Hindi games Android app (an .apk to sideload).
#
#   android/build-apk.sh            → android/build/padhaipal-hindi-games.apk
#
# Steps: static-export the two Next.js sites (Hindi games + alfa-english), copy it into the app's assets, compile
# the tiny WebView wrapper, package and sign. No Gradle, no extra libraries —
# only the Android SDK command-line build tools.
#
# Needs: Node (for the web build), a JDK, and an Android SDK with a platform
# (android.jar), build-tools (aapt2, zipalign, apksigner) and a dexer (d8 from
# build-tools, or `dx`/`dalvik-exchange`). Point ANDROID_HOME at the SDK.
#
# Signing: set KEYSTORE (path), KEYSTORE_PASS and KEY_ALIAS to sign with your
# release key. Without them a local key is made at android/keystore.jks (git
# ignored). Keep using the SAME key: a phone only installs an update over the
# app if it is signed with the key the app was first installed with.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
OUT="$HERE/build"
APK_NAME="${APK_NAME:-padhaipal-hindi-games.apk}"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/lib/android-sdk}}"
PLATFORM_JAR="${PLATFORM_JAR:-$(ls -d "$SDK"/platforms/android-*/android.jar 2>/dev/null | sort -V | tail -1)}"
BT="${BUILD_TOOLS:-$(ls -d "$SDK"/build-tools/[0-9]* 2>/dev/null | sort -V | tail -1)}"
[ -f "$PLATFORM_JAR" ] || { echo "No android.jar under $SDK/platforms" >&2; exit 1; }
[ -d "$BT" ] || { echo "No build-tools under $SDK/build-tools" >&2; exit 1; }
AAPT2="$BT/aapt2"; ZIPALIGN="$BT/zipalign"; APKSIGNER="$BT/apksigner"
echo "SDK platform: $PLATFORM_JAR"
echo "Build tools:  $BT"

# ---- 1. Static web builds ----------------------------------------------------
# The Hindi games (repo root) and the ALfA English games (alfa-english/) are two
# separate Next.js sites; the maths games with the Hindi and English races
# (maths-games/) are plain pages. In the app each has its own in-app origin
# (see MainActivity.java), linked to each other through these variables.
# Analytics stay off (no PostHog key): the app is offline anyway.
HINDI_ORIGIN="https://appassets.androidplatform.net"
ENGLISH_ORIGIN="https://english.appassets.androidplatform.net"
MATHS_ORIGIN="https://maths.appassets.androidplatform.net"
if [ "${SKIP_WEB:-0}" != "1" ]; then
  (cd "$ROOT" && { [ -d node_modules ] || npm ci; } && rm -rf out && \
    NEXT_PUBLIC_POSTHOG_KEY= NEXT_PUBLIC_OFFLINE_APP=1 NEXT_PUBLIC_ENGLISH_URL="$ENGLISH_ORIGIN/" NEXT_PUBLIC_MATHS_URL="$MATHS_ORIGIN" \
    STATIC_EXPORT=1 npx next build)
  (cd "$ROOT/alfa-english" && { [ -d node_modules ] || npm ci; } && rm -rf out && \
    NEXT_PUBLIC_MAIN_MENU_URL="$HINDI_ORIGIN/" NEXT_PUBLIC_MATHS_URL="$MATHS_ORIGIN" STATIC_EXPORT=1 npx next build)
  (cd "$ROOT/maths-games" && { [ -d node_modules/@fontsource ] || npm ci; } && \
    POSTHOG_KEY= POSTHOG_HOST= APP_HOME="$HINDI_ORIGIN/" APP_ENGLISH_HOME="$ENGLISH_ORIGIN/" node build.mjs)
fi
[ -f "$ROOT/out/index.html" ] || { echo "No static export at $ROOT/out" >&2; exit 1; }
[ -f "$ROOT/maths-games/dist/ganit/index.html" ] || { echo "No maths build at maths-games/dist" >&2; exit 1; }
[ -f "$ROOT/alfa-english/out/index.html" ] || { echo "No static export at alfa-english/out" >&2; exit 1; }

rm -rf "$OUT"
mkdir -p "$OUT/assets/www" "$OUT/assets/english" "$OUT/assets/maths" "$OUT/classes" "$OUT/gen" "$OUT/dex"

# ---- 2. Assets: the two sites + the speech shim -----------------------------
cp -R "$ROOT/out/." "$OUT/assets/www/"
cp -R "$ROOT/alfa-english/out/." "$OUT/assets/english/"
cp -R "$ROOT/maths-games/dist/." "$OUT/assets/maths/"
rm -f "$OUT/assets/maths/posthog.js"
for site in www english maths; do
  cp "$HERE/web/android-tts.js" "$OUT/assets/$site/android-tts.js"
  # Load the shim first on every page, before the games' own scripts.
  find "$OUT/assets/$site" -name '*.html' -print0 | xargs -0 sed -i.bak \
    's#<head>#<head><script src="/android-tts.js"></script>#'
done
find "$OUT/assets" -name '*.bak' -delete
# Files the app never uses. (Keep the .txt files: they are page data for in-app navigation.)
find "$OUT/assets" \( -name 'README*' -o -name '.DS_Store' \) -delete

# ---- 3. Resources + manifest ------------------------------------------------
"$AAPT2" compile --dir "$HERE/res" -o "$OUT/res.zip"
"$AAPT2" link -o "$OUT/base.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$HERE/AndroidManifest.xml" \
  --java "$OUT/gen" \
  -A "$OUT/assets" \
  -0 mp3 -0 mp4 -0 jpg -0 jpeg -0 png -0 webp \
  "$OUT/res.zip"

# ---- 4. Java → dex -----------------------------------------------------------
find "$HERE/src" "$OUT/gen" -name '*.java' > "$OUT/sources.txt"
javac -nowarn -encoding UTF-8 --release 8 -Xlint:-options \
  -classpath "$PLATFORM_JAR" -d "$OUT/classes" @"$OUT/sources.txt"
if [ -x "$BT/d8" ]; then
  "$BT/d8" --release --min-api 21 --lib "$PLATFORM_JAR" --output "$OUT/dex" \
    $(find "$OUT/classes" -name '*.class')
elif command -v dalvik-exchange >/dev/null; then
  dalvik-exchange --dex --min-sdk-version=21 --output="$OUT/dex/classes.dex" "$OUT/classes"
elif command -v dx >/dev/null; then
  dx --dex --min-sdk-version=21 --output="$OUT/dex/classes.dex" "$OUT/classes"
else
  echo "No dexer: need build-tools d8, dalvik-exchange or dx" >&2; exit 1
fi
(cd "$OUT/dex" && zip -q -j "$OUT/base.apk" classes.dex)

# ---- 5. Align + sign ----------------------------------------------------------
"$ZIPALIGN" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"

if [ -z "${KEYSTORE:-}" ]; then
  KEYSTORE="$HERE/keystore.jks"; KEYSTORE_PASS="${KEYSTORE_PASS:-padhaipal}"; KEY_ALIAS="${KEY_ALIAS:-padhaipal}"
  if [ ! -f "$KEYSTORE" ]; then
    echo "Making a new signing key at $KEYSTORE (keep it for future updates)"
    keytool -genkeypair -keystore "$KEYSTORE" -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" \
      -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
      -dname "CN=PadhaiPal Hindi Games" >/dev/null 2>&1
  fi
fi
"$APKSIGNER" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYSTORE_PASS" --ks-key-alias "${KEY_ALIAS:-padhaipal}" \
  --min-sdk-version 21 --out "$OUT/$APK_NAME" "$OUT/aligned.apk"
"$APKSIGNER" verify "$OUT/$APK_NAME"
rm -f "$OUT/base.apk" "$OUT/aligned.apk" "$OUT/$APK_NAME.idsig"

echo
echo "Built $OUT/$APK_NAME  ($(du -h "$OUT/$APK_NAME" | cut -f1))"
