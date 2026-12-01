    /* =========================================================================
       PT GIO910 v8.6.0 — UNIFIED 8-PILLAR ENTERPRISE OPERATIONS SUITE (7 PT)
       1. Cashflow/RKAP/BEP  2. 3-Way Procurement/FEFO/Subs  3. CLM/IP/NDA
       4. HR Daily/K3/WBS    5. Intercompany/TP/Phys Audit   6. ERM/Ins/BCP
       7. AI Gov/PII/Sec     8. Growth CRM/CAC-LTV/Affiliate
       ========================================================================= */
    const ENT_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-enterprise";
    const ENT_STATE = { data: null, activeSub: "p1" };

    function fmtRpEnt(n) {
      return "Rp " + Number(n || 0).toLocaleString("id-ID");
    }

    function entSessionToken() {
      return localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
    }

    function switchEntSub(subId) {
      ENT_STATE.activeSub = subId;
      document.querySelectorAll(".ent-subbtn").forEach((b) => {
        const on = b.getAttribute("data-sub") === subId;
        b.classList.toggle("pri", on);
      });
      document.querySelectorAll(".ent-subpane").forEach((p) => {
        p.classList.toggle("hidden", p.id !== "ent-sub-" + subId);
      });
    }

    async function loadEnterpriseOverview() {
      const kpiEl = document.getElementById("entSummaryKpis");
      if (!kpiEl) return;
      try {
        const r = await fetch(ENT_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat Pusat Operasi 8-Pilar");
        ENT_STATE.data = j;
        renderEnterpriseTab();
        runBepGrowthSim();
      } catch (e) {
        kpiEl.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat Operasi 8-Pilar: ${esc(e.message)}</div>`;
      }
    }

    function renderEnterpriseTab() {
      const d = ENT_STATE.data;
      if (!d) return;
      const t = d.live_telemetry || {};
      const s = d.summary || {};
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));

      const kpiEl = document.getElementById("entSummaryKpis");
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="kpi"><div class="lbl">OMZET RKAP VS REALISASI LIVE</div><div class="val" style="color:${t.total_rkap_actual_rev_idr > 0 ? "#6ee7b7" : "#fde68a"}">${fmtRpEnt(t.total_rkap_actual_rev_idr)}</div><div class="sub">Target RKAP 7 PT: ${fmtRpEnt(t.total_rkap_budget_rev_idr)} · Order Live: ${t.real_store_orders || 0} / POS: ${t.real_pos_sales || 0}</div></div>
          <div class="kpi"><div class="lbl">KONTRAK SDM &amp; CLM VAULT</div><div class="val" style="color:${t.employee_contracts_uploaded > 0 ? "#6ee7b7" : "#fca5a5"}">${t.employee_contracts_uploaded || 0} / ${t.total_users_sdm || 0} PKWT</div><div class="sub">${s.contracts_count || 0} Kontrak CLM · Anomali Payroll: <b style="color:#fca5a5">${t.negative_payroll_anomalies || 0}</b></div></div>
          <div class="kpi"><div class="lbl">INTERCO, AUDIT &amp; RISIKO ERM</div><div class="val" style="color:#ddd6fe">${s.intercompany_count || 0} Interco · ${s.erm_items_count || 0} ERM</div><div class="sub">${s.erm_critical_count || 0} Risiko Kritis · ${s.physical_audits_count || 0} Jadwal Audit Fisik</div></div>
          <div class="kpi"><div class="lbl">AI GOV, KEAMANAN &amp; PIPELINE CRM</div><div class="val" style="color:#7dd3fc">${s.ai_controls_count || 0} Kontrol · ${s.crm_deals_count || 0} Deal</div><div class="sub">Hygiene Terbuka: <b style="color:#fca5a5">${s.security_hygiene_open || 0}</b> · Pipeline MRR: ${fmtRpEnt(s.crm_pipeline_mrr_idr)}</div></div>
        `;
      }

      // P1: RKAP & Unit Economics
      const rkapBody = document.getElementById("entRkapBody");
      if (rkapBody) {
        rkapBody.innerHTML = (d.cashflow_rkap || []).map((r) => `
          <tr>
            <td><b>${esc(r.entity_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(r.period_label)} · Buffer ${r.min_cash_buffer_months} bln</div></td>
            <td><b>${fmtRpEnt(r.budget_revenue_idr)}</b><div style="font-size:11px;color:${r.actual_revenue_idr > 0 ? "#6ee7b7" : "#fde68a"}">Aktual: ${fmtRpEnt(r.actual_revenue_idr)}</div></td>
            <td>${fmtRpEnt(r.budget_opex_idr)}<div style="font-size:11px;color:var(--muted)">Aktual: ${fmtRpEnt(r.actual_opex_idr)}</div></td>
            <td><span class="badge ${r.payment_rail_status.includes("pending") ? "warn" : "ok"}">${esc(r.payment_rail_status)}</span></td>
            <td style="font-size:11.5px;color:var(--muted)">${esc(r.notes)}</td>
          </tr>
        `).join("");
      }

      const ueBody = document.getElementById("entUeBody");
      if (ueBody) {
        ueBody.innerHTML = (d.unit_economics || []).map((u) => {
          const margin = Number(u.selling_price_idr) - Number(u.cogs_variable_idr);
          const ltvCac = u.target_cac_idr > 0 ? (u.target_ltv_idr / u.target_cac_idr).toFixed(1) + "x" : "—";
          return `
            <tr>
              <td><span class="badge">${esc(u.entity_code)}</span><div style="font-weight:700;margin-top:3px">${esc(u.line_name)}</div></td>
              <td>${fmtRpEnt(u.selling_price_idr)}<div style="font-size:11px;color:var(--muted)">HPP: ${fmtRpEnt(u.cogs_variable_idr)}</div></td>
              <td><b style="color:#6ee7b7">${fmtRpEnt(margin)}</b> (${u.target_gross_margin_pct}%)</td>
              <td><b>${u.bep_units_monthly} ${esc(u.unit_label)}</b><div style="font-size:11px;color:var(--muted)">Fixed: ${fmtRpEnt(u.fixed_cost_monthly_idr)}</div></td>
              <td><span class="badge ok">LTV/CAC ${ltvCac}</span><div style="font-size:11px;color:var(--muted)">${esc(u.notes)}</div></td>
            </tr>
          `;
        }).join("");
      }

      // P2: 3-Way Procurement, FEFO, & Subsidiary Ops
      const procBody = document.getElementById("entProcBody");
      if (procBody) {
        const list = d.procurement_3way || [];
        procBody.innerHTML = list.length
          ? list.map((p) => `
              <tr>
                <td><b>${esc(p.pr_number)}</b><div style="font-size:11px;color:var(--muted)">${esc(p.entity_code)} · DoA: ${esc(p.doa_approver_grade)}</div></td>
                <td><b>${esc(p.vendor_name)}</b><div style="font-size:11px;color:var(--muted)">${esc(p.item_summary)}</div></td>
                <td>PO: ${fmtRpEnt(p.po_amount_idr)}<div style="font-size:11px;color:var(--muted)">Qty ${p.grn_qty_received}/${p.po_qty_ordered} · GRN: ${esc(p.grn_number || "BELUM")}</div></td>
                <td>Inv: ${fmtRpEnt(p.invoice_amount_idr)}<div style="font-size:11px;color:${p.variance_idr !== 0 ? "#fca5a5" : "#6ee7b7"}">Selisih: ${fmtRpEnt(p.variance_idr)}</div></td>
                <td><span class="badge ${p.match_status === "matched_ready_to_pay" ? "ok" : p.match_status.includes("discrepancy") || p.match_status.includes("blocked") ? "err" : "warn"}">${esc(p.match_status)}</span></td>
              </tr>
            `).join("")
          : `<tr><td colspan="5" style="color:var(--muted)">Belum ada PO/pengadaan tercatat (0 transaksi — data jujur). Gunakan form 3-Way Matching di atas (PR → PO → GRN → Invoice).</td></tr>`;
      }

      const fefoBody = document.getElementById("entFefoBody");
      if (fefoBody) {
        const list = d.inventory_fefo || [];
        fefoBody.innerHTML = list.length
          ? list.map((f) => `
              <tr>
                <td><b>${esc(f.batch_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(f.warehouse_location)}</div></td>
                <td>${esc(f.sku_name)}</td>
                <td><b>${f.qty_on_hand}</b> (Susut: ${f.shrinkage_qty})</td>
                <td>${esc(f.expiry_date || "—")} <span class="badge ${f.fefo_flag === "EXPIRED" || f.fefo_flag === "EXPIRING_30D" ? "err" : "ok"}">${esc(f.fefo_flag)}</span></td>
              </tr>
            `).join("")
          : `<tr><td colspan="4" style="color:var(--muted)">Belum ada batch FEFO diinput (0 batch). Tambahkan batch stok ENT-GERAI beserta tanggal kedaluwarsanya.</td></tr>`;
      }

      const subBody = document.getElementById("entSubBody");
      if (subBody) {
        subBody.innerHTML = (d.subsidiary_ops || []).map((a) => `
          <tr>
            <td><span class="badge vio">${esc(a.entity_code)}</span><div style="font-weight:700;margin-top:3px">${esc(a.asset_code)}</div></td>
            <td><b>${esc(a.asset_name)}</b><div style="font-size:11px;color:var(--muted)">${esc(a.asset_category)} · ${esc(a.location_or_custodian)}</div></td>
            <td style="font-size:11.5px">Nilai: ${fmtRpEnt(a.book_or_insured_value_idr)}<div style="color:#6ee7b7">Target Yield/bln: ${fmtRpEnt(a.monthly_yield_target_idr)}</div></td>
            <td style="font-size:11.5px;color:var(--muted)"><b>Legal/Sertifikasi:</b> ${esc(a.compliance_and_cert || "—")}<br/><b>Target Berikutnya:</b> ${esc(a.next_milestone || "—")}</td>
            <td><span class="badge ${a.operational_stage === "active" ? "ok" : "warn"}">${esc(a.operational_stage)}</span></td>
          </tr>
        `).join("");
      }

      // P3: CLM Contracts Vault
      const clmBody = document.getElementById("entClmBody");
      if (clmBody) {
        clmBody.innerHTML = (d.contracts_clm || []).map((c) => `
          <tr>
            <td><span class="badge">${esc(c.entity_code)}</span> <b>${esc(c.contract_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(c.contract_type)} · PIC ${esc(c.owner_grade)}</div></td>
            <td><b>${esc(c.title)}</b><div style="font-size:11px;color:#93c5fd">Pihak: ${esc(c.counterparty_name)} · Nilai: ${fmtRpEnt(c.contract_value_idr)}</div><div style="font-size:11px;color:var(--muted)">${esc(c.notes || "")}</div></td>
            <td style="font-size:11.5px">NDA: ${c.nda_signed ? "✅" : "❌"} · HKI: ${c.ip_assignment_signed ? "✅" : "❌"}<div style="color:var(--muted)">Sengketa: ${esc(c.dispute_status)}</div></td>
            <td style="font-size:11.5px">${esc(c.end_date || "Belum bertanggal")}<div style="margin-top:3px"><span class="badge ${String(c.expiry_alert).includes("KRITIS") ? "err" : String(c.expiry_alert).includes("WASPADA") ? "warn" : ""}">${esc(c.expiry_alert)}</span></div></td>
            <td><span class="badge ${c.status === "active" ? "ok" : c.status === "action_needed" ? "err" : "warn"}">${esc(c.status)}</span></td>
          </tr>
        `).join("");
      }

      // P4: HR Daily Ops & Whistleblowing/K3
      const hrBody = document.getElementById("entHrOpsBody");
      if (hrBody) {
        hrBody.innerHTML = (d.hr_daily_ops || []).map((h) => `
          <tr>
            <td><b>${esc(h.record_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(h.entity_code)} · ${esc(h.ops_category)}</div></td>
            <td><b>${esc(h.employee_ref)}</b><div style="font-size:11.5px;color:var(--muted)">${esc(h.summary)}</div></td>
            <td>${Number(h.amount_or_hours) < 0 ? `<span style="color:#fca5a5;font-weight:700">${fmtRpEnt(h.amount_or_hours)}</span>` : esc(String(h.amount_or_hours))}</td>
            <td>
              <span class="badge ${h.status === "resolved" || h.status === "active" ? "ok" : "err"}">${esc(h.status)}</span>
              ${canEdit ? `<button class="btn sm ok" style="margin-left:5px" onclick="entUpdateStatus('hr_ops','${esc(h.record_code)}','resolved')">Selesai</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      const wbBody = document.getElementById("entWbBody");
      if (wbBody) {
        const list = d.whistleblowing_k3 || [];
        wbBody.innerHTML = list.length
          ? list.map((w) => `
              <tr>
                <td><strong style="color:#7dd3fc">${esc(w.ticket_code)}</strong><div style="font-size:11px;color:var(--muted)">${esc((w.created_at || "").slice(0, 10))}</div></td>
                <td><span class="badge ${w.channel_type === "k3_safety" ? "warn" : "vio"}">${esc(w.channel_type)}</span> · ${esc(w.entity_code)}</td>
                <td>${esc(w.category)} · <span class="badge ${w.severity === "critical" || w.severity === "high" ? "err" : "warn"}">${esc(w.severity)}</span></td>
                <td>${esc(w.routed_to)} · <span class="badge ok">${esc(w.status)}</span></td>
              </tr>
            `).join("")
          : `<tr><td colspan="4" style="color:var(--muted)">Belum ada laporan Whistleblowing / K3 (0 kasus). Formulir anonim di atas siap menerima laporan tanpa menyimpan identitas pelapor.</td></tr>`;
      }

      // P5: Intercompany / Transfer Pricing & Physical Audit Schedule
      const icBody = document.getElementById("entIcBody");
      if (icBody) {
        icBody.innerHTML = (d.intercompany_tp || []).map((ic) => `
          <tr>
            <td><b>${esc(ic.agreement_code)}</b><div style="font-size:11px;color:#93c5fd">${esc(ic.provider_entity)} → ${esc(ic.recipient_entity)}</div></td>
            <td><b>${esc(ic.service_or_loan_type)}</b><div style="font-size:11px;color:var(--muted)">Metode TP: ${esc(ic.pricing_method)}</div><div style="font-size:11px;color:var(--muted)">${esc(ic.notes || "")}</div></td>
            <td style="font-size:11.5px">Fee: <b>${fmtRpEnt(ic.monthly_fee_idr)}</b><div style="color:#fde68a">PPN: ${fmtRpEnt(ic.ppn_11_idr)} · PPh23: ${fmtRpEnt(ic.pph23_2_idr)}</div></td>
            <td><span class="badge ok">Eliminasi PSAK 65</span><div style="margin-top:3px"><span class="badge ${ic.contract_status.includes("active") ? "ok" : "warn"}">${esc(ic.contract_status)}</span></div></td>
          </tr>
        `).join("");
      }

      const audBody = document.getElementById("entAuditBody");
      if (audBody) {
        audBody.innerHTML = (d.physical_audit_schedule || []).map((a) => `
          <tr>
            <td><b>${esc(a.audit_code)}</b> · <span class="badge">${esc(a.entity_code)}</span></td>
            <td><b>${esc(a.audit_scope)}</b><div style="font-size:11px;color:var(--muted)">${esc(a.frequency)} · Auditor: ${esc(a.auditor_role)}</div></td>
            <td style="font-size:11.5px;color:var(--muted)">Terakhir: ${esc(a.last_checked_at || "Belum")} · ${esc(a.variance_found || "")}</td>
            <td>
              <span class="badge ${a.status === "completed" ? "ok" : a.status === "action_needed" ? "err" : "warn"}">${esc(a.status)}</span>
              ${canEdit ? `<button class="btn sm ok" style="margin-left:5px" onclick="entUpdateStatus('audit','${esc(a.audit_code)}','completed')">Catat Selesai</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      // P6: ERM, Insurance, BCP & Emergency Succession
      const ermBody = document.getElementById("entErmBody");
      if (ermBody) {
        ermBody.innerHTML = (d.erm_insurance_bcp || []).map((e) => `
          <tr>
            <td><b>${esc(e.item_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(e.domain)} · ${esc(e.entity_scope)}</div></td>
            <td><b>${esc(e.title)}</b><div style="font-size:11.5px;color:var(--muted);margin-top:2px">${esc(e.mitigation_or_coverage)}</div></td>
            <td><span class="badge ${e.risk_score >= 15 ? "err" : e.risk_score >= 10 ? "warn" : "ok"}">Skor ${e.risk_score}/25 (${esc(e.risk_level)})</span><div style="font-size:11px;color:var(--muted)">L:${e.likelihood_1_5} × I:${e.impact_1_5}</div></td>
            <td style="font-size:11.5px">${esc(e.backup_pic_or_insurer)}</td>
            <td>
              <span class="badge ${e.status === "covered" || e.status === "mitigated" ? "ok" : e.status === "action_needed" ? "err" : "warn"}">${esc(e.status)}</span>
              ${canEdit ? `<button class="btn sm ok" style="margin-top:4px" onclick="entUpdateStatus('erm','${esc(e.item_code)}','mitigated')">Tandai Mitigasi</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      // P7: AI Governance & Security Hygiene
      const aigBody = document.getElementById("entAiGovBody");
      if (aigBody) {
        aigBody.innerHTML = (d.ai_governance_ops || []).map((g) => `
          <tr>
            <td><b>${esc(g.control_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(g.category)} · ${esc(g.scope)}</div></td>
            <td><b>${esc(g.control_title)}</b><div style="font-size:11.5px;color:var(--muted)">${esc(g.guardrail_rule)}</div><div style="font-size:11px;color:#fde68a;margin-top:2px">Aksi: ${esc(g.owner_action_required || "—")}</div></td>
            <td style="font-size:11.5px">${Number(g.monthly_budget_cap_usd) > 0 ? `$${g.current_spend_usd} / $${g.monthly_budget_cap_usd}` : "Kebijakan Wajib"}</td>
            <td>
              <span class="badge ${g.status === "active" || g.status === "completed" ? "ok" : "err"}">${esc(g.status)}</span>
              ${canEdit && g.status !== "completed" ? `<button class="btn sm ok" style="margin-top:4px" onclick="entUpdateStatus('ai_gov','${esc(g.control_code)}','completed')">Verifikasi Selesai</button>` : ""}
            </td>
          </tr>
        `).join("");
      }

      // P8: Growth CRM Pipeline
      const crmBody = document.getElementById("entCrmBody");
      if (crmBody) {
        const list = d.growth_crm || [];
        crmBody.innerHTML = list.length
          ? list.map((c) => `
              <tr>
                <td><b>${esc(c.deal_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(c.entity_code)} · ${esc(c.channel)}</div></td>
                <td><b>${esc(c.prospect_name)}</b><div style="font-size:11px;color:var(--muted)">PIC: ${esc(c.owner_name || "—")} · Next: ${esc(c.next_step || "—")}</div></td>
                <td><b style="color:#6ee7b7">${fmtRpEnt(c.estimated_mrr_idr)}/bln</b><div style="font-size:11px;color:var(--muted)">Est. CAC: ${fmtRpEnt(c.estimated_cac_idr)}</div></td>
                <td><span class="badge vio">${esc(c.stage)}</span></td>
              </tr>
            `).join("")
          : `<tr><td colspan="4" style="color:var(--muted)">Belum ada prospek B2B/Corporate tercatat (0 deal — data jujur). Mulai isi prospek titik Vending, Klien SSKAI, Offtaker Agri, atau Tenant Properti di form atas.</td></tr>`;
      }
    }

    async function runBepGrowthSim() {
      const box = document.getElementById("entBepOut");
      if (!box) return;
      try {
        const r = await fetch(ENT_API + "/calc/bep-growth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selling_price_idr: Number(document.getElementById("simPrice").value || 125000),
            cogs_variable_idr: Number(document.getElementById("simCogs").value || 68000),
            fixed_cost_monthly_idr: Number(document.getElementById("simFixed").value || 28500000),
            cac_idr: Number(document.getElementById("simCac").value || 28000),
            repeat_orders_per_customer: Number(document.getElementById("simRepeat").value || 6),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal hitung BEP");
        box.innerHTML = `
          <div style="padding:11px 13px;border-radius:10px;background:#0c1b2e;border:1px solid #264873;font-size:12.5px">
            <div style="font-weight:800;color:${j.health_verdict.startsWith("HIJAU") ? "#6ee7b7" : j.health_verdict.startsWith("KUNING") ? "#fde68a" : "#fca5a5"};margin-bottom:6px">${esc(j.health_verdict)}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px">
              <div>Margin Kontribusi: <b>${fmtRpEnt(j.contribution_margin_idr)}</b> (${j.gross_margin_pct}%)</div>
              <div>Titik Impas (BEP): <b>${j.bep_units_monthly === null ? "Rugi" : j.bep_units_monthly + " unit/bln"}</b></div>
              <div>Omzet BEP/Bln: <b>${j.bep_revenue_monthly_idr === null ? "—" : fmtRpEnt(j.bep_revenue_monthly_idr)}</b></div>
              <div>LTV Margin / Rasio LTV:CAC: <b>${fmtRpEnt(j.ltv_gross_margin_idr)} (${j.ltv_to_cac_ratio || "—"}x)</b> · Balik CAC: ${j.cac_payback_orders}x order</div>
            </div>
          </div>
        `;
      } catch (e) {
        box.textContent = "Error: " + e.message;
      }
    }

    async function runAiPiiScan() {
      const box = document.getElementById("entPiiOut");
      const txt = (document.getElementById("entPiiInput") && document.getElementById("entPiiInput").value) || "";
      if (!box) return;
      try {
        const r = await fetch(ENT_API + "/tools/pii-scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: txt }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal scan PII");
        box.innerHTML = `
          <div style="padding:11px 13px;border-radius:10px;background:${j.safe_for_external_ai ? "rgba(16,185,129,.12)" : "rgba(239,68,68,.14)"};border:1px solid ${j.safe_for_external_ai ? "#10b981" : "#ef4444"};font-size:12.5px">
            <b>Skor Keamanan PII/Secret: ${j.safety_score}/100 — ${esc(j.grade)}</b>
            ${(j.findings || []).length ? `<div style="margin-top:5px;color:#fecaca">${j.findings.map((f) => `• [${esc(f.severity)}] ${esc(f.type)} (${f.count} temuan, cth: <code>${esc(f.sample)}</code>)`).join("<br/>")}</div>` : ""}
            <div style="margin-top:8px;font-size:11.5px;color:#93c5fd"><b>Teks Aman Ter-Redaksi (siap salin ke AI):</b></div>
            <pre style="margin-top:4px;white-space:pre-wrap;background:#08111f;padding:9px;border-radius:8px;color:#e2e8f0">${esc(j.redacted_text)}</pre>
          </div>
        `;
      } catch (e) {
        box.textContent = "Error: " + e.message;
      }
    }

    async function submitWhistleblowing() {
      try {
        const r = await fetch(ENT_API + "/whistleblowing/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel_type: document.getElementById("wbChannel").value,
            entity_code: document.getElementById("wbEntity").value,
            category: document.getElementById("wbCategory").value,
            severity: document.getElementById("wbSeverity").value,
            incident_summary: document.getElementById("wbSummary").value.trim(),
            evidence_hint: document.getElementById("wbEvidence").value.trim(),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal mengirim laporan");
        document.getElementById("wbSummary").value = "";
        document.getElementById("wbEvidence").value = "";
        toast("Laporan anonim diterima! Simpan kode tiket: " + j.ticket.ticket_code);
        await loadEnterpriseOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function entPostAdmin(endpoint, payload, successMsg) {
      try {
        const r = await fetch(ENT_API + endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": entSessionToken() },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyimpan data");
        toast(successMsg);
        await loadEnterpriseOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    function submitEntProcurement() {
      entPostAdmin("/admin/procurement", {
        entity_code: document.getElementById("prEnt").value,
        vendor_name: document.getElementById("prVendor").value.trim(),
        item_summary: document.getElementById("prItem").value.trim(),
        po_amount_idr: Number(document.getElementById("prPoAmt").value || 0),
        po_qty_ordered: Number(document.getElementById("prPoQty").value || 1),
        grn_number: document.getElementById("prGrnNum").value.trim(),
        grn_qty_received: Number(document.getElementById("prGrnQty").value || 0),
        invoice_number: document.getElementById("prInvNum").value.trim(),
        invoice_amount_idr: Number(document.getElementById("prInvAmt").value || 0),
      }, "Pengadaan 3-Way Matching tersimpan & diverifikasi!");
    }

    function submitEntContract() {
      entPostAdmin("/admin/contract", {
        entity_code: document.getElementById("clmEnt").value,
        contract_type: document.getElementById("clmType").value,
        counterparty_name: document.getElementById("clmParty").value.trim(),
        title: document.getElementById("clmTitle").value.trim(),
        contract_value_idr: Number(document.getElementById("clmVal").value || 0),
        end_date: document.getElementById("clmEnd").value || null,
        nda_signed: document.getElementById("clmNda").checked,
        ip_assignment_signed: document.getElementById("clmIp").checked,
      }, "Kontrak resmi tersimpan di CLM Vault!");
    }

    function submitEntInterco() {
      entPostAdmin("/admin/intercompany", {
        provider_entity: document.getElementById("icProv").value,
        recipient_entity: document.getElementById("icRec").value,
        service_or_loan_type: document.getElementById("icType").value.trim(),
        pricing_method: document.getElementById("icMethod").value.trim(),
        monthly_fee_idr: Number(document.getElementById("icFee").value || 0),
      }, "Tagihan Intercompany & PPN/PPh23/PSAK65 tersimpan!");
    }

    function submitEntCrm() {
      entPostAdmin("/admin/crm", {
        entity_code: document.getElementById("crmEnt").value,
        channel: document.getElementById("crmChan").value,
        prospect_name: document.getElementById("crmName").value.trim(),
        stage: document.getElementById("crmStage").value,
        estimated_mrr_idr: Number(document.getElementById("crmMrr").value || 0),
        estimated_cac_idr: Number(document.getElementById("crmCac").value || 0),
        next_step: document.getElementById("crmNext").value.trim(),
      }, "Prospek CRM B2B ditambahkan ke pipeline!");
    }

    function entUpdateStatus(target, code, status) {
      entPostAdmin("/admin/status-update", { target, code, status }, `Status ${code} diperbarui menjadi ${status}`);
    }

    // Parallel non-blocking loader so Tabs 6, 7, 8 & 9 load simultaneously!
    const _origEntLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origEntLoadAll) {
      loadAll = async function () {
        await Promise.allSettled([
          _origEntLoadAll(),
          loadEnterpriseOverview(),
        ]);
      };
    } else {
      loadEnterpriseOverview();
    }
