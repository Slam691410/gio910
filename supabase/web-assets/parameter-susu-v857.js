    /* =========================================================================
       PT GIO910 v8.5.7 — SUSU 8-GRADE, LIVING WAGE KELUARGA & PIRAMIDA KEUANGAN
       "Karyawan Ujung Tombak di Era AI — Tanpa Menyampingkan Jabatan & Tanggung Jawab"
       ========================================================================= */
    const SUSU_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-susu";
    const SUSU_STATE = { data: null, sim: null };

    function susuFmtRp(n) {
      return "Rp " + Math.round(Number(n || 0)).toLocaleString("id-ID");
    }

    async function loadSusuOverview() {
      const wrap = document.getElementById("susuAuditKpis");
      if (!wrap) return;
      try {
        const r = await fetch(SUSU_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat SUSU");
        SUSU_STATE.data = j;
        renderSusuTab();
        runSusuSimulation();
      } catch (e) {
        wrap.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat data SUSU live: ${esc(e.message)}</div>`;
      }
    }

    function renderSusuTab() {
      const d = SUSU_STATE.data;
      if (!d) return;
      const a = d.live_workforce_audit || {};
      const pol = d.policy || {};
      const grades = d.grades || [];
      const benchmarks = d.benchmarks || [];

      // 1. Policy Charter
      const charterEl = document.getElementById("susuCharterList");
      if (charterEl) {
        charterEl.innerHTML = (pol.core_principles || []).map((p, i) =>
          `<div class="susu-princ"><span>0${i + 1}</span><div>${esc(p)}</div></div>`
        ).join("");
      }

      // 2. Live Audit KPIs (259 SDM vs UMP & Living Wage)
      const kpiEl = document.getElementById("susuAuditKpis");
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="kpi"><div class="lbl">SDM DI BAWAH UMP (DATA SAAT INI)</div><div class="val" style="color:${a.below_ump_count > 0 ? "#fca5a5" : "#6ee7b7"}">${a.below_ump_count || 0} / ${a.total_sdm || 0}</div><div class="sub">Acuan UMP: ${susuFmtRp(a.ump_reference_idr)} (lajang)</div></div>
          <div class="kpi"><div class="lbl">DI BAWAH LIVING WAGE K/1</div><div class="val" style="color:#fde68a">${a.below_k1_family_wage_count || 0} / ${a.total_sdm || 0}</div><div class="sub">Standar Keluarga K/1: ${susuFmtRp(a.k1_family_living_wage_idr)}</div></div>
          <div class="kpi"><div class="lbl">PAYROLL SAAT INI → TAHAP 1 SUSU</div><div class="val" style="color:#7dd3fc">${susuFmtRp(a.current_monthly_payroll_idr)}</div><div class="sub">Target Tahap 1: <b>${susuFmtRp(a.phase1_dignified_payroll_idr)}</b> (+${susuFmtRp(a.phase1_monthly_delta_idr)}/bln)</div></div>
          <div class="kpi"><div class="lbl">GUARDRAIL OMZET HOLDING (≤30% GAJI)</div><div class="val" style="color:#6ee7b7">${susuFmtRp(a.min_monthly_holding_revenue_for_30pct_guardrail_idr)}</div><div class="sub">Minimal pendapatan/bln 7 PT · Anomali payroll negatif: ${a.negative_payroll_anomalies || 0}</div></div>
        `;
      }

      // 3. Benchmark Table (UMP Lajang vs Family TK0/K0/K1/K2+)
      const bBody = document.getElementById("susuBenchBody");
      if (bBody) {
        bBody.innerHTML = benchmarks.map((b) => `
          <tr>
            <td><strong>${esc(b.label)}</strong><div style="font-size:11px;color:var(--muted)">${esc(b.notes || "")}</div></td>
            <td>${b.household_size} jiwa</td>
            <td>${susuFmtRp(b.basic_living_cost_idr)}</td>
            <td>${susuFmtRp(b.emergency_and_protection_idr)}</td>
            <td style="color:#6ee7b7">${susuFmtRp(b.investment_growth_target_idr)}</td>
            <td><b style="color:#7dd3fc">${susuFmtRp(b.total_dignified_thp_idr)}</b></td>
          </tr>
        `).join("");
      }

      // 4. 8-Grade SUSU Matrix Table (Editable for Pemilik/Manajemen SSO)
      const gBody = document.getElementById("susuGradeBody");
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));
      if (gBody) {
        gBody.innerHTML = grades.map((g) => `
          <tr>
            <td>
              <span class="badge ${g.grade_order >= 7 ? "vio" : g.grade_order >= 5 ? "warn" : g.grade_order >= 3 ? "ok" : ""}">${esc(g.grade_code)}</span>
              <div style="font-weight:800;margin-top:4px">${esc(g.level_name)}</div>
              <div style="font-size:11px;color:var(--muted)">Poin ${g.point_min}–${g.point_max} · ${esc(g.role_examples)}</div>
            </td>
            <td style="font-size:11.5px;min-width:210px">
              <div><b>Tanggung Jawab:</b> ${esc(g.responsibility_scope)}</div>
              <div style="color:#93c5fd;margin-top:4px"><b>Sinergi AI:</b> ${esc(g.ai_augmentation_role)}</div>
            </td>
            <td>
              ${canEdit
                ? `<div style="display:flex;flex-direction:column;gap:4px">
                     <input type="number" id="sg-min-${g.grade_code}" value="${Math.round(g.base_salary_min_idr)}" style="width:118px;padding:4px 6px;font-size:11.5px" title="Min"/>
                     <input type="number" id="sg-mid-${g.grade_code}" value="${Math.round(g.base_salary_mid_idr)}" style="width:118px;padding:4px 6px;font-size:11.5px" title="Mid"/>
                     <input type="number" id="sg-max-${g.grade_code}" value="${Math.round(g.base_salary_max_idr)}" style="width:118px;padding:4px 6px;font-size:11.5px" title="Max"/>
                   </div>`
                : `<div>Min: <b>${susuFmtRp(g.base_salary_min_idr)}</b></div><div>Mid: <b style="color:#7dd3fc">${susuFmtRp(g.base_salary_mid_idr)}</b></div><div>Max: <b>${susuFmtRp(g.base_salary_max_idr)}</b></div>`}
            </td>
            <td>
              ${canEdit
                ? `<input type="number" id="sg-pos-${g.grade_code}" value="${Math.round(g.position_allowance_idr)}" style="width:112px;padding:4px 6px;font-size:11.5px" />`
                : `<b>${susuFmtRp(g.position_allowance_idr)}</b>`}
            </td>
            <td style="font-size:11.5px">
              <div>K/0: ${susuFmtRp(g.family_allowance_k0_idr)}</div>
              <div>K/1: ${susuFmtRp(g.family_allowance_k1_idr)}</div>
              <div>K/2+: ${susuFmtRp(g.family_allowance_k2_idr)}</div>
              <div style="color:#6ee7b7;margin-top:3px">Gerai: +${susuFmtRp(g.gerai_living_subsidy_idr)}</div>
            </td>
            <td style="font-size:11.5px">
              <div>Auto-Save: <b>${g.emergency_fund_emp_pct}%</b></div>
              <div style="color:#6ee7b7">Match PT: <b>+${g.emergency_fund_match_pct}%</b></div>
              <div style="color:#fde68a;margin-top:3px">Pool Laba: <b>${g.profit_sharing_weight}×</b></div>
            </td>
            <td>
              ${canEdit
                ? `<button class="btn ok sm" onclick="saveSusuGrade('${g.grade_code}')">Simpan</button>`
                : `<button class="btn sm" onclick="pickSimGrade('${g.grade_code}')">Simulasikan</button>`}
            </td>
          </tr>
        `).join("");
      }

      // Populate simulator grade selector
      const sel = document.getElementById("simGrade");
      if (sel && !sel.options.length) {
        sel.innerHTML = grades.map((g) => `<option value="${g.grade_code}" ${g.grade_code === "G2" ? "selected" : ""}>${g.grade_code} — ${esc(g.level_name)}</option>`).join("");
      }
    }

    function pickSimGrade(code) {
      const sel = document.getElementById("simGrade");
      if (sel) { sel.value = code; runSusuSimulation(); sel.scrollIntoView({ behavior: "smooth", block: "center" }); }
    }

    async function saveSusuGrade(code) {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      try {
        const r = await fetch(SUSU_API + "/admin/grade", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({
            grade_code: code,
            base_salary_min_idr: Number(document.getElementById("sg-min-" + code).value),
            base_salary_mid_idr: Number(document.getElementById("sg-mid-" + code).value),
            base_salary_max_idr: Number(document.getElementById("sg-max-" + code).value),
            position_allowance_idr: Number(document.getElementById("sg-pos-" + code).value),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyimpan grade");
        toast("Matriks SUSU Grade " + code + " berhasil diperbarui!");
        await loadSusuOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function runSusuSimulation() {
      const out = document.getElementById("susuSimResult");
      if (!out) return;
      const payload = {
        grade_code: (document.getElementById("simGrade") && document.getElementById("simGrade").value) || "G2",
        family_status: (document.getElementById("simFam") && document.getElementById("simFam").value) || "K1",
        tenure_years: Number((document.getElementById("simTenure") && document.getElementById("simTenure").value) || 2),
        competency_score: Number((document.getElementById("simComp") && document.getElementById("simComp").value) || 82),
        existing_monthly_debt_idr: Number((document.getElementById("simDebt") && document.getElementById("simDebt").value) || 0),
        holding_monthly_net_profit_idr: Number((document.getElementById("simProfit") && document.getElementById("simProfit").value) || 0),
      };
      try {
        const r = await fetch(SUSU_API + "/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal simulasi");
        const c = j.compensation_breakdown;
        const fp = j.financial_pyramid;
        out.innerHTML = `
          <div class="grid2" style="margin-top:12px">
            <div style="background:#0c1629;border:1px solid #1f365c;border-radius:12px;padding:14px">
              <h3 style="margin:0 0 10px;font-size:14.5px;color:#7dd3fc">💰 Rincian Paket Kompensasi Bulanan (${esc(j.grade.grade_code)} · ${esc(j.benchmark.code)})</h3>
              <div class="susu-kv"><span>Gaji Pokok (Pita Meritokrasi)</span><b>${susuFmtRp(c.base_salary_idr)}</b></div>
              <div class="susu-kv"><span>Tunjangan Jabatan &amp; Tanggung Jawab</span><b>${susuFmtRp(c.position_allowance_idr)}</b></div>
              <div class="susu-kv"><span>Tunjangan Keluarga (${esc(j.benchmark.code)})</span><b>${susuFmtRp(c.family_allowance_idr)}</b></div>
              <div class="susu-kv" style="border-top:1px solid #233b63;padding-top:6px;margin-top:4px;color:#fff"><span>Total Gaji Tunai Tetap (Fixed Cash)</span><b>${susuFmtRp(c.gross_cash_fixed_idr)}</b></div>
              <div class="susu-kv" style="color:#6ee7b7"><span>+ Subsidi Kebutuhan Pokok PT Gerai</span><b>${susuFmtRp(c.gerai_living_subsidy_idr)}</b></div>
              <div class="susu-kv" style="color:#6ee7b7"><span>+ Employer Matching Dana Darurat</span><b>${susuFmtRp(c.company_emergency_match_idr)}</b></div>
              <div class="susu-kv" style="color:#fde68a"><span>+ Variabel Profit-Sharing / Co-Invest (12% Laba)</span><b>${susuFmtRp(c.variable_profit_sharing_coinvest_idr)}</b></div>
              <div class="susu-kv" style="border-top:1px solid #2b4a78;padding-top:8px;margin-top:6px;font-size:14px;color:#38bdf8"><span>TOTAL NILAI PAKET EFEKTIF / BLN</span><b>${susuFmtRp(c.total_effective_monthly_package_idr)}</b></div>
            </div>

            <div style="background:#0c1629;border:1px solid #1f365c;border-radius:12px;padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
                <h3 style="margin:0;font-size:14.5px;color:#6ee7b7">🔺 Kesehatan Piramida Keuangan (4 Lapisan)</h3>
                <span class="badge ${fp.pyramid_health_score >= 75 ? "ok" : fp.pyramid_health_score >= 50 ? "warn" : "err"}">Skor ${fp.pyramid_health_score}/100</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
                <span class="badge">vs UMP: ${fp.vs_ump_ratio_pct}%</span>
                <span class="badge ${fp.vs_dignified_living_wage_pct >= 100 ? "ok" : "warn"}">vs Living Wage ${esc(j.benchmark.code)}: ${fp.vs_dignified_living_wage_pct}%</span>
                <span class="badge ${fp.dsr_safe ? "ok" : "err"}">DSR: ${fp.dsr_pct}% (Maks 30%)</span>
                <span class="badge vio">Target Darurat ${fp.emergency_target_months} Bln: ${susuFmtRp(fp.emergency_target_idr)}</span>
              </div>
              ${(fp.layers || []).map((ly) => `
                <div style="padding:8px 10px;border-radius:9px;margin-bottom:6px;background:${ly.pass ? "rgba(16,185,129,.1)" : "rgba(245,158,11,.1)"};border:1px solid ${ly.pass ? "rgba(16,185,129,.35)" : "rgba(245,158,11,.35)"}">
                  <div style="font-weight:800;font-size:12px;color:${ly.pass ? "#6ee7b7" : "#fde68a"}">${ly.pass ? "✅" : "⚠️"} Lapisan ${ly.layer}: ${esc(ly.name)}</div>
                  <div style="font-size:11.5px;color:#dbeafe;margin-top:2px">${esc(ly.detail)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      } catch (e) {
        out.innerHTML = `<div style="color:#fca5a5;margin-top:10px">${esc(e.message)}</div>`;
      }
    }

    // Hook into loadAll so Tab 6 always stays synced with live Supabase data!
    const _origParamLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origParamLoadAll) {
      loadAll = async function () {
        await _origParamLoadAll();
        await loadSusuOverview();
      };
    } else {
      loadSusuOverview();
    }
