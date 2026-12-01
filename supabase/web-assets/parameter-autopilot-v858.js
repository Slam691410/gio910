    /* =========================================================================
       PT GIO910 v8.5.8 — AUTOPILOT DELEGATION ENGINE
       SOP Hidup · RACI & DoA · KPI Leading/Lagging · Diagnosa 4 Akar, Rotasi & PIP
       ========================================================================= */
    const AUTOPILOT_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-autopilot";
    const AP_STATE = { data: null, sopFilter: "", diag: null };

    async function loadAutopilotOverview() {
      const kpiWrap = document.getElementById("apRadarKpis");
      if (!kpiWrap) return;
      try {
        const r = await fetch(AUTOPILOT_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat Autopilot");
        AP_STATE.data = j;
        renderAutopilotTab();
        runEmployeeDiagnosis();
      } catch (e) {
        kpiWrap.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat modul Autopilot: ${esc(e.message)}</div>`;
      }
    }

    function renderAutopilotTab() {
      const d = AP_STATE.data;
      if (!d) return;
      const rad = d.exception_radar || {};
      const sops = d.sops || [];
      const doa = d.doa_raci || [];
      const kpis = d.kpis || [];
      const cases = d.performance_cases || [];
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));

      // 1. Radar KPIs
      const kpiWrap = document.getElementById("apRadarKpis");
      if (kpiWrap) {
        kpiWrap.innerHTML = `
          <div class="kpi"><div class="lbl">RADAR EXCEPTION (MERAH / KUNING)</div><div class="val" style="color:${rad.red_count > 0 ? "#fca5a5" : "#6ee7b7"}">${rad.red_count || 0} Merah · ${rad.yellow_count || 0} Kuning</div><div class="sub">Pemilik hanya diinterupsi saat anomali kritis</div></div>
          <div class="kpi"><div class="lbl">SOP HIDUP &amp; CHECKLIST</div><div class="val" style="color:#7dd3fc">${rad.active_sops || 0} Playbook</div><div class="sub">Terhubung AI Copilot &amp; SLA eskalasi</div></div>
          <div class="kpi"><div class="lbl">MATRIKS DoA &amp; RACI</div><div class="val" style="color:#ddd6fe">${rad.doa_domains || 0} Domain</div><div class="sub">1 Penanggung Jawab Tunggal (Accountable)</div></div>
          <div class="kpi"><div class="lbl">KPI &amp; KASUS ROTASI / PIP</div><div class="val" style="color:#6ee7b7">${rad.kpi_count || 0} KPI · ${rad.active_perf_cases || 0} Kasus</div><div class="sub">${rad.open_rotation_divisions_count || 0} divisi terbuka untuk opsi rotasi internal</div></div>
        `;
      }

      // 2. Exception Radar Alerts
      const excEl = document.getElementById("apExceptionList");
      if (excEl) {
        excEl.innerHTML = (rad.items || []).map((it) => `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;padding:10px 12px;border-radius:10px;margin-bottom:8px;background:${it.severity === "red" ? "rgba(239,68,68,.12)" : it.severity === "yellow" ? "rgba(245,158,11,.12)" : "rgba(16,185,129,.12)"};border:1px solid ${it.severity === "red" ? "rgba(239,68,68,.4)" : it.severity === "yellow" ? "rgba(245,158,11,.4)" : "rgba(16,185,129,.4)"}">
            <div>
              <span class="badge ${it.severity === "red" ? "err" : it.severity === "yellow" ? "warn" : "ok"}">${it.severity === "red" ? "🔴 MERAH" : it.severity === "yellow" ? "🟡 KUNING" : "🟢 HIJAU"} · ${esc(it.domain)}</span>
              <div style="font-weight:800;font-size:13px;margin-top:5px">${esc(it.title)}</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:2px">Tindakan: ${esc(it.action)}</div>
            </div>
            <span class="badge">PIC: ${esc(it.owner_grade)}</span>
          </div>
        `).join("");
      }

      // 3. SOP Hidup Cards
      const sopEl = document.getElementById("apSopGrid");
      const filterVal = (document.getElementById("apSopFilter") && document.getElementById("apSopFilter").value) || "";
      if (sopEl) {
        const filteredSops = sops.filter((s) => !filterVal || s.division_code === filterVal);
        sopEl.innerHTML = filteredSops.map((s) => {
          const steps = Array.isArray(s.checklist_steps) ? s.checklist_steps : [];
          return `
            <div style="background:#0c1629;border:1px solid #1f365c;border-radius:12px;padding:13px">
              <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                <div><span class="badge ok">${esc(s.sop_code)}</span> <span class="badge">${esc(s.division_code)} · ${esc(s.frequency)}</span></div>
                <span class="badge vio">PIC: ${esc(s.owner_grade)} · ${esc(s.version)}</span>
              </div>
              <div style="font-weight:800;font-size:14px;color:#fff;margin-bottom:6px">${esc(s.title)}</div>
              <div style="font-size:11.5px;color:#93c5fd;margin-bottom:8px">🤖 <b>AI Copilot:</b> ${esc(s.ai_copilot_role)}</div>
              <ol style="margin:0 0 8px;padding-left:18px;font-size:12px;color:#dbeafe;line-height:1.5">
                ${steps.map((st) => `<li>${esc(st.step)} <span style="color:var(--muted)">(${esc(st.actor || s.owner_grade)} · SLA ${st.sla_mins || 60} mnt)</span></li>`).join("")}
              </ol>
              <div style="font-size:11.5px;color:#fde68a;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.3);border-radius:8px;padding:6px 8px">⚠️ <b>Eskalasi:</b> ${esc(s.escalation_trigger)}</div>
            </div>
          `;
        }).join("") || '<div style="color:var(--muted)">Tidak ada SOP pada filter divisi ini.</div>';
      }

      // 4. DoA & RACI Matrix Table
      const doaBody = document.getElementById("apDoaBody");
      if (doaBody) {
        const ctrlLabel = { auto: "⚡ Auto / AI", single: "1× Approval", maker_checker: "🔐 Maker-Checker", four_eyes: "👁️ Four-Eyes", dao_quorum: "🗳️ DAO Kuorum" };
        doaBody.innerHTML = doa.map((r) => `
          <tr>
            <td><strong>${esc(r.domain_code)}</strong><div style="font-weight:700;color:#fff">${esc(r.decision_domain)}</div><div style="font-size:11px;color:var(--muted)">${esc(r.entity_scope)}</div></td>
            <td><b style="color:#7dd3fc">${esc(r.financial_limit_label)}</b></td>
            <td style="font-size:11.5px">
              <div><b>R:</b> ${esc(r.responsible_grade)}</div>
              <div style="color:#6ee7b7"><b>A (Tunggal):</b> ${esc(r.accountable_grade)}</div>
              <div style="color:var(--muted)"><b>C:</b> ${esc(r.consulted_grades)} · <b>I:</b> ${esc(r.informed_grades)}</div>
            </td>
            <td><span class="badge ${r.approval_control === "four_eyes" || r.approval_control === "dao_quorum" ? "vio" : r.approval_control === "maker_checker" ? "warn" : "ok"}">${ctrlLabel[r.approval_control] || esc(r.approval_control)}</span><div style="font-size:11px;color:#93c5fd;margin-top:4px">🤖 ${esc(r.ai_automation_level)}</div></td>
            <td style="font-size:11.5px;color:#cbd5e1">${esc(r.escalation_rule)}</td>
          </tr>
        `).join("");
      }

      // 5. KPI Leading & Lagging Table
      const kpiBody = document.getElementById("apKpiBody");
      if (kpiBody) {
        kpiBody.innerHTML = kpis.map((k) => `
          <tr>
            <td><span class="badge">${esc(k.division_code)}</span> <b>${esc(k.kpi_code)}</b><div style="font-size:11px;color:var(--muted)">PIC: ${esc(k.owner_grade)} · Bobot ${k.weight_pct}%</div></td>
            <td><strong>${esc(k.kpi_name)}</strong><div style="font-size:11px;color:var(--muted)">Sumber Data: <code>${esc(k.data_source)}</code></div></td>
            <td><span class="badge ${k.kpi_type === "leading" ? "ok" : "vio"}">${k.kpi_type === "leading" ? "Leading (Mingguan)" : "Lagging (Hasil)"}</span></td>
            <td><b style="color:#6ee7b7">${k.direction === "lower_better" ? "≤" : "≥"} ${k.target_value} ${esc(k.unit)}</b></td>
            <td style="font-size:11.5px"><span style="color:#fde68a">🟡 ${k.warning_threshold}</span> · <span style="color:#fca5a5">🔴 ${k.critical_threshold} ${esc(k.unit)}</span></td>
            <td>${k.susu_bonus_linked ? '<span class="badge ok">Terhubung SUSU</span>' : '<span class="badge">Monitor</span>'}</td>
          </tr>
        `).join("");
      }

      // 6. Performance Cases (Rotation & PIP 30/60/90 Tracker)
      const caseBody = document.getElementById("apCaseBody");
      if (caseBody) {
        const stageLabels = {
          diagnosed: "1. Terdiagnosa",
          rotation_assessment: "2A. Uji Rotasi (/karir.html)",
          rotation_trial: "2B. Masa Uji Rotasi 60–90 Hr",
          pip_30: "3A. PIP Hari ke-30",
          pip_60: "3B. PIP Hari ke-60",
          pip_90: "3C. PIP Hari ke-90",
          resolved_passed: "✅ Lulus & Kembali Normal",
          graceful_offboarding: "⚖️ Graceful Offboarding (Patuh UU)",
        };
        caseBody.innerHTML = cases.length
          ? cases.map((c) => `
              <tr>
                <td><strong>${esc(c.case_no)}</strong><div style="font-size:11px;color:var(--muted)">${esc(c.period_label)}</div></td>
                <td><b>${esc(c.employee_name)}</b> (${esc(c.employee_code)})<div style="font-size:11px;color:var(--muted)">Divisi ${esc(c.current_division)} · ${esc(c.current_grade)}</div></td>
                <td><span class="badge ${c.traffic_light === "red" ? "err" : c.traffic_light === "yellow" ? "warn" : "ok"}">KPI ${c.kpi_score_pct}%</span><div style="font-size:11px;margin-top:3px">Akar: <b>${esc(c.root_cause)}</b></div></td>
                <td>
                  <span class="badge vio">${stageLabels[c.stage] || esc(c.stage)}</span>
                  ${c.recommended_division ? `<div style="font-size:11px;color:#6ee7b7;margin-top:3px">Tujuan Rotasi: <b>${esc(c.recommended_division)}</b></div>` : ""}
                  ${c.karir_retest_required ? `<div style="margin-top:4px"><a class="btn sm pri" href="/karir.html" target="_blank">🎯 Uji Penempatan /karir.html</a></div>` : ""}
                </td>
                <td style="font-size:11.5px">
                  ${(Array.isArray(c.pip_targets) ? c.pip_targets : []).map((t) => `<div>• ${esc(t)}</div>`).join("") || "-"}
                </td>
                <td>
                  ${canEdit
                    ? `<select id="apSt-${esc(c.id)}" style="font-size:11px;padding:4px 6px;margin-bottom:4px">
                         ${Object.entries(stageLabels).map(([k, v]) => `<option value="${k}" ${c.stage === k ? "selected" : ""}>${v}</option>`).join("")}
                       </select>
                       <button class="btn ok sm" onclick="advancePerfCase('${esc(c.id)}')">Update</button>`
                    : `<span style="font-size:11px;color:var(--muted)">Login SSO Admin untuk ubah</span>`}
                </td>
              </tr>
            `).join("")
          : `<tr><td colspan="6" style="color:var(--muted)">Belum ada kasus evaluasi kinerja / PIP terbuka (0 kasus — data 100% jujur). Gunakan Mesin Diagnosa di atas lalu simpan kasus bila diperlukan.</td></tr>`;
      }

      const adminForms = document.getElementById("apAdminNote");
      if (adminForms) {
        adminForms.textContent = canEdit
          ? "✅ Mode Pemilik / Manajemen SSO aktif: Anda dapat menambah SOP Hidup & mencatat kasus Rotasi/PIP langsung ke database."
          : "🛡️ Masuk Biometrik Pemilik/Manajemen untuk menyimpan SOP baru atau membuka kasus PIP/Rotasi resmi (Kalkulator Diagnosa tetap bisa diuji langsung).";
      }
    }

    async function runEmployeeDiagnosis() {
      const out = document.getElementById("apDiagResult");
      if (!out) return;
      const payload = {
        kpi_score_pct: Number((document.getElementById("dgKpi") && document.getElementById("dgKpi").value) || 56),
        current_division: (document.getElementById("dgDiv") && document.getElementById("dgDiv").value) || "GERAI",
        sop_clarity_ok: (document.getElementById("dgSop") && document.getElementById("dgSop").value) === "yes",
        tool_ai_ready: (document.getElementById("dgAi") && document.getElementById("dgAi").value) === "yes",
        integrity_ok: (document.getElementById("dgInt") && document.getElementById("dgInt").value) === "yes",
        attitude_ok: (document.getElementById("dgAtt") && document.getElementById("dgAtt").value) === "yes",
        skill_fit_score: Number((document.getElementById("dgFit") && document.getElementById("dgFit").value) || 45),
        observed_strength: (document.getElementById("dgTrait") && document.getElementById("dgTrait").value) || "analitik",
      };
      try {
        const r = await fetch(AUTOPILOT_API + "/diagnose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal diagnosa");
        const dg = j.diagnosis;
        AP_STATE.diag = dg;

        const rotHtml = (dg.rotation_matches || []).length
          ? `<div style="margin-top:10px">
               <div style="font-weight:800;font-size:12px;color:#6ee7b7;margin-bottom:6px">🔀 Rekomendasi Kursi Divisi Terbuka (Live Kuota Supabase) untuk Opsi Rotasi:</div>
               <div class="grid2">
                 ${dg.rotation_matches.map((m) => `
                   <div style="background:#0b1a2e;border:1px solid #21406b;border-radius:9px;padding:9px;font-size:12px">
                     <b>${esc(m.code)} — ${esc(m.name)}</b>
                     <div style="font-size:11px;color:var(--muted);margin-top:2px">Sisa Kuota: <b style="color:#6ee7b7">${m.quota_remaining} kursi</b> · Band: ${esc(m.salary_band || "-")}</div>
                   </div>
                 `).join("")}
               </div>
             </div>`
          : "";

        out.innerHTML = `
          <div style="margin-top:12px;background:#0c172b;border:1px solid ${dg.traffic_light === "red" ? "#b91c1c" : "#2b528c"};border-radius:12px;padding:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
              <strong style="font-size:15px;color:${dg.traffic_light === "red" ? "#fca5a5" : "#7dd3fc"}">${esc(dg.headline)}</strong>
              <span class="badge ${dg.traffic_light === "red" ? "err" : "warn"}">Tahap Disarankan: ${esc(dg.recommended_stage)}</span>
            </div>
            <div style="font-size:12.5px;color:#dbeafe;margin-bottom:10px">${esc(dg.explanation)}</div>
            <div style="font-weight:800;font-size:12px;color:#fde68a;margin-bottom:5px">📋 Langkah Tindakan Objektif &amp; Adil:</div>
            <ol style="margin:0 0 8px;padding-left:18px;font-size:12px;color:#e2e8f0;line-height:1.55">
              ${(dg.action_steps || []).map((s) => `<li>${esc(s)}</li>`).join("")}
            </ol>
            ${(dg.pip_target_templates || []).length ? `
              <div style="font-weight:800;font-size:12px;color:#93c5fd;margin:8px 0 4px">🎯 Template 3 Target SMART (30/60/90 Hari):</div>
              <ul style="margin:0;padding-left:18px;font-size:12px;color:#cbd5e1">${dg.pip_target_templates.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            ` : ""}
            ${rotHtml}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              ${dg.karir_retest_required ? '<a class="btn pri sm" href="/karir.html" target="_blank">🎯 Jalankan Uji Rotasi Internal di /karir.html →</a>' : ""}
              <button class="btn ok sm" onclick="prefillCaseFromDiagnosis()">📝 Salin Hasil ke Form Kasus Kinerja/PIP</button>
            </div>
          </div>
        `;
      } catch (e) {
        out.innerHTML = `<div style="color:#fca5a5;margin-top:10px">${esc(e.message)}</div>`;
      }
    }

    function prefillCaseFromDiagnosis() {
      const dg = AP_STATE.diag;
      if (!dg) return;
      if (document.getElementById("csKpi")) document.getElementById("csKpi").value = document.getElementById("dgKpi").value;
      if (document.getElementById("csDiv")) document.getElementById("csDiv").value = document.getElementById("dgDiv").value;
      if (document.getElementById("csRoot")) document.getElementById("csRoot").value = dg.root_cause;
      if (document.getElementById("csStage")) document.getElementById("csStage").value = dg.recommended_stage;
      if (document.getElementById("csRecDiv") && dg.rotation_matches && dg.rotation_matches[0]) {
        document.getElementById("csRecDiv").value = dg.rotation_matches[0].code;
      }
      if (document.getElementById("csTargets")) {
        document.getElementById("csTargets").value = (dg.pip_target_templates || []).join("\n");
      }
      toast("Hasil diagnosa disalin ke formulir kasus di bawah!");
      const el = document.getElementById("apCaseFormBox");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    async function submitNewSop() {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      try {
        const r = await fetch(AUTOPILOT_API + "/admin/sop", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({
            sop_code: document.getElementById("nsCode").value.trim(),
            division_code: document.getElementById("nsDiv").value.trim(),
            title: document.getElementById("nsTitle").value.trim(),
            frequency: document.getElementById("nsFreq").value,
            owner_grade: document.getElementById("nsGrade").value,
            ai_copilot_role: document.getElementById("nsAi").value.trim(),
            checklist_text: document.getElementById("nsSteps").value.trim(),
            escalation_trigger: document.getElementById("nsEsc").value.trim(),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyimpan SOP");
        toast("SOP Hidup " + j.sop.sop_code + " berhasil diterbitkan!");
        await loadAutopilotOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function submitPerfCase() {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      try {
        const r = await fetch(AUTOPILOT_API + "/admin/case", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({
            employee_code: document.getElementById("csCode").value.trim(),
            employee_name: document.getElementById("csName").value.trim(),
            current_division: document.getElementById("csDiv").value.trim(),
            current_grade: document.getElementById("csGrade").value,
            kpi_score_pct: Number(document.getElementById("csKpi").value || 55),
            root_cause: document.getElementById("csRoot").value,
            stage: document.getElementById("csStage").value,
            recommended_division: document.getElementById("csRecDiv").value.trim(),
            karir_retest_required: document.getElementById("csRoot").value === "wrong_seat",
            pip_targets_text: document.getElementById("csTargets").value.trim(),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal membuka kasus");
        toast("Kasus " + j.perf_case.case_no + " berhasil dicatat!");
        await loadAutopilotOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function advancePerfCase(id) {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      const stage = document.getElementById("apSt-" + id).value;
      const note = prompt("Catatan check-in objektif (opsional):", "Review progres sesuai jadwal");
      if (note === null) return;
      try {
        const r = await fetch(AUTOPILOT_API + "/admin/case/advance", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({ id, stage, note }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal update kasus");
        toast("Status kasus diperbarui ke " + stage);
        await loadAutopilotOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    const _origApLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origApLoadAll) {
      loadAll = async function () {
        await _origApLoadAll();
        await loadAutopilotOverview();
      };
    } else {
      loadAutopilotOverview();
    }
