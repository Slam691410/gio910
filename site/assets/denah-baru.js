/**
 * Denah baru GIO910 (HalamanKantor versi penuh, iframe same-origin
 * /denah3d.html) untuk portal resmi Slam691410/gio910.
 *
 * Adaptasi dari bridge patch-1 dengan dua penyesuaian penting:
 * 1. Portal resmi tidak memakai kelas canvas.kai-floor; kanvas lama dicari
 *    lewat #kai-floor-select di dalam grid yang sama.
 * 2. PINTU LOGIN TIDAK DIALIHKAN. Tombol e-KYC & Biometrik, Password & ZIP,
 *    dan semua gerbang masuk lama tetap tampil dan berfungsi seperti semula
 *    (modal KYC biometrik kanonik kai-access/kai-kyc). Bridge ini hanya:
 *    - menyembunyikan kanvas denah lama + pemilih lantai + kartu Personel
 *      Holding di dalam grid Kantor AI, lalu memasang denah baru;
 *    - meneruskan data absen/agen hari ini ke denah bila benar-benar ada;
 *    - mengirim sesi kanonik yang SUDAH ada ke denah untuk tampilan.
 *    Denah tidak pernah membuka pintu loginnya sendiri lewat bridge ini,
 *    dan tidak ada sesi yang dibuat dari dalam denah.
 */
(function () {
  "use strict";
  var WRAP_CLS = "denah-baru-wrap";
  var frame = null;
  var frameWin = null;
  var sibuk = false;

  function pasangGaya() {
    if (document.getElementById("denah-baru-gaya")) return;
    var st = document.createElement("style");
    st.id = "denah-baru-gaya";
    st.textContent =
      "." + WRAP_CLS + "{grid-column:1 / -1;border:1px solid #22365c;border-radius:14px;overflow:hidden;background:#dfe5e0;box-shadow:0 10px 30px rgba(0,0,0,.35)}" +
      ".denah-baru-frame{width:100%;height:860px;border:0;display:block}" +
      "@media (max-width:860px){.denah-baru-frame{height:780px}}" +
      "@media (max-width:640px){.denah-baru-frame{height:700px}}";
    document.head.appendChild(st);
  }

  function buatBingkai() {
    if (frame) return frame;
    frame = document.createElement("iframe");
    frame.className = "denah-baru-frame";
    frame.title = "Denah Kantor 3D GIO910";
    frame.src = "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/denah3d.html";
    frame.setAttribute("loading", "eager");
    frame.setAttribute("allow", "camera; microphone; geolocation; fullscreen");
    frame.addEventListener("load", function () {
      try { frameWin = frame.contentWindow; } catch (e) { frameWin = null; }
      kirimAwal();
    });
    return frame;
  }

  /* Satu pintu: bila halaman dibuka dengan #login, arahkan ke gerbang
     absen/login di seksi Kantor AI ini — satu-satunya pintu absen. */
  var pintuSudahDiarahkan = false;
  var klikPortalKantor = 0;
  function siapkanPintuTunggal() {
    if (location.hash !== "#login") return;
    if (!document.querySelector("#kai-floor-select")) {
      if (klikPortalKantor < 3) {
        var semua = document.querySelectorAll("button, a");
        for (var i = 0; i < semua.length; i++) {
          var el = semua[i];
          if (/portal kantor ai/i.test(el.textContent || "") && el.offsetParent !== null) {
            klikPortalKantor++;
            el.click();
            break;
          }
        }
      }
      return;
    }
    var gerbang = document.getElementById("login-gate");
    if (gerbang && !pintuSudahDiarahkan) {
      pintuSudahDiarahkan = true;
      setTimeout(function () {
        try { gerbang.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {}
      }, 400);
    }
  }

  /* Bundle eksternal (kai-app.js/recovery) menggambar denah 2D lama
     pada <canvas> tanpa kelas kai-floor — deteksi dari filter invert
     khasnya, sembunyikan, lalu pasang iframe denah3d terbaru. */
  function gantiKanvasBundleEksternal() {
    var kanvas = document.querySelector('canvas[style*="invert(1)"]');
    if (!kanvas) return false;
    var bungkusLama = kanvas.closest(".relative") || kanvas.parentElement;
    if (!bungkusLama || !bungkusLama.parentElement) return false;
    if (bungkusLama.querySelector(":scope > ." + WRAP_CLS)) return true;
    bungkusLama.style.display = "none";
    var bungkus = document.createElement("div");
    bungkus.className = WRAP_CLS;
    bungkusLama.parentElement.insertBefore(bungkus, bungkusLama.nextSibling);
    bungkus.appendChild(buatBingkai());
    return true;
  }

  function terapkan() {
    if (sibuk) return;
    sibuk = true;
    try {
      pasangGaya();
      siapkanPintuTunggal();
      var kanvas = document.querySelector("canvas.kai-floor");
      var grid = kanvas ? kanvas.closest(".grid") : null;
      var selLantai = document.querySelector("#kai-floor-select");
      if (!grid && selLantai) grid = selLantai.closest(".grid");
      if (!grid || grid.children.length < 2) { gantiKanvasBundleEksternal(); return; }
      if (!kanvas) kanvas = grid.querySelector("canvas");

      var kolomKiri = null;
      var kolomKanan = null;
      Array.prototype.forEach.call(grid.children, function (anak) {
        if (anak.classList.contains(WRAP_CLS)) return;
        if (!kolomKiri && ((kanvas && anak.contains(kanvas)) || (selLantai && anak.contains(selLantai)))) kolomKiri = anak;
        else if (!kolomKanan && /personel holding|agenda hari ini/i.test(anak.textContent || "")) kolomKanan = anak;
      });
      if (!kolomKiri) { gantiKanvasBundleEksternal(); return; }

      /* Sembunyikan hanya kanvas lama + pemilih lantai. Isi kolom lain —
         termasuk gerbang masuk — tetap persis seperti semula. */
      if (kanvas) {
        var bungkusLama = kanvas.closest(".relative") || kanvas.parentElement;
        if (bungkusLama && bungkusLama !== kolomKiri) bungkusLama.style.display = "none";
      }
      if (selLantai && selLantai.parentElement && selLantai.parentElement !== kolomKiri) {
        selLantai.parentElement.style.display = "none";
      }
      if (kolomKanan) {
        kolomKanan.style.gridColumn = "1 / -1";
        Array.prototype.forEach.call(kolomKanan.children, function (kartu) {
          if (/personel holding/i.test(kartu.textContent || "")) kartu.style.display = "none";
        });
      }

      var bagian = grid.parentElement;
      if (bagian) {
        var cocok = [];
        Array.prototype.forEach.call(bagian.querySelectorAll("p, div"), function (el) {
          if (/belum ada absen masuk/i.test(el.textContent || "")) cocok.push(el);
        });
        cocok.forEach(function (el) {
          var adaAnakCocok = cocok.some(function (lain) { return lain !== el && el.contains(lain); });
          if (!adaAnakCocok) el.style.display = "none";
        });
      }

      var bungkus = grid.querySelector(":scope > ." + WRAP_CLS);
      if (!bungkus) {
        bungkus = document.createElement("div");
        bungkus.className = WRAP_CLS;
        grid.insertBefore(bungkus, grid.firstChild);
      }
      var f = buatBingkai();
      if (f.parentElement !== bungkus) bungkus.appendChild(f);
    } catch (e) {
      /* halaman berubah bentuk — biarkan observer mencoba lagi */
    } finally {
      sibuk = false;
    }
  }

  /* ===== Sesi kanonik: hanya DIKIRIM ke denah untuk tampilan =====
   * Tidak ada jalur masuk: denah tidak dapat membuat sesi resmi, dan
   * fungsi pembuka modal login resmi tidak disentuh sama sekali. */
  var tokenTerakhirKanonik = "";

  function bacaKanonik() {
    try {
      var sh = JSON.parse(localStorage.getItem("gio910_shared_session_v1") || "null");
      if (sh && sh.token && sh.user) return sh;
    } catch (e) {}
    try {
      var hi = JSON.parse(sessionStorage.getItem("hi_session_v1") || "null");
      if (hi && hi.token) return { token: hi.token, user: hi.user || hi, authMethod: hi.authMethod, expires_at: hi.expires_at };
    } catch (e) {}
    return null;
  }

  function kirimSesiKanonik() {
    var k = bacaKanonik();
    if (k && k.token !== tokenTerakhirKanonik) {
      if (kirim("gio-session", k)) tokenTerakhirKanonik = k.token;
    } else if (!k && tokenTerakhirKanonik) {
      if (kirim("gio-session", null)) tokenTerakhirKanonik = "";
    }
  }

  window.addEventListener("kai-session-change", kirimSesiKanonik);
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (d && d.type === "gio-denah-siap") {
      tokenTerakhirKanonik = "";
      kirimSesiKanonik();
    }
    /* pesan gio-session DARI denah sengaja diabaikan */
  });

  function hariWIB(d) {
    return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  }

  function agenHariIni(byId) {
    if (!byId) return false;
    var hari = hariWIB(new Date());
    return Object.keys(byId).some(function (k) {
      var t = new Date(byId[k] && byId[k].created_at);
      return !isNaN(t) && hariWIB(t) === hari;
    });
  }

  function kirim(tipe, detail) {
    if (frameWin) {
      try { frameWin.postMessage({ type: tipe, detail: detail }, location.origin); return true; } catch (e) {}
    }
    return false;
  }

  function kirimAwal() {
    try {
      var os = window.__KAI_HOLDING_OS__;
      var store = os && os.getStore ? os.getStore() : null;
      if (store && Array.isArray(store.attendance) && store.attendance.length) {
        kirim("gio-live-attendance", { attendance: store.attendance, leaveRequests: store.leaveRequests || [] });
      }
    } catch (e) {}
    try {
      var live = window.__KAI_LIVE_AGENTS__ ? window.__KAI_LIVE_AGENTS__() : null;
      if (live && agenHariIni(live.byId)) kirim("gio-live-agents", live);
    } catch (e) {}
    kirimSesiKanonik();
  }

  window.addEventListener("gio-live-attendance", function (e) {
    var d = e.detail || {};
    var baris = d.attendance || d.rows || [];
    if (baris.length || (d.leaveRequests && d.leaveRequests.length)) kirim("gio-live-attendance", d);
  });
  window.addEventListener("gio-live-agents", function (e) {
    var d = e.detail || {};
    if (agenHariIni(d.byId)) kirim("gio-live-agents", d);
  });
  ["gio-iot-event", "gio-office-incoming"].forEach(function (tipe) {
    window.addEventListener(tipe, function (e) { kirim(tipe, e.detail); });
  });

  var tunda = null;
  function jadwal() {
    if (tunda) return;
    tunda = requestAnimationFrame(function () { tunda = null; terapkan(); });
  }
  new MutationObserver(jadwal).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(terapkan, 2500);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", terapkan);
  else terapkan();

  window.__DENAH_BARU__ = { terapkan: terapkan, bingkai: function () { return frame; } };
})();
