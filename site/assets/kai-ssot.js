/* KAI SSOT — satu sumber kebenaran dinamis untuk angka & label kanonis web.
   Nilai dibaca dari database (configurations + tabel) saat halaman dimuat,
   diperbarui berkala, dan diterapkan ke DOM:
   - elemen [data-ssot="kunci"]            -> textContent = nilai
   - token teks {{ssot:kunci}}             -> diganti nilai
   - chip header index (angka <b> + label) -> angka mengikuti config
   Mengubah SATU nilai di configurations (mis. web.ssot.v1) otomatis
   mengubah semua halaman yang memuat script ini, tanpa ubah kode.
   Nilai live diturunkan bila tersedia: denah.layout.v1 (orang/agen/lantai/ruang),
   aset.holding.v1 (aset), ai_agent_definitions (agen_total/agen_aktif).
   Sisa nilai (pengguna/entitas/tabel/...) dibaca dari config web.ssot.v1. */
(function () {
  "use strict";
  var SB = "https://aaukdcbmlfuavavoyawj.supabase.co";
  var KEY = "sb_publishable_nbhaZHK-5_mRLz-loRVt1A_WTWfq8To";
  var H = { "apikey": KEY, "Authorization": "Bearer " + KEY };
  var V = {};
  window.KAI_SSOT = V;
  /* Fallback snapshot kanonis bila REST tak terjangkau (mis. 402 kuota egress);
     nilai live dari DB menimpa saat tersedia. Diselaraskan dengan config web.ssot.v1. */
  var DEFAULTS = {"pengguna":18,"entitas":7,"tabel":252,"rls_force":252,"migrasi":54,"anak_usaha":6,"posisi":17,"domain_aktif":5,"gerai_produk":14,"agen_aktif":18,"agen_total":30,"aset":183,"orang":183,"lantai":8,"ruang":384};
  Object.keys(DEFAULTS).forEach(function (k) { V[k] = DEFAULTS[k]; });
  function fmt(v) { return (v === undefined || v === null) ? "" : String(v); }
  function getCfg(k) {
    return fetch(SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/configurations?select=value&key=eq." + encodeURIComponent(k), { headers: H })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (a) { return (a && a[0]) ? a[0].value : null; })
      .catch(function () { return null; });
  }
  function derive(layout, aset, agents) {
    if (layout) {
      if (layout.orang) V.orang = layout.orang.length;
      if (layout.agen && V.agen_total === undefined) V.agen_total = layout.agen.length;
      if (layout.lantai) {
        V.lantai = layout.lantai.length;
        V.ruang = layout.lantai.reduce(function (s, f) { return s + ((f.ruang || []).length); }, 0);
      }
    }
    if (aset) V.aset = aset.length;
    if (agents) {
      V.agen_total = agents.length;
      V.agen_aktif = agents.filter(function (a) { return a.is_active; }).length;
    }
  }
  var CHIPS = [
    ["Jenis aset", "aset"], ["anak usaha", "anak_usaha"], ["Badan hukum", "entitas"],
    ["Agen AI Aktif", "agen_aktif"], ["Domain aktif", "domain_aktif"], ["posisi", "posisi"]
  ];
  function applyChips() {
    document.querySelectorAll("b").forEach(function (b) {
      var p = b.parentElement; if (!p) return;
      var t = p.textContent || "";
      for (var i = 0; i < CHIPS.length; i++) {
        if (t.indexOf(CHIPS[i][0]) === -1) continue;
        var want = fmt(V[CHIPS[i][1]]);
        if (want && b.textContent !== want) b.textContent = want;
        p.childNodes.forEach(function (n) {
          if (n.nodeType !== 3) return;
          if (CHIPS[i][1] === "agen_aktif" && V.agen_total !== undefined && /\(\d+ Terdaftar\)/.test(n.nodeValue))
            n.nodeValue = n.nodeValue.replace(/\(\d+ Terdaftar\)/, "(" + fmt(V.agen_total) + " Terdaftar)");
          if (CHIPS[i][1] === "posisi" && V.lantai !== undefined && /·\s*\d+\s*tingkat/.test(n.nodeValue))
            n.nodeValue = n.nodeValue.replace(/·\s*\d+\s*tingkat/, "· " + fmt(V.lantai) + " tingkat");
        });
        break;
      }
    });
  }
  function apply() {
    if (!document.body) return;
    document.querySelectorAll("[data-ssot]").forEach(function (el) {
      var v = fmt(V[el.getAttribute("data-ssot")]);
      if (v && el.textContent !== v) el.textContent = v;
    });
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.indexOf("{{ssot:") > -1) nodes.push(n);
    }
    nodes.forEach(function (nd) {
      nd.nodeValue = nd.nodeValue.replace(/\{\{ssot:([a-z0-9_]+)\}\}/g, function (m, k) {
        return V[k] !== undefined ? String(V[k]) : m;
      });
    });
    applyChips();
  }
  function load() {
    return Promise.all([
      getCfg("web.ssot.v1"), getCfg("denah.layout.v1"), getCfg("aset.holding.v1"),
      fetch(SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/ai_agent_definitions?select=is_active", { headers: H })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (r) {
      var base = r[0] || {};
      Object.keys(base).forEach(function (k) { if (k.charAt(0) !== "_") V[k] = base[k]; });
      derive(r[1], r[2], r[3]);
      window.KAI_SSOT = V;
      apply();
      document.dispatchEvent(new CustomEvent("kai:ssot", { detail: V }));
    });
  }
  window.KAI_SSOT_load = load;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
  var t = null;
  new MutationObserver(function () {
    if (t) return;
    t = setTimeout(function () { t = null; apply(); }, 150);
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(load, 120000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
})();
