package com.draborneagle.draborncraft;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Oyunun yamacısı. GitHub'daki son yayının manifest dosyasını okur, yalnız değişen paketleri indirir,
 * SHA-256 ile doğrular ve açar. Android sınıfı kullanmaz, bu yüzden masaüstünde test edilir.
 *
 * Klasör düzeni: root/active.json (geçerli sürüm), root/next.json (hazır bekleyen sürüm), root/paket/&lt;kimlik&gt;/...
 */
final class Patcher {
    interface Progress { void at(double k, String version); }

    enum Result { OK, READY, APK }

    /** Bir sürüm: yapı numarası ve her paketin içerik kimliği. */
    static final class Version {
        final String name, build;
        final Map<String, String> packs = new TreeMap<>();
        int tries;
        boolean proven;

        Version(String name, String build) { this.name = name; this.build = build; }

        static Version parse(String json) throws JSONException {
            JSONObject o = new JSONObject(json);
            Version v = new Version(o.getString("version"), o.getString("build"));
            JSONObject p = o.getJSONObject("packs");
            for (String k : (Iterable<String>) p::keys) v.packs.put(k, p.getString(k));
            v.tries = o.optInt("tries");
            v.proven = o.optBoolean("proven");
            return v;
        }

        String json() throws JSONException {
            return new JSONObject().put("version", name).put("build", build).put("packs", new JSONObject(packs)).put("tries", tries).put("proven", proven).toString();
        }
    }

    static final int MAX_TRIES = 3;
    private final File root;
    private final Version bundled;
    private final int appCode;
    private Version active;
    private JSONObject apk;
    private boolean old;

    Patcher(File root, Version bundled, int appCode) {
        this.root = root;
        this.bundled = bundled;
        this.appCode = appCode;
        this.active = bundled;
    }

    // ---- açılış ----

    /** Geçerli sürümü seçer. Üç açılışta da launcher'a ulaşamayan yeni sürüm geri alınır ve bir daha indirilmez. */
    synchronized Version start() throws IOException, JSONException {
        Version v = read("active.json");
        if (v == null || !newer(v.build, bundled.build) || !complete(v)) {
            clear("active.json");
            active = bundled;
        } else if (!v.proven && v.tries >= MAX_TRIES) {
            write("bad.txt", v.build);
            clear("active.json");
            active = bundled;
        } else {
            if (!v.proven) { v.tries++; write("active.json", v.json()); }
            active = v;
        }
        return active;
    }

    /** Launcher ekrana geldi: sürüm sağlam, kullanılmayan paketler silinebilir. */
    synchronized void proven() throws IOException, JSONException {
        if (active != bundled && !active.proven) { active.proven = true; write("active.json", active.json()); }
        Set<String> keep = new HashSet<>(active.packs.values());
        Version n = read("next.json");
        if (n != null) keep.addAll(n.packs.values());
        File[] all = new File(root, "paket").listFiles();
        if (all != null) for (File f : all) if (!keep.contains(f.getName())) wipe(f);
    }

    synchronized Version active() { return active; }

    /** Hazır bekleyen sürüme geçer. */
    synchronized boolean apply() throws IOException, JSONException {
        Version n = read("next.json");
        if (n == null || !complete(n)) return false;
        n.tries = 0;
        n.proven = false;
        write("active.json", n.json());
        clear("next.json");
        return true;
    }

    /** İndirilmiş pakette dosyayı bulur. Null dönerse dosya APK içindeki paketten okunur. */
    synchronized File find(String path) throws IOException {
        String id = active.packs.get(packOf(path));
        if (id == null || id.equals(bundled.packs.get(packOf(path)))) return null;
        File dir = new File(root, "paket/" + id), f = new File(dir, path);
        if (!inside(dir, f)) throw new IOException("Geçersiz yol");
        return f;
    }

    static String packOf(String path) { return path.startsWith("audio/") ? "ses" : "core"; }

    // ---- güncelleme ----

    Result check(String url, Progress p) throws IOException, JSONException {
        JSONObject m = new JSONObject(new String(fetch(url), StandardCharsets.UTF_8));
        JSONObject g = m.getJSONObject("game");
        JSONObject a = m.optJSONObject("apk");
        boolean newApp = a != null && a.getInt("code") > appCode;
        synchronized (this) { apk = newApp ? a : null; old = g.optInt("minApk", 1) > appCode; }
        String build = g.getString("build");
        if (newer(build, active().build) && !build.equals(text("bad.txt")) && g.optInt("minApk", 1) <= appCode) {
            download(g, p);
            return Result.READY;
        }
        return newApp ? Result.APK : Result.OK;
    }

    synchronized JSONObject apk() { return apk; }

    /** Yayındaki oyun, bu uygulamadan daha yenisini istiyor. */
    synchronized boolean tooOld() { return old; }

    private void download(JSONObject g, Progress p) throws IOException, JSONException {
        Version v = new Version(g.getString("version"), g.getString("build"));
        JSONArray packs = g.getJSONArray("packs");
        long total = 0, done = 0;
        for (int i = 0; i < packs.length(); i++) {
            JSONObject k = packs.getJSONObject(i);
            if (k.optBoolean("optional")) continue;
            v.packs.put(k.getString("name"), id(k));
            if (!have(k.getString("name"), id(k))) total += k.getLong("size");
        }
        if (!v.packs.containsKey("core")) throw new IOException("Çekirdek paketi yok");
        for (int i = 0; i < packs.length(); i++) {
            JSONObject k = packs.getJSONObject(i);
            if (k.optBoolean("optional") || have(k.getString("name"), id(k))) continue;
            File zip = new File(root, "indir/" + id(k) + ".zip");
            final long before = done, all = total;
            save(k.getString("url"), zip, k.getString("sha256"), k.getLong("size"), (n) -> p.at(Math.min(0.99, (double) (before + n) / all), v.name));
            File tmp = new File(root, "paket/" + id(k) + ".yarim"), dir = new File(root, "paket/" + id(k));
            wipe(tmp);
            unzip(zip, tmp);
            wipe(dir);
            if (!tmp.renameTo(dir)) throw new IOException("Paket yerleştirilemedi");
            wipe(zip);
            done += k.getLong("size");
        }
        synchronized (this) { write("next.json", v.json()); }
        p.at(1, v.name);
    }

    private static String id(JSONObject k) throws JSONException, IOException {
        String id = k.getString("id");
        if (!id.matches("[a-z0-9]{8,64}")) throw new IOException("Geçersiz paket kimliği");
        return id;
    }

    private boolean have(String name, String id) { return id.equals(bundled.packs.get(name)) || new File(root, "paket/" + id).isDirectory(); }

    private boolean complete(Version v) {
        if (!v.packs.containsKey("core")) return false;
        for (Map.Entry<String, String> e : v.packs.entrySet()) if (!have(e.getKey(), e.getValue())) return false;
        String core = v.packs.get("core");
        return core.equals(bundled.packs.get("core")) || new File(root, "paket/" + core + "/index.html").isFile();
    }

    /** Yapı numarası YYAAGG.SSDD biçimindedir, bu yüzden metin sırası zaman sırasıdır. */
    static boolean newer(String a, String b) { return a.compareTo(b) > 0; }

    // ---- ağ ve dosya ----

    interface Count { void add(long n); }

    /** Dosyayı indirir, boyutunu ve SHA-256 özetini doğrular. Doğrulanmayan dosya diskte kalmaz. */
    static void save(String url, File to, String sha, long size, Count c) throws IOException {
        File dir = to.getParentFile();
        if (dir != null && !dir.isDirectory() && !dir.mkdirs()) throw new IOException("Klasör açılamadı");
        MessageDigest md = sha();
        long n = 0, told = 0;
        HttpURLConnection h = open(url);
        try (InputStream in = new BufferedInputStream(h.getInputStream()); OutputStream out = new BufferedOutputStream(new FileOutputStream(to))) {
            byte[] b = new byte[65536];
            for (int r; (r = in.read(b)) > 0; ) {
                n += r;
                if (n > size) throw new IOException("Dosya beklenenden büyük");
                md.update(b, 0, r);
                out.write(b, 0, r);
                if (n - told > 131072) { told = n; c.add(n); }
            }
        } catch (IOException e) {
            wipe(to);
            throw e;
        } finally {
            h.disconnect();
        }
        if (n != size || !hex(md.digest()).equals(sha.toLowerCase(Locale.ROOT))) {
            wipe(to);
            throw new IOException("Dosya doğrulanamadı");
        }
        c.add(n);
    }

    static byte[] fetch(String url) throws IOException {
        HttpURLConnection h = open(url);
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int r; (r = in.read(b)) > 0; ) { o.write(b, 0, r); if (o.size() > 1 << 20) throw new IOException("Manifest çok büyük"); }
            return o.toByteArray();
        } finally {
            h.disconnect();
        }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(12000);
        h.setReadTimeout(25000);
        h.setUseCaches(false);
        h.setRequestProperty("Accept", "*/*");
        if (h.getResponseCode() != 200) { int s = h.getResponseCode(); h.disconnect(); throw new IOException("Sunucu " + s + " döndürdü"); }
        return h;
    }

    static void unzip(File zip, File dir) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Klasör açılamadı");
        try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(new FileInputStream(zip)))) {
            byte[] b = new byte[65536];
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                File f = new File(dir, e.getName());
                if (!inside(dir, f)) throw new IOException("Paket klasör dışına yazmak istiyor");
                if (e.isDirectory()) { if (!f.isDirectory() && !f.mkdirs()) throw new IOException("Klasör açılamadı"); continue; }
                File up = f.getParentFile();
                if (up != null && !up.isDirectory() && !up.mkdirs()) throw new IOException("Klasör açılamadı");
                try (OutputStream out = new BufferedOutputStream(new FileOutputStream(f))) { for (int r; (r = z.read(b)) > 0; ) out.write(b, 0, r); }
            }
        }
    }

    static boolean inside(File dir, File f) throws IOException { return f.getCanonicalPath().startsWith(dir.getCanonicalPath() + File.separator); }

    static void wipe(File f) {
        File[] all = f.listFiles();
        if (all != null) for (File c : all) wipe(c);
        //noinspection ResultOfMethodCallIgnored
        f.delete();
    }

    private Version read(String name) { try { String s = text(name); return s == null ? null : Version.parse(s); } catch (JSONException | IOException e) { return null; } }

    private String text(String name) throws IOException { File f = new File(root, name); return f.isFile() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : null; }

    private void write(String name, String s) throws IOException {
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("Klasör açılamadı");
        File t = new File(root, name + ".yeni");
        Files.write(t.toPath(), s.getBytes(StandardCharsets.UTF_8));
        if (!t.renameTo(new File(root, name))) throw new IOException("Yazılamadı: " + name);
    }

    private void clear(String name) { wipe(new File(root, name)); }

    private static MessageDigest sha() { try { return MessageDigest.getInstance("SHA-256"); } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); } }

    static String hex(byte[] d) { StringBuilder s = new StringBuilder(); for (byte b : d) s.append(String.format(Locale.ROOT, "%02x", b)); return s.toString(); }
}
