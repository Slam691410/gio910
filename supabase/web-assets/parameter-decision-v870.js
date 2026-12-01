    /* =========================================================================
       PT GIO910 v8.7.0 — UNIVERSAL SCREENING, IC DECISION-MAKING, PRE-MORTEM
       MITIGATION, KILL-SWITCH & VENDOR/DEAL BEAUTY CONTEST (160 ASSETS + 7 PT)
       ========================================================================= */
    const DEC_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-decision-engine";
    const DEC_STATE = { data: null, activeSub: "d1", lastEval: null };

    function fmtRpDec(n) {
      return "Rp " + Number(n || 0).toLocaleString("id-ID");
    }

    function decTok() {
      return localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
    }

    function switchDecSub(subId) {
      DEC_STATE.activeSub = subId;
      document.querySelectorAll(".dec-subbtn").forEach((b) => {
        b.classList.toggle("pri", b.getAttribute("data-sub") === subId);
      });
      document.querySelectorAll(".dec-subpane").forEach((p) => {
        p.classList.toggle("hidden", p.id !== "dec-sub-" + subId);
      });
    }

    async function loadDecisionOverview() {
      const kpiEl = document.getElementById("decSummaryKpis");
      if (!kpiEl) return;
      try {
        const r = await fetch(DEC_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat Mesin Skrining & Keputusan");
        DEC_STATE.data = j;
        renderDecisionTab();
        runDecisionEval();
        runVendorCompare();
      } catch (e) {
        kpiEl.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat Mesin Keputusan IC: ${esc(e.message)}</div>`;
      }
    }

    function renderDecisionTab() {
      const d = DEC_STATE.data;
      if (!d) return;
      const s = d.summary || {};
      const vc = s.verdict_counts || {};
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));

      const kpiEl = document.getElementById("decSummaryKpis");
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="kpi"><div class="lbl">SEMESTA ASET INVESTASI (IPS)</div><div class="val" style="color:#7dd3fc">${s.assets_total || 0} Aset</div><div class="sub">Core: ${vc.PASS_CORE || 0} · Satellite: ${vc.PASS_SATELLITE || 0} · Watch: ${vc.WATCHLIST || 0} · <span style="color:#fca5a5">Reject/BL: ${(vc.REJECT || 0) + (vc.BLACKLISTED || 0)}</span></div></div>
          <div class="kpi"><div class="lbl">RUBRIK SKRINING UNIVERSAL</div><div class="val" style="color:#6ee7b7">${s.frameworks_count || 0} Domain</div><div class="sub">Aset · 7 PT · Bisnis/M&amp;A · Vendor · Capex · Mitra · Exit</div></div>
          <div class="kpi"><div class="lbl">MEMO KEPUTUSAN IC &amp; DD</div><div class="val" style="color:#ddd6fe">${s.memos_count || 0} Memo · ${s.dd_items_count || 0} DD</div><div class="sub">DoA otomatis + Pre-Mortem + Audit Trail permanen</div></div>
          <div class="kpi"><div class="lbl">PLAYBOOK MITIGASI &amp; KILL-SWITCH</div><div class="val" style="color:${s.kill_switches_warning_or_red > 0 ? "#fde68a" : "#6ee7b7"}">${s.mitigation_playbooks_count || 0} Playbook · ${s.kill_switches_total || 0} KS</div><div class="sub">Peringatan aktif: <b style="color:#fde68a">${s.kill_switches_warning_or_red || 0}</b> guardrail</div></div>
        `;
      }

      // Sub 1: Universal Screening Frameworks
      const fwGrid = document.getElementById("decFrameworksGrid");
      if (fwGrid) {
        fwGrid.innerHTML = (d.frameworks || []).map((f) => {
          const cw = Array.isArray(f.criteria_weights) ? f.criteria_weights : [];
          const ko = Array.isArray(f.knockout_red_flags) ? f.knockout_red_flags : [];
          const mit = Array.isArray(f.default_mitigations) ? f.default_mitigations : [];
          return `
            <div style="background:#0c1629;border:1px solid #1f365c;border-radius:12px;padding:13px">
              <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                <span class="badge vio">${esc(f.framework_code)}</span>
                <span class="badge ok">Lulus ≥ ${f.min_pass_score} · Strong ≥ ${f.fast_track_score}</span>
              </div>
              <div style="font-weight:800;font-size:14px;color:#fff;margin-bottom:4px">${esc(f.title)}</div>
              <div style="font-size:11.5px;color:#93c5fd;margin-bottom:6px">${esc(f.target_scope)}</div>
              <div style="font-size:11.5px;color:#cbd5e1;margin-bottom:5px"><b>Bobot Kriteria:</b> ${cw.map((c) => `${esc(c.name)} (${c.weight}%)`).join(" · ")}</div>
              <div style="font-size:11.5px;color:#fca5a5;margin-bottom:5px"><b>⛔ Hard Knockout (Auto-Veto):</b><br/>${ko.map((x) => "• " + esc(x)).join("<br/>")}</div>
              <div style="font-size:11.5px;color:#6ee7b7"><b>🛡️ Mitigasi Baku:</b><br/>${mit.map((x) => "• " + esc(x)).join("<br/>")}</div>
            </div>
          `;
        }).join("");
      }

      // Sub 2: Decision Memos Table
      const memoBody = document.getElementById("decMemosBody");
      if (memoBody) {
        const list = d.decision_memos || [];
        memoBody.innerHTML = list.length
          ? list.map((m) => `
              <tr>
                <td><strong style="color:#7dd3fc">${esc(m.memo_code)}</strong><div style="font-size:11px;color:var(--muted)">${esc(m.entity_code)} · ${esc(m.domain)}</div></td>
                <td><b>${esc(m.subject_name)}</b><div style="font-size:11px;color:#93c5fd">Nilai: ${fmtRpDec(m.ticket_size_idr)} · Target ${m.expected_return_pct}% / Risiko -${m.max_downside_pct}%</div><div style="font-size:11px;color:var(--muted)"><b>Otoritas:</b> ${esc(m.required_authority)}</div></td>
                <td><span class="badge ${m.knockout_passed ? (m.weighted_score >= 75 ? "ok" : "warn") : "err"}">${m.weighted_score}/100 · ${esc(m.recommended_verdict)}</span><div style="font-size:11px;color:var(--muted);margin-top:3px"><b>Mitigasi:</b> ${esc(m.mandatory_mitigations)}</div></td>
                <td>
                  <span class="badge ${m.final_status === "approved" ? "ok" : m.final_status.includes("reject") ? "err" : "warn"}">${esc(m.final_status)}</span>
                  ${canEdit ? `<div style="margin-top:5px;display:flex;gap:4px">
                    <button class="btn sm ok" onclick="decUpdateStatus('memo','${esc(m.memo_code)}','approved')">Setuju</button>
                    <button class="btn sm" onclick="decUpdateStatus('memo','${esc(m.memo_code)}','rejected')">Tolak</button>
                  </div>` : ""}
                </td>
              </tr>
            `).join("")
          : `<tr><td colspan="4" style="color:var(--muted)">Belum ada Decision Memo IC teregistrasi (0 memo — data jujur). Jalankan Evaluasi di atas lalu klik "Simpan sebagai Memo Keputusan Resmi (SSO)".</td></tr>`;
      }

      // Sub 4: 160 Assets Explorer
      renderAssetsUniverse();

      // Sub 5: 10 Mitigation Playbooks & 8 Kill-Switches
      const mitBody = document.getElementById("decMitBody");
      if (mitBody) {
        mitBody.innerHTML = (d.mitigation_playbooks || []).map((p) => `
          <tr>
            <td><span class="badge">${esc(p.domain)}</span><div style="font-weight:800;margin-top:3px">${esc(p.playbook_code)}</div><div style="font-size:11px;color:var(--muted)">PIC ${esc(p.owner_grade)}</div></td>
            <td><strong style="color:#fde68a">${esc(p.risk_trigger)}</strong></td>
            <td style="font-size:11.5px"><b>Preventif:</b> ${esc(p.preventive_control)}<br/><span style="color:#93c5fd"><b>Detektif:</b> ${esc(p.detective_control)}</span></td>
            <td style="font-size:11.5px;color:#6ee7b7"><b>Fallback / Korektif:</b> ${esc(p.corrective_fallback)}</td>
          </tr>
        `).join("");
      }

      const ksBody = document.getElementById("decKsBody");
      if (ksBody) {
        ksBody.innerHTML = (d.kill_switches || []).map((k) => `
          <tr>
            <td><b>${esc(k.switch_code)}</b><div style="font-size:11px;color:var(--muted)">${esc(k.entity_scope)} · ${esc(k.domain)}</div></td>
            <td><b>${esc(k.trigger_metric)}</b><div style="font-size:11px;color:#fde68a">Kuning: ${esc(k.yellow_threshold)}</div><div style="font-size:11px;color:#fca5a5">Merah (Kill): ${esc(k.red_kill_threshold)}</div></td>
            <td style="font-size:11.5px"><b>Aksi Wajib:</b> ${esc(k.mandatory_action)}<div style="color:#93c5fd;margin-top:2px">Eskalasi: ${esc(k.escalation_authority)}</div></td>
            <td>
              <span class="badge ${k.current_state === "normal_green" ? "ok" : k.current_state === "triggered_red" ? "err" : "warn"}">${esc(k.current_state)}</span>
              ${canEdit ? `<div style="margin-top:4px;display:flex;gap:4px">
                <button class="btn sm ok" onclick="decUpdateStatus('killswitch','${esc(k.switch_code)}','normal_green')">Hijau</button>
                <button class="btn sm" onclick="decUpdateStatus('killswitch','${esc(k.switch_code)}','warning_yellow')">Kuning</button>
                <button class="btn sm" style="border-color:#ef4444;color:#fca5a5" onclick="decUpdateStatus('killswitch','${esc(k.switch_code)}','triggered_red')">MERAH</button>
              </div>` : ""}
            </td>
          </tr>
        `).join("");
      }
    }

    function renderAssetsUniverse() {
      const d = DEC_STATE.data;
      const body = document.getElementById("decAssetsBody");
      if (!d || !body) return;
      const q = ((document.getElementById("decAssetSearch") && document.getElementById("decAssetSearch").value) || "").toLowerCase().trim();
      const vf = (document.getElementById("decAssetVerdict") && document.getElementById("decAssetVerdict").value) || "";
      const rows = (d.assets_universe || []).filter((a) => {
        if (vf && a.verdict !== vf) return false;
        if (q && !(String(a.name || "") + " " + String(a.code || "") + " " + String(a.asset_class || "") + " " + String(a.entity_code || "")).toLowerCase().includes(q)) return false;
        return true;
      });
      const shown = rows.slice(0, 60);
      body.innerHTML = shown.map((a) => `
        <tr>
          <td><b>${esc(a.code)}</b> · <span class="badge">${esc(a.asset_group)}</span><div style="font-size:11px;color:var(--muted)">${esc(a.entity_code || "ENT-HOLD")} · ${esc(a.ips_tier || "—")}</div></td>
          <td><b>${esc(a.name)}</b><div style="font-size:11px;color:var(--muted)">${esc(a.asset_class || "")} · Likuiditas: ${esc(a.liquidity_bucket || "—")} · Valuasi: ${esc(a.valuation_method || "—")}</div></td>
          <td style="font-size:11.5px">Max Bobot: <b>${a.max_weight_pct ?? "—"}%</b><div style="color:#93c5fd">Hurdle: ${a.hurdle_rate_pct ?? "—"}% · ${a.ic_required_always ? "Wajib IC" : "Sesuai DoA"}</div></td>
          <td><span class="badge ${a.verdict === "PASS_CORE" || a.verdict === "PASS_SATELLITE" ? "ok" : a.verdict === "BLACKLISTED" || a.verdict === "REJECT" ? "err" : "warn"}">${esc(a.verdict)} (${a.total_score ?? 0})</span>${a.blacklist_reason ? `<div style="font-size:11px;color:#fca5a5">${esc(a.blacklist_reason)}</div>` : ""}</td>
        </tr>
      `).join("") + (rows.length > 60 ? `<tr><td colspan="4" style="color:#93c5fd;text-align:center">Menampilkan 60 dari ${rows.length} aset cocok. Gunakan kotak pencarian / filter verdict untuk mempersempit.</td></tr>` : "");
    }

    function collectEvalPayload() {
      return {
        domain: document.getElementById("evDomain").value,
        entity_code: document.getElementById("evEnt").value,
        subject_name: document.getElementById("evSubject").value.trim(),
        ticket_size_idr: Number(document.getElementById("evTicket").value || 0),
        expected_return_pct: Number(document.getElementById("evRet").value || 0),
        max_downside_pct: Number(document.getElementById("evRisk").value || 10),
        score_fundamental: Number(document.getElementById("evS1").value || 75),
        score_valuation: Number(document.getElementById("evS2").value || 75),
        score_liquidity: Number(document.getElementById("evS3").value || 75),
        score_compliance: Number(document.getElementById("evS4").value || 80),
        score_execution: Number(document.getElementById("evS5").value || 75),
        score_synergy: Number(document.getElementById("evS6").value || 75),
        ko_illegal_or_unlicensed: document.getElementById("ko1").checked,
        ko_conflict_or_fraud: document.getElementById("ko2").checked,
        ko_negative_unit_econ: document.getElementById("ko3").checked,
        ko_breaches_ips_cap: document.getElementById("ko4").checked,
        ko_no_audit_or_custody: document.getElementById("ko5").checked,
        thesis_summary: document.getElementById("evThesis").value.trim(),
        premortem_failure_modes: document.getElementById("evPremortem").value.trim(),
      };
    }

    async function runDecisionEval() {
      const box = document.getElementById("decEvalOut");
      if (!box) return;
      try {
        const r = await fetch(DEC_API + "/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(collectEvalPayload()),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal evaluasi");
        const ev = j.evaluation;
        DEC_STATE.lastEval = ev;
        const ok = ev.knockout_passed && ev.weighted_score >= 75;
        box.innerHTML = `
          <div style="padding:13px;border-radius:11px;background:${!ev.knockout_passed ? "rgba(239,68,68,.16)" : ok ? "rgba(16,185,129,.12)" : "rgba(245,158,11,.13)"};border:1px solid ${!ev.knockout_passed ? "#ef4444" : ok ? "#10b981" : "#f59e0b"};font-size:12.5px">
            <div style="font-size:14.5px;font-weight:800;color:${!ev.knockout_passed ? "#fca5a5" : ok ? "#6ee7b7" : "#fde68a"}">${esc(ev.verdict_label)}</div>
            <div style="margin-top:6px;color:#e2e8f0">Skor Tertimbang: <b>${ev.weighted_score}/100</b> · Rasio Imbal Hasil/Risiko: <b>${ev.reward_to_risk_ratio}x</b> · Knockout: <b>${ev.knockout_passed ? "LOLOS ✅" : "GAGAL / VETO ⛔"}</b></div>
            <div style="margin-top:4px;color:#93c5fd"><b>Otoritas Pengambil Keputusan (DoA/IC/DAO):</b> ${esc(ev.required_authority)}</div>
            ${(ev.knockout_reasons || []).length ? `<div style="margin-top:6px;color:#fecaca"><b>⛔ Alasan Hard Veto:</b><br/>${ev.knockout_reasons.map((x) => "• " + esc(x)).join("<br/>")}</div>` : ""}
            <div style="margin-top:7px;color:#6ee7b7"><b>🛡️ Mitigasi Wajib Otomatis:</b><br/>${(ev.auto_mitigations || []).map((x) => "• " + esc(x)).join("<br/>")}</div>
            <div style="margin-top:6px;color:#fde68a"><b>🚨 Aturan Kill-Switch / Stop-Loss:</b> ${esc(ev.default_kill_switch)}</div>
          </div>
        `;
      } catch (e) {
        box.textContent = "Error: " + e.message;
      }
    }

    async function saveDecisionMemo() {
      try {
        const r = await fetch(DEC_API + "/admin/memo", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": decTok() },
          body: JSON.stringify(collectEvalPayload()),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyimpan memo keputusan");
        toast("Decision Memo resmi diterbitkan: " + j.memo.memo_code);
        await loadDecisionOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function runVendorCompare() {
      const box = document.getElementById("decVendorCompareOut");
      if (!box) return;
      const candidates = [1, 2, 3].map((i) => ({
        name: document.getElementById("vcName" + i).value.trim() || ("Kandidat " + i),
        price_idr: Number(document.getElementById("vcPrice" + i).value || 0),
        quality_score: Number(document.getElementById("vcQ" + i).value || 75),
        otif_score: Number(document.getElementById("vcO" + i).value || 75),
        legal_score: Number(document.getElementById("vcL" + i).value || 80),
        financial_score: Number(document.getElementById("vcF" + i).value || 75),
        conflict_of_interest: document.getElementById("vcCoi" + i).checked,
      }));
      try {
        const r = await fetch(DEC_API + "/compare-vendors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidates }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal membandingkan kandidat");
        box.innerHTML = `
          <div style="padding:12px;border-radius:11px;background:#0c1b2e;border:1px solid #264873;font-size:12.5px">
            <div style="font-weight:800;color:#6ee7b7">🏆 Rekomendasi Pemenang Utama (70%): ${esc(j.recommended_primary)}</div>
            <div style="color:#93c5fd;margin-top:3px">🤝 Rekomendasi Cadangan Dual-Sourcing (30%): <b>${esc(j.recommended_backup_dual_source)}</b> · Median Harga: ${fmtRpDec(j.median_price_idr)}</div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${esc(j.audit_note)}</div>
            <div class="tblwrap" style="margin-top:8px"><table><thead><tr><th>Peringkat &amp; Kandidat</th><th>Harga Penawaran</th><th>Mutu / OTIF / Legal / Fin</th><th>Skor Akhir</th><th>Peringatan Audit</th></tr></thead><tbody>
              ${(j.ranked_candidates || []).map((c, idx) => `
                <tr>
                  <td><b>#${idx + 1} ${esc(c.name)}</b></td>
                  <td>${fmtRpDec(c.price_idr)} (Skor Harga ${c.price_score})</td>
                  <td>M:${c.quality_score} · O:${c.otif_score} · L:${c.legal_score} · F:${c.financial_score}</td>
                  <td><span class="badge ${c.disqualified ? "err" : c.total_score >= 75 ? "ok" : "warn"}">${c.disqualified ? "DISKUALIFIKASI" : c.total_score + "/100"}</span></td>
                  <td style="font-size:11px;color:#fca5a5">${(c.warnings || []).length ? c.warnings.map((w) => esc(w)).join("<br/>") : '<span style="color:#6ee7b7">Bersih ✅</span>'}</td>
                </tr>
              `).join("")}
            </tbody></table></div>
          </div>
        `;
      } catch (e) {
        box.textContent = "Error: " + e.message;
      }
    }

    async function decUpdateStatus(target, code, status) {
      try {
        const r = await fetch(DEC_API + "/admin/status-update", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": decTok() },
          body: JSON.stringify({ target, code, status }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memperbarui status");
        toast(`Status ${code} diperbarui menjadi ${status}`);
        await loadDecisionOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    const _origDecLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origDecLoadAll) {
      loadAll = async function () {
        await Promise.allSettled([
          _origDecLoadAll(),
          loadDecisionOverview(),
        ]);
      };
    } else {
      loadDecisionOverview();
    }
