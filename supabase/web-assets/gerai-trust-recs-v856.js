    /* =========================================================================
       PT GERAI GIO910 v8.5.6 — SMART RECOMMENDATION & TRANSPARENT BUYER-TRUST
       ========================================================================= */
    const GERAI_TRUST_API = "https://dttclgkjfiwcovvqrckw.supabase.co/functions/v1/gio910-gerai-trust";

    const GT = {
      visitorKey: "",
      summary: null,
      trustByProduct: {},
      recommendations: [],
      activeSignals: null,
      detailProductId: null,
      detailData: null,
      detailTab: "main",
      reviewFilter: "all",
      searchTimer: null,
      extQuery: "",
      refSource: "direct",
    };

    function gtInitVisitor() {
      try {
        let vk = localStorage.getItem("gio_gerai_vk");
        if (!vk) {
          vk = "gv-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
          localStorage.setItem("gio_gerai_vk", vk);
        }
        GT.visitorKey = vk;
      } catch (_) {
        GT.visitorKey = "gv-anon-" + Date.now().toString(36);
      }

      // Detect external search keywords (URL ?q=, ?search=, ?utm_term=, or Google/Bing referrer)
      try {
        const up = new URLSearchParams(window.location.search);
        const urlQ = (up.get("q") || up.get("search") || up.get("utm_term") || up.get("keyword") || "").trim();
        const utmSrc = (up.get("utm_source") || "").trim();
        let refSrc = utmSrc || "direct";
        let refQ = "";
        if (document.referrer) {
          try {
            const ru = new URL(document.referrer);
            if (!ru.hostname.includes("gio910")) {
              refSrc = utmSrc || ru.hostname.replace(/^www\./, "");
              refQ = (ru.searchParams.get("q") || ru.searchParams.get("query") || "").trim();
            }
          } catch (_) {}
        }
        GT.extQuery = urlQ || refQ || "";
        GT.refSource = refSrc;
        if (GT.extQuery) {
          gtRememberSearch(GT.extQuery);
          gtTrackEvent({ event_type: "search", search_query: GT.extQuery, referrer_source: GT.refSource });
        }
      } catch (_) {}
    }

    function gtReadList(key) {
      try {
        const raw = localStorage.getItem(key);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (_) {
        return [];
      }
    }

    function gtWriteList(key, arr, maxLen) {
      try {
        const clean = [...new Set(arr.filter(Boolean))].slice(0, maxLen || 12);
        localStorage.setItem(key, JSON.stringify(clean));
        return clean;
      } catch (_) {
        return arr;
      }
    }

    function gtRememberView(pid) {
      if (!pid) return;
      const cur = gtReadList("gio_gerai_viewed").filter((x) => x !== pid);
      cur.unshift(pid);
      gtWriteList("gio_gerai_viewed", cur, 10);
    }

    function gtRememberSearch(q) {
      const clean = String(q || "").trim().toLowerCase().slice(0, 60);
      if (clean.length < 2) return;
      const cur = gtReadList("gio_gerai_searches").filter((x) => x !== clean);
      cur.unshift(clean);
      gtWriteList("gio_gerai_searches", cur, 8);
    }

    function gtResetSignals() {
      try {
        localStorage.removeItem("gio_gerai_viewed");
        localStorage.removeItem("gio_gerai_searches");
      } catch (_) {}
      GT.extQuery = "";
      GT.refSource = "direct";
      toast("Preferensi rekomendasi pribadi telah direset.");
      gtLoadCatalogIntel();
    }

    function gtTrackEvent(payload) {
      if (!GT.visitorKey) gtInitVisitor();
      fetch(GERAI_TRUST_API + "/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ visitor_key: GT.visitorKey, referrer_source: GT.refSource }, payload)),
      }).catch(() => {});
    }

    async function gtLoadCatalogIntel() {
      if (!GT.visitorKey) gtInitVisitor();
      try {
        const qs = new URLSearchParams();
        qs.set("visitor", GT.visitorKey);
        if (GT.extQuery) qs.set("q", GT.extQuery);
        if (GT.refSource) qs.set("ref_source", GT.refSource);
        const cartIds = (S.cart || []).map((c) => c.product_id).filter(Boolean);
        if (cartIds.length) qs.set("cart", cartIds.join(","));
        const viewed = gtReadList("gio_gerai_viewed");
        if (viewed.length) qs.set("viewed", viewed.join(","));
        const searches = gtReadList("gio_gerai_searches");
        if (searches.length) qs.set("searches", searches.join("|"));

        const r = await fetch(GERAI_TRUST_API + "/catalog-intel?" + qs.toString(), { cache: "no-store" });
        if (!r.ok) return;
        const j = await r.json();
        if (!j || !j.ok) return;
        GT.summary = j.store_trust_summary || null;
        GT.trustByProduct = j.trust_by_product || {};
        GT.recommendations = j.recommendations || [];
        GT.activeSignals = j.active_signals || null;

        gtRenderTrustBanner();
        gtRenderRecommendations();
        if (typeof renderFeatured === "function") renderFeatured();
        if (typeof renderStoreCatalog === "function") renderStoreCatalog();
      } catch (e) {
        console.warn("gtLoadCatalogIntel:", e);
      }
    }

    function gtFallbackTrust(p) {
      const tp = (p && p.trust_profile && typeof p.trust_profile === "object") ? p.trust_profile : {};
      const stock = Number((p && p.stock_quantity) || 0);
      const isInst = p && (p.product_type === "digital" || p.product_type === "affiliate_partner" || stock >= 9000);
      return {
        stock_quantity: stock,
        stock_badge: isInst
          ? { status: "instant", label: p.product_type === "digital" ? "Aktivasi Instan 24/7" : "Tersedia di Mitra" }
          : stock <= 0
          ? { status: "out", label: "Stok Habis" }
          : stock <= 15
          ? { status: "low", label: "Stok Menipis (" + stock + " " + (p.unit || "unit") + ")" }
          : { status: "ok", label: "Stok Live: " + stock + " " + (p.unit || "unit") },
        total_orders_count: 0,
        repeat_order_count: 0,
        repeat_order_rate_pct: null,
        delivery_success_pct: null,
        return_defect_rate_pct: null,
        avg_rating: null,
        review_count: 0,
        verified_review_count: 0,
        photo_review_count: 0,
        sla_dispatch_hours: Number(tp.sla_dispatch_hours || (p && p.service_sla_hours) || 6),
        warranty_summary: tp.warranty_summary || "Garansi Resmi PT Gerai GIO910",
        return_policy: tp.return_policy || "Retur 7 hari untuk cacat / tidak sesuai",
        expiry_or_version: tp.expiry_or_version || "Batch / Versi Terbaru 2026",
        honest_price_note: tp.honest_price_note || "Harga jujur tanpa diskon palsu & biaya tersembunyi",
        visual_theme: tp.visual_theme || { accent: "#38bdf8", bg1: "#10213d", bg2: "#0a1222", icon: "🛍️", tag: (p && p.category) || "PT Gerai" },
        has_live_transactions: false,
      };
    }

    function gtGetTrust(p) {
      return (p && GT.trustByProduct[p.id]) || gtFallbackTrust(p);
    }

    function gtRenderTrustBanner() {
      const s = GT.summary || {};
      const delivText = s.delivery_success_pct !== null && s.delivery_success_pct !== undefined
        ? s.delivery_success_pct + "% Sukses Terkirim (" + s.total_paid_orders + " order)"
        : "0 Order Selesai · Jaminan Proses ≤ 4–6 Jam (Fisik) & < 1 Mnt (Digital)";
      const revText = s.total_published_reviews > 0
        ? "★ " + s.avg_rating + "/5 (" + s.total_published_reviews + " ulasan · " + s.verified_reviews + " Verified Buyer)"
        : "0 Ulasan · Verifikasi Nomor Order Otomatis & Tanpa Ulasan Palsu";
      const html = `
        <div class="gt-trust-strip">
          <div class="gt-trust-pill"><span class="gt-tp-ico">📦</span><div><b>Pengiriman &amp; SLA Live</b><div>${esc(delivText)}</div></div></div>
          <div class="gt-trust-pill"><span class="gt-tp-ico">⭐</span><div><b>Ulasan Verified Buyer</b><div>${esc(revText)}</div></div></div>
          <div class="gt-trust-pill"><span class="gt-tp-ico">💎</span><div><b>Harga Jujur &amp; Anti-Biaya Tersembunyi</b><div>Tanpa diskon coret palsu · PUDO Dropbox Rp 0 (Anti-RTS)</div></div></div>
          <div class="gt-trust-pill"><span class="gt-tp-ico">🛡️</span><div><b>Garansi &amp; Retur Transparan</b><div>${esc(s.return_guarantee || "Retur 7–14 Hari + Garansi Resmi PT Gerai")}</div></div></div>
        </div>`;
      ["gtTrustBannerHome", "gtTrustBannerStore"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
      });
    }

    function gtBuildSignalChips() {
      const chips = [];
      const searches = gtReadList("gio_gerai_searches");
      const viewed = gtReadList("gio_gerai_viewed");
      const cartLen = (S.cart || []).length;
      if (GT.extQuery) chips.push(`<span class="gt-sig-chip ext">🌐 Pencarian ${esc(GT.refSource)}: "${esc(GT.extQuery)}"</span>`);
      if (searches.length) chips.push(`<span class="gt-sig-chip">🔍 Riwayat Cari: ${esc(searches.slice(0, 3).join(", "))}</span>`);
      if (viewed.length) chips.push(`<span class="gt-sig-chip">👁️ ${viewed.length} Produk Dilihat</span>`);
      if (cartLen) chips.push(`<span class="gt-sig-chip ok">🛒 ${cartLen} Produk di Keranjang (Co-Purchase Aktif)</span>`);
      if (!chips.length) chips.push(`<span class="gt-sig-chip">⚡ Rekomendasi Real-Time: Stok Tersedia, SLA Cepat &amp; Garansi Transparan</span>`);
      return chips.join("");
    }

    function gtRenderRecommendations() {
      const recs = (GT.recommendations || []).map((r) => {
        const prod = (S.products || []).find((p) => p.id === r.product_id);
        return prod ? { rec: r, prod } : null;
      }).filter(Boolean).slice(0, 4);

      const sigHtml = gtBuildSignalChips();
      const cardsHtml = recs.map(({ rec, prod }) => gtProductCardHtml(prod, rec.primary_reason)).join("");

      [["gtRecSigHome", "gtRecGridHome"], ["gtRecSigStore", "gtRecGridStore"]].forEach(([sigId, gridId]) => {
        const sEl = document.getElementById(sigId);
        const gEl = document.getElementById(gridId);
        if (sEl) sEl.innerHTML = sigHtml;
        if (gEl) gEl.innerHTML = cardsHtml || '<div style="color:var(--muted);font-size:12.5px">Memuat rekomendasi pintar...</div>';
      });
    }

    function gtProductCardHtml(p, recReason) {
      const m = TYPE_META[p.product_type] || { label: p.product_type, cls: "" };
      const t = gtGetTrust(p);
      const vt = t.visual_theme || { accent: "#38bdf8", bg1: "#10213d", bg2: "#0a1222", icon: "🛍️", tag: p.category || "PT Gerai" };
      const empPrice = p.employee_discount_pct > 0 ? Math.round(Number(p.price) * (1 - Number(p.employee_discount_pct) / 100)) : null;

      const stockCls = t.stock_badge.status === "out" ? "out" : t.stock_badge.status === "low" ? "low" : t.stock_badge.status === "instant" ? "inst" : "ok";
      const ratingLabel = t.review_count > 0
        ? `★ ${t.avg_rating} (${t.review_count})`
        : "★ Baru · 0 ulasan";
      const repeatLabel = t.repeat_order_rate_pct !== null
        ? `🔁 ${t.repeat_order_rate_pct}% repeat (${t.repeat_order_count}x)`
        : (t.total_orders_count > 0 ? `📦 ${t.total_orders_count} terjual` : "📦 Stok & Data Live");
      const slaLabel = t.sla_dispatch_hours <= 1 ? "⚡ Instan <1 mnt" : `🚚 Proses ≤${t.sla_dispatch_hours}j`;

      const actionBtn = p.product_type === "affiliate_partner"
        ? `<button class="btn warn sm" onclick="clickPartnerAff('${esc(p.id)}')">🔗 Beli di Mitra</button>`
        : `<button class="btn pri sm" onclick="addToCart('${esc(p.id)}')">+ Keranjang</button>`;
      const shareBtn = (p.product_type !== "affiliate_partner" && S.myAffiliate)
        ? `<button class="btn sm" onclick="copyAffLink('${esc(p.sku)}')">📋 Aff</button>` : "";

      return `<div class="pcard gt-pcard">
        <div>
          ${recReason ? `<div class="gt-rec-reason">✨ ${esc(recReason)}</div>` : ""}
          <div class="gt-cover" style="background:linear-gradient(135deg,${esc(vt.bg1)},${esc(vt.bg2)});border-color:${esc(vt.accent)}44" onclick="openProductDetail('${esc(p.id)}')">
            <div class="gt-cover-top">
              <span class="badge ${m.cls}">${m.label}</span>
              <span class="gt-stock-pill ${stockCls}">${esc(t.stock_badge.label)}</span>
            </div>
            <div class="gt-cover-mid">
              <div class="gt-cover-ico" style="border-color:${esc(vt.accent)}66;background:${esc(vt.accent)}18">${vt.icon || "🛍️"}</div>
              <div>
                <div class="gt-cover-tag" style="color:${esc(vt.accent)}">${esc(vt.tag || p.category || "PT Gerai")}</div>
                <div class="gt-cover-sku">${esc(p.sku || "")} · ${esc(t.expiry_or_version || "")}</div>
              </div>
            </div>
            <div class="gt-cover-cta">🔍 Klik untuk Foto, Spek Lengkap, Trust &amp; Ulasan →</div>
          </div>

          <div style="font-weight:800;font-size:14.5px;margin:8px 0 4px;cursor:pointer" onclick="openProductDetail('${esc(p.id)}')">${esc(p.name)}</div>
          <div style="font-size:12px;color:var(--muted);margin-bottom:8px;line-height:1.45">${esc(p.description || "")}</div>

          <div class="gt-micro-trust">
            <span>${ratingLabel}</span>
            <span>${repeatLabel}</span>
            <span>${slaLabel}</span>
          </div>
        </div>

        <div>
          <div class="price">${fmtRp(p.price)}</div>
          <div style="font-size:11px;color:#93c5fd;margin-bottom:4px">💎 ${esc(t.honest_price_note)}</div>
          ${empPrice ? `<div class="subprice">Harga Karyawan (-${p.employee_discount_pct}%): <b>${fmtRp(empPrice)}</b>${p.allow_payroll_credit ? " · Bisa Potong Gaji" : ""}</div>` : `<div style="font-size:11px;color:var(--muted)">Transaksi resmi di situs merchant mitra</div>`}
          <div style="font-size:11px;color:var(--muted);margin:5px 0 10px">🛡️ ${esc(t.warranty_summary)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn sm" onclick="openProductDetail('${esc(p.id)}')">🔍 Detail &amp; Ulasan</button>
            ${actionBtn}
            ${shareBtn}
          </div>
        </div>
      </div>`;
    }

    // Override original productCardHtml cleanly so Featured & Store Catalog both gain visuals + buyer-trust!
    productCardHtml = function (p) {
      return gtProductCardHtml(p, null);
    };

    // Wrap addToCart & chgCart so personalized co-purchase recommendations update live!
    const _origAddToCart = addToCart;
    addToCart = function (pid) {
      _origAddToCart(pid);
      const p = (S.products || []).find((x) => x.id === pid);
      if (p) gtTrackEvent({ event_type: "cart", product_id: p.id, sku: p.sku, category: p.category, product_type: p.product_type });
      gtLoadCatalogIntel();
    };
    const _origChgCart = chgCart;
    chgCart = function (pid, delta) {
      _origChgCart(pid, delta);
      gtLoadCatalogIntel();
    };

    // Wrap loadStore so trust telemetry & recommendations always sync right after catalog loads!
    const _origLoadStore = loadStore;
    loadStore = async function () {
      await _origLoadStore();
      await gtLoadCatalogIntel();
    };

    // Debounced search signal tracking on #storeSearch
    (function bindSearchSignal() {
      const el = document.getElementById("storeSearch");
      if (!el) return;
      el.addEventListener("input", () => {
        clearTimeout(GT.searchTimer);
        const q = (el.value || "").trim();
        if (q.length < 2) return;
        GT.searchTimer = setTimeout(() => {
          gtRememberSearch(q);
          gtTrackEvent({ event_type: "search", search_query: q });
          gtLoadCatalogIntel();
        }, 700);
      });
    })();

    // =========================================================================
    // FULL BUYER-TRUST PRODUCT DETAIL MODAL (SPECS, 6-PILLAR TRUST, LANDED COST, REVIEWS)
    // =========================================================================
    async function openProductDetail(pid) {
      const p = (S.products || []).find((x) => x.id === pid);
      if (!p) return;
      GT.detailProductId = pid;
      GT.detailTab = "main";
      GT.reviewFilter = "all";
      gtRememberView(pid);
      gtTrackEvent({ event_type: "view", product_id: p.id, sku: p.sku, category: p.category, product_type: p.product_type });

      const modal = document.getElementById("productDetailModal");
      const bodyEl = document.getElementById("pdBody");
      modal.classList.add("show");
      bodyEl.innerHTML = `<div style="padding:28px;text-align:center;color:var(--muted)">⏳ Memuat data transparansi produk, stok live, &amp; ulasan terverifikasi...</div>`;

      try {
        const r = await fetch(GERAI_TRUST_API + "/product/" + encodeURIComponent(pid), { cache: "no-store" });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal memuat detail produk");
        GT.detailData = j;
        renderProductDetailModal();
        gtLoadCatalogIntel();
      } catch (e) {
        GT.detailData = { product: p, trust: gtGetTrust(p), reviews: [], co_bought: [] };
        renderProductDetailModal();
      }
    }

    function setPdGalleryTab(tab) {
      GT.detailTab = tab;
      renderProductDetailModal();
    }

    function setPdReviewFilter(f) {
      GT.reviewFilter = f;
      renderProductDetailModal();
    }

    function renderProductDetailModal() {
      const d = GT.detailData;
      if (!d || !d.product) return;
      const p = d.product;
      const t = d.trust || gtGetTrust(p);
      const vt = t.visual_theme || { accent: "#38bdf8", bg1: "#10213d", bg2: "#0a1222", icon: "🛍️", tag: p.category || "PT Gerai" };
      const m = TYPE_META[p.product_type] || { label: p.product_type, cls: "" };
      const specs = (p.specifications && typeof p.specifications === "object") ? Object.entries(p.specifications) : [];
      const reviews = Array.isArray(d.reviews) ? d.reviews : [];
      const coBought = Array.isArray(d.co_bought) ? d.co_bought : [];

      const isPhys = p.product_type === "physical" || (p.product_type === "affiliate_own" && p.fulfillment_mode === "shipping_or_pos");
      const priceNum = Number(p.price || 0);
      const empDiscPct = Number(p.employee_discount_pct || 0);
      const empPrice = empDiscPct > 0 ? Math.round(priceNum * (1 - empDiscPct / 100)) : null;
      const tp = S.taxPolicy || { is_pkp_registered: false, ppn_rate_pct: 11, default_shipping_idr: 18000 };
      const ppnPublic = tp.is_pkp_registered ? Math.round(priceNum * (Number(tp.ppn_rate_pct || 11) / 100)) : 0;
      const courierEst = isPhys ? Number(tp.default_shipping_idr || 18000) : 0;
      const totalPudo = priceNum + ppnPublic;
      const totalCourier = priceNum + ppnPublic + courierEst;

      // Gallery interactive panel content
      const tabPanels = {
        main: `<div style="font-size:52px;margin-bottom:8px">${vt.icon || "🛍️"}</div>
               <div style="font-weight:800;font-size:17px;color:#fff">${esc(p.name)}</div>
               <div style="font-size:12px;color:${esc(vt.accent)};margin-top:4px">${esc(vt.tag || p.category)} · SKU ${esc(p.sku)}</div>
               <div style="font-size:12px;color:#cbd5e1;margin-top:8px;max-width:420px">${esc(p.description || "")}</div>`,
        batch: `<div style="font-size:38px;margin-bottom:8px">📅</div>
                <div style="font-weight:800;font-size:15px;color:#fff">Kejelasan Batch / Kedaluwarsa / Versi</div>
                <div style="font-size:13.5px;color:#6ee7b7;margin-top:8px;font-weight:700">${esc(t.expiry_or_version)}</div>
                <div style="font-size:12px;color:#cbd5e1;margin-top:8px">Setiap pengiriman fisik dicatat nomor batch &amp; QC sebelum segel; produk digital selalu mendapatkan update versi terbaru.</div>`,
        warranty: `<div style="font-size:38px;margin-bottom:8px">🛡️</div>
                   <div style="font-weight:800;font-size:15px;color:#fff">Garansi &amp; Kebijakan Retur Transparan</div>
                   <div style="font-size:12.5px;color:#7dd3fc;margin-top:8px"><b>Garansi:</b> ${esc(t.warranty_summary)}</div>
                   <div style="font-size:12.5px;color:#fcd34d;margin-top:6px"><b>Retur:</b> ${esc(t.return_policy)}</div>`,
        shipping: `<div style="font-size:38px;margin-bottom:8px">${isPhys ? "🤖" : "⚡"}</div>
                   <div style="font-weight:800;font-size:15px;color:#fff">${isPhys ? "Opsi Kirim Kurir atau PUDO Rp 0 (Anti-RTS)" : "Fulfillment Digital / Layanan Terjadwal"}</div>
                   <div style="font-size:12.5px;color:#6ee7b7;margin-top:8px"><b>SLA Proses:</b> ${t.sla_dispatch_hours <= 1 ? "Aktivasi Instan < 1 Menit 24/7" : "Maksimal " + t.sla_dispatch_hours + " jam setelah konfirmasi"}</div>
                   <div style="font-size:12px;color:#cbd5e1;margin-top:6px">${isPhys ? "Ambil di Smart Vending Dropbox 24/7 atau Counter Kasir POS dengan ongkir GRATIS Rp 0 & PIN 6-Digit, atau kirim kurir JNE/J&T/SiCepat." : "Bukti transaksi, lisensi HMAC / jadwal BAST langsung tercatat di portal pesanan Anda."}</div>`,
      };

      // Filter reviews
      const filteredReviews = reviews.filter((r) => {
        if (GT.reviewFilter === "verified") return r.is_verified_buyer;
        if (GT.reviewFilter === "photo") return Array.isArray(r.photo_urls) && r.photo_urls.length > 0;
        if (GT.reviewFilter === "low") return Number(r.rating) <= 3;
        if (GT.reviewFilter === "high") return Number(r.rating) >= 4;
        return true;
      });

      const starBars = [5, 4, 3, 2, 1].map((st) => {
        const cnt = (t.star_breakdown && t.star_breakdown[String(st)]) || 0;
        const pct = t.review_count > 0 ? Math.round((cnt / t.review_count) * 100) : 0;
        return `<div class="gt-star-row">
          <span style="width:36px">${st} ★</span>
          <div class="gt-star-track"><div class="gt-star-fill" style="width:${pct}%"></div></div>
          <span style="width:34px;text-align:right;color:var(--muted)">${cnt}</span>
        </div>`;
      }).join("");

      const reviewsHtml = filteredReviews.length
        ? filteredReviews.map((r) => {
            const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
            const photos = (r.photo_urls || []).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" class="gt-rev-img" alt="Foto pembeli"/></a>`).join("");
            const replyBox = r.seller_reply
              ? `<div class="gt-seller-reply">
                   <div style="font-weight:800;font-size:11.5px;color:#6ee7b7;margin-bottom:3px">🏢 Balasan Resmi PT Gerai · ${esc(r.seller_replied_by || "Manajemen")}</div>
                   <div style="font-size:12.5px;color:#e2e8f0">${esc(r.seller_reply)}</div>
                 </div>`
              : (S.isAdmin
                ? `<div style="margin-top:8px;display:flex;gap:6px">
                     <input id="repIn-${esc(r.id)}" placeholder="Tulis balasan resmi PT Gerai..." style="flex:1;font-size:12px;padding:6px 8px" />
                     <button class="btn ok sm" onclick="submitSellerReply('${esc(r.id)}')">Balas Resmi</button>
                   </div>`
                : "");
            return `<div class="gt-rev-card">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span style="color:#fbbf24;font-weight:800;letter-spacing:1px">${stars}</span>
                  <b>${esc(r.reviewer_name)}</b>
                  ${r.is_verified_buyer ? '<span class="badge ok">✅ Verified Buyer</span>' : '<span class="badge">Ulasan Publik</span>'}
                  ${r.is_repeat_purchase ? '<span class="badge vio">🔁 Repeat Buyer</span>' : ""}
                </div>
                <span style="font-size:11px;color:var(--muted)">${esc((r.created_at || "").slice(0, 10))}</span>
              </div>
              ${r.title ? `<div style="font-weight:700;font-size:13px;margin-bottom:4px">${esc(r.title)}</div>` : ""}
              <div style="font-size:12.5px;color:#dbeafe;line-height:1.55">${esc(r.comment)}</div>
              ${photos ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${photos}</div>` : ""}
              ${replyBox}
            </div>`;
          }).join("")
        : `<div class="gt-empty-rev">
             ${t.review_count === 0
               ? "Belum ada ulasan pada produk ini (0 ulasan — PT Gerai tidak membuat ulasan palsu). Sudah pernah membeli? Tulis ulasan jujur Anda di formulir di bawah &amp; masukkan Nomor Order untuk lencana <b>✅ Verified Buyer</b>!"
               : "Tidak ada ulasan pada filter ini. Coba pilih filter 'Semua'."}
           </div>`;

      const coHtml = coBought.length
        ? `<div class="gt-pd-section">
             <h4 style="margin:0 0 10px">🤝 Sering Dibeli Bersamaan &amp; Pelengkap Cocok</h4>
             <div class="gt-co-grid">
               ${coBought.map((cp) => {
                 const cvt = (cp.trust && cp.trust.visual_theme) || { icon: "🛍️", accent: "#38bdf8" };
                 return `<div class="gt-co-card">
                   <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">
                     <span style="font-size:22px">${cvt.icon || "🛍️"}</span>
                     <div style="flex:1;min-width:0">
                       <div style="font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cp.name)}</div>
                       <div style="font-size:12px;color:#6ee7b7;font-weight:800">${fmtRp(cp.price)}</div>
                     </div>
                   </div>
                   <div style="display:flex;gap:6px">
                     <button class="btn sm" onclick="openProductDetail('${esc(cp.id)}')">Lihat</button>
                     ${cp.product_type === "affiliate_partner"
                       ? `<button class="btn warn sm" onclick="clickPartnerAff('${esc(cp.id)}')">Mitra ↗</button>`
                       : `<button class="btn pri sm" onclick="addToCart('${esc(cp.id)}')">+ Keranjang</button>`}
                   </div>
                 </div>`;
               }).join("")}
             </div>
           </div>`
        : "";

      const primaryAction = p.product_type === "affiliate_partner"
        ? `<button class="btn warn" style="flex:1" onclick="clickPartnerAff('${esc(p.id)}')">🔗 Beli di Merchant Mitra Resmi ↗</button>`
        : `<button class="btn pri" style="flex:1" onclick="addToCart('${esc(p.id)}');closeModal('productDetailModal');switchTab('store')">🛒 Tambah ke Keranjang &amp; Checkout</button>
           <button class="btn ok" onclick="addToCart('${esc(p.id)}')">+ Keranjang</button>`;

      document.getElementById("pdBody").innerHTML = `
        <div class="gt-pd-top">
          <div>
            <div class="gt-pd-stage" style="background:linear-gradient(135deg,${esc(vt.bg1)},${esc(vt.bg2)});border-color:${esc(vt.accent)}55">
              ${tabPanels[GT.detailTab] || tabPanels.main}
            </div>
            <div class="gt-gal-tabs">
              <button class="pill ${GT.detailTab === "main" ? "active" : ""}" onclick="setPdGalleryTab('main')">🖼️ Tampak Utama</button>
              <button class="pill ${GT.detailTab === "batch" ? "active" : ""}" onclick="setPdGalleryTab('batch')">📅 Batch / Versi</button>
              <button class="pill ${GT.detailTab === "warranty" ? "active" : ""}" onclick="setPdGalleryTab('warranty')">🛡️ Garansi &amp; Retur</button>
              <button class="pill ${GT.detailTab === "shipping" ? "active" : ""}" onclick="setPdGalleryTab('shipping')">🚚 Kirim &amp; PUDO Rp 0</button>
            </div>

            <div class="gt-pd-section" style="margin-top:12px">
              <h4 style="margin:0 0 8px">📋 Spesifikasi Lengkap &amp; Ukuran / Detail Nyata</h4>
              <div class="gt-spec-table">
                ${specs.map(([k, v]) => `<div class="gt-spec-row"><span>${esc(String(k).replace(/_/g, " "))}</span><b>${esc(String(v))}</b></div>`).join("") || '<div style="color:var(--muted);font-size:12px">Lihat deskripsi produk.</div>'}
                <div class="gt-spec-row"><span>Batch / Versi</span><b>${esc(t.expiry_or_version)}</b></div>
                <div class="gt-spec-row"><span>Garansi</span><b>${esc(t.warranty_summary)}</b></div>
                <div class="gt-spec-row"><span>Kebijakan Retur</span><b>${esc(t.return_policy)}</b></div>
              </div>
            </div>
          </div>

          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <span class="badge ${m.cls}">${m.label}</span>
              <span class="badge ok">${esc(t.stock_badge.label)}</span>
              <span class="badge">${esc(p.sku)}</span>
            </div>
            <h2 style="margin:0 0 6px;font-size:20px">${esc(p.name)}</h2>
            <div class="price" style="font-size:24px">${fmtRp(priceNum)}</div>
            <div style="font-size:12px;color:#93c5fd;margin-bottom:8px">💎 ${esc(t.honest_price_note)}</div>

            <div class="gt-trust-6grid">
              <div class="gt-t6"><span>📦 Stok Real-Time</span><b>${esc(t.stock_badge.label)}</b></div>
              <div class="gt-t6"><span>🔁 Repeat Order Live</span><b>${t.repeat_order_rate_pct !== null ? t.repeat_order_rate_pct + "% (" + t.repeat_order_count + "x)" : "0x (Live Tracker)"}</b></div>
              <div class="gt-t6"><span>🚚 Pengiriman Berhasil</span><b>${t.delivery_success_pct !== null ? t.delivery_success_pct + "%" : "0 order · Target ≥99%"}</b></div>
              <div class="gt-t6"><span>↩️ Rasio Retur / Cacat</span><b>${t.return_defect_rate_pct !== null ? t.return_defect_rate_pct + "%" : "0% (0 klaim)"}</b></div>
              <div class="gt-t6"><span>⏱️ Kecepatan Proses</span><b>${t.sla_dispatch_hours <= 1 ? "Instan < 1 mnt" : "SLA ≤ " + t.sla_dispatch_hours + " jam"}</b></div>
              <div class="gt-t6"><span>⭐ Rating Verified</span><b>${t.review_count > 0 ? "★ " + t.avg_rating + "/5 (" + t.verified_review_count + " verif)" : "0 ulasan (Jujur)"}</b></div>
            </div>

            <div class="gt-landed-box">
              <div style="font-weight:800;font-size:13px;color:#6ee7b7;margin-bottom:6px">💰 Rincian Biaya Total di Awal (Tanpa Biaya Tersembunyi!)</div>
              <div class="gt-lc-row"><span>Harga Produk Jujur</span><span>${fmtRp(priceNum)}</span></div>
              ${empPrice ? `<div class="gt-lc-row" style="color:#7dd3fc"><span>Harga Khusus Karyawan SSO (-${empDiscPct}%)</span><span><b>${fmtRp(empPrice)}</b></span></div>` : ""}
              <div class="gt-lc-row"><span>${tp.is_pkp_registered ? "PPN (" + (tp.ppn_rate_pct || 11) + "%)" : "PPN (Non-PKP · Patuh UU PPN)"}</span><span>${fmtRp(ppnPublic)}</span></div>
              ${isPhys ? `
                <div class="gt-lc-row" style="color:#6ee7b7"><span>Opsi A · Ambil di Vending Dropbox / POS (Anti-RTS)</span><span><b>GRATIS Rp 0 → Total ${fmtRp(totalPudo)}</b></span></div>
                <div class="gt-lc-row"><span>Opsi B · Est. Kurir Reguler (JNE/J&amp;T/SiCepat)</span><span>${fmtRp(courierEst)} → Total ${fmtRp(totalCourier)}</span></div>
              ` : `<div class="gt-lc-row" style="color:#6ee7b7"><span>Biaya Kirim / Aktivasi</span><span><b>Rp 0 (Instan / Terjadwal) → Total ${fmtRp(totalPudo)}</b></span></div>`}
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              ${primaryAction}
            </div>
          </div>
        </div>

        ${coHtml}

        <div class="gt-pd-section">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <h4 style="margin:0">⭐ Ulasan Pembeli Transparan (${t.review_count} ulasan · ${t.verified_review_count} Verified · ${t.photo_review_count} Foto)</h4>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="pill ${GT.reviewFilter === "all" ? "active" : ""}" onclick="setPdReviewFilter('all')">Semua (${reviews.length})</button>
              <button class="pill ${GT.reviewFilter === "verified" ? "active" : ""}" onclick="setPdReviewFilter('verified')">✅ Verified Buyer (${t.verified_review_count})</button>
              <button class="pill ${GT.reviewFilter === "photo" ? "active" : ""}" onclick="setPdReviewFilter('photo')">📷 Foto (${t.photo_review_count})</button>
              <button class="pill ${GT.reviewFilter === "low" ? "active" : ""}" onclick="setPdReviewFilter('low')">⚠️ Bintang 1–3 (${t.low_rating_count || 0})</button>
              <button class="pill ${GT.reviewFilter === "high" ? "active" : ""}" onclick="setPdReviewFilter('high')">⭐ 4–5★</button>
            </div>
          </div>

          <div class="gt-rev-summary">
            <div style="text-align:center;min-width:120px">
              <div style="font-size:32px;font-weight:900;color:#fbbf24">${t.avg_rating !== null ? t.avg_rating : "—"}</div>
              <div style="font-size:11.5px;color:var(--muted)">${t.review_count > 0 ? "dari 5.0 · " + t.review_count + " ulasan" : "Belum ada ulasan"}</div>
            </div>
            <div style="flex:1">${starBars}</div>
          </div>

          <div style="margin:12px 0">${reviewsHtml}</div>

          <div class="gt-rev-form">
            <h4 style="margin:0 0 8px">✍️ Tulis Ulasan Jujur Anda</h4>
            <div style="font-size:11.5px;color:var(--muted);margin-bottom:10px">Masukkan <b>Nomor Order</b> (jika sudah membeli) agar sistem otomatis memverifikasi &amp; menempelkan lencana <b>✅ Verified Buyer</b>.</div>
            <div class="row">
              <div class="field"><label>Nama Anda *</label><input id="rvName" value="${esc((S.user && S.user.name) || "")}" placeholder="Nama lengkap / inisial..." /></div>
              <div class="field"><label>Nomor Order (Opsional — untuk ✅ Verified Buyer)</label><input id="rvOrderNo" placeholder="Contoh: ORD-2026..." /></div>
            </div>
            <div class="row">
              <div class="field">
                <label>Rating Kejujuran *</label>
                <select id="rvRating">
                  <option value="5">★★★★★ (5 — Sangat Puas &amp; Sesuai Deskripsi)</option>
                  <option value="4">★★★★☆ (4 — Bagus)</option>
                  <option value="3">★★★☆☆ (3 — Cukup / Ada Catatan)</option>
                  <option value="2">★★☆☆☆ (2 — Kurang Sesuai)</option>
                  <option value="1">★☆☆☆☆ (1 — Bermasalah / Perlu Retur)</option>
                </select>
              </div>
              <div class="field"><label>URL Foto Bukti Barang (Opsional https://...)</label><input id="rvPhoto" placeholder="https://..." /></div>
            </div>
            <div class="field"><label>Judul Singkat (Opsional)</label><input id="rvTitle" placeholder="Contoh: Pengemasan rapi & rasa konsisten..." /></div>
            <div class="field"><label>Ulasan Detail (Kelebihan &amp; Kekurangan Nyata) *</label><textarea id="rvComment" rows="3" placeholder="Ceritakan pengalaman nyata Anda soal kualitas barang, kecepatan proses, dan kesesuaian deskripsi..."></textarea></div>
            <button class="btn ok" id="btnSubmitRev" onclick="submitProductReview()">📨 Kirim Ulasan Transparan</button>
          </div>
        </div>
      `;
    }

    async function submitProductReview() {
      const pid = GT.detailProductId;
      if (!pid) return;
      const btn = document.getElementById("btnSubmitRev");
      const reviewer_name = (document.getElementById("rvName").value || "").trim();
      const order_no = (document.getElementById("rvOrderNo").value || "").trim();
      const rating = Number(document.getElementById("rvRating").value || 5);
      const photo = (document.getElementById("rvPhoto").value || "").trim();
      const title = (document.getElementById("rvTitle").value || "").trim();
      const comment = (document.getElementById("rvComment").value || "").trim();
      if (reviewer_name.length < 2 || comment.length < 8) {
        return toast("Nama (min 2 huruf) dan isi ulasan (min 8 huruf) wajib diisi.", true);
      }
      if (btn) { btn.disabled = true; btn.textContent = "⏳ Mengirim ulasan..."; }
      try {
        const r = await fetch(GERAI_TRUST_API + "/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product_id: pid,
            reviewer_name,
            reviewer_email: (S.user && S.user.email) || "",
            order_no,
            rating,
            title,
            comment,
            photo_urls: photo ? [photo] : [],
          }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal mengirim ulasan");
        toast(j.message || "Ulasan berhasil diterbitkan!");
        await openProductDetail(pid);
      } catch (e) {
        toast(e.message, true);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "📨 Kirim Ulasan Transparan"; }
      }
    }

    async function submitSellerReply(reviewId) {
      const inp = document.getElementById("repIn-" + reviewId);
      const seller_reply = inp ? inp.value.trim() : "";
      if (seller_reply.length < 4) return toast("Isi balasan minimal 4 karakter.", true);
      const tok = localStorage.getItem("gio_session_token") || localStorage.getItem("kai_session_token") || "";
      try {
        const r = await fetch(GERAI_TRUST_API + "/reviews/reply", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Session-Token": tok,
          },
          body: JSON.stringify({ review_id: reviewId, seller_reply }),
        });
        const j = await r.json();
        if (!j || !j.ok) throw new Error((j && j.error) || "Gagal mengirim balasan resmi");
        toast("Balasan resmi PT Gerai telah diterbitkan!");
        await openProductDetail(GT.detailProductId);
      } catch (e) {
        toast(e.message, true);
      }
    }

    gtInitVisitor();
