    /* =========================================================================
       PT GIO910 v8.5.9 — EXTERNAL GOVERNANCE, TATA NASKAH DINAS (7 PT),
       AUDIT-READY COMPLIANCE CALENDAR, GOVERNMENT RELATIONS, PR & ESG
       ========================================================================= */
    const GOV_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-governance";
    const GOV_STATE = { data: null, draft: null };

    async function loadGovernanceOverview() {
      const kpiEl = document.getElementById("govSummaryKpis");
      if (!kpiEl) return;
      try {
        const r = await fetch(GOV_API + "/overview", { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat Tata Kelola Eksternal");
        GOV_STATE.data = j;
        renderGovernanceTab();
        generateDraftDoc();
      } catch (e) {
        kpiEl.innerHTML = `<div class="card" style="color:#fca5a5">Gagal memuat modul Tata Kelola Eksternal: ${esc(e.message)}</div>`;
      }
    }

    function renderGovernanceTab() {
      const d = GOV_STATE.data;
      if (!d) return;
      const sum = d.summary || {};
      const templates = d.templates || [];
      const registry = d.document_registry || [];
      const compliance = d.compliance_calendar || [];
      const esg = d.stakeholder_esg || [];
      const canEdit = Boolean(typeof S !== "undefined" && S && (S.isAdmin || (S.user && (S.user.role === "Pemilik" || S.user.role === "Manajemen"))));

      const kpiEl = document.getElementById("govSummaryKpis");
      if (kpiEl) {
        kpiEl.innerHTML = `
          <div class="kpi"><div class="lbl">TATA NASKAH DINAS &amp; ARSIP</div><div class="val" style="color:#7dd3fc">${sum.templates_count || 0} Template · ${sum.registered_docs_count || 0} Surat</div><div class="sub">Format baku 7 PT + Audit Diksi Hukum/EYD</div></div>
          <div class="kpi"><div class="lbl">KALENDER KEPATUHAN EKSTERNAL</div><div class="val" style="color:#6ee7b7">${sum.compliance_compliant || 0} / ${sum.compliance_total || 0} Patuh</div><div class="sub">${sum.compliance_in_progress || 0} Berjalan · <span style="color:#fca5a5">${sum.compliance_action_needed || 0} Perlu Aksi</span></div></div>
          <div class="kpi"><div class="lbl">HUBUNGAN PEMERINTAH, PR &amp; ESG</div><div class="val" style="color:#ddd6fe">${sum.esg_programs_count || 0} Program</div><div class="sub">GovRel 1-Pintu · Krisis SLA ≤6j · Lingkungan &amp; UMKM</div></div>
          <div class="kpi"><div class="lbl">KESIAPAN PIHAK EKSTERNAL</div><div class="val" style="color:#fde68a">Bank · KAP · DJP · Pemda</div><div class="sub">PSAK 65/71 · CoreTax · OSS-RBA · Disnaker · UU PDP</div></div>
        `;
      }

      const tplSel = document.getElementById("gdTemplate");
      if (tplSel && !tplSel.options.length) {
        tplSel.innerHTML = templates.map((t) =>
          `<option value="${esc(t.template_code)}">${esc(t.template_code)} — ${esc(t.title)} (${esc(t.classification)})</option>`
        ).join("");
      }

      // 1. Document Registry Table
      const regBody = document.getElementById("govRegBody");
      if (regBody) {
        regBody.innerHTML = registry.length
          ? registry.map((doc) => `
              <tr>
                <td><strong style="color:#7dd3fc">${esc(doc.doc_number)}</strong><div style="font-size:11px;color:var(--muted)">${esc((doc.created_at || "").slice(0, 10))} · ${esc(doc.entity_code)}</div></td>
                <td><b>${esc(doc.recipient_org)}</b><div style="font-size:11px;color:var(--muted)">${esc(doc.subject)}</div></td>
                <td><span class="badge ${doc.diction_audit_score >= 90 ? "ok" : "warn"}">Diksi ${doc.diction_audit_score}/100</span></td>
                <td><span class="badge vio">${esc(doc.classification)}</span> · <span class="badge">${esc(doc.status)}</span></td>
                <td style="font-size:11.5px">${esc(doc.signatory_name)}</td>
              </tr>
            `).join("")
          : `<tr><td colspan="5" style="color:var(--muted)">Belum ada surat eksternal teregistrasi (0 surat — data jujur). Gunakan Generator Surat Resmi di atas lalu klik "Daftarkan Nomor Surat Resmi" (SSO Pemilik/Manajemen).</td></tr>`;
      }

      // 2. External Compliance Calendar Table
      const cmpFilter = (document.getElementById("govCmpFilter") && document.getElementById("govCmpFilter").value) || "";
      const cmpBody = document.getElementById("govCmpBody");
      if (cmpBody) {
        const pLabels = { keuangan_audit: "Pembukuan & Audit", pajak: "Pajak & CoreTax", perizinan_oss: "Perizinan & OSS", ketenagakerjaan: "Disnaker & BPJS", privasi_data: "UU PDP", sektoral_produk: "BPOM / Halal" };
        const stBadge = { compliant: "ok", in_progress: "", action_needed: "err", scheduled: "warn" };
        const stLabel = { compliant: "✅ Patuh / Verified", in_progress: "⏳ Sedang Berjalan", action_needed: "🔴 Perlu Aksi Segera", scheduled: "📅 Terjadwal" };
        const rows = compliance.filter((c) => !cmpFilter || c.pillar === cmpFilter);
        cmpBody.innerHTML = rows.map((c) => {
          const ev = Array.isArray(c.evidence_checklist) ? c.evidence_checklist : [];
          return `
            <tr>
              <td><span class="badge">${esc(pLabels[c.pillar] || c.pillar)}</span><div style="font-weight:800;margin-top:4px">${esc(c.item_code)}</div><div style="font-size:11px;color:var(--muted)">PIC: ${esc(c.owner_grade)} · ${esc(c.frequency)}</div></td>
              <td>
                <strong style="color:#fff">${esc(c.obligation_title)}</strong>
                <div style="font-size:11px;color:#93c5fd;margin-top:2px">Dasar: ${esc(c.regulation_ref)} · Entitas: ${esc(c.entity_scope)}</div>
                <div style="font-size:11px;color:var(--muted);margin-top:3px">${ev.map((x) => "• " + esc(x)).join("<br/>")}</div>
              </td>
              <td style="font-size:11.5px"><b>${esc(c.authority_body)}</b><div style="color:var(--muted);margin-top:3px">Pihak Pembaca: ${esc(c.external_audience)}</div></td>
              <td style="font-size:11.5px;color:#fde68a">${esc(c.due_rule)}</td>
              <td>
                <span class="badge ${stBadge[c.status] || ""}">${stLabel[c.status] || esc(c.status)}</span>
                ${canEdit
                  ? `<div style="margin-top:6px;display:flex;gap:4px">
                       <select id="gcSt-${esc(c.item_code)}" style="font-size:11px;padding:3px 5px">
                         <option value="compliant" ${c.status === "compliant" ? "selected" : ""}>Patuh</option>
                         <option value="in_progress" ${c.status === "in_progress" ? "selected" : ""}>Berjalan</option>
                         <option value="action_needed" ${c.status === "action_needed" ? "selected" : ""}>Perlu Aksi</option>
                         <option value="scheduled" ${c.status === "scheduled" ? "selected" : ""}>Terjadwal</option>
                       </select>
                       <button class="btn ok sm" onclick="updateComplianceStatus('${esc(c.item_code)}')">Simpan</button>
                     </div>`
                  : ""}
              </td>
            </tr>
          `;
        }).join("");
      }

      // 3. Stakeholder, GovRel, PR & ESG Grid
      const esgGrid = document.getElementById("govEsgGrid");
      if (esgGrid) {
        const epLabels = { pemerintah: "🏛️ Hubungan Pemerintah", masyarakat_pr: "📣 Humas & Masyarakat", lingkungan: "🌿 Lingkungan", umkm_rantai_pasok: "🤝 UMKM & Rantai Pasok", krisis_komunikasi: "🚨 Protokol Krisis PR" };
        esgGrid.innerHTML = esg.map((p) => `
          <div style="background:#0c1629;border:1px solid #1f365c;border-radius:12px;padding:13px">
            <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px">
              <span class="badge ${p.pillar === "lingkungan" ? "ok" : p.pillar === "krisis_komunikasi" ? "err" : "vio"}">${epLabels[p.pillar] || esc(p.pillar)}</span>
              <span class="badge">${esc(p.entity_code)} · PIC ${esc(p.owner_grade)} · ${esc(p.current_status)}</span>
            </div>
            <div style="font-weight:800;font-size:14px;color:#fff;margin-bottom:5px">${esc(p.title)}</div>
            <div style="font-size:11.5px;color:#93c5fd;margin-bottom:4px"><b>Stakeholder:</b> ${esc(p.target_stakeholder)}</div>
            <div style="font-size:11.5px;color:#6ee7b7;margin-bottom:4px"><b>KPI Terukur:</b> ${esc(p.measurable_kpi)}</div>
            <div style="font-size:11.5px;color:var(--muted)"><b>Langkah Berikutnya:</b> ${esc(p.next_action)}</div>
          </div>
        `).join("");
      }
    }

    async function generateDraftDoc() {
      const out = document.getElementById("govDraftPreview");
      const audEl = document.getElementById("govDictionAudit");
      if (!out) return;
      const payload = {
        template_code: (document.getElementById("gdTemplate") && document.getElementById("gdTemplate").value) || "TPL-EXT-01",
        entity_code: (document.getElementById("gdEntity") && document.getElementById("gdEntity").value) || "ENT-HOLD",
        recipient_org: (document.getElementById("gdRecOrg") && document.getElementById("gdRecOrg").value.trim()) || "PT Bank Mitra / Kantor Akuntan Publik",
        recipient_attention: (document.getElementById("gdRecAttn") && document.getElementById("gdRecAttn").value.trim()) || "Direksi / Kepala Divisi Korporasi",
        subject: (document.getElementById("gdSubject") && document.getElementById("gdSubject").value.trim()) || "Penyampaian Laporan Keuangan & Profil Tata Kelola Holding",
        attachment: (document.getElementById("gdAttach") && document.getElementById("gdAttach").value.trim()) || "1 (satu) berkas Laporan Keuangan & Legalitas",
        context_summary: (document.getElementById("gdContext") && document.getElementById("gdContext").value.trim()) || "penyampaian laporan keuangan audit-ready kuartal IV 2026 beserta struktur tata kelola 7 entitas",
        signatory_name: (document.getElementById("gdSignName") && document.getElementById("gdSignName").value.trim()) || "Slamet Sugiono",
        signatory_title: (document.getElementById("gdSignTitle") && document.getElementById("gdSignTitle").value.trim()) || "Direktur Utama",
      };
      try {
        const r = await fetch(GOV_API + "/draft-document", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal menyusun draf surat");
        GOV_STATE.draft = j;
        const da = j.diction_audit || { score: 100, grade: "Baik", findings: [] };
        if (audEl) {
          audEl.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px;border-radius:10px;background:${da.score >= 90 ? "rgba(16,185,129,.12)" : da.score >= 75 ? "rgba(245,158,11,.12)" : "rgba(239,68,68,.15)"};border:1px solid ${da.score >= 90 ? "rgba(16,185,129,.4)" : da.score >= 75 ? "rgba(245,158,11,.4)" : "rgba(239,68,68,.45)"};margin-bottom:10px">
              <div>
                <b style="color:${da.score >= 90 ? "#6ee7b7" : da.score >= 75 ? "#fde68a" : "#fca5a5"}">✍️ Audit Diksi Korporasi &amp; Risiko Hukum: ${da.score}/100 — ${esc(da.grade)}</b>
                <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px">Nomor Pratinjau: <code>${esc(j.preview_doc_number)}</code> · Klasifikasi: <b>${esc(j.template.classification)}</b></div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn sm" onclick="copyGovDraft()">📋 Salin Teks</button>
                <button class="btn sm pri" onclick="printGovDraft()">🖨️ Cetak / PDF</button>
                <button class="btn sm ok" onclick="registerOfficialDoc()">📌 Daftarkan Nomor Surat Resmi</button>
              </div>
            </div>
            ${(da.findings || []).length
              ? `<div style="background:#261217;border:1px solid #7f1d1d;border-radius:9px;padding:9px 11px;margin-bottom:10px;font-size:12px;color:#fecaca">
                   <b>⚠️ Temuan Diksi yang Perlu Diperbaiki:</b>
                   ${da.findings.map((f) => `<div style="margin-top:4px">• <code>"${esc(f.matched)}"</code> — ${esc(f.risk)} → <span style="color:#6ee7b7">Saran: ${esc(f.suggestion)}</span></div>`).join("")}
                 </div>`
              : `<div style="font-size:11.5px;color:#6ee7b7;margin-bottom:8px">✅ Bebas kata tidak baku, bebas singkatan informal, dan bebas janji absolut berisiko hukum.</div>`}
          `;
        }
        out.textContent = j.rendered_document || "";
      } catch (e) {
        out.textContent = "Error: " + e.message;
      }
    }

    function copyGovDraft() {
      const txt = (GOV_STATE.draft && GOV_STATE.draft.rendered_document) || "";
      if (!txt) return;
      navigator.clipboard.writeText(txt).then(() => toast("Naskah surat resmi disalin ke clipboard!")).catch(() => toast("Gagal menyalin", true));
    }

    function printGovDraft() {
      const txt = (GOV_STATE.draft && GOV_STATE.draft.rendered_document) || "";
      if (!txt) return;
      const w = window.open("", "_blank", "width=860,height=900");
      if (!w) return toast("Izinkan popup browser untuk mencetak surat.", true);
      w.document.write(`<!doctype html><html><head><title>Naskah Resmi PT GIO910</title><style>body{font-family:'Times New Roman',Georgia,serif;margin:48px;color:#111;line-height:1.65;font-size:13.5px}pre{white-space:pre-wrap;font-family:inherit;margin:0}</style></head><body><pre>${esc(txt)}</pre><script>window.print();<\/script></body></html>`);
      w.document.close();
    }

    async function registerOfficialDoc() {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      try {
        const r = await fetch(GOV_API + "/admin/register-document", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({
            template_code: document.getElementById("gdTemplate").value,
            entity_code: document.getElementById("gdEntity").value,
            recipient_org: document.getElementById("gdRecOrg").value.trim(),
            recipient_attention: document.getElementById("gdRecAttn").value.trim(),
            subject: document.getElementById("gdSubject").value.trim(),
            attachment: document.getElementById("gdAttach").value.trim(),
            context_summary: document.getElementById("gdContext").value.trim(),
            signatory_name: document.getElementById("gdSignName").value.trim(),
            signatory_title: document.getElementById("gdSignTitle").value.trim(),
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal mendaftarkan nomor surat");
        toast("Nomor Surat Resmi diterbitkan: " + j.document.doc_number);
        await loadGovernanceOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    async function updateComplianceStatus(itemCode) {
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      const status = document.getElementById("gcSt-" + itemCode).value;
      try {
        const r = await fetch(GOV_API + "/admin/compliance/update", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Session-Token": tok },
          body: JSON.stringify({ item_code: itemCode, status }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memperbarui kepatuhan");
        toast("Status " + itemCode + " diperbarui menjadi " + status);
        await loadGovernanceOverview();
      } catch (e) {
        toast(e.message, true);
      }
    }

    const _origGovLoadAll = typeof loadAll === "function" ? loadAll : null;
    if (_origGovLoadAll) {
      loadAll = async function () {
        await _origGovLoadAll();
        await loadGovernanceOverview();
      };
    } else {
      loadGovernanceOverview();
    }
