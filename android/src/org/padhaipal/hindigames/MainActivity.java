package org.padhaipal.hindigames;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * PadhaiPal Hindi games, fully offline.
 *
 * The whole static website (Next.js `out/` export) is bundled in assets/www and
 * served to a WebView from a fake https origin, so absolute paths such as
 * /audio/letters/ka.mp3 and /_next/static/... resolve exactly as on the web and
 * localStorage works. Nothing is fetched from the network.
 *
 * Android's WebView has no speechSynthesis, which the letter and matra games use
 * for sounds that have no recording. A small JS shim (android-tts.js, added to
 * every page by build-apk.sh) forwards those calls to the phone's own
 * TextToSpeech engine through the AndroidTts bridge below.
 *
 * The ALfA English games (alfa-english/) are bundled the same way in
 * assets/english and served from https://english.appassets.androidplatform.net,
 * and the maths games in assets/maths from https://maths.appassets.androidplatform.net.
 */
public class MainActivity extends Activity {

    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;
    /** The ALfA English games, a separate site, get their own in-app origin. */
    static final String ENGLISH_HOST = "english." + HOST;
    /** The maths games, with the Hindi and English races and battles (maths-games/). */
    static final String MATHS_HOST = "maths." + HOST;

    /** Which asset folder serves a host, or null for any other host. */
    static String assetRoot(String host) {
        if (HOST.equals(host)) return "www";
        if (ENGLISH_HOST.equals(host)) return "english";
        if (MATHS_HOST.equals(host)) return "maths";
        return null;
    }

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        setContentView(web);
        goImmersive();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100); // the games are laid out for 100%; ignore the phone's font size
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new AssetClient(getAssets()));
        web.addJavascriptInterface(new TtsBridge(), "AndroidTts");

        tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                int r = tts.setLanguage(new Locale("hi", "IN"));
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(new Locale("en", "IN"));
                }
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { fire(id, "start"); }
                    @Override public void onDone(String id) { fire(id, "end"); }
                    @Override public void onError(String id) { fire(id, "error"); }
                    @Override public void onStop(String id, boolean interrupted) { fire(id, "end"); }
                });
                ttsReady = true;
            }
        });

        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(ORIGIN + "/");
        }
    }

    private void goImmersive() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) goImmersive();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
        if (tts != null) tts.stop();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    private void fire(final String id, final String type) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                web.evaluateJavascript(
                        "window.__androidTtsEvent&&window.__androidTtsEvent("
                                + jsString(id) + "," + jsString(type) + ")", null);
            }
        });
    }

    private static String jsString(String v) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : v.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }

    /** Called from android-tts.js. */
    class TtsBridge {
        @JavascriptInterface
        public boolean available() {
            return ttsReady;
        }

        @JavascriptInterface
        public void speak(String text, String lang, float rate, String id) {
            if (!ttsReady) {
                fire(id, "error");
                return;
            }
            Locale loc = lang != null && lang.startsWith("en")
                    ? new Locale("en", "IN") : new Locale("hi", "IN");
            if (tts.isLanguageAvailable(loc) >= TextToSpeech.LANG_AVAILABLE) tts.setLanguage(loc);
            tts.setSpeechRate(rate > 0 ? rate : 1f);
            Bundle params = new Bundle();
            tts.speak(text, TextToSpeech.QUEUE_ADD, params, id);
        }

        @JavascriptInterface
        public void cancel() {
            if (ttsReady) tts.stop();
        }
    }

    /** Serves the bundled website from assets/www; sends other links to the phone. */
    static class AssetClient extends WebViewClient {
        private final AssetManager assets;

        AssetClient(AssetManager assets) {
            this.assets = assets;
        }

        // Android 7+ calls this one (not in the API 23 stubs we compile against).
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return openOutside(view, req.getUrl());
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return openOutside(view, Uri.parse(url));
        }

        private boolean openOutside(WebView view, Uri u) {
            if (assetRoot(u.getHost()) != null) return false;
            // e.g. the "back to PadhaiPal" WhatsApp link: hand it to the phone.
            try {
                view.getContext().startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception ignored) {
                // no app can open it (e.g. WhatsApp not installed) — stay in the game
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            String root = assetRoot(u.getHost());
            if (root == null) {
                // Offline app: never touch the network for anything else. The one
                // exception is the online handwriting check, which the writing game
                // tries first and falls back from when it fails.
                if ("inputtools.google.com".equals(u.getHost())) return null;
                return new WebResourceResponse("text/plain", "utf-8", 404, "Offline",
                        new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
            String path = u.getPath();
            if (path == null || path.isEmpty()) path = "/";
            String asset = resolve(root, path);
            if (asset == null) {
                asset = root + "/404.html";
                if (!exists(asset)) return null;
            }
            try {
                return serve(asset, req.getRequestHeaders());
            } catch (IOException e) {
                return null;
            }
        }

        private String resolve(String root, String path) {
            String p = root + path;
            if (p.endsWith("/")) p = p + "index.html";
            if (exists(p)) return p;
            if (exists(p + "/index.html")) return p + "/index.html";
            if (exists(p + ".html")) return p + ".html";
            return null;
        }

        private boolean exists(String p) {
            try {
                InputStream in = assets.open(p);
                in.close();
                return true;
            } catch (IOException e) {
                return false;
            }
        }

        private WebResourceResponse serve(String asset, Map<String, String> reqHeaders) throws IOException {
            String mime = mime(asset);
            Map<String, String> h = new HashMap<>();
            h.put("Accept-Ranges", "bytes");
            h.put("Access-Control-Allow-Origin", "*");
            String range = null;
            if (reqHeaders != null) {
                for (Map.Entry<String, String> e : reqHeaders.entrySet()) {
                    if ("range".equalsIgnoreCase(e.getKey())) range = e.getValue();
                }
            }
            String enc = mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json")
                    ? "utf-8" : null;

            // Audio/video elements ask for byte ranges; answer them so seeking works.
            if (range != null && range.startsWith("bytes=")) {
                byte[] all = readAll(assets.open(asset));
                long len = all.length;
                String[] parts = range.substring(6).split(",")[0].trim().split("-", -1);
                long start, end;
                try {
                    if (parts[0].isEmpty()) {
                        start = Math.max(0, len - Long.parseLong(parts[1]));
                        end = len - 1;
                    } else {
                        start = Long.parseLong(parts[0]);
                        end = parts.length > 1 && !parts[1].isEmpty() ? Long.parseLong(parts[1]) : len - 1;
                    }
                } catch (NumberFormatException e) {
                    start = 0;
                    end = len - 1;
                }
                end = Math.min(end, len - 1);
                if (start > end || start >= len) {
                    h.put("Content-Range", "bytes */" + len);
                    return new WebResourceResponse(mime, enc, 416, "Range Not Satisfiable", h,
                            new ByteArrayInputStream(new byte[0]));
                }
                h.put("Content-Range", "bytes " + start + "-" + end + "/" + len);
                h.put("Content-Length", String.valueOf(end - start + 1));
                return new WebResourceResponse(mime, enc, 206, "Partial Content", h,
                        new ByteArrayInputStream(all, (int) start, (int) (end - start + 1)));
            }
            return new WebResourceResponse(mime, enc, 200, "OK", h, assets.open(asset));
        }

        private static byte[] readAll(InputStream in) throws IOException {
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return out.toByteArray();
            } finally {
                in.close();
            }
        }

        private static String mime(String p) {
            String ext = p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            switch (ext) {
                case "html": return "text/html";
                case "js": return "application/javascript";
                case "css": return "text/css";
                case "json": return "application/json";
                case "txt": return "text/plain";
                case "svg": return "image/svg+xml";
                case "png": return "image/png";
                case "jpg":
                case "jpeg": return "image/jpeg";
                case "webp": return "image/webp";
                case "gif": return "image/gif";
                case "ico": return "image/x-icon";
                case "mp3": return "audio/mpeg";
                case "m4a": return "audio/mp4";
                case "ogg": return "audio/ogg";
                case "wav": return "audio/wav";
                case "mp4": return "video/mp4";
                case "webm": return "video/webm";
                case "woff": return "font/woff";
                case "woff2": return "font/woff2";
                case "ttf": return "font/ttf";
                default: return "application/octet-stream";
            }
        }
    }
}
