/* GIO910 Register Dokumen & Arsip — penyaji SSOT untuk pages/dokumen.html.
 *
 * Rumah data (satu objek = satu rumah, lihat EKOSISTEM_REGISTRY_V1):
 *   - Taksonomi 57 keluarga  : configurations DOKUMEN_TAKSONOMI_V1
 *   - Register 37 jenis      : configurations DOKUMEN_JENIS_REGISTER_V1
 *   - Peta rumah ekosistem   : configurations EKOSISTEM_REGISTRY_V1
 *   - Instance dokumen hidup : tabel documents (kode D-xx kebijakan + REG-* baru)
 *
 * Pola mengikuti gio-db-sinkron.js: baca live dari DB aauk via REST
 * publishable key; bila DB tak terjangkau -> render SNAPSHOT statis
 * (arsip T2 halaman ini, cap waktu jelas) — tanpa tombol/modal login.
 */
(function () {
  "use strict";
  var SB = "https://aaukdcbmlfuavavoyawj.supabase.co";
  var KEY = "sb_publishable_nbhaZHK-5_mRLz-loRVt1A_WTWfq8To";
  var SNAPSHOT_V = "2026-12-29";

  var KELUARGA = ["Akta dan korporasi","Arsip pasca-pembubaran","Aset informasi & sistem","Audit","Berkas karyawan","Buku besar & tutup buku","Continuity & recovery","Counterparty onboarding","Dashboard manajemen","Delegasi & otorisasi","Disposisi & pemusnahan","Due diligence","ESG / dampak / keselamatan","Eksekusi / settlement","Exit / pelepasan","Fasilitas & aset kantor","Freelancer / konsultan","Identitas & akses","Identitas & kepemilikan aset","Indeks arsip","Inisiasi pendiri","Insiden keamanan","Intake peluang aset","Kalender kewajiban","Kebijakan & kontrol","Kebijakan & rencana keuangan","Keputusan investasi","Kertas kerja pajak","Klaim, sengketa, investigasi","Komunikasi regulator/instansi","Kontrak & perubahan","Korespondensi","Laporan eksternal/regulator","Laporan keuangan","Laporan pemegang saham","Memo investasi","Monitoring & covenant","NDA & data room","NPWP/administrasi pajak","Pelatihan & kompetensi","Pemegang saham & modal","Pengaduan & whistleblowing","Peristiwa aset","Privasi & data","Proposal & presentasi","Rapat & tindakan","Rapat organ perseroan","Register legal & izin","Rekening & kas","Rekrutmen & onboarding","SOP & kontrol proses","Struktur SDM & jabatan","Studi kelayakan","Transfer & serah terima","Valuasi & impairment","Vendor & procurement","Struktur grup"];

  /* [kode, jenis, pemilik asli, pemilik kanonis v_struktur_17, klasifikasi] */
  var JENIS = [
    ["ARC-01","Keluarga dokumen: Indeks arsip","Records owner","Ratna Dini M (Kesekretariatan)","Internal"],
    ["ARC-02","Keluarga dokumen: Transfer & serah terima","Records owner","Ratna Dini M (Kesekretariatan)","Rahasia"],
    ["ARC-03","Keluarga dokumen: Disposisi & pemusnahan","Legal + Records owner","Siti Rachmawati + Ratna Dini M","Sangat Rahasia"],
    ["ARC-04","Keluarga dokumen: Arsip pasca-pembubaran","Likuidator / kustodian arsip","—","Sangat Rahasia"],
    ["D-00","Draft: Sampul kendali dokumen","Pemilik proses","—","Internal"],
    ["D-01","Draft: Piagam proyek pra-pendirian & keputusan lanjut","Pendiri / Strategy","Slamet Sugiono (Komisaris Utama)","Internal"],
    ["D-02","Draft: Instruksi pendirian badan kepada notaris","Pendiri / Legal","Slamet Sugiono + Siti Rachmawati","Internal"],
    ["D-03","Draft: Risalah keputusan pendiri / rapat organ","Corsec","Ratna Dini M","Internal"],
    ["D-04","Draft: Register badan, saham, modal dan pemilik manfaat","Corsec / Finance","Ratna Dini M + Sri Sugiarti","Internal"],
    ["D-05","Draft: Matriks kewenangan dan RAPID","Legal / Risk","Siti Rachmawati","Internal"],
    ["D-06","Draft: Kebijakan investasi modal sendiri","CIO / Risk","M. Hafiz Khairussalam + Siti Rachmawati","Internal"],
    ["D-07","Draft: Form intake peluang investasi","Deal Sourcing / Desk","—","Internal"],
    ["D-08","Draft: Checklist due diligence berbasis kelas aset","Deal team","—","Internal"],
    ["D-09","Draft: Memo investasi / keputusan alokasi modal","Desk / CIO","M. Hafiz Khairussalam (CEO)","Internal"],
    ["D-10","Draft: Risalah komite investasi dan resolusi","Sekretaris komite","Ratna Dini M","Internal"],
    ["D-11","Draft: Checklist penutupan / settlement transaksi","COO / Deal lead","M. Ikhwan Dianto (COO)","Internal"],
    ["D-12","Draft: Register aset dan lembar monitoring periodik","Asset owner","—","Internal"],
    ["D-13","Draft: Onboarding pihak lawan / vendor / konsultan","Procurement / Compliance","M. Ikhwan Dianto + Siti Rachmawati","Internal"],
    ["D-14","Draft: Kerangka evaluasi dan pemilihan vendor","Procurement","M. Ikhwan Dianto","Internal"],
    ["D-15","Draft: Kerangka perjanjian jasa / scope of work","Legal / sponsor","Siti Rachmawati","Internal"],
    ["D-16","Draft: Surat resmi permohonan/klarifikasi kepada instansi","Legal / Compliance","Siti Rachmawati","Internal"],
    ["D-17","Draft: Surat permintaan proposal/kemitraan","Sponsor unit","—","Internal"],
    ["D-18","Draft: Board pack / laporan Direksi berkala","Sekretariat Direksi","Ratna Dini M","Internal"],
    ["D-19","Draft: Paket tutup buku bulanan","CFO / Finance","Sri Sugiarti (CFO)","Internal"],
    ["D-20","Draft: Laporan risiko dan kepatuhan berkala","Risk / Compliance","Siti Rachmawati","Internal"],
    ["D-21","Draft: Risalah rapat dan action log","Sekretariat rapat","Ratna Dini M","Internal"],
    ["D-22","Draft: Notifikasi insiden / laporan awal","Incident owner","—","Internal"],
    ["D-23","Draft: Legal hold / preservasi bukti","Legal","Siti Rachmawati","Internal"],
    ["D-24","Draft: Checklist akhir hubungan kerja/vendor","People / Procurement","Auri + M. Ikhwan Dianto","Internal"],
    ["D-25","Draft: Sertifikat disposisi/pemusnahan arsip","Records Coordinator","Ratna Dini M","Internal"],
    ["D-26","Draft: Rencana serah terima arsip pasca-operasi","Direksi / likuidator","M. Hafiz Khairussalam","Internal"],
    ["D-27","Draft: Register surat masuk/keluar dan bukti penyampaian","Corsec / pemilik urusan","Ratna Dini M","Internal"],
    ["D-28","Draft: Rencana tenaga kerja, job architecture & FTE per fase","People / CFO","Auri + Sri Sugiarti","Internal"],
    ["D-29","Draft: Checklist hubungan kerja dan onboarding individu","People / Legal","Auri + Siti Rachmawati","Internal"],
    ["D-30","Draft: NDA / confidentiality & data-room access request","Legal","Siti Rachmawati","Internal"],
    ["D-31","Draft: Register master dokumen & metadata","Records Coordinator","Ratna Dini M","Internal"],
    ["D-32","Draft: Kebijakan pembayaran tetap pihak ketiga & dana cadangan 10 tahun (DCPT)","CFO / CIO","Sri Sugiarti + M. Hafiz Khairussalam","Internal"]
  ];

  /* [judul, jenis, kategori, entitas, klasifikasi] — snapshot instance hidup */
  var INSTANCE = [
    ["D-00 · Anggaran Dasar & Mandat Holding GIO910","Kebijakan","Tata Kelola","ENT-HOLD","Internal"],
    ["D-01 · Kebijakan Akuntansi PSAK & Closing Bulanan 3101","Kebijakan","Keuangan & Pajak","ENT-HOLD","Internal"],
    ["D-02 · SOP Pajak PPN, e-Faktur & Rekonsiliasi SPT Masa","SOP","Keuangan & Pajak","ENT-HOLD","Internal"],
    ["D-03 · Kebijakan Penggajian 259 Personel, BPJS & PPh 21","SOP","SDM & Payroll","ENT-HOLD","Sangat Rahasia"],
    ["D-04 · Prosedur Pengelolaan Deposit Tenant 2101 & Escrow","SOP","Properti & Keuangan","ENT-HOLD","Internal"],
    ["D-05 · Kebijakan Pengadaan & Batas Persetujuan PO > Rp 100 Juta","Kebijakan","Pengadaan","ENT-HOLD","Internal"],
    ["D-06 · Matriks RBAC 4 Peran & Audit Penolakan Akses","Kebijakan","Keamanan & TI","ENT-HOLD","Internal"],
    ["D-07 · Kebijakan Komersialisasi Copy Hub & Diskon MEMBER30","Memo Investasi","Digital & IP","ENT-HOLD","Publik"],
    ["[Draft WordPress Standby] Smoke Test WP Standby","Draft WordPress","CMS Standby","ENT-HOLD","Internal"],
    ["Memo Closing 3101 — 2026-11-27","Memo Investasi","Workspace Sync","ENT-HOLD","Internal"]
  ];

  /* [domain, rumah SSOT, isi, status] — snapshot EKOSISTEM_REGISTRY_V1 */
  var RUMAH = [
    ["Dokumen — taksonomi","DOKUMEN_TAKSONOMI_V1 + DOKUMEN_JENIS_REGISTER_V1","57 keluarga + 37 jenis","LIVE (registry baru)"],
    ["Dokumen — instance","documents","10 instance (D-00..D-07 + draft + memo)","LIVE"],
    ["Dokumen — surat korporat","corsec_document_templates / _registry","6 template / 0 terbit","SIAP"],
    ["Dokumen — arsip source","gio_source_archive","101","LIVE"],
    ["Dokumen — vault rahasia","gio_vault_rahasia + 4 private bucket","0","KOSONG"],
    ["Keuangan","coa(51) · entity_operations_ledger(0) · view neraca/laba-rugi/arus-kas · faktur_pajak(7) · bank_reconciliations(1) · vendors(10) · ent_contracts_clm(5) · hr_payroll(17/183)","chart penuh, ledger kosong","SEBAGIAN"],
    ["Entitas hukum","entities","7 (induk + 6 anak)","LIVE"],
    ["Orang & ruang","denah.layout.v1 · office_assets(3)","183 orang · 384 ruang · B1–Lt.7","LIVE"],
    ["Tata kelola","v_struktur_17 · governance_positions · cap_table_persons","17 posisi + 18 AI","LIVE"],
    ["Failover infra","BCP_FAILOVER_SWITCH_V890 · PETA-FAILOVER-GIO910.md","83 rantai · 43 platform","LIVE"],
    ["Investasi","gio_aset_ekosistem(241) · asset_screenings(160) · asset_valuations(20)","183 kategori katalog","LIVE"],
    ["Stakeholder","stakeholder_ecosystem(33) · external_stakeholder_esg(8)","33 + 8","LIVE"],
    ["SDM & karir","recruitment_divisions(25) · employee_* (kredit 17, cuti 17, kyc 1)","25 divisi","SEBAGIAN"],
    ["POS & gerai","products(33) · pos_stock_movements","33 produk","LIVE"],
    ["Web penyaji","gio_web_assets(185) · web.ssot.v1 · kai-ssot.js","32 halaman + 10 pages/*","LIVE"]
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function jamWIB() {
    try {
      return new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta", hour12: false }) + " WIB";
    } catch (e) { return SNAPSHOT_V; }
  }

  function bangunSeksi() {
    var sec = document.createElement("section");
    sec.id = "gio-dokumen-register";
    sec.innerHTML =
      '<style>' +
      '#gio-dokumen-register{max-width:1080px;margin:32px auto 48px;padding:0 16px;color:#e8eefc;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
      '#gio-dokumen-register .gio-dok-card{background:#101a2e;border:1px solid #24345c;border-radius:14px;padding:18px 20px;margin:14px 0}' +
      '#gio-dokumen-register h2{font-size:20px;margin:0 0 4px;letter-spacing:-.01em}' +
      '#gio-dokumen-register h3{font-size:15px;margin:16px 0 8px;color:#a9bcdf}' +
      '#gio-dokumen-register .gio-dok-sub{font-size:12px;color:#9fb0d0;margin:0 0 12px}' +
      '#gio-dokumen-register .gio-dok-pill{display:inline-block;font-size:11px;padding:3px 10px;border-radius:999px;border:1px solid #2c4a86;background:#0d2750;color:#7fb3ff;margin-left:8px;vertical-align:middle}' +
      '#gio-dokumen-register .gio-dok-pill.statis{border-color:#5a4a1c;background:#2a2008;color:#e5c04b}' +
      '#gio-dokumen-register .gio-dok-angka{display:flex;flex-wrap:wrap;gap:10px;margin:6px 0 2px}' +
      '#gio-dokumen-register .gio-dok-angka div{flex:1 1 140px;background:#0c1526;border:1px solid #223457;border-radius:10px;padding:10px 12px}' +
      '#gio-dokumen-register .gio-dok-angka b{display:block;font-size:22px;line-height:1.1}' +
      '#gio-dokumen-register .gio-dok-angka span{font-size:11px;color:#9fb0d0}' +
      '#gio-dokumen-register input{width:100%;box-sizing:border-box;background:#0b1220;border:1px solid #2a3c66;border-radius:8px;color:#e8eefc;padding:8px 10px;font-size:13px;margin:6px 0}' +
      '#gio-dokumen-register table{width:100%;border-collapse:collapse;font-size:12.5px}' +
      '#gio-dokumen-register th{position:sticky;top:0;background:#0e1b33;color:#a9bcdf;text-align:left;padding:7px 8px;border-bottom:1px solid #24345c}' +
      '#gio-dokumen-register td{padding:6px 8px;border-bottom:1px solid #1a2745;vertical-align:top}' +
      '#gio-dokumen-register tr:hover td{background:#12203a}' +
      '#gio-dokumen-register .gio-dok-chip{display:inline-block;background:#0c1526;border:1px solid #223457;border-radius:999px;padding:4px 11px;margin:3px;font-size:12px;color:#c9d6f2}' +
      '#gio-dokumen-register .gio-dok-kode{font-weight:700;color:#7fb3ff;white-space:nowrap}' +
      '#gio-dokumen-register .gio-dok-kl{white-space:nowrap;font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid #2c4a86}' +
      '#gio-dokumen-register .gio-dok-kl.k3{border-color:#7a2c2c;background:#2a0d0d;color:#ff9d9d}' +
      '#gio-dokumen-register .gio-dok-kl.k2{border-color:#7a5a1c;background:#2a2008;color:#e5c04b}' +
      '#gio-dokumen-register .gio-dok-kl.k1{border-color:#2c4a86;background:#0d2750;color:#7fb3ff}' +
      '#gio-dokumen-register .gio-dok-note{font-size:11px;color:#8fa2c4;line-height:1.5}' +
      '#gio-dokumen-register .gio-dok-max{max-height:420px;overflow:auto;border:1px solid #1a2745;border-radius:10px}' +
      '</style>' +
      '<div class="gio-dok-card">' +
      '<h2>🗄️ Register Dokumen &amp; Arsip <span class="gio-dok-pill" id="gio-dok-status">memuat…</span></h2>' +
      '<p class="gio-dok-sub">SSOT: <code>DOKUMEN_TAKSONOMI_V1</code> · <code>DOKUMEN_JENIS_REGISTER_V1</code> · <code>EKOSISTEM_REGISTRY_V1</code> · tabel <code>documents</code> — satu objek, satu rumah; halaman ini penyaji.</p>' +
      '<div class="gio-dok-angka" id="gio-dok-angka"></div>' +
      '</div>' +
      '<div class="gio-dok-card">' +
      '<h3>📋 Register jenis dokumen (37: D-00–D-32 + ARC-01–04)</h3>' +
      '<p class="gio-dok-sub">Pemilik kanonis memetakan ke <code>v_struktur_17</code>; “—” = menunggu penetapan matriks role per lapis.</p>' +
      '<input id="gio-dok-q1" type="search" placeholder="Cari kode / jenis / pemilik / klasifikasi…">' +
      '<div class="gio-dok-max"><table id="gio-dok-t1"><thead><tr><th>Kode</th><th>Jenis dokumen</th><th>Pemilik asli</th><th>Pemilik kanonis</th><th>Klasifikasi</th></tr></thead><tbody></tbody></table></div>' +
      '</div>' +
      '<div class="gio-dok-card">' +
      '<h3>🗂️ Taksonomi keluarga dokumen (' + KELUARGA.length + ' keluarga)</h3>' +
      '<input id="gio-dok-q2" type="search" placeholder="Saring keluarga…">' +
      '<div id="gio-dok-chips"></div>' +
      '</div>' +
      '<div class="gio-dok-card">' +
      '<h3>📄 Instance dokumen hidup (tabel <code>documents</code>)</h3>' +
      '<p class="gio-dok-sub">Kode D-00..D-07 = kebijakan/SOP final; instance baru dari register memakai prefix <code>REG-*</code> agar ruang kode global unik.</p>' +
      '<div class="gio-dok-max"><table id="gio-dok-t2"><thead><tr><th>Judul</th><th>Jenis</th><th>Kategori</th><th>Entitas</th><th>Klasifikasi</th></tr></thead><tbody></tbody></table></div>' +
      '</div>' +
      '<div class="gio-dok-card">' +
      '<h3>🏠 Peta rumah SSOT ekosistem</h3>' +
      '<p class="gio-dok-sub">Failover tiap domain mengikuti rantai T1–T4 di PETA-FAILOVER-GIO910 (83 rantai).</p>' +
      '<div class="gio-dok-max"><table id="gio-dok-t3"><thead><tr><th>Domain</th><th>Rumah SSOT</th><th>Isi</th><th>Status</th></tr></thead><tbody></tbody></table></div>' +
      '</div>' +
      '<p class="gio-dok-note">Snapshot statis ' + SNAPSHOT_V + ' disertakan sebagai arsip T2 halaman ini: bila DB aauk tak terjangkau (kuota/egress/offline), halaman tetap menampilkan register lengkap dan pil status berubah “snapshot”. Tidak ada tombol login di sini — satu pintu tetap di <a href="https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/denah3d.html" style="color:#7fb3ff">denah3d.html</a>.</p>';
    return sec;
  }

  function klBadge(t) {
    var c = t === "Sangat Rahasia" ? "k3" : (t === "Rahasia" ? "k2" : "k1");
    return '<span class="gio-dok-kl ' + c + '">' + esc(t) + "</span>";
  }

  function isiAngka(s) {
    document.getElementById("gio-dok-angka").innerHTML =
      "<div><b>" + s.keluarga + "</b><span>keluarga taksonomi</span></div>" +
      "<div><b>" + s.jenis + "</b><span>jenis register D/ARC</span></div>" +
      "<div><b>" + s.instance + "</b><span>instance hidup (documents)</span></div>" +
      "<div><b>6</b><span>template surat korporat siap</span></div>" +
      "<div><b>101</b><span>arsip source terdaftar</span></div>";
  }

  function isiTabel1(rows) {
    var tb = document.querySelector("#gio-dok-t1 tbody");
    tb.innerHTML = rows.map(function (r) {
      return "<tr><td class='gio-dok-kode'>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td><td>" + klBadge(r[4]) + "</td></tr>";
    }).join("");
  }

  function isiChips(list) {
    document.getElementById("gio-dok-chips").innerHTML =
      list.map(function (k) { return '<span class="gio-dok-chip">' + esc(k) + "</span>"; }).join("");
  }

  function isiTabel2(rows) {
    var tb = document.querySelector("#gio-dok-t2 tbody");
    tb.innerHTML = rows.map(function (r) {
      return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td><td>" + klBadge(r[4]) + "</td></tr>";
    }).join("");
  }

  function isiTabel3(rows) {
    var tb = document.querySelector("#gio-dok-t3 tbody");
    tb.innerHTML = rows.map(function (r) {
      return "<tr><td><b>" + esc(r[0]) + "</b></td><td><code>" + esc(r[1]) + "</code></td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td></tr>";
    }).join("");
  }

  function pasangFilter(qid, render) {
    var q = document.getElementById(qid);
    q.addEventListener("input", function () { render(q.value.trim().toLowerCase()); });
  }

  function renderUtama(mode) {
    var pill = document.getElementById("gio-dok-status");
    if (mode === "live") {
      pill.textContent = "SSOT live · " + jamWIB();
      pill.className = "gio-dok-pill";
    } else {
      pill.textContent = "snapshot statis " + SNAPSHOT_V + " (DB tak terjangkau)";
      pill.className = "gio-dok-pill statis";
    }
    isiAngka({ keluarga: KELUARGA.length, jenis: JENIS.length, instance: INSTANCE.length });
    isiTabel1(JENIS);
    isiChips(KELUARGA);
    isiTabel2(INSTANCE);
    isiTabel3(RUMAH);

    pasangFilter("gio-dok-q1", function (q) {
      isiTabel1(!q ? JENIS : JENIS.filter(function (r) {
        return r.join(" ").toLowerCase().indexOf(q) !== -1;
      }));
    });
    pasangFilter("gio-dok-q2", function (q) {
      isiChips(!q ? KELUARGA : KELUARGA.filter(function (k) {
        return k.toLowerCase().indexOf(q) !== -1;
      }));
    });
  }

  function muatLive() {
    var headers = { apikey: KEY, Authorization: "Bearer " + KEY };
    var urlCfg = SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/configurations?select=key,value&key=in.(DOKUMEN_TAKSONOMI_V1,DOKUMEN_JENIS_REGISTER_V1,EKOSISTEM_REGISTRY_V1)";
    var urlDoc = SB + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/rest/index.htmlv1/documents?select=title,document_type,category,entity_code,confidentiality&order=updated_at.desc&limit=50";
    return Promise.all([
      fetch(urlCfg, { headers: headers }),
      fetch(urlDoc, { headers: headers })
    ]).then(function (rs) {
      if (!rs[0].ok || !rs[1].ok) throw new Error("HTTP " + rs[0].status + "https://htmlpreview.github.io/?https://github.com/Slam691410/gio910/blob/main/site/index.html" + rs[1].status);
      return Promise.all([rs[0].json(), rs[1].json()]);
    }).then(function (j) {
      var cfg = {};
      (j[0] || []).forEach(function (row) { cfg[row.key] = row.value; });
      if (!cfg.DOKUMEN_JENIS_REGISTER_V1) throw new Error("registry belum ada");
      var jenisLive = (cfg.DOKUMEN_JENIS_REGISTER_V1.jenis || []).map(function (o) {
        return [o.k, o.j, o.pem, o.kan || "—", o.kl];
      });
      var keluargaLive = cfg.DOKUMEN_TAKSONOMI_V1 && cfg.DOKUMEN_TAKSONOMI_V1.keluarga ? cfg.DOKUMEN_TAKSONOMI_V1.keluarga : KELUARGA;
      var dokLive = (j[1] || []).map(function (d) {
        return [d.title, d.document_type, d.category, d.entity_code || "—", d.confidentiality || "Internal"];
      });
      if (jenisLive.length) isiTabel1(jenisLive);
      if (keluargaLive.length) isiChips(keluargaLive);
      if (dokLive.length) isiTabel2(dokLive);
      document.getElementById("gio-dok-angka").children[0].querySelector("b").textContent = keluargaLive.length;
      document.getElementById("gio-dok-angka").children[1].querySelector("b").textContent = jenisLive.length;
      document.getElementById("gio-dok-angka").children[2].querySelector("b").textContent = dokLive.length;
      return "live";
    });
  }

  function mulai() {
    if (!document.body) { setTimeout(mulai, 60); return; }
    document.body.appendChild(bangunSeksi());
    renderUtama("snapshot");
    muatLive()
      .then(function (mode) { renderUtama(mode); })
      .catch(function () { /* snapshot statis tetap tampil, pil jujur */ });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mulai);
  } else { mulai(); }
})();
