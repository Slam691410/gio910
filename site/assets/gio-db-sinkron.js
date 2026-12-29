/* GIO910 Sinkron DB — lapisan data realtime semua halaman resmi.
 *
 * PENTING: skrip ini SENGAJA tidak memasang tombol/modal login apa pun.
 * Satu-satunya halaman login/absen adalah Denah 3D di
 * /denah3d.html (gerbang e-KYC biometrik kanonik + denah terbaru).
 * Halaman lain hanya menaut ke sana lewat satu tautan kecil yang seragam
 * ("Masuk / Absen — 1 pintu") bila halamannya belum punya gerbang bawaan.
 *
 * Sinkronisasi (anti deskripsi basi):
 * 1) Fakta live dibaca dari view public.gio_live_facts di Supabase aauk
 *    (dihitung dari tabel saat itu juga — bukan angka yang ditulis mati).
 *    Elemen [data-gio-db] diisi dari fakta tersebut.
 * 2) Klaim angka di teks halaman yang terverifikasi diganti dengan fakta
 *    live: pola "N Tabel" (generik, v4), "N/N FORCE RLS", "N Tabel FORCE RLS",
 *    "N Tabel (N Realtime)", "Realtime WS N Tabel", "N agen AI aktif",
 *    "N konfigurasi", serta klaim denah lama ("259 meja SDM", "277 meja",
 *    "42 Ruang", "4 Lantai") -> fakta denah live (orang/ruang/lantai).
 * 3) Dampak denah baru ke halaman lain: halaman organisasi/lokasi/
 *    ekosistem mendapat kartu "Denah Kantor — data live" (lantai, orang,
 *    agen, ruang) dari fakta yang sama, menaut ke peta denah di satu pintu.
 * 4) Pill status menampilkan cap waktu sinkron terakhir (WIB). Gagal
 *    (mis. kuota egress) -> isi statis tetap dipakai, pill jujur "statis".
 * 5) Tema: token FIGMA_DESIGN_TOKENS dari configurations sebagai CSS
 *    variables; color-scheme gelap, seleksi/scrollbar/fokus diseragamkan.
 */
(function () {
  "use strict";
  var SB = "https://aaukdcbmlfuavavoyawj.supabase.co";
  var KEY = "sb_publishable_nbhaZHK-5_mRLz-loRVt1A_WTWfq8To";
  var ID_PILL = "gio-db-pill";
  var ID_LINK = "gio-pintu-link";
  var ID_CARD = "gio-denah-card";

  document.documentElement.setAttribute("data-gio-db-sinkron", "1");
  try { document.documentElement.style.colorScheme = "dark"; } catch (e) {}

  function pasangGaya() {
    if (document.getElementById("gio-db-sinkron-gaya")) return;
    var st = document.createElement("style");
    st.id = "gio-db-sinkron-gaya";
    st.textContent =
      "#" + ID_PILL + "{position:fixed;left:10px;bottom:10px;z-index:9600;background:rgba(8,20,36,.88);color:#9fb0d0;border:1px solid #1e3a5f;border-radius:999px;padding:5px 11px;font:600 11px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#" + ID_LINK + "{position:fixed;top:54px;right:10px;z-index:9600;background:rgba(8,20,36,.88);color:#7dd3fc;border:1px solid #1e3a5f;border-radius:999px;padding:7px 13px;font:700 12px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-decoration:none}" +
      "#" + ID_LINK + ":hover{border-color:#38bdf8;color:#bae6fd}" +
      "#" + ID_CARD + "{margin:10px;padding:14px 16px;border:1px solid #1e3a5f;border-radius:14px;background:#0a1626;color:#dbeafe;font:14px/1.55 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#" + ID_CARD + " a{color:#7dd3fc;font-weight:700}" +
      "::selection{background:#38bdf8;color:#06222f}" +
      "*{scrollbar-width:thin}" +
      ":focus-visible{outline:2px solid #38bdf8;outline-offset:2px}" +
      "@media print{#" + ID_PILL + ",#" + ID_LINK + "{display:none!important}}";
    document.head.appendChild(st);
  }

  function pintuBawaanTampak() {
    var els = document.querySelectorAll("button, a, [role='button']");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el.id === ID_LINK) continue;
      if (!/e-kyc|masuk biometrik|biometrik/i.test(el.textContent || "")) continue;
      if (el.offsetParent !== null || el.getClientRects().length) return true;
    }
    return false;
  }

  /* Satu tautan kecil ke satu-satunya halaman absen/login. Bukan pintu
     itu sendiri — halamannya tetap hanya /denah3d.html. */
  function pasangTautanPintu() {
    if (document.getElementById(ID_LINK)) return;
    if (/\/index\.html$|\/$/.test(location.pathname)) return;
    if (pintuBawaanTampak()) return;
    var a = document.createElement("a");
    a.id = ID_LINK;
    a.href = "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/denah3d.html";
    a.textContent = "🛡️ Masuk / Absen — Denah 3D (1 pintu)";
    a.title = "Satu-satunya pintu absen GIO910: Denah 3D (verifikasi biometrik e-KYC)";
    document.body.appendChild(a);
  }

  function halamanDenah() {
    return /(organisasi|lokasi-gio910|ekosistem)/i.test(location.pathname) || /\/(gas-mobile|pages)\/org\.html$/i.test(location.pathname);
  }

  function pasangKartuDenah(teks) {
    if (!halamanDenah()) return null;
    var c = document.getElementById(ID_CARD);
    if (!c) {
      c = document.createElement("div");
      c.id = ID_CARD;
      var bar = document.getElementById("gioDaoV851TopBar");
      if (bar && bar.nextSibling) document.body.insertBefore(c, bar.nextSibling);
      else if (bar) document.body.appendChild(c);
      else document.body.insertBefore(c, document.body.firstChild);
    }
    if (teks) c.innerHTML = teks;
    return c;
  }

  function buatPill() {
    var p = document.getElementById(ID_PILL);
    if (!p) {
      p = document.createElement("div");
      p.id = ID_PILL;
      p.textContent = "DB aauk ● memeriksa…";
      document.body.appendChild(p);
    }
    return p;
  }

  function terapkanFakta(f) {
    var alias = { kyc_biometrik: "kyc_terdaftar", absensi: "absensi_tercatat", konfigurasi: "total_konfigurasi", web_assets: "web_assets" };
    document.querySelectorAll("[data-gio-db]").forEach(function (el) {
      var k = el.getAttribute("data-gio-db");
      var fk = alias[k] || k;
      if (f[fk] != null) el.textContent = f[fk];
    });
    var aturan = [];
    /* Generik dulu (v4): klaim "N Tabel" apa pun disamakan ke total live,
       lalu aturan spesifik FORCE RLS/Realtime di bawah yang menang. */
    if (f.total_tabel != null) {
      aturan.push([/(\d+)\s*Tabel\b/gi, f.total_tabel + " Tabel"]);
    }
    if (f.denah_ruang != null && f.denah_orang != null) {
      aturan.push([/\b259 meja SDM\b/gi, f.denah_orang + " orang (denah)"]);
      aturan.push([/\b277 meja\b/gi, f.denah_ruang + " ruang"]);
      aturan.push([/\b42 Ruang\b/g, f.denah_ruang + " Ruang"]);
      aturan.push([/\b4 Lantai\b/gi, f.denah_lantai + " Lantai (B1–Lt." + (f.denah_lantai - 1) + ")"]);
    }
    if (f.total_tabel != null && f.tabel_force_rls != null) {
      aturan.push([/\b\d+\s*\/\s*\d+\s*(FORCE\s*)?RLS\b/g, f.total_tabel + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html" + f.tabel_force_rls + " FORCE RLS"]);
    }
    if (f.agen_aktif != null) {
      aturan.push([/(\d+)\s*agen AI aktif/gi, f.agen_aktif + " agen AI aktif"]);
    }
    if (f.agen_aktif != null && f.agen_total != null) {
      /* v5: "18 Agen AI" polos (tanpa kata aktif) disamakan ke fakta live. */
      aturan.push([/\b18\s*Agen AI\b(?! Aktif)/g, f.agen_aktif + " Agen AI Aktif (" + f.agen_total + " Terdaftar)"]);
      aturan.push([/\b18\s*agen AI\b(?! aktif)/g, f.agen_aktif + " agen AI aktif (" + f.agen_total + " terdaftar)"]);
    }
    if (f.total_konfigurasi != null) {
      aturan.push([/(\d+)\s*konfigurasi/gi, f.total_konfigurasi + " konfigurasi"]);
    }
    if (f.total_tabel != null) {
      aturan.push([/(\d+)\s*Tabel\s*FORCE\s*RLS/gi, f.total_tabel + " Tabel FORCE RLS"]);
    }
    if (f.total_tabel != null && f.tabel_realtime != null) {
      aturan.push([/(\d+)\s*Tabel\s*\(\d+\s*Realtime\)/gi, f.total_tabel + " Tabel (" + f.tabel_realtime + " Realtime)"]);
    }
    if (f.tabel_realtime != null) {
      aturan.push([/Realtime WS\s*\d+\s*Tabel/gi, "Realtime WS " + f.tabel_realtime + " Tabel"]);
    }
    if (aturan.length && document.body) {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          var p = n.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          var t = p.tagName;
          if (t === "SCRIPT" || t === "STYLE" || t === "TEXTAREA") return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var node;
      while ((node = walker.nextNode())) {
        var lama = node.nodeValue;
        if (!lama || lama.length > 4000) continue;
        var baru = lama;
        aturan.forEach(function (r) { baru = baru.replace(r[0], r[1]); });
        if (baru !== lama) node.nodeValue = baru;
      }
    }
    /* Dampak denah baru ke halaman lain: kartu data denah live. */
    if (halamanDenah()) {
      var lt = f.denah_lantai ? (f.denah_lantai + " lantai (B1–Lt." + (f.denah_lantai - 1) + ")") : "— lantai";
      pasangKartuDenah(
        "<b>🏢 Denah Kantor — data live DB aauk</b><br>" +
        lt + " · " + f.denah_orang + " orang · " + f.denah_agen + " agen · " + f.denah_ruang + " ruang" +
        " · Agen aktif " + f.agen_aktif + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html" + f.agen_total +
                "<br>DB aauk: " + (f.total_tabel || "-") + " tabel · " + (f.tabel_realtime || "-") + " realtime · " + (f.posisi_inti || "-") + " posisi inti · " + (f.platform_rujukan || "-") + " platform · " + (f.vendor_rujukan || "-") + " vendor · " + (f.aset_rujukan || "-") + " aset" +
        "<br><a href=\"https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/denah3d.html\">Buka peta denah 3D & absen di satu pintu →</a>"
      );
    }
  }

  function sinkronDB() {
    if (!document.body) return;
    var pill = buatPill();
    pasangKartuDenah("🏢 <b>Denah Kantor</b> — memuat data live dari DB aauk…");
    var headers = { "apikey": KEY, "Authorization": "Bearer " + KEY };
    fetch(SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/gio_live_facts?select=facts", { headers: headers })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (j) {
        var f = j && j[0] && j[0].facts;
        if (!f) throw new Error("fakta kosong");
        terapkanFakta(f);
        document.body.setAttribute("data-gio-db-status", "live");
        var jam = "";
        try {
          var d = new Date(f.tersinkron_pada);
          jam = " · " + d.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " WIB";
        } catch (e) {}
        pill.textContent = "DB aauk ● live — tersinkron" + jam + " · Agen aktif " + f.agen_aktif + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html" + f.agen_total + " · Konfig " + f.total_konfigurasi;
        pill.style.color = "#7dd3fc";
        return fetch(SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/configurations?select=value&key=eq.FIGMA_DESIGN_TOKENS", { headers: headers });
      })
      .then(function (r) { return r && r.ok ? r.json() : []; })
      .then(function (j) {
        if (j && j[0] && j[0].value && typeof j[0].value === "object") {
          Object.keys(j[0].value).forEach(function (k) {
            var v = j[0].value[k];
            if (typeof v === "string" && /^[a-z0-9-]{2,40}$/i.test(k)) {
              document.documentElement.style.setProperty("--" + k, v);
            }
          });
        }
      })
      .catch(function () {
        document.body.setAttribute("data-gio-db-status", "statis");
        pill.textContent = "DB aauk ● statis — sinkron menunggu kuota egress";
        pill.style.color = "#9fb0d0";
        pasangKartuDenah("🏢 <b>Denah Kantor</b> — data live menunggu sinkron DB aauk (kuota egress). <a href=\"https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/denah3d.html\">Buka peta denah & absen di satu pintu →</a>");
      });
  }

  /* Seragamkan latar halaman gelap ke satu token. Halaman terang
     (POS/cetak) sengaja tidak dipaksa gelap demi keterbacaan. */
  function seragamkanLatar() {
    try {
      var m = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
      if (!m || m.length < 3) return;
      var lum = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
      if (lum < 60) document.body.style.backgroundColor = "#0b1220";
    } catch (e) {}
  }

  function mulai() {
    pasangGaya();
    seragamkanLatar();
    pasangTautanPintu();
    setTimeout(pasangTautanPintu, 2500);
    sinkronDB();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai);
  else mulai();

  window.__GIO_DB_SINKRON__ = { sinkron: sinkronDB };
})();
