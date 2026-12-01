/* ============================================================================
   PT GIO910 — TAB 12: ARSITEKTUR BRANDING 7-LAPIS (v8.8.0)
   Corporate 7 PT, Owner/Founder Firewall, Tim Manajemen, Produk & Kemasan,
   Screener BA/KOL & Klausul Moralitas, Employer/Komunitas & Auditor Copy
   ============================================================================ */
(function(){
  const BRAND_BASE = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-brand-engine";

  function brEsc(v){
    return String(v == null ? "" : v)
      .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  }
  function brIdr(n){
    return "Rp " + Math.round(Number(n || 0)).toLocaleString("id-ID");
  }
  function brList(v){
    if (Array.isArray(v)) return v.map(x => "• " + brEsc(x)).join("<br>");
    return brEsc(v);
  }
  function brHexes(s){
    const m = String(s || "").match(/#[0-9a-fA-F]{6}/g);
    return m && m.length ? m : ["#d4af37"];
  }
  function brToken(){
    try { return localStorage.getItem("gio910_session_token") || sessionStorage.getItem("gio910_session_token") || ""; }
    catch(_) { return ""; }
  }
  function brMsg(id, txt, ok){
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = txt;
    el.style.color = ok ? "#34d399" : "#f87171";
  }

  async function brFetch(path, opts){
    const headers = Object.assign({ "Content-Type": "application/json" }, (opts && opts.headers) || {});
    const tok = brToken();
    if (tok) headers["X-Session-Token"] = tok;
    const res = await fetch(BRAND_BASE + path, Object.assign({}, opts || {}, { headers }));
    return res.json();
  }

  function renderBrand(d){
    const s = d.summary || {};
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("br-kpi-pt", (s.entities_branded || 0) + " PT");
    set("br-kpi-lead", (s.leadership_profiles_count || 0) + " Profil");
    set("br-kpi-prod", (s.product_brands_count || 0) + " Produk");
    set("br-kpi-ba", (s.ambassadors_active || 0) + " / " + (s.ambassadors_total || 0));
    set("br-kpi-pb", (s.playbooks_count || 0) + " SOP");

    const archEl = document.getElementById("br-arch-list");
    if (archEl) {
      archEl.innerHTML = (d.brand_architecture_7pt || []).map(a => {
        const hexes = brHexes(a.primary_palette_hex);
        const accent = hexes[1] || hexes[0] || "#d4af37";
        const swatches = hexes.map(h => `<span style="display:inline-block;width:13px;height:13px;border-radius:3px;background:${brEsc(h)};border:1px solid #fff4;vertical-align:middle;"></span>`).join(" ");
        return `
        <div style="background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.2);border-top:3px solid ${brEsc(accent)};border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:#f8fafc;font-size:13px;">${brEsc(a.brand_name)}</strong>
            <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:rgba(212,175,55,.15);color:#facc15;font-weight:700;">${brEsc(a.entity_code)}</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${brEsc(a.architecture_role)} · <em>${brEsc(a.brand_archetype)}</em></div>
          <div style="font-size:12px;color:#fde68a;font-weight:600;margin:6px 0;">“${brEsc(a.tagline)}”</div>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.45;"><b>Positioning:</b> ${brEsc(a.positioning_statement)}</div>
          <div style="font-size:10.5px;color:#cbd5e1;margin:6px 0;">${swatches} <span style="opacity:.9;">${brEsc(a.primary_palette_hex)}</span> · <em>${brEsc(a.typography_spec)}</em></div>
          <div style="font-size:11px;color:#e2e8f0;margin-top:3px;"><b>Tone of Voice:</b> ${brEsc(a.tone_of_voice)}</div>
          <div style="font-size:11px;color:#34d399;margin-top:4px;"><b>Wajib:</b> ${brEsc(a.visual_and_copy_dos)}</div>
          <div style="font-size:11px;color:#f87171;margin-top:3px;"><b>Larangan:</b> ${brEsc(a.visual_and_copy_donts)}</div>
          <div style="font-size:10.5px;color:#93c5fd;margin-top:4px;border-top:1px dashed rgba(148,163,184,.2);padding-top:4px;"><b>Firewall:</b> ${brEsc(a.reputational_firewall)}</div>
        </div>`;
      }).join("");
    }

    const leadEl = document.getElementById("br-lead-list");
    if (leadEl) {
      leadEl.innerHTML = (d.leadership_profiles || []).map(l => {
        const isOwner = l.tier === "owner_founder";
        const badgeColor = isOwner ? "#f59e0b" : "#38bdf8";
        return `
        <div style="background:rgba(15,23,42,.82);border:1px solid ${isOwner ? "rgba(245,158,11,.45)" : "rgba(56,189,248,.25)"};border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:#f8fafc;font-size:13px;">${brEsc(l.role_title)}</strong>
            <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:rgba(15,23,42,.9);border:1px solid ${badgeColor};color:${badgeColor};font-weight:700;">${isOwner ? "OWNER / FOUNDER" : "TIM MANAJEMEN"}</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${brEsc(l.entity_scope)} · ${brEsc(l.brand_persona)}</div>
          <div style="font-size:11.5px;color:#e2e8f0;margin-top:6px;line-height:1.45;"><b>Pilar Konten:</b><br>${brList(l.content_pillars)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:5px;"><b>Kanal &amp; Ritme:</b> ${brEsc(l.primary_channels)} (${brEsc(l.cadence_target)})</div>
          <div style="font-size:11px;color:#fca5a5;margin-top:5px;line-height:1.45;"><b>Garis Merah (Firewall):</b><br>${brList(l.red_line_boundaries)}</div>
          <div style="font-size:10.5px;color:#93c5fd;margin-top:4px;border-top:1px dashed rgba(148,163,184,.2);padding-top:4px;"><b>Alur Persetujuan:</b> ${brEsc(l.approval_workflow)}</div>
        </div>`;
      }).join("");
    }

    const prodEl = document.getElementById("br-prod-list");
    if (prodEl) {
      prodEl.innerHTML = (d.product_identities || []).map(p => `
        <div style="background:rgba(15,23,42,.82);border:1px solid rgba(52,211,153,.25);border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="color:#f8fafc;font-size:13px;">${brEsc(p.product_name)}</strong>
            <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:rgba(16,185,129,.15);color:#34d399;font-weight:700;">${brEsc(p.entity_code)}</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:2px;"><b>Persona:</b> ${brEsc(p.target_persona)}</div>
          <div style="font-size:11.5px;color:#fde68a;margin-top:5px;"><b>Janji Inti:</b> ${brEsc(p.core_promise)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;"><b>Bukti Produk:</b> ${brEsc(p.hero_proof_points)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;"><b>Kemasan &amp; UX:</b> ${brEsc(p.packaging_and_ux_spec)}</div>
          <div style="font-size:11px;color:#34d399;margin-top:4px;"><b>Wajib Label/Regulasi:</b> ${brEsc(p.mandatory_label_compliance)}</div>
          <div style="font-size:11px;color:#f87171;margin-top:3px;"><b>Klaim Terlarang:</b> ${brEsc(p.forbidden_claims)}</div>
        </div>
      `).join("");
    }

    const baBody = document.getElementById("br-ba-tbody");
    if (baBody) {
      const list = d.ambassadors_kol || [];
      baBody.innerHTML = list.length === 0
        ? `<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:14px;">Belum ada Brand Ambassador / KOL resmi yang dikontrak (0 data fiktif). Gunakan Screener BA/KOL di atas sebelum menandatangani PKS &amp; Morality Clause.</td></tr>`
        : list.map(x => {
            const stColor = x.status === "active" ? "#34d399" : (x.status.includes("veto") || x.status.includes("frozen") ? "#f87171" : "#facc15");
            return `<tr>
              <td><strong>${brEsc(x.ba_code)}</strong><br><small style="color:#94a3b8;">${brEsc(x.entity_code)} · ${brEsc(x.tier)}</small></td>
              <td><strong>${brEsc(x.ambassador_name)}</strong><br><small style="color:#94a3b8;">${brEsc(x.primary_platform)}</small></td>
              <td>${Number(x.followers_count || 0).toLocaleString("id-ID")} · ER ${Number(x.engagement_rate_pct || 0)}%</td>
              <td style="font-weight:700;color:${x.knockout_passed ? "#34d399" : "#f87171"};">${x.screening_score} / 100</td>
              <td>${brIdr(x.fee_contract_idr)}<br><small style="color:#94a3b8;">Rev: ${brIdr(x.attributed_revenue_idr)}</small></td>
              <td>${x.morality_clause_signed ? '<span style="color:#34d399;">✓ Signed</span>' : '<span style="color:#facc15;">Belum</span>'}</td>
              <td>
                <span style="color:${stColor};font-weight:700;font-size:11px;">${brEsc(x.status)}</span>
                ${x.status !== "frozen_scandal_killswitch" ? `<br><button type="button" onclick="window.brFreezeBA('${brEsc(x.ba_code)}')" style="margin-top:4px;font-size:10px;padding:2px 6px;border-radius:4px;border:1px solid #f87171;background:rgba(239,68,68,.15);color:#fca5a5;cursor:pointer;">Kill-Switch 2 Jam</button>` : ""}
              </td>
            </tr>`;
          }).join("");
    }

    const pbEl = document.getElementById("br-pb-list");
    if (pbEl) {
      pbEl.innerHTML = (d.reputation_playbooks || []).map(p => `
        <div style="background:rgba(15,23,42,.82);border:1px solid rgba(148,163,184,.2);border-radius:10px;padding:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:#f8fafc;font-size:12.5px;">${brEsc(p.playbook_code)} — ${brEsc(p.title)}</strong>
            <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:rgba(167,139,250,.15);color:#c4b5fd;font-weight:700;">${brEsc(p.brand_layer)} · ${brEsc(p.owner_grade)}</span>
          </div>
          <div style="font-size:11px;color:#fde68a;margin-top:4px;"><b>Tujuan:</b> ${brEsc(p.objective)}</div>
          <div style="font-size:11px;color:#cbd5e1;margin-top:4px;line-height:1.45;"><b>Standar Eksekusi:</b> ${brEsc(p.execution_standards)}</div>
          <div style="font-size:11px;color:#34d399;margin-top:4px;"><b>KPI Terukur:</b> ${brEsc(p.measurable_kpi)}</div>
          <div style="font-size:11px;color:#fca5a5;margin-top:4px;"><b>Kill-Switch / Krisis:</b> ${brEsc(p.crisis_or_kill_switch)}</div>
        </div>
      `).join("");
    }
  }

  async function loadBrandSuite(){
    try {
      const d = await brFetch("/overview");
      if (d && d.ok) renderBrand(d);
    } catch(e) {
      console.warn("Brand suite load err:", e);
    }
  }

  function getBAFormPayload(){
    return {
      entity_code: document.getElementById("br-ba-ent")?.value || "ENT-GERAI",
      tier: document.getElementById("br-ba-tier")?.value || "micro_kol",
      ambassador_name: document.getElementById("br-ba-name")?.value || "",
      primary_platform: document.getElementById("br-ba-plat")?.value || "Instagram / TikTok",
      followers_count: Number(document.getElementById("br-ba-fol")?.value || 0),
      engagement_rate_pct: Number(document.getElementById("br-ba-er")?.value || 0),
      fee_contract_idr: Number(document.getElementById("br-ba-fee")?.value || 0),
      score_authenticity: Number(document.getElementById("br-ba-s1")?.value || 80),
      score_value_alignment: Number(document.getElementById("br-ba-s2")?.value || 80),
      score_engagement_quality: Number(document.getElementById("br-ba-s3")?.value || 80),
      score_clean_track_record: Number(document.getElementById("br-ba-s4")?.value || 85),
      score_cost_efficiency: Number(document.getElementById("br-ba-s5")?.value || 75),
      ko_scandal_illegal: !!document.getElementById("br-ko-1")?.checked,
      ko_hate_sara_pol: !!document.getElementById("br-ko-2")?.checked,
      ko_fake_followers: !!document.getElementById("br-ko-3")?.checked,
      ko_refuses_morality_clause: !!document.getElementById("br-ko-4")?.checked,
      morality_clause_signed: !!document.getElementById("br-ba-mc")?.checked,
    };
  }

  window.brRunBAScreener = async function(){
    const payload = getBAFormPayload();
    const out = document.getElementById("br-ba-result");
    if (out) out.innerHTML = `<span style="color:#94a3b8;">Menghitung skor objektif &amp; klausa moralitas...</span>`;
    try {
      const r = await brFetch("/screen-ambassador", { method: "POST", body: JSON.stringify(payload) });
      if (!r || !r.ok) { if (out) out.textContent = "Gagal: " + (r?.error || "error"); return; }
      const s = r.screening;
      const col = s.verdict === "APPROVE_FLAGSHIP_BA" ? "#34d399" : (s.verdict === "PILOT_TRIAL_CAMPAIGN" ? "#facc15" : "#f87171");
      if (out) {
        out.innerHTML = `
          <div style="border-left:4px solid ${col};padding:10px 12px;background:rgba(15,23,42,.9);border-radius:8px;">
            <div style="font-size:13px;font-weight:800;color:${col};">${brEsc(s.verdict_label)} (Skor: ${s.screening_score}/100)</div>
            <div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;">Est. Real Reach: <b>${Number(s.estimated_real_reach || 0).toLocaleString("id-ID")}</b> · Est. CPM Efektif: <b>${brIdr(s.estimated_cpm_idr)}</b></div>
            ${s.knockout_reasons.length ? `<div style="color:#fca5a5;font-size:11.5px;margin-top:6px;">${s.knockout_reasons.map(x => "• " + brEsc(x)).join("<br>")}</div>` : ""}
            <div style="margin-top:8px;padding:8px;background:rgba(30,41,59,.75);border-radius:6px;font-size:11px;color:#fde68a;">
              <strong>Draf Otomatis Klausul Moralitas (Siap Tempel ke PKS):</strong><br>${brEsc(s.morality_clause_draft)}
            </div>
          </div>`;
      }
    } catch(e) {
      if (out) out.textContent = "Error: " + e.message;
    }
  };

  window.brSaveBA = async function(){
    const payload = getBAFormPayload();
    if (!payload.ambassador_name.trim()) { brMsg("br-ba-msg", "Nama BA/KOL wajib diisi.", false); return; }
    brMsg("br-ba-msg", "Menyimpan kandidat BA/KOL ke database...", true);
    try {
      const r = await brFetch("/admin/ambassador", { method: "POST", body: JSON.stringify(payload) });
      if (!r || !r.ok) { brMsg("br-ba-msg", r?.error || "Gagal menyimpan (pastikan login SSO Pemilik/Manajemen).", false); return; }
      brMsg("br-ba-msg", "Tersimpan: " + r.ambassador.ba_code + " (" + r.ambassador.status + ")", true);
      loadBrandSuite();
    } catch(e) {
      brMsg("br-ba-msg", "Error: " + e.message, false);
    }
  };

  window.brFreezeBA = async function(code){
    if (!confirm("Aktifkan Scandal Kill-Switch 2 Jam untuk " + code + "? Semua materi iklan & tautan afiliasi akan ditandai BEKU.")) return;
    try {
      const r = await brFetch("/admin/ba-killswitch", { method: "POST", body: JSON.stringify({ ba_code: code, status: "frozen_scandal_killswitch" }) });
      if (!r || !r.ok) { alert(r?.error || "Gagal (login SSO Pemilik/Manajemen diperlukan)."); return; }
      loadBrandSuite();
    } catch(e) { alert("Error: " + e.message); }
  };

  window.brAuditCopy = async function(){
    const layer = document.getElementById("br-aud-layer")?.value || "owner_founder";
    const text = document.getElementById("br-aud-text")?.value || "";
    const out = document.getElementById("br-aud-result");
    if (!text.trim()) { if (out) out.innerHTML = `<span style="color:#facc15;">Masukkan draf caption, press release, teks kemasan, atau skrip BA terlebih dahulu.</span>`; return; }
    try {
      const r = await brFetch("/audit-brand-copy", { method: "POST", body: JSON.stringify({ brand_layer: layer, text }) });
      if (!r || !r.ok) return;
      const a = r.audit;
      const col = a.brand_safety_score >= 90 ? "#34d399" : (a.brand_safety_score >= 70 ? "#facc15" : "#f87171");
      if (out) {
        out.innerHTML = `
          <div style="border-left:4px solid ${col};padding:10px 12px;background:rgba(15,23,42,.9);border-radius:8px;">
            <div style="font-size:13px;font-weight:800;color:${col};">${brEsc(a.verdict)} (Skor Keamanan Merek: ${a.brand_safety_score}/100)</div>
            ${a.findings.length === 0
              ? `<div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;">Tidak ditemukan kata/klaim yang melanggar Owner Firewall, Nilai Inti SDM+AI, OJK, BPOM, atau Etika Pariwara Indonesia.</div>`
              : a.findings.map(f => `<div style="margin-top:6px;font-size:11.5px;color:#fca5a5;">• Terdeteksi <b>"${brEsc(f.matched)}"</b> — ${brEsc(f.rule)}<br><span style="color:#34d399;">→ Saran: ${brEsc(f.suggestion)}</span></div>`).join("")
            }
          </div>`;
      }
    } catch(e) {
      if (out) out.textContent = "Error: " + e.message;
    }
  };

  window.loadBrandSuite = loadBrandSuite;
  const prevLoadAll = window.loadAll;
  window.loadAll = function(){
    const tasks = [loadBrandSuite()];
    if (typeof prevLoadAll === "function") tasks.unshift(Promise.resolve(prevLoadAll.apply(this, arguments)));
    return Promise.allSettled(tasks);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadBrandSuite);
  else setTimeout(loadBrandSuite, 220);
})();
