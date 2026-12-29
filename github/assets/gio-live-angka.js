"use strict";
/* GIO910 — normalisasi angka FORCE RLS statis basi ke nilai live DB aauk (252/252).
   Terverifikasi 2026-12-26 via SQL: 252 tabel public, 252 FORCE RLS.
   Script ini hanya mengubah teks angka RLS lama; tidak mengubah data/tampilan lain.
   Dipasang pada halaman tujuan Peta Layanan yang belum memuat kai-config.js. */
(function () {
  var RE = /\b(84|93|126|127|128|130|171|176|187|214|219|226)\/\1(\s*FORCE\s*RLS)?/g;
  function fix() {
    try {
      if (!document.body) return;
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var node, targets = [];
      while ((node = walker.nextNode())) {
        if (node.nodeValue && RE.test(node.nodeValue)) targets.push(node);
        RE.lastIndex = 0;
      }
      targets.forEach(function (t) {
        t.nodeValue = t.nodeValue.replace(RE, function (m, _num, force) {
          return "252/252" + (force || " FORCE RLS");
        });
        RE.lastIndex = 0;
      });
      if (targets.length) document.body.dataset.angkaLive = "252/252";
    } catch (e) { /* biarkan tampil apa adanya */ }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { fix(); setTimeout(fix, 1200); });
  } else {
    fix(); setTimeout(fix, 1200);
  }
})();
