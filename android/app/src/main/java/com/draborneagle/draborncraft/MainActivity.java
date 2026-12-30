package com.draborneagle.draborncraft;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/** Oyunun Android kabuğu: tam ekran WebView, yerel dosya sunumu ve GitHub'dan kendini güncelleyen launcher köprüsü. */
public class MainActivity extends Activity {
    /** Google'ın uygulama içi dosyalar için ayırdığı adres. Kayıtlar bu adrese bağlıdır, değiştirme. */
    static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/oyun/";
    private static final String TAG = "DraBornCraft";
    private static final int MIN_WEBVIEW = 105;
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private final AtomicBoolean busy = new AtomicBoolean();
    private WebView web;
    private Patcher patcher;
    private boolean waitInstall;
    /** Görüntü sürecinin üst üste kaç kez kapandığı. Launcher açılınca sıfırlanır. */
    private static volatile int gone;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        try {
            patcher = new Patcher(new File(getFilesDir(), "oyun"), Patcher.Version.parse(asset("oyun/paketler.json")), BuildConfig.VERSION_CODE);
            patcher.start();
        } catch (IOException | JSONException e) {
            throw new IllegalStateException("Oyun dosyaları okunamadı", e);
        }
        if (webViewMajor() < MIN_WEBVIEW) askWebView(); else if (gone > 2) askRetry(); else open();
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR || BuildConfig.DEBUG) Log.w(TAG, m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
                return true;
            }
        });
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bridge(), "DBNative");
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        setContentView(web);
        immersive();
        web.loadUrl(HOME + (gone > 0 ? "index.html?guvenli=1" : "index.html"));
    }

    // ---- oyun dosyaları ----

    private final class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath() == null ? "" : u.getPath();
            if (!p.startsWith("/oyun/")) return reply(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
            p = p.substring(6);
            if (p.isEmpty()) p = "index.html";
            try {
                File f = patcher.find(p);
                return reply(200, "OK", mime(p), f == null ? getAssets().open("oyun/" + p) : new FileInputStream(f));
            } catch (IOException e) {
                return reply(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme())) view(u);
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            gone++;
            Log.w(TAG, "Görüntü süreci kapandı (" + gone + "), oyun yeniden açılıyor");
            web = null;
            v.destroy();
            recreate();
            return true;
        }
    }

    private static WebResourceResponse reply(int code, String why, String mime, InputStream in) {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        h.put("X-Content-Type-Options", "nosniff");
        boolean text = mime.startsWith("text/") || mime.contains("json");
        return new WebResourceResponse(mime, text ? "utf-8" : null, code, why, h, in);
    }

    static String mime(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "jpg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2";
            case "mp3": return "audio/mpeg";
            default: return "application/octet-stream";
        }
    }

    private String asset(String p) throws IOException {
        try (InputStream in = getAssets().open(p)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int r; (r = in.read(b)) > 0; ) o.write(b, 0, r);
            return new String(o.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    // ---- launcher köprüsü ----

    /** Oyun sayfasının çağırdığı işlevler. Hepsi hemen döner, sonuç onNativeUpdate ile bildirilir. */
    private final class Bridge {
        @JavascriptInterface
        public String info() {
            try {
                return new JSONObject().put("app", BuildConfig.VERSION_NAME).put("code", BuildConfig.VERSION_CODE).put("build", patcher.active().build).toString();
            } catch (JSONException e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void check() { task(MainActivity.this::update); }

        @JavascriptInterface
        public void apply() {
            work.execute(() -> {
                try { if (!patcher.apply()) return; patcher.start(); } catch (IOException | JSONException e) { Log.w(TAG, e); return; }
                runOnUiThread(() -> { if (web != null) web.loadUrl(HOME + "index.html"); });
            });
        }

        @JavascriptInterface
        public void booted() { gone = 0; work.execute(() -> { try { patcher.proven(); } catch (IOException | JSONException e) { Log.w(TAG, e); } }); }

        @JavascriptInterface
        public void installApk() {
            if (BuildConfig.STORE) view(Uri.parse("https://play.google.com/store/apps/details?id=" + getPackageName())); else task(MainActivity.this::install);
        }
    }

    private void task(Runnable r) { if (busy.compareAndSet(false, true)) work.execute(() -> { try { r.run(); } finally { busy.set(false); } }); }

    private void tell(String s, double k, String v) {
        String j;
        try { j = new JSONObject().put("s", s).put("k", k).put("v", v).toString(); } catch (JSONException e) { return; }
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.onNativeUpdate&&onNativeUpdate(" + JSONObject.quote(j) + ")", null); });
    }

    private void update() {
        try {
            Patcher.Result r = patcher.check(BuildConfig.MANIFEST_URL, (k, v) -> tell("down", k, v));
            JSONObject a = patcher.apk();
            if (BuildConfig.STORE ? patcher.tooOld() && a != null : r == Patcher.Result.APK && a != null) tell("apk", 1, a.optString("name")); else tell(r == Patcher.Result.READY ? "ready" : "ok", 1, "");
        } catch (IOException | JSONException | RuntimeException e) {
            Log.w(TAG, "Güncelleme denetlenemedi: " + e.getMessage());
            tell("off", 0, "");
        }
    }

    /** Yeni APK'yı indirir ve Android'in kurulum ekranını açar. İmza farklıysa Android kurulumu reddeder. */
    private void install() {
        JSONObject a = patcher.apk();
        if (a == null) return;
        String v = a.optString("name");
        if (!getPackageManager().canRequestPackageInstalls()) {
            waitInstall = true;
            runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException e) { view(Uri.parse(a.optString("url"))); } });
            return;
        }
        File f = new File(getCacheDir(), "yeni.apk");
        try {
            long size = a.getLong("size");
            Patcher.save(a.getString("url"), f, a.getString("sha256"), size, (n) -> tell("down", (double) n / size, v));
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            sp.setAppPackageName(getPackageName());
            int id = pi.createSession(sp);
            try (PackageInstaller.Session ses = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(f); OutputStream out = ses.openWrite("base.apk", 0, size)) {
                    byte[] b = new byte[65536];
                    for (int r; (r = in.read(b)) > 0; ) out.write(b, 0, r);
                    ses.fsync(out);
                }
                int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                ses.commit(PendingIntent.getBroadcast(this, id, new Intent(this, InstallReceiver.class), fl).getIntentSender());
            }
        } catch (IOException | JSONException | RuntimeException e) {
            Log.w(TAG, "APK kurulamadı: " + e.getMessage());
        } finally {
            Patcher.wipe(f);
            tell("apk", 1, v);
        }
    }

    // ---- sistem ----

    private int webViewMajor() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        try { return p == null || p.versionName == null ? 0 : Integer.parseInt(p.versionName.split("\\.")[0]); } catch (NumberFormatException e) { return MIN_WEBVIEW; }
    }

    private void askWebView() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        String id = p == null ? "com.google.android.webview" : p.packageName;
        new AlertDialog.Builder(this).setTitle(R.string.old_title).setMessage(R.string.old_text).setCancelable(false)
            .setPositiveButton(R.string.old_go, (d, w) -> { view(Uri.parse("https://play.google.com/store/apps/details?id=" + id)); finish(); })
            .setNegativeButton(R.string.old_try, (d, w) -> open()).show();
    }

    /** Belleği yetmeyen cihazda sonsuza kadar yeniden açmak yerine oyuncuya sorar. */
    private void askRetry() {
        new AlertDialog.Builder(this).setTitle(R.string.gone_title).setMessage(R.string.gone_text).setCancelable(false)
            .setPositiveButton(R.string.gone_go, (d, w) -> { gone = 1; open(); })
            .setNegativeButton(R.string.gone_stop, (d, w) -> { gone = 0; finish(); }).show();
    }

    private void view(Uri u) { try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) { Log.w(TAG, "Bağlantıyı açacak uygulama yok"); } }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    private void back() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("!!(window.onNativeBack&&onNativeBack())", (r) -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    /** Android 12 ve öncesinde geri tuşu buradan gelir. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }

    @Override
    public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) { web.evaluateJavascript("window.onNativePause&&onNativePause()", null); web.onPause(); }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (!BuildConfig.STORE && waitInstall) { waitInstall = false; if (getPackageManager().canRequestPackageInstalls()) task(this::install); }
    }

    @Override
    protected void onDestroy() {
        work.shutdown();
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
