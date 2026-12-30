package com.draborneagle.draborncraft;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

public class PatcherTest {
    private static final String CORE1 = "core000000000001", SES1 = "ses0000000000001", CORE2 = "core000000000002";
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private ServerSocket web;
    private final Map<String, byte[]> files = new ConcurrentHashMap<>();
    private final List<String> asked = Collections.synchronizedList(new ArrayList<>());
    private File root;
    private String base;

    @Before
    public void open() throws Exception {
        root = new File(tmp.getRoot(), "oyun");
        web = new ServerSocket(0, 50, InetAddress.getLoopbackAddress());
        base = "http://127.0.0.1:" + web.getLocalPort();
        Thread t = new Thread(() -> { while (!web.isClosed()) try (Socket c = web.accept()) { serve(c); } catch (IOException e) { /* test bitti */ } });
        t.setDaemon(true);
        t.start();
    }

    @After
    public void close() throws IOException { web.close(); }

    private void serve(Socket c) throws IOException {
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), StandardCharsets.UTF_8));
        String p = r.readLine().split(" ")[1];
        for (String l = r.readLine(); l != null && !l.isEmpty(); ) l = r.readLine();
        asked.add(p);
        byte[] b = files.get(p);
        OutputStream o = c.getOutputStream();
        o.write(("HTTP/1.1 " + (b == null ? "404 Yok" : "200 OK") + "\r\nConnection: close\r\nContent-Length: " + (b == null ? 0 : b.length) + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        if (b != null) o.write(b);
        o.flush();
    }

    private Patcher patcher() throws Exception {
        Patcher.Version v = new Patcher.Version("0.1.0", "261230.0800");
        v.packs.put("core", CORE1);
        v.packs.put("ses", SES1);
        return new Patcher(root, v, 1);
    }

    private static byte[] zip(String... kv) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try (ZipOutputStream z = new ZipOutputStream(o)) { for (int i = 0; i < kv.length; i += 2) { z.putNextEntry(new ZipEntry(kv[i])); z.write(kv[i + 1].getBytes(StandardCharsets.UTF_8)); z.closeEntry(); } }
        return o.toByteArray();
    }

    private JSONObject pack(String name, String id, byte[] zip) throws Exception {
        files.put("/" + id + ".zip", zip);
        return new JSONObject().put("name", name).put("id", id).put("url", base + "/" + id + ".zip").put("sha256", Patcher.hex(MessageDigest.getInstance("SHA-256").digest(zip))).put("size", zip.length);
    }

    private void manifest(String build, int minApk, int apk, JSONObject... packs) throws Exception {
        JSONObject g = new JSONObject().put("version", "0.2.0").put("build", build).put("minApk", minApk).put("packs", new JSONArray(packs));
        files.put("/manifest.json", new JSONObject().put("game", g).put("apk", new JSONObject().put("code", apk).put("name", "0.2")).toString().getBytes(StandardCharsets.UTF_8));
    }

    private Patcher.Result check(Patcher p) throws Exception { return p.check(base + "/manifest.json", (k, v) -> assertTrue(k >= 0 && k <= 1)); }

    private JSONObject music() throws Exception { return pack("ses", SES1, zip("audio/menu.mp3", "eski")); }

    @Test
    public void yalnizDegisenPaketIner() throws Exception {
        Patcher p = patcher();
        assertEquals("261230.0800", p.start().build);
        assertNull(p.find("index.html"));
        manifest("261231.0900", 1, 1, pack("core", CORE2, zip("index.html", "yeni", "assets/a.js", "1")), music(), pack("hd2k", "hd2k000000000001", zip("x", "y")).put("optional", true));
        assertEquals(Patcher.Result.READY, check(p));
        assertFalse("müzik yeniden inmemeli", asked.contains("/" + SES1 + ".zip"));
        assertFalse("isteğe bağlı paket inmemeli", asked.contains("/hd2k000000000001.zip"));
        assertNull("geçiş yapılana dek eski sürüm açık kalmalı", p.find("index.html"));
        assertTrue(p.apply());
        assertEquals("261231.0900", p.start().build);
        assertEquals("yeni", new String(Files.readAllBytes(p.find("index.html").toPath()), StandardCharsets.UTF_8));
        assertNull("müzik APK içinden okunmalı", p.find("audio/menu.mp3"));
        p.proven();
        assertEquals(Patcher.Result.OK, check(p));
    }

    @Test
    public void bozukDosyaKullanilmaz() throws Exception {
        Patcher p = patcher();
        p.start();
        JSONObject k = pack("core", CORE2, zip("index.html", "yeni"));
        manifest("261231.0900", 1, 1, k.put("sha256", new String(new char[64]).replace('\0', '0')), music());
        assertThrows(IOException.class, () -> check(p));
        assertFalse(p.apply());
        assertFalse(new File(root, "indir/" + CORE2 + ".zip").exists());
        assertEquals("261230.0800", p.start().build);
    }

    @Test
    public void klasorDisinaYazilamaz() throws Exception {
        Patcher p = patcher();
        p.start();
        manifest("261231.0900", 1, 1, pack("core", CORE2, zip("index.html", "yeni", "../../kotu.txt", "x")), music());
        assertThrows(IOException.class, () -> check(p));
        assertFalse(new File(root, "kotu.txt").exists());
        assertFalse(p.apply());
    }

    @Test
    public void acilmayanSurumGeriAlinir() throws Exception {
        Patcher p = patcher();
        p.start();
        manifest("261231.0900", 1, 1, pack("core", CORE2, zip("index.html", "bozuk")), music());
        check(p);
        p.apply();
        for (int i = 0; i < Patcher.MAX_TRIES; i++) assertEquals("261231.0900", patcher().start().build);
        Patcher q = patcher();
        assertEquals("261230.0800", q.start().build);
        assertEquals("geri alınan sürüm yeniden inmemeli", Patcher.Result.OK, check(q));
        manifest("261231.1000", 1, 1, pack("core", "core000000000003", zip("index.html", "duzeldi")), music());
        assertEquals(Patcher.Result.READY, check(q));
    }

    @Test
    public void saglamSurumKalir() throws Exception {
        Patcher p = patcher();
        p.start();
        manifest("261231.0900", 1, 1, pack("core", CORE2, zip("index.html", "iyi")), music());
        check(p);
        p.apply();
        p.start();
        p.proven();
        for (int i = 0; i < 6; i++) assertEquals("261231.0900", patcher().start().build);
    }

    @Test
    public void yeniApkBildirilir() throws Exception {
        Patcher p = patcher();
        p.start();
        manifest("261231.0900", 2, 2, pack("core", CORE2, zip("index.html", "yeni")), music());
        assertEquals("oyun yeni APK istiyorsa önce APK gelir", Patcher.Result.APK, check(p));
        assertEquals(2, p.apk().getInt("code"));
        assertTrue(p.tooOld());
    }

    @Test
    public void yeniApkOyunGuncellemesiniDurdurmaz() throws Exception {
        Patcher p = patcher();
        p.start();
        manifest("261231.0900", 1, 9, pack("core", CORE2, zip("index.html", "yeni")), music());
        assertEquals(Patcher.Result.READY, check(p));
        assertFalse(p.tooOld());
    }

    @Test
    public void eskiPaketlerSilinir() throws Exception {
        Patcher p = patcher();
        p.start();
        for (int i = 2; i < 5; i++) {
            manifest("261231.090" + i, 1, 1, pack("core", "core00000000000" + i, zip("index.html", "s" + i)), music());
            assertEquals(Patcher.Result.READY, check(p));
            assertTrue(p.apply());
            p.start();
            p.proven();
        }
        assertEquals(1, new File(root, "paket").list().length);
        assertEquals("s4", new String(Files.readAllBytes(p.find("index.html").toPath()), StandardCharsets.UTF_8));
    }
}
