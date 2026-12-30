(function(){
  "use strict";
  if (window.__GIO_SNAP_GUARD__) return;
  var real = window.fetch;
  if (typeof real !== "function") return;
  window.__GIO_SNAP_GUARD__ = 1;
  var SNAP_NAME = "gio-snapshot.json";
  var state = { d: null, p: null, failAt: 0 };

  function hasHeader(h, name) {
    if (!h) return false;
    name = String(name).toLowerCase();
    try {
      if (typeof h.get === "function") return !!(h.has ? h.has(name) : h.get(name));
      if (Object.prototype.toString.call(h) === "[object Array]") {
        for (var i = 0; i < h.length; i++) { if (String(h[i][0] || "").toLowerCase() === name) return true; }
        return false;
      }
      for (var k in h) { if (String(k).toLowerCase() === name && h[k] !== undefined) return true; }
    } catch (_) {}
    return false;
  }

  function stripQS(u) { return String(u || "").replace(/[?#].*$/, ""); }

  function candidates() {
    var out = [], seen = {};
    function add(u) {
      if (!u) return;
      var base = stripQS(u);
      if (base.indexOf(SNAP_NAME) < 0) base = base.replace(/[^\/]+$/, SNAP_NAME);
      if (seen[base]) return;
      seen[base] = 1;
      out.push(base);
    }
    try {
      var sc = document.querySelectorAll('script[src*="assets/"]');
      for (var i = 0; i < sc.length && i < 8; i++) {
        var s = stripQS(sc[i].getAttribute("src") || sc[i].src || "");
        var m = /^(.*\/assets\/)[^\/]+$/.exec(s);
        if (m) add(m[1] + SNAP_NAME);
      }
    } catch (_) {}
    try {
      var href = String(location.href || "");
      var mh = /htmlpreview\.github\.io\/\?https:\/\/github\.com\/Slam691410\/gio910\/blob\/main\/(site|github)\//.exec(href);
      if (mh) add("https://raw.githack.com/Slam691410/gio910/main/" + mh[1] + "/assets/" + SNAP_NAME);
    } catch (_) {}
    try {
      var dir = stripQS(location.href).replace(/[^\/]*$/, "");
      add(dir + "assets/" + SNAP_NAME);
      add(dir + "../assets/" + SNAP_NAME);
    } catch (_) {}
    add("https://raw.githack.com/Slam691410/gio910/main/site/assets/" + SNAP_NAME);
    add("https://slam691410.github.io/gio910/assets/" + SNAP_NAME);
    add("https://raw.githubusercontent.com/Slam691410/gio910/main/site/assets/" + SNAP_NAME);
    return out;
  }

  function loadSeq(list, idx) {
    if (idx >= list.length) return Promise.resolve(null);
    var u = list[idx];
    var pr;
    try { pr = real(u, { cache: "force-cache", headers: { Accept: "application/json" } }); }
    catch (_) { return loadSeq(list, idx + 1); }
    return Promise.resolve(pr).then(function (r) {
      if (!r || !r.ok) return loadSeq(list, idx + 1);
      return Promise.resolve(r.json()).catch(function () { return null; }).then(function (j) {
        if (j && j.responses && typeof j.responses === "object") return j;
        return loadSeq(list, idx + 1);
      });
    }, function () { return loadSeq(list, idx + 1); });
  }

  function snapReady() {
    if (state.d) return Promise.resolve(state.d);
    if (state.p) return state.p;
    if (state.failAt && Date.now() - state.failAt < 20000) return Promise.resolve(null);
    state.p = loadSeq(candidates(), 0).then(function (d) {
      state.p = null;
      if (d) { state.d = d; state.failAt = 0; } else { state.failAt = Date.now(); }
      return d;
    }, function () { state.p = null; state.failAt = Date.now(); return null; });
    return state.p;
  }

  function snapRes(v) {
    return {
      ok: true, status: 200, statusText: "OK (snapshot)", __gioSnapshot: true,
      headers: { get: function (k) { return String(k || "").toLowerCase() === "content-type" ? "application/json" : null; } },
      json: function () { return Promise.resolve(v); },
      text: function () { return Promise.resolve(JSON.stringify(v)); },
      clone: function () { return this; }
    };
  }

  function rewriteErr(e) {
    try {
      if (e && typeof e.message === "string" && /Failed to fetch|NetworkError|Load failed|Request is not defined|fetch failed/i.test(e.message)) {
        e.message = "Server data belum bisa dihubungi dari perangkat ini. Periksa koneksi lalu coba lagi.";
      }
    } catch (_) {}
    return e;
  }

  function rows(R, key, sub) {
    try {
      var o = R[key];
      if (!o) return [];
      if (Array.isArray(o)) return o;
      if (sub && Array.isArray(o[sub])) return o[sub];
      for (var k in o) { if (Array.isArray(o[k])) return o[k]; }
    } catch (_) {}
    return [];
  }

  function mCash(r) {
    if (!r) return r;
    return {
      ID: r.code || r.id, _uuid: r.id,
      Tanggal: r.tx_date || String(r.created_at || "").slice(0, 10),
      Jenis: r.kind || "Masuk", Kategori: r.coa || "", coa: r.coa || "",
      Nominal: Number(r.amount || 0), Keterangan: r.note || "", Oleh: r.created_by_name || "",
      Status: r.status || "Draft", Rekonsiliasi: r.reconciliation || "Belum",
      entitas: r.entity || "PT HOLDING (induk)", lampiran: r.attachment || "",
      periode: r.period || "", dibuatOleh: r.created_by || "", disetujuiOleh: r.approved_by || ""
    };
  }

  function mIntake(r) {
    if (!r) return r;
    return {
      ID: r.code || r.id, _uuid: r.id, Judul: r.title || "", Kategori: r.category || "Investasi",
      Nilai: Number(r.amount || 0), Unit: r.unit || "", Pengaju: r.submitter_name || "",
      PengajuID: r.submitter_id || "", Status: r.status || "Masuk", Riwayat: r.history || "",
      TanggalBuat: r.created_date || "", tenggat: r.due_date || "",
      lampiran: Array.isArray(r.attachments) ? r.attachments : [],
      dasarPersetujuan: r.approval_basis || "", entitas: r.entity || "PT HOLDING (induk)"
    };
  }

  function mAbsen(r) {
    if (!r) return r;
    var dist = r.distance_m != null ? Number(r.distance_m) : null;
    var isOut = !!(r.outside_office || (dist != null && dist > 300) ||
      (r.work_mode && r.work_mode !== "WFO Kantor Pusat") ||
      /luar kantor|remote|wfh|dinas|lapangan/i.test(String(r.location || "")));
    return {
      ID: r.code || r.id, _uuid: r.id, Tanggal: r.att_date || "", Jam: r.att_time || "",
      Nama: r.employee_name || "", UserID: r.user_code || r.user_id || "", Jenis: r.kind || "in",
      Lokasi: r.location || "", LocationNote: r.location_note || "",
      WorkMode: r.work_mode || (isOut ? "Luar Kantor / Remote" : "WFO Kantor Pusat"),
      OutsideOffice: isOut, Lat: r.lat, Lng: r.lng, JarakMeter: dist,
      FaceDigest: r.face_digest || "",
      LivenessScore: r.liveness_score != null ? Number(r.liveness_score) : null,
      SecondFactorType: r.second_factor_type || "", VoicePhrase: r.voice_phrase || "",
      Metode: r.method || "", StatusVerifikasi: r.status || "Menunggu", DiverifikasiOleh: r.verified_by || ""
    };
  }

  function mAudit(r) {
    if (!r) return r;
    var oldS = r.old_value != null ? (typeof r.old_value === "string" ? r.old_value : JSON.stringify(r.old_value)) : "";
    var newS = r.new_value != null ? (typeof r.new_value === "string" ? r.new_value : JSON.stringify(r.new_value)) : "";
    return {
      Waktu: r.created_at || "",
      Siapa: r.actor_name || (r.metadata && r.metadata.actor_name) || r.user_id || "Sistem",
      Aksi: r.action || "", Modul: r.entity_type || "",
      objekId: r.entity_id || (r.metadata && r.metadata.entity_ref) || "",
      nilaiLama: oldS, nilaiBaru: newS, Sebelum: oldS, Sesudah: newS,
      prevHash: r.hash_prev || "", hash: r.hash_curr || ""
    };
  }

  function mDoc(r) {
    if (!r) return r;
    var o = {};
    for (var k in r) o[k] = r[k];
    o.ID = r.id || r.code || r.ID || r.title || "";
    o.Judul = r.title || "";
    o.Jenis = r.document_type || "";
    o.Kategori = r.category || "";
    o.Entitas = r.entity_code || "";
    o.Klasifikasi = r.confidentiality || "";
    o.Oleh = r.author_name || r.entity_code || "";
    o.Tanggal = r.updated_at || r.created_at || "";
    o.Isi = r.summary || r.content || ("Klasifikasi: " + (r.confidentiality || "-") + " \u00b7 Kategori: " + (r.category || "-"));
    return o;
  }

  function sysStatus(d, R) {
    var ss = R["system-status"] && R["system-status"].status;
    var fs = R["finance/summary"] || {};
    return {
      ok: true,
      mode: "snapshot-statistik",
      ditarik: (ss && ss.ditarik) || (d.__meta && d.__meta.ditarik) || null,
      tables: {
        pengguna: rows(R, "karyawan", "karyawan").length,
        tugas: rows(R, "tugas", "tugas").length,
        intake: rows(R, "intake", "intake").length,
        keuangan: rows(R, "keuangan", "kas").length,
        absen: rows(R, "absen", "absensi").length,
        dokumen: rows(R, "documents", "documents").length,
        audit: rows(R, "audit-trail", "audit").length
      },
      timezone: "Asia/Jakarta (WIB)",
      activeSessions: 0,
      closedPeriods: fs.closedPeriods || [],
      coaCount: (fs.coa || []).length,
      storagePath: "assets/" + SNAP_NAME
    };
  }

  function dashboardOf(R) {
    var tg = rows(R, "tugas", "tugas"), ik = rows(R, "intake", "intake");
    var dk = rows(R, "documents", "documents"), au = rows(R, "audit-trail", "audit");
    var ab = rows(R, "absen", "absensi");
    var fs = (R["finance/summary"] && R["finance/summary"].totals) || {};
    var done = 0, antre = 0, menunggu = 0;
    for (var i = 0; i < tg.length; i++) { if (/selesai|done/i.test(String(tg[i].status || tg[i].Status || ""))) done++; }
    for (var j = 0; j < ik.length; j++) { if (/masuk|direview|perlu info/i.test(String(ik[j].status || ""))) antre++; }
    for (var m = 0; m < ab.length; m++) { if (/menunggu/i.test(String(ab[m].status || ""))) menunggu++; }
    return {
      antrean: antre, totalIntake: ik.length, tugasSelesai: done, totalTugas: tg.length,
      saldoKas: Number(fs.kas1101 || 0), totalMasuk: Number(fs.pendapatanOperasional || 0),
      totalKeluar: Number(fs.bebanOperasional || 0), biayaBulanIni: 0,
      dcptTarget: 1462200000, entitasAktif: 7, dokumen: dk.length, absenMenunggu: menunggu,
      auditTerakhir: au.slice(0, 8).map(mAudit),
      financeSummary: R["finance/summary"] || null, terbatas: false
    };
  }

  function configRowsOf(d) {
    var cf = d.__rest__ && d.__rest__.configurations;
    if (cf && typeof cf === "object") {
      var out = [];
      for (var k in cf) out.push({ key: k, value: cf[k], category: null });
      if (out.length) return out;
    }
    return (d.responses && d.responses.config && d.responses.config.configs) || [];
  }

  function cfgByQuery(cf, q) {
    var m = /(?:^|&)key=eq\.([^&]+)/.exec(q);
    if (m) {
      var key = decodeURIComponent(m[1]);
      if (cf[key] === undefined) return undefined;
      return [{ key: key, value: cf[key] }];
    }
    m = /(?:^|&)key=in\.\(([^)]*)\)/.exec(q);
    if (m) {
      var out = [], ks = m[1].split(",");
      for (var i = 0; i < ks.length; i++) {
        var kk = decodeURIComponent(ks[i].trim());
        if (cf[kk] !== undefined) out.push({ key: kk, value: cf[kk] });
      }
      return out.length ? out : undefined;
    }
    return undefined;
  }

  function qp(q, name) {
    var re = new RegExp("(?:^|&)" + name + "=([^&]*)");
    var m = re.exec(q || "");
    return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : "";
  }

  function route(p, R, d, apiKey) {
    function A(key) { return R[key]; }
    if (p === "tugas") { var tg = rows(R, "tugas", "tugas"); return apiKey ? { success: true, tugas: tg } : tg; }
    if (p === "keuangan") { var ks = rows(R, "keuangan", "kas"); return apiKey ? { kas: ks } : ks.map(mCash); }
    if (p === "intake") { var ik = rows(R, "intake", "intake"); return apiKey ? { intake: ik } : ik.map(mIntake); }
    if (p === "absen") { var ab = rows(R, "absen", "absensi"); return apiKey ? { absensi: ab } : ab.map(mAbsen); }
    if (p === "attendance/live") return A("attendance/live");
    if (p === "documents") return { success: true, documents: rows(R, "documents", "documents").map(mDoc) };
    if (p === "dokumen") return rows(R, "documents", "documents").map(mDoc);
    if (p === "audit-trail") return { audit: rows(R, "audit-trail", "audit") };
    if (p === "audit") return rows(R, "audit-trail", "audit").map(mAudit);
    if (p === "audit/verify") return A("audit/verify");
    if (p === "audit/denials") return A("audit/denials");
    if (p === "karyawan") return { karyawan: rows(R, "karyawan", "karyawan") };
    if (p === "pengguna") { var kr = rows(R, "karyawan", "karyawan"); return apiKey ? { karyawan: kr } : kr; }
    if (p === "auth/profiles") { var pf = rows(R, "auth/profiles", "profiles"); return apiKey ? { profiles: pf } : pf; }
    // Jangan pernah menyamaratakan sesi: auth/me tetap memakai server asli.
    if (p === "auth/me") return undefined;
    if (p === "media") return A("media");
    if (p === "health") return A("health");
    if (p === "system-status") return { status: sysStatus(d, R) };
    if (p === "system/status") return sysStatus(d, R);
    if (p === "dashboard") return dashboardOf(R);
    if (p === "config") return { configs: configRowsOf(d) };
    if (p === "finance/summary") {
      var fs = A("finance/summary");
      if (!fs) return undefined;
      var w = {};
      for (var c in fs) w[c] = fs[c];
      w.summary = fs;
      return w;
    }
    if (p === "finance/journals" || p === "finance/pajak" || p === "finance/payroll" ||
        p === "finance/deposits" || p === "finance/procurement" || p === "finance/tagihan") return A(p);
    if (p === "copyhub/orders" || p === "copyhub/blog" || p === "copyhub/config" || p === "copyhub/params") return A(p);
    if (p === "connectors" || p === "agents" || p === "crm" || p === "facility" || p === "registers" ||
        p === "seo/inquiries" || p === "blockchain/overview" || p === "integrations/overview" ||
        p === "holding/catalog" || p === "holding/portfolio" || p === "kyc/list" || p === "kyc/me") return A(p);
    if (p === "live-overview" || p === "live_overview") return A("live-overview");
    if (p === "absen/challenge") return undefined;
    if (A(p) !== undefined && p.indexOf("/") < 0) return A(p);
    if (A(p.replace(/_/g, "-")) !== undefined) return A(p.replace(/_/g, "-"));
    return undefined;
  }

  function lookup(d, url, apiKey) {
    if (!d || !d.responses) return undefined;
    var R = d.responses, REST = d.__rest__ || {};
    var s = String(url || "");
    var h = s.indexOf("#"); if (h > -1) s = s.slice(0, h);
    var q = "", qi = s.indexOf("?");
    if (qi > -1) { q = s.slice(qi + 1); s = s.slice(0, qi); }
    var p = s;
    var ir = p.indexOf("/rest/v1/");
    if (ir > -1) {
      var tbl = p.slice(ir + 9).split("/")[0];
      var alias = { dokumen: "documents", audit: "audit-trail", pengguna: "karyawan" };
      if (alias[tbl]) tbl = alias[tbl];
      if (tbl === "configurations") return cfgByQuery(REST.configurations || {}, q);
      if (tbl === "gio_live_facts") return REST.gio_live_facts || (R["__facts__"] && R["__facts__"][0] ? [{ facts: R["__facts__"][0].facts || R["__facts__"][0] }] : undefined);
      if (tbl === "ai_agent_definitions") return REST.ai_agent_definitions;
      if (tbl === "documents") { var dl = rows(R, "documents", "documents"); return dl.length ? dl.map(mDoc) : undefined; }
      if (REST[tbl] !== undefined) return REST[tbl];
      if (R[tbl] !== undefined) {
        var rv = R[tbl];
        if (Array.isArray(rv)) return rv;
        if (rv && typeof rv === "object") {
          for (var rk in rv) { if (Array.isArray(rv[rk])) return rv[rk]; }
        }
      }
      return undefined;
    }
    var i = p.indexOf("/functions/v1/gio910-api");
    if (i > -1) p = p.slice(i + 24);
    i = p.indexOf("/api/");
    if (i > -1) p = p.slice(i + 5);
    else if (p.indexOf("/api") === 0) p = p.slice(4);
    p = p.replace(/^\/+|\/+$/g, "");
    if (!p) return undefined;
    if (p === "hub" || p.indexOf("hub/") === 0) {
      var sc = qp(q, "scope"), pt = qp(q, "path");
      if (!sc && p.indexOf("hub/") === 0) { var rest2 = p.slice(4); var sl = rest2.indexOf("/"); if (sl > -1) { sc = rest2.slice(0, sl); pt = rest2.slice(sl + 1); } else { sc = rest2; pt = ""; } }
      if (sc) p = pt ? (sc + "/" + pt) : sc;
    }
    return route(p, R, d, apiKey);
  }

  window.fetch = function (input, init) {
    var self = this, args = arguments;
    var url = typeof input === "string" ? input : ((input && input.url) || "");
    var method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if (method !== "GET" || !url) return real.apply(self, args);
    var apiKey = hasHeader(init && init.headers, "apikey");
    var pr;
    try { pr = real.apply(self, args); } catch (e0) { pr = Promise.reject(e0); }
    return pr.then(function (r) {
      if (r && r.ok) return r;
      return snapReady().then(function (d) {
        var v = lookup(d, url, apiKey);
        if (v === undefined || v === null) return r;
        return snapRes(v);
      }, function () { return r; });
    }, function (e) {
      return snapReady().then(function (d) {
        var v = lookup(d, url, apiKey);
        if (v !== undefined && v !== null) return snapRes(v);
        throw rewriteErr(e);
      }, function () { throw rewriteErr(e); });
    });
  };

  window.__gioSnapLookup = function (url, apiKey) { return lookup(state.d, url, apiKey !== false); };
  window.__GIO_SNAP_STATE__ = state;
  snapReady();
})();
