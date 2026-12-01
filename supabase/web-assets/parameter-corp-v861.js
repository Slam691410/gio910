    /* =========================================================================
       PT GIO910 v8.6.1 — COMPLETE CORPORATE FUNCTIONS SUITE
       R&D (Stage-Gate 0-4) · Marketing (ROAS & Brand Safety) · Legal & DJKI IP
       Customer Experience (CX/SLA/NPS) · Investor Relations (IR/VDR)
       Vendor Scorecard (Dual-Sourcing) · Corporate Academy (LMS 259 SDM)
       ========================================================================= */
    const CORP_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-corp-functions";
    const CORP_STATE = { data: null, activeSub: "c1" };

    function fmtRpCorp(n) {
      return "Rp " + Number(n || 0).toLocaleString("id-ID");
    }

    function corpTok() {
      return localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
    }

    function switchCorpSub(subId) {
      CORP_STATE.activeSub = subId;
      document.querySelectorAll(".corp-subbtn").forEach((b) => {
        b.classList.toggle("pri", b.getAttribute("data-sub") === subId);
      });
      document.querySelectorAll(".corp-subpane").forEach((p) => {
        p.classList.toggle("hidden", p.id !== "corp-sub-" + subId);
      });
    }

    async function loadCorpFunctionsOverview() {
      const kpiEl = document.getElementById("corpSummaryKpis");
      if (!kpiEl) return;
      try {
        const r = await fetch(CORP_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat Fungsi Korporasi");
        CORP_STATE.data = j;
        renderCorpFunctionsTab();
        runMarketingAuditSim();
      } catch (e) {
        kpiEl.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat R&amp;D/Marketing/Legal: ${esc(e.message)}</div>`;
      }
    }

    function renderCorpFunctionsTab() {
      const d = CORP_STATE.data;
      if (!d) return;
      const s = d.summary || {};
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));

      const kpiEl = document.getElementById("corpSummaryKpis");
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="kpi"><div class="lbl">R&amp;D &amp; INOVASI STAGE-GATE</div><div class="val" style="color:#7dd3fc">${s.rnd_count || 0} Proyek</div><div class="sub">Pagu R&amp;D: ${fmtRpCorp(s.rnd_budget_cap_idr)} · QA/BPOM/HKI</div></div>
          <div class="kpi"><div class="lbl">MARKETING &amp; BRAND SAFETY</div><div class="val" style="color:#6ee7b7">${s.marketing_count || 0} Kampanye</div><div class="sub">Rencana Anggaran: ${fmtRpCorp(s.marketing_budget_idr)} · Anti-Overclaim</div></div>
          <div class="kpi"><div class="lbl">LEGAL, DJKI HKI &amp; SOMASI</div><div class="val" style="color:${s.legal_action_needed > 0 ? "#fde68a" : "#6ee7b7"}">${s.legal_count || 0} Agenda</div><div class="sub"><b style="color:#fca5a5">${s.legal_action_needed || 0} Perlu Aksi</b> · 0 Sengketa Aktif</div></div>
          <div class="kpi"><div class="lbl">CX, IR, VENDOR &amp; ACADEMY</div><div class="val" style="color:#ddd6fe">${s.lms_courses_count || 0} Kurikulum · ${s.ir_items_count || 0} IR</div><div class="sub">Tiket CX Terbuka: ${s.cx_open_count || 0} · Vendor: ${s.vendor_count || 0}</div></div>
        `;
      }

      // 1. R&D Table
      const rndBody = document.getElementById("corpRndBody");
      if (rndBody) {
        rndBody.innerHTML = (d.rnd_projects || []).map((p) => `
          <tr>
            <td><span class="badge">${esc(p.entity_code)}</span> <b>${esc(p.project_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(p.category)} · Lead ${esc(p.lead_grade)}</div></td>
            <td><b>${esc(p.title)}</b><div style="font-size:11px;color:#93c5fd">QA/Regulasi: ${esc(p.qa_and_regulatory_gate || "—")}</div><div style="font-size:11px;color:var(--muted)">Proteksi HKI: ${esc(p.ip_protection_plan || "—")}</div></td>
            <td><span class="badge vio">${esc(p.stage_gate)}</span><div style="font-size:11px;color:#6ee7b7;margin-top:3px">Target Margin: ${p.target_margin_pct}%</div></td>
            <td style="font-size:11.5px">Pagu: <b>${fmtRpCorp(p.budget_cap_idr)}</b><div style="color:var(--muted)">Terpakai: ${fmtRpCorp(p.spent_idr)}</div></td>
            <td><span class="badge ok">${esc(p.status)}</span></td>
          </tr>
        `).join("");
      }

      // 2. Marketing Table
      const mktBody = document.getElementById("corpMktBody");
      if (mktBody) {
        mktBody.innerHTML = (d.marketing_campaigns || []).map((m) => `
          <tr>
            <td><span class="badge">${esc(m.entity_code)}</span> <b>${esc(m.campaign_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(m.channel)}</div></td>
            <td><b>${esc(m.title)}</b><div style="font-size:11px;color:#93c5fd">Audiens: ${esc(m.target_audience)}</div><div style="font-size:11px;color:var(--muted)">Pesan Inti: ${esc(m.brand_key_message || "—")}</div></td>
            <td style="font-size:11.5px">Anggaran: <b>${fmtRpCorp(m.budget_idr)}</b><div style="color:var(--muted)">Aktual: ${fmtRpCorp(m.actual_spend_idr)} · Target ROAS ${m.target_roas}x</div></td>
            <td><span class="badge ${m.ad_claim_score >= 90 ? "ok" : "warn"}">Klaim ${m.ad_claim_score}/100</span><div style="margin-top:3px"><span class="badge ${m.status.includes("blocked") ? "err" : "warn"}">${esc(m.status)}</span></div></td>
          </tr>
        `).join("");
      }

      // 3. Legal Matters Table
      const legBody = document.getElementById("corpLegBody");
      if (legBody) {
        legBody.innerHTML = (d.legal_matters || []).map((l) => `
          <tr>
            <td><span class="badge">${esc(l.entity_code)}</span> <b>${esc(l.matter_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(l.matter_type)}</div></td>
            <td><b>${esc(l.title)}</b><div style="font-size:11px;color:#93c5fd">Pihak/Otoritas: ${esc(l.counterparty_or_authority)} · Kuasa: ${esc(l.counsel_assigned)}</div><div style="font-size:11px;color:var(--muted)">Langkah Hukum: ${esc(l.next_legal_action || "—")}</div></td>
            <td style="font-size:11.5px">Eksposur: <b>${fmtRpCorp(l.legal_exposure_idr)}</b><div style="color:#fde68a">Tenggat: ${esc(l.deadline_date || "Belum dijadwalkan")}</div></td>
            <td>
              <span class="badge ${l.status === "action_needed" ? "err" : l.status === "active_guard" || l.status === "completed" ? "ok" : "warn"}">${esc(l.status)}</span>
              ${canEdit && l.status !== "completed" ? `<button class="btn sm ok" style="margin-top:4px" onclick="corpUpdateStatus('legal','${esc(l.matter_code)}','completed')">Selesai</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      // 4. CX SLA & NPS Table
      const cxBody = document.getElementById("corpCxBody");
      if (cxBody) {
        const list = d.cx_tickets || [];
        cxBody.innerHTML = list.length
          ? list.map((c) => `
              <tr>
                <td><b>${esc(c.ticket_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(c.entity_code)} · ${esc(c.channel)}</div></td>
                <td><b>${esc(c.issue_category)}</b><div style="font-size:11.5px;color:var(--muted)">${esc(c.customer_summary)}</div></td>
                <td style="font-size:11.5px">SLA ≤ ${c.sla_hours}j · NPS: <b>${c.nps_score_0_10 ?? "—"}</b><div style="color:#93c5fd">${c.fed_back_to_rnd ? "↗️ Diteruskan ke R&D" : ""}</div></td>
                <td><span class="badge ${c.status === "closed" ? "ok" : "warn"}">${esc(c.status)}</span></td>
              </tr>
            `).join("")
          : `<tr><td colspan="4" style="color:var(--muted)">Belum ada tiket keluhan/retur pelanggan (0 tiket — data jujur). Semua masukan pelanggan & skor NPS dapat langsung dicatat dan diteruskan ke R&amp;D.</td></tr>`;
      }

      // 5. Investor Relations & Board Pack
      const irBody = document.getElementById("corpIrBody");
      if (irBody) {
        irBody.innerHTML = (d.ir_board_pack || []).map((i) => `
          <tr>
            <td><b>${esc(i.item_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(i.entity_scope)} · ${esc(i.cadence)}</div></td>
            <td><b>${esc(i.title)}</b><div style="font-size:11px;color:#93c5fd">Pembaca: ${esc(i.audience)}</div><div style="font-size:11.5px;color:var(--muted)">Checklist: ${esc(i.readiness_checklist)}</div></td>
            <td>
              <span class="badge ${i.status === "active" || i.status === "ready" ? "ok" : "warn"}">${esc(i.status)}</span>
              ${canEdit && i.status !== "ready" ? `<button class="btn sm ok" style="margin-left:5px" onclick="corpUpdateStatus('ir','${esc(i.item_code)}','ready')">Siap VDR</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      // 6. Vendor Scorecard
      const vndBody = document.getElementById("corpVndBody");
      if (vndBody) {
        vndBody.innerHTML = (d.vendor_scorecard || []).map((v) => `
          <tr>
            <td><span class="badge">${esc(v.entity_code)}</span> <b>${esc(v.vendor_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(v.supply_category)}</div></td>
            <td><b>${esc(v.vendor_name)}</b><div style="font-size:11px;color:var(--muted)">${esc(v.notes || "")}</div></td>
            <td style="font-size:11.5px">Mutu ${v.quality_score_100} · OTIF ${v.otif_score_100} · Harga ${v.price_score_100} · Legal ${v.compliance_score_100}</td>
            <td><span class="badge ${String(v.vendor_grade).startsWith("A") ? "ok" : String(v.vendor_grade).includes("BLACKLIST") ? "err" : "warn"}">${v.weighted_total} · ${esc(v.vendor_grade)}</span><div style="font-size:11px;color:${v.has_backup_vendor ? "#6ee7b7" : "#fca5a5"};margin-top:3px">${v.has_backup_vendor ? "✅ Ada Vendor Cadangan" : "⚠️ Single-Source Risk"}</div></td>
          </tr>
        `).join("");
      }

      // 7. Corporate Academy (LMS)
      const lmsBody = document.getElementById("corpLmsBody");
      if (lmsBody) {
        lmsBody.innerHTML = (d.academy_lms || []).map((c) => `
          <tr>
            <td><b>${esc(c.course_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(c.entity_scope)} · ${esc(c.target_grades)}</div></td>
            <td><b>${esc(c.title)}</b><div style="font-size:11px;color:#93c5fd">Durasi ${c.duration_hours} jam · Lulus min ${c.pass_score_min}/100 · Acuan: ${esc(c.linked_sop_or_regulation || "—")}</div></td>
            <td style="font-size:11.5px">Terdaftar: <b>${c.enrolled_count}</b> · Tersertifikasi: <b style="color:#6ee7b7">${c.certified_count}</b></td>
            <td><span class="badge ${c.mandatory ? "vio" : ""}">${c.mandatory ? "WAJIB" : "Opsional"}</span> · <span class="badge ok">${esc(c.status)}</span></td>
          </tr>
        `).join("");
      }
    }

    async function runMarketingAuditSim() {
      const box = document.getElementById("corpMktAuditOut");
      if (!box) return;
      try {
        const r = await fetch(CORP_API + "/tools/marketing-audit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ad_spend_idr: Number(document.getElementById("mkSpend").value || 10000000),
            clicks: Number(document.getElementById("mkClicks").value || 4000),
            conversion_rate_pct: Number(document.getElementById("mkConv").value || 3.5),
            aov_idr: Number(document.getElementById("mkAov").value || 125000),
            gross_margin_pct: Number(document.getElementById("mkMargin").value || 45),
            ad_copy: document.getElementById("mkCopy").value || "",
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal audit marketing");
        const ca = j.claim_audit || { ad_claim_score: 100, verdict: "LOLOS", findings: [] };
        box.innerHTML = `
          <div style="padding:11px 13px;border-radius:10px;background:#0c1b2e;border:1px solid #264873;font-size:12.5px">
            <div style="font-weight:800;color:${j.net_contribution_after_ads_idr > 0 ? "#6ee7b7" : "#fca5a5"}">${esc(j.roas_verdict)}</div>
            <div style="margin-top:5px;color:#cbd5e1">Est. Order: <b>${j.estimated_orders}</b> · Omzet: <b>${fmtRpCorp(j.estimated_revenue_idr)}</b> · CPA: <b>${j.cpa_idr ? fmtRpCorp(j.cpa_idr) : "—"}</b> · ROAS: <b>${j.roas}x</b> (BEP ${j.break_even_roas}x)</div>
            <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:${ca.ad_claim_score >= 90 ? "rgba(16,185,129,.12)" : "rgba(239,68,68,.15)"};border:1px solid ${ca.ad_claim_score >= 90 ? "#10b981" : "#ef4444"}">
              <b>🛡️ Audit Klaim Iklan (BPOM / OJK / EPI): ${ca.ad_claim_score}/100 — ${esc(ca.verdict)}</b>
              ${(ca.findings || []).length ? `<div style="margin-top:4px;color:#fecaca">${ca.findings.map((f) => `• <code>"${esc(f.matched)}"</code> — ${esc(f.regulation)} → <span style="color:#6ee7b7">${esc(f.suggestion)}</span>`).join("<br/>")}</div>` : ""}
            </div>
          </div>
        `;
      } catch (e) {
        box.textContent = "Error: " + e.message;
      }
    }

    async function corpPostAdmin(endpoint, payload, msg) {
      try {
        const r = await fetch(CORP_API + endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": corpTok() },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyimpan");
        toast(msg);
        await loadCorpFunctionsOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    function submitCorpRnd() {
      corpPostAdmin("/admin/rnd", {
        entity_code: document.getElementById("rdEnt").value,
        category: document.getElementById("rdCat").value,
        title: document.getElementById("rdTitle").value.trim(),
        stage_gate: document.getElementById("rdGate").value,
        budget_cap_idr: Number(document.getElementById("rdCap").value || 0),
        target_margin_pct: Number(document.getElementById("rdMargin").value || 45),
        qa_and_regulatory_gate: document.getElementById("rdQa").value.trim(),
        ip_protection_plan: document.getElementById("rdIp").value.trim(),
      }, "Proyek R&D Stage-Gate tersimpan!");
    }

    function submitCorpLegal() {
      corpPostAdmin("/admin/legal", {
        entity_code: document.getElementById("lgEnt").value,
        matter_type: document.getElementById("lgType").value,
        title: document.getElementById("lgTitle").value.trim(),
        counterparty_or_authority: document.getElementById("lgParty").value.trim(),
        legal_exposure_idr: Number(document.getElementById("lgExp").value || 0),
        deadline_date: document.getElementById("lgDue").value || null,
        next_legal_action: document.getElementById("lgNext").value.trim(),
      }, "Agenda Hukum/DJKI/Somasi tersimpan!");
    }

    function submitCorpCx() {
      corpPostAdmin("/admin/cx", {
        entity_code: document.getElementById("cxEnt").value,
        channel: document.getElementById("cxChan").value,
        issue_category: document.getElementById("cxCat").value,
        customer_summary: document.getElementById("cxSum").value.trim(),
        sla_hours: Number(document.getElementById("cxSla").value || 24),
        nps_score_0_10: document.getElementById("cxNps").value,
        fed_back_to_rnd: document.getElementById("cxToRnd").checked,
      }, "Tiket CX/SLA & NPS tercatat!");
    }

    function submitCorpVendor() {
      corpPostAdmin("/admin/vendor", {
        entity_code: document.getElementById("vnEnt").value,
        vendor_name: document.getElementById("vnName").value.trim(),
        supply_category: document.getElementById("vnCat").value.trim(),
        quality_score_100: Number(document.getElementById("vnQ").value || 80),
        otif_score_100: Number(document.getElementById("vnO").value || 80),
        price_score_100: Number(document.getElementById("vnP").value || 80),
        compliance_score_100: Number(document.getElementById("vnC").value || 80),
        has_backup_vendor: document.getElementById("vnBak").checked,
      }, "Penilaian Vendor Scorecard tersimpan!");
    }

    function corpUpdateStatus(target, code, status) {
      corpPostAdmin("/admin/status-update", { target, code, status }, `Status ${code} diperbarui menjadi ${status}`);
    }

    const _origCorpLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origCorpLoadAll) {
      loadAll = async function () {
        await Promise.allSettled([
          _origCorpLoadAll(),
          loadCorpFunctionsOverview(),
        ]);
      };
    } else {
      loadCorpFunctionsOverview();
    }
