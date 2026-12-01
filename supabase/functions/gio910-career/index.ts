// =============================================================================
// GIO910 Blind Competency-Based Recruitment Engine (gio910-career v2.0.0)
// Deployed on Supabase project dttclgkjfiwcovvqrckw
//
// Zero-Trust & Anti-Cheat Architecture:
//   - 100% server-side grading (answer keys NEVER leave the server)
//   - Strict Blind Multi-Domain Stage 1 Test (33 randomized Qs, 35m timer, 0 self-report Qs)
//   - Integrity Knockout Gate (any failed ethical gate disqualifies automatically)
//   - Competency-Only Auto-Placement (applicant self-selection permanently disabled)
//   - Stage 2 Deep Specialist Exam across ALL 6 tracks (10 randomized Qs, 20m timer, critical error penalties)
//   - Server-tracked session expiry + client anti-cheat telemetry (tab switches, copy/paste, speed anomalies)
// =============================================================================

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPA_URL = Deno.env.get("SUPABASE_URL") || "https://dttclgkjfiwcovvqrckw.supabase.co";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = createClient(SUPA_URL, SERVICE_KEY, { auth: { persistSession: false } });

const ALLOWED_ORIGINS = new Set([
  "https://gio910.biz.id",
  "https://www.gio910.biz.id",
  "https://gio910-jv38.vercel.app",
  "https://gio910.vercel.app",
  "https://gio910gerai.vercel.app",
  "https://slam691410.github.io",
]);

const CLUSTERS = [
  "investment_trading",
  "finance_tax",
  "risk_audit_legal",
  "tech_data_ai",
  "commercial_gerai",
  "people_ops_ga",
] as const;

const CLUSTER_LABEL: Record<string, string> = {
  investment_trading: "Investasi & Trading",
  finance_tax: "Keuangan & Pajak",
  risk_audit_legal: "Risiko, Audit & Legal",
  tech_data_ai: "Teknologi, Data & AI",
  commercial_gerai: "Komersial & Gerai",
  people_ops_ga: "SDM, Ops & GA",
};

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://gio910.biz.id";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,apikey,X-Session-Token,X-Gio-Session,X-RCOS-Token",
    "Vary": "Origin",
    "Cache-Control": "no-store, must-revalidate",
    "Content-Type": "application/json; charset=utf-8",
    "X-GIO910-Career": "gio910-career-v2.0.0-blind-competency",
    "X-Content-Type-Options": "nosniff",
  };
}

function jsonRes(req: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders(req) });
}

function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  const rand = new Uint32Array(copy.length);
  crypto.getRandomValues(rand);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rand[i] % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function randCode(prefix: string): string {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  const ym = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${prefix}-${ym}-${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

async function resolveSession(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const rawTok = (
    req.headers.get("x-session-token") ||
    req.headers.get("x-gio-session") ||
    req.headers.get("x-rcos-token") ||
    (auth.toLowerCase().startsWith("bearer ") ? auth.slice(7) : "")
  ).trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawTok)) return null;
  const { data: sess } = await db
    .from("sessions")
    .select("id, user_id, token, status, expires_at")
    .eq("token", rawTok)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!sess) return null;
  const { data: user } = await db
    .from("users")
    .select("id, email, name, role, entity_code, is_active")
    .eq("id", sess.user_id)
    .maybeSingle();
  if (!user || !user.is_active) return null;
  const role = String(user.role || "Staf");
  const isOwner = role === "Pemilik";
  const isAdmin = isOwner || role === "Manajemen";
  return { session: sess, user, role, isOwner, isAdmin };
}

async function getPolicy() {
  const { data } = await db
    .from("configurations")
    .select("value")
    .eq("key", "RECRUITMENT_POLICY")
    .maybeSingle();
  const v = (data?.value && typeof data.value === "object") ? data.value as Record<string, unknown> : {};
  return {
    placement_mode: String(v.placement_mode || "strict_blind_competency"),
    routing_mode: String(v.routing_mode || "auto_route_plus_waitlist"),
    allow_applicant_self_selection: false,
    stage1_per_cluster_count: Number(v.stage1_per_cluster_count || 5),
    stage1_knockout_count: Number(v.stage1_knockout_count || 3),
    stage1_time_limit_min: Number(v.stage1_time_limit_min || 35),
    stage1_pass_score: Number(v.stage1_pass_score || 72),
    stage1_min_overall_score: Number(v.stage1_min_overall_score || 55),
    stage2_question_count: Number(v.stage2_question_count || 10),
    stage2_time_limit_min: Number(v.stage2_time_limit_min || 20),
    stage2_pass_score: Number(v.stage2_pass_score || 75),
    trading_sim_min_trades: Number(v.trading_sim_min_trades || 3),
    trading_sim_max_drawdown_pct: Number(v.trading_sim_max_drawdown_pct || 10),
    trading_sim_starting_capital_idr: Number(v.trading_sim_starting_capital_idr || 100000000),
    engine_version: "v2.0.0-blind-competency",
  };
}

interface RawOption {
  id: string;
  label: string;
  is_correct?: boolean;
  is_catastrophic?: boolean;
}

interface RawQuestion {
  id: string;
  stage: number;
  track: string;
  dimension: string | null;
  category: string;
  prompt: string;
  options: RawOption[];
  explanation: string | null;
  points: number;
  difficulty: string;
  is_knockout: boolean;
  critical_penalty: number;
  time_limit_sec: number;
}

function sanitizeQuestionsForExam(questions: RawQuestion[], isBlindStage1: boolean) {
  const optionOrderMap: Record<string, Record<string, string>> = {};
  const letters = ["A", "B", "C", "D", "E"];
  const publicQuestions = questions.map((q, idx) => {
    const shuffledOpts = cryptoShuffle(Array.isArray(q.options) ? q.options : []);
    const mapping: Record<string, string> = {};
    const safeOpts = shuffledOpts.map((o, oi) => {
      const displayId = letters[oi] || String(oi + 1);
      mapping[displayId] = String(o.id);
      return { id: displayId, label: String(o.label || "") };
    });
    optionOrderMap[q.id] = mapping;
    return {
      id: q.id,
      number: idx + 1,
      // Stage 1 is strictly BLIND — never reveal cluster or knockout flag!
      category: isBlindStage1 ? `Asesmen Kompetensi #${idx + 1}` : q.category,
      prompt: q.prompt,
      points: q.points,
      difficulty: isBlindStage1 ? "terstandar" : q.difficulty,
      options: safeOpts,
    };
  });
  return { publicQuestions, optionOrderMap };
}

function recommendGrade(clusterScore: number, overallScore: number): string {
  if (clusterScore >= 90 && overallScore >= 75) return "Senior / Lead Specialist";
  if (clusterScore >= 80 && overallScore >= 65) return "Associate / Mid-Level";
  if (clusterScore >= 72) return "Junior Specialist";
  return "Belum Memenuhi Standar";
}

function evaluateAntiCheat(
  durationSec: number,
  expectedMinSec: number,
  limitSec: number,
  telemetry: { tab_switches?: number; copy_events?: number; paste_events?: number }
) {
  const flags: string[] = [];
  const tabs = Math.max(0, Number(telemetry?.tab_switches || 0));
  const copies = Math.max(0, Number(telemetry?.copy_events || 0));
  const pastes = Math.max(0, Number(telemetry?.paste_events || 0));

  if (tabs >= 5) flags.push(`HIGH_TAB_SWITCH (${tabs}x)`);
  else if (tabs >= 2) flags.push(`MODERATE_TAB_SWITCH (${tabs}x)`);
  if (copies + pastes >= 2) flags.push(`COPY_PASTE_DETECTED (${copies}c/${pastes}p)`);
  if (durationSec < expectedMinSec) flags.push(`SUSPICIOUSLY_FAST (${durationSec}s)`);
  if (durationSec > limitSec) flags.push(`OVER_TIME_GRACE (${durationSec}s > ${limitSec}s)`);

  const riskLevel =
    flags.some((f) => f.startsWith("HIGH_") || f.startsWith("COPY_PASTE") || f.startsWith("SUSPICIOUSLY_FAST"))
      ? "high"
      : flags.length > 0
      ? "medium"
      : "clean";

  return {
    risk_level: riskLevel,
    duration_sec: durationSec,
    tab_switches: tabs,
    copy_events: copies,
    paste_events: pastes,
    flags,
  };
}

function parseRoute(req: Request): string {
  const url = new URL(req.url);
  let p = url.pathname.replace(/^\/?(functions\/v1\/)?gio910-career\/?/, "");
  p = p.replace(/^\/+|\/+$/g, "");
  return p || "health";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const sub = parseRoute(req);
  const url = new URL(req.url);

  try {
    // 1. HEALTH
    if (req.method === "GET" && sub === "health") {
      const [{ count: s1Count }, { count: s2Count }] = await Promise.all([
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("is_active", true).eq("stage", 1),
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("is_active", true).eq("stage", 2),
      ]);
      return jsonRes(req, {
        ok: true,
        service: "gio910-career",
        version: "2.0.0-blind-competency",
        placement_mode: "strict_blind_competency",
        allow_applicant_self_selection: false,
        server_side_grading_only: true,
        anti_cheat_telemetry: true,
        active_stage1_pool: s1Count || 0,
        active_stage2_pool: s2Count || 0,
      });
    }

    // 2. OVERVIEW
    if (req.method === "GET" && (sub === "overview" || sub === "divisions")) {
      const [ctx, policy, divRes, s1Res, s2Res, candRes] = await Promise.all([
        resolveSession(req),
        getPolicy(),
        db.from("recruitment_divisions").select("*").order("code"),
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("is_active", true).eq("stage", 1),
        db.from("recruitment_questions").select("id", { count: "exact", head: true }).eq("is_active", true).eq("stage", 2),
        db.from("recruitment_candidates").select("id, final_status"),
      ]);
      const divisions = divRes.data || [];
      const cands = candRes.data || [];
      const openDivs = divisions.filter((d: any) => d.status === "open" && Number(d.quota_remaining || 0) > 0);
      const waitDivs = divisions.filter((d: any) => d.status === "waitlist" || Number(d.quota_remaining || 0) <= 0);
      const totalOpenSeats = openDivs.reduce((s: number, d: any) => s + Number(d.quota_remaining || 0), 0);
      const invOpenSeats = openDivs.filter((d: any) => d.cluster === "investment_trading").reduce((s: number, d: any) => s + Number(d.quota_remaining || 0), 0);
      const interviewReady = cands.filter((c: any) => ["stage2_passed_interview", "interview", "hired"].includes(String(c.final_status || ""))).length;
      return jsonRes(req, {
        ok: true,
        version: "2.0.0-blind-competency",
        divisions,
        policy,
        summary: {
          total_divisions: divisions.length,
          open_divisions: openDivs.length,
          waitlist_divisions: waitDivs.length,
          total_open_seats: totalOpenSeats,
          investment_open_seats: invOpenSeats,
          total_candidates: cands.length,
          interview_ready: interviewReady,
        },
        pool: { stage1_total: s1Res.count || 0, stage2_total: s2Res.count || 0 },
        candidates_total: cands.length,
        user: ctx ? { id: ctx.user.id, name: ctx.user.name, email: ctx.user.email, role: ctx.role } : null,
        isAdmin: Boolean(ctx?.isAdmin),
        is_admin: Boolean(ctx?.isAdmin),
      });
    }

    // 3. STAGE 1 START — Blind Multi-Domain Competency Test (Randomized + Shuffled + Timed)
    if (req.method === "POST" && sub === "stage1/start") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const policy = await getPolicy();

      const { data: pool, error: qErr } = await db
        .from("recruitment_questions")
        .select("id, stage, track, dimension, category, prompt, options, explanation, points, difficulty, is_knockout, critical_penalty, time_limit_sec")
        .eq("is_active", true)
        .eq("stage", 1)
        .eq("bank_version", "v2");

      if (qErr || !pool || pool.length < 18) {
        return jsonRes(req, { ok: false, error: "Bank soal Tahap 1 belum mencukupi." }, 500);
      }

      const selected: RawQuestion[] = [];
      for (const dim of CLUSTERS) {
        const items = cryptoShuffle((pool as RawQuestion[]).filter((q) => q.dimension === dim && !q.is_knockout));
        selected.push(...items.slice(0, policy.stage1_per_cluster_count));
      }
      const knockouts = cryptoShuffle((pool as RawQuestion[]).filter((q) => q.is_knockout || q.dimension === "integrity_knockout"));
      selected.push(...knockouts.slice(0, policy.stage1_knockout_count));

      const finalOrder = cryptoShuffle(selected);
      const { publicQuestions, optionOrderMap } = sanitizeQuestionsForExam(finalOrder, true);

      const sessionToken = `S1-${crypto.randomUUID()}`;
      const timeLimitSec = policy.stage1_time_limit_min * 60;
      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + timeLimitSec * 1000);

      const { error: sessErr } = await db.from("recruitment_exam_sessions").insert({
        session_token: sessionToken,
        stage: 1,
        track: "company_placement",
        applicant_email: b.email ? String(b.email).trim().toLowerCase() : null,
        question_ids: finalOrder.map((q) => q.id),
        option_order_map: optionOrderMap,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        status: "in_progress",
      });

      if (sessErr) return jsonRes(req, { ok: false, error: sessErr.message }, 500);

      return jsonRes(req, {
        ok: true,
        session_token: sessionToken,
        stage: 1,
        blind_mode: true,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        time_limit_sec: timeLimitSec,
        question_count: publicQuestions.length,
        questions: publicQuestions,
      });
    }

    // 4. STAGE 1 SUBMIT — 100% Server-Side Grading + Blind Competency-Only Placement
    if (req.method === "POST" && sub === "stage1/submit") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const sessionToken = String(b.session_token || "").trim();
      const fullName = String(b.full_name || "").trim();
      const email = String(b.email || "").trim().toLowerCase();
      const phone = String(b.phone || "").trim();
      const applicantType = String(b.applicant_type || "external").trim();
      const answersArr = Array.isArray(b.answers) ? b.answers as Array<{ question_id: string; option_id: string }> : [];
      const telemetry = (b.telemetry && typeof b.telemetry === "object") ? b.telemetry as Record<string, number> : {};

      if (!sessionToken) return jsonRes(req, { ok: false, error: "Sesi ujian tidak valid. Mulai ujian Tahap 1 terlebih dahulu." }, 400);
      if (!fullName || !email || !email.includes("@")) {
        return jsonRes(req, { ok: false, error: "Nama lengkap dan alamat email valid wajib diisi." }, 400);
      }

      const { data: sess, error: sErr } = await db
        .from("recruitment_exam_sessions")
        .select("*")
        .eq("session_token", sessionToken)
        .eq("stage", 1)
        .maybeSingle();

      if (sErr || !sess) return jsonRes(req, { ok: false, error: "Sesi ujian Tahap 1 tidak ditemukan." }, 404);
      if (sess.status !== "in_progress") {
        return jsonRes(req, { ok: false, error: "Sesi ujian ini sudah pernah disubmit atau kedaluwarsa." }, 409);
      }

      const now = Date.now();
      const startedMs = new Date(sess.started_at).getTime();
      const expiresMs = new Date(sess.expires_at).getTime();
      const durationSec = Math.max(1, Math.round((now - startedMs) / 1000));
      const limitSec = Math.max(60, Math.round((expiresMs - startedMs) / 1000));

      // Allow 90-second network submission grace after countdown hits 0
      if (now > expiresMs + 90_000) {
        await db.from("recruitment_exam_sessions").update({ status: "expired", duration_sec: durationSec }).eq("id", sess.id);
        return jsonRes(req, { ok: false, error: "Waktu ujian Tahap 1 telah habis melewati batas toleransi pengiriman." }, 408);
      }

      const qIds: string[] = Array.isArray(sess.question_ids) ? sess.question_ids : [];
      const optMap: Record<string, Record<string, string>> = (sess.option_order_map && typeof sess.option_order_map === "object") ? sess.option_order_map : {};

      const { data: qRows, error: qErr } = await db
        .from("recruitment_questions")
        .select("id, dimension, category, prompt, options, points, is_knockout, critical_penalty")
        .in("id", qIds);

      if (qErr || !qRows) return jsonRes(req, { ok: false, error: "Gagal memuat bank soal untuk penilaian." }, 500);

      const ansMap = new Map<string, string>();
      for (const a of answersArr) {
        if (a && a.question_id && a.option_id) ansMap.set(String(a.question_id), String(a.option_id).toUpperCase());
      }

      const dimStats: Record<string, { earned: number; max: number; correct: number; total: number }> = {};
      for (const c of CLUSTERS) dimStats[c] = { earned: 0, max: 0, correct: 0, total: 0 };

      let knockoutPassed = 0;
      let knockoutTotal = 0;
      let overallEarned = 0;
      let overallMax = 0;
      const gradedAnswers: Array<{ question_id: string; dimension: string; is_correct: boolean; is_knockout: boolean }> = [];

      for (const q of qRows as RawQuestion[]) {
        const displayChoice = ansMap.get(q.id) || "";
        const canonicalId = (optMap[q.id] && optMap[q.id][displayChoice]) || displayChoice;
        const pickedOpt = (q.options || []).find((o) => String(o.id) === canonicalId);
        const isCorrect = Boolean(pickedOpt?.is_correct);
        const pts = Number(q.points || 10);

        if (q.is_knockout || q.dimension === "integrity_knockout") {
          knockoutTotal += 1;
          if (isCorrect) knockoutPassed += 1;
          gradedAnswers.push({ question_id: q.id, dimension: "integrity_knockout", is_correct: isCorrect, is_knockout: true });
        } else {
          const dim = String(q.dimension || "");
          overallMax += pts;
          if (isCorrect) overallEarned += pts;
          if (dimStats[dim]) {
            dimStats[dim].max += pts;
            dimStats[dim].total += 1;
            if (isCorrect) {
              dimStats[dim].earned += pts;
              dimStats[dim].correct += 1;
            }
          }
          gradedAnswers.push({ question_id: q.id, dimension: dim, is_correct: isCorrect, is_knockout: false });
        }
      }

      const integrityPassed = knockoutTotal === 0 || knockoutPassed === knockoutTotal;
      const overallPct = overallMax > 0 ? Math.round((overallEarned / overallMax) * 100) : 0;

      const clusterScoresPct: Record<string, number> = {};
      const competencyProfile: Record<string, { score_pct: number; correct: number; total: number; label: string }> = {};
      for (const c of CLUSTERS) {
        const st = dimStats[c];
        const pct = st.max > 0 ? Math.round((st.earned / st.max) * 100) : 0;
        clusterScoresPct[c] = pct;
        competencyProfile[c] = {
          score_pct: pct,
          correct: st.correct,
          total: st.total,
          label: CLUSTER_LABEL[c],
        };
      }

      // Rank clusters strictly by proven score descending
      const rankedClusters = [...CLUSTERS]
        .map((c) => ({ cluster: c, score: clusterScoresPct[c] }))
        .sort((a, b) => b.score - a.score);

      const policy = await getPolicy();
      const { data: divisions } = await db.from("recruitment_divisions").select("*").order("min_stage1_score", { ascending: false });
      const divList = divisions || [];

      let primaryDiv: any = null;
      let assignedDiv: any = null;
      let waitlistDivCode: string | null = null;
      let finalStatus = "stage1_passed";
      let routingNote = "";
      let recommendedGrade = "Belum Memenuhi Standar";

      if (!integrityPassed) {
        finalStatus = "rejected_integrity";
        recommendedGrade = "Tidak Lolos — Gagal Gerbang Integritas";
        routingNote = `Kandidat gagal pada Gerbang Integritas & Etika Zero-Trust (${knockoutPassed}/${knockoutTotal} lulus). Sesuai kebijakan PT GIO910, proses dihentikan otomatis terlepas dari skor teknis (${overallPct}%).`;
      } else {
        const topCluster = rankedClusters[0];
        const passedOverall = overallPct >= policy.stage1_min_overall_score;

        // Find highest-competency cluster & divisions where candidate genuinely meets min_stage1_score
        const qualifiedClusters = rankedClusters.filter((rc) => rc.score >= policy.stage1_pass_score);

        if (!passedOverall || qualifiedClusters.length === 0) {
          finalStatus = "rejected_stage1";
          recommendedGrade = "Belum Memenuhi Standar";
          routingNote = `Skor belum memenuhi standar kompetensi minimal PT GIO910 (Skor klaster tertinggi: ${CLUSTER_LABEL[topCluster.cluster]} ${topCluster.score}%, ambang minimal ≥${policy.stage1_pass_score}%; skor lintas-domain: ${overallPct}%, ambang minimal ≥${policy.stage1_min_overall_score}%). Penempatan tidak dipaksakan.`;
        } else {
          // Determine primary match inside top qualified cluster
          const bestCl = qualifiedClusters[0];
          const bestClDivs = divList.filter((d: any) => d.cluster === bestCl.cluster && bestCl.score >= Number(d.min_stage1_score || 72));
          const bestOpenInBestCl = bestClDivs.find((d: any) => d.status === "open" && Number(d.quota_remaining || 0) > 0);
          primaryDiv = bestOpenInBestCl || bestClDivs[0] || divList.find((d: any) => d.cluster === bestCl.cluster) || null;

          if (primaryDiv && primaryDiv.status === "open" && Number(primaryDiv.quota_remaining || 0) > 0) {
            assignedDiv = primaryDiv;
            recommendedGrade = recommendGrade(bestCl.score, overallPct);
            routingNote = `Penempatan otomatis berbasis bukti kompetensi: unggul di klaster ${CLUSTER_LABEL[bestCl.cluster]} (${bestCl.score}%) dengan integritas lulus ${knockoutPassed}/${knockoutTotal}. Dialokasikan ke ${assignedDiv.code} (${assignedDiv.name}) · Grade rekomendasi: ${recommendedGrade}.`;
          } else {
            // Primary division is full/waitlist -> record waitlist and search next qualified open division
            if (primaryDiv) waitlistDivCode = primaryDiv.code;
            for (const qcl of qualifiedClusters) {
              const candOpen = divList.find(
                (d: any) => d.cluster === qcl.cluster && d.status === "open" && Number(d.quota_remaining || 0) > 0 && qcl.score >= Number(d.min_stage1_score || 72)
              );
              if (candOpen) {
                assignedDiv = candOpen;
                recommendedGrade = recommendGrade(qcl.score, overallPct);
                routingNote = `Kompetensi tertinggi Anda (${CLUSTER_LABEL[bestCl.cluster]} ${bestCl.score}%) pada ${waitlistDivCode || "divisi utama"} sedang penuh (Waitlist dicatat). Sistem mengalihkan otomatis ke divisi terbuka yang JUGA Anda kuasai: ${assignedDiv.code} (${CLUSTER_LABEL[qcl.cluster]} ${qcl.score}%) · Grade: ${recommendedGrade}.`;
                break;
              }
            }
            if (!assignedDiv) {
              finalStatus = "waitlist_only";
              recommendedGrade = recommendGrade(bestCl.score, overallPct);
              routingNote = `Anda lolos standar kompetensi pada ${CLUSTER_LABEL[bestCl.cluster]} (${bestCl.score}%), namun seluruh kursi terbuka pada klaster yang Anda kuasai sedang penuh. Tercatat dalam daftar tunggu prioritas (${waitlistDivCode || bestCl.cluster}).`;
            }
          }
        }
      }

      const antiCheat = evaluateAntiCheat(durationSec, Math.min(240, qIds.length * 7), limitSec, telemetry);
      const candCode = randCode("CAND");
      const ctx = await resolveSession(req);

      await db
        .from("recruitment_exam_sessions")
        .update({
          candidate_code: candCode,
          applicant_email: email,
          submitted_at: new Date().toISOString(),
          duration_sec: durationSec,
          tab_switches: antiCheat.tab_switches,
          copy_events: antiCheat.copy_events,
          paste_events: antiCheat.paste_events,
          integrity_flags: antiCheat.flags,
          status: "submitted",
        })
        .eq("id", sess.id);

      const { data: cand, error: cErr } = await db
        .from("recruitment_candidates")
        .insert({
          candidate_code: candCode,
          full_name: fullName,
          email,
          phone: phone || null,
          applicant_type: applicantType,
          user_id: ctx?.user?.id || null,
          stage1_score: overallPct,
          stage1_cluster_scores: clusterScoresPct,
          stage1_answers: gradedAnswers,
          primary_division_code: primaryDiv?.code || null,
          primary_division_status: primaryDiv?.status || null,
          assigned_division_code: assignedDiv?.code || null,
          assigned_track: assignedDiv?.stage2_track || null,
          waitlist_division_code: waitlistDivCode,
          routing_note: routingNote,
          final_status: finalStatus,
          integrity_passed: integrityPassed,
          recommended_grade: recommendedGrade,
          competency_profile: competencyProfile,
          anti_cheat_flags: { stage1: antiCheat },
          stage1_session_id: sess.id,
        })
        .select("*")
        .single();

      if (cErr) return jsonRes(req, { ok: false, error: cErr.message }, 500);

      return jsonRes(req, {
        ok: true,
        candidate: cand,
        assigned_division: assignedDiv,
        integrity_passed: integrityPassed,
        integrity_summary: { passed: knockoutPassed, total: knockoutTotal },
        recommended_grade: recommendedGrade,
        competency_profile: competencyProfile,
        anti_cheat: { risk_level: antiCheat.risk_level, duration_sec: antiCheat.duration_sec, flags_count: antiCheat.flags.length },
        passed_stage1: Boolean(assignedDiv) && integrityPassed,
      });
    }

    // 5. BLOCK SELF-SELECTION OVERRIDE (Zero Self-Selection Policy)
    if (req.method === "POST" && sub === "select-division") {
      return jsonRes(req, {
        ok: false,
        code: "SELF_SELECTION_DISABLED",
        error: "Pemilihan atau penggantian divisi oleh pelamar dinonaktifkan permanen. Penempatan ditentukan 100% objektif oleh mesin Blind Competency Test PT GIO910.",
      }, 403);
    }

    // 6. STAGE 2 START — Deep Specialist Exam for Server-Assigned Track ONLY
    if (req.method === "POST" && sub === "stage2/start") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const candCode = String(b.candidate_code || "").trim().toUpperCase();
      if (!candCode) return jsonRes(req, { ok: false, error: "Kode kandidat wajib diisi." }, 400);

      const { data: cand, error: cErr } = await db
        .from("recruitment_candidates")
        .select("*")
        .eq("candidate_code", candCode)
        .maybeSingle();

      if (cErr || !cand) return jsonRes(req, { ok: false, error: `Kandidat '${candCode}' tidak ditemukan.` }, 404);
      if (cand.integrity_passed === false || String(cand.final_status || "").startsWith("rejected")) {
        return jsonRes(req, { ok: false, error: `Kandidat ${candCode} berstatus '${cand.final_status}' dan tidak dapat melanjutkan ke Tahap 2.` }, 403);
      }
      if (!cand.assigned_division_code || !cand.assigned_track) {
        return jsonRes(req, { ok: false, error: "Kandidat belum memiliki penempatan divisi terbuka untuk Tahap 2." }, 403);
      }

      const policy = await getPolicy();
      const [{ data: divRow }, { data: pool, error: qErr }] = await Promise.all([
        db.from("recruitment_divisions").select("*").eq("code", cand.assigned_division_code).maybeSingle(),
        db
          .from("recruitment_questions")
          .select("id, stage, track, dimension, category, prompt, options, explanation, points, difficulty, is_knockout, critical_penalty, time_limit_sec")
          .eq("is_active", true)
          .eq("stage", 2)
          .eq("track", cand.assigned_track)
          .eq("bank_version", "v2"),
      ]);

      if (qErr || !pool || pool.length === 0) {
        return jsonRes(req, { ok: false, error: `Bank soal Tahap 2 untuk track '${cand.assigned_track}' belum tersedia.` }, 500);
      }

      const selected = cryptoShuffle(pool as RawQuestion[]).slice(0, policy.stage2_question_count);
      const { publicQuestions, optionOrderMap } = sanitizeQuestionsForExam(selected, false);

      const sessionToken = `S2-${crypto.randomUUID()}`;
      const timeLimitSec = policy.stage2_time_limit_min * 60;
      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + timeLimitSec * 1000);

      const { error: sErr } = await db.from("recruitment_exam_sessions").insert({
        session_token: sessionToken,
        stage: 2,
        track: cand.assigned_track,
        candidate_code: candCode,
        applicant_email: cand.email,
        question_ids: selected.map((q) => q.id),
        option_order_map: optionOrderMap,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        status: "in_progress",
      });

      if (sErr) return jsonRes(req, { ok: false, error: sErr.message }, 500);

      return jsonRes(req, {
        ok: true,
        session_token: sessionToken,
        stage: 2,
        candidate: {
          candidate_code: cand.candidate_code,
          full_name: cand.full_name,
          assigned_division_code: cand.assigned_division_code,
          assigned_track: cand.assigned_track,
          recommended_grade: cand.recommended_grade,
          stage1_score: cand.stage1_score,
        },
        division: divRow,
        track: cand.assigned_track,
        started_at: startedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        time_limit_sec: timeLimitSec,
        question_count: publicQuestions.length,
        questions: publicQuestions,
      });
    }

    // 7. STAGE 2 SUBMIT — 100% Server-Side Grading + Critical Error Penalty
    if (req.method === "POST" && sub === "stage2/submit") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const candCode = String(b.candidate_code || "").trim().toUpperCase();
      const sessionToken = String(b.session_token || "").trim();
      const answersArr = Array.isArray(b.answers) ? b.answers as Array<{ question_id: string; option_id: string }> : [];
      const telemetry = (b.telemetry && typeof b.telemetry === "object") ? b.telemetry as Record<string, number> : {};

      if (!candCode || !sessionToken) {
        return jsonRes(req, { ok: false, error: "candidate_code dan session_token Tahap 2 wajib diisi." }, 400);
      }

      const [{ data: cand }, { data: sess }] = await Promise.all([
        db.from("recruitment_candidates").select("*").eq("candidate_code", candCode).maybeSingle(),
        db.from("recruitment_exam_sessions").select("*").eq("session_token", sessionToken).eq("stage", 2).maybeSingle(),
      ]);

      if (!cand) return jsonRes(req, { ok: false, error: "Kandidat tidak ditemukan." }, 404);
      if (!sess || sess.candidate_code !== candCode) return jsonRes(req, { ok: false, error: "Sesi Tahap 2 tidak valid untuk kandidat ini." }, 403);
      if (sess.status !== "in_progress") return jsonRes(req, { ok: false, error: "Sesi Tahap 2 ini sudah disubmit." }, 409);

      const now = Date.now();
      const startedMs = new Date(sess.started_at).getTime();
      const expiresMs = new Date(sess.expires_at).getTime();
      const durationSec = Math.max(1, Math.round((now - startedMs) / 1000));
      const limitSec = Math.max(60, Math.round((expiresMs - startedMs) / 1000));

      if (now > expiresMs + 90_000) {
        await db.from("recruitment_exam_sessions").update({ status: "expired", duration_sec: durationSec }).eq("id", sess.id);
        return jsonRes(req, { ok: false, error: "Waktu ujian Tahap 2 telah habis melewati batas toleransi pengiriman." }, 408);
      }

      const qIds: string[] = Array.isArray(sess.question_ids) ? sess.question_ids : [];
      const optMap: Record<string, Record<string, string>> = (sess.option_order_map && typeof sess.option_order_map === "object") ? sess.option_order_map : {};

      const [{ data: qRows }, { data: divRow }] = await Promise.all([
        db.from("recruitment_questions").select("id, category, prompt, options, explanation, points, critical_penalty").in("id", qIds),
        db.from("recruitment_divisions").select("*").eq("code", cand.assigned_division_code).maybeSingle(),
      ]);

      const ansMap = new Map<string, string>();
      for (const a of answersArr) {
        if (a && a.question_id && a.option_id) ansMap.set(String(a.question_id), String(a.option_id).toUpperCase());
      }

      let earned = 0;
      let maxPts = 0;
      let penaltyTotal = 0;
      let catastrophicCount = 0;
      const review: Array<{ question_id: string; category: string; is_correct: boolean; catastrophic_error: boolean; penalty: number; explanation: string }> = [];

      for (const q of (qRows || []) as RawQuestion[]) {
        const displayChoice = ansMap.get(q.id) || "";
        const canonicalId = (optMap[q.id] && optMap[q.id][displayChoice]) || displayChoice;
        const pickedOpt = (q.options || []).find((o) => String(o.id) === canonicalId);
        const isCorrect = Boolean(pickedOpt?.is_correct);
        const isCatastrophic = Boolean(pickedOpt?.is_catastrophic);
        const pts = Number(q.points || 10);
        const pen = isCatastrophic ? Number(q.critical_penalty || 5) : 0;

        maxPts += pts;
        if (isCorrect) earned += pts;
        if (isCatastrophic) {
          catastrophicCount += 1;
          penaltyTotal += pen;
        }

        review.push({
          question_id: q.id,
          category: q.category,
          is_correct: isCorrect,
          catastrophic_error: isCatastrophic,
          penalty: pen,
          explanation: q.explanation || "",
        });
      }

      const rawPct = maxPts > 0 ? Math.round((earned / maxPts) * 100) : 0;
      const stage2QuizScore = Math.max(0, Math.min(100, rawPct - penaltyTotal));
      const minPass = Number(divRow?.min_stage2_score || 75);
      const isTrading = cand.assigned_track === "trading_sim";
      const existingSim = cand.stage2_sim_score !== null && cand.stage2_sim_score !== undefined ? Number(cand.stage2_sim_score) : null;

      let combinedScore = stage2QuizScore;
      let finalStatus = stage2QuizScore >= minPass ? "stage2_passed_interview" : "rejected_stage2";
      if (isTrading) {
        if (existingSim !== null) {
          combinedScore = Math.round(stage2QuizScore * 0.5 + existingSim * 0.5);
          finalStatus = combinedScore >= minPass && stage2QuizScore >= minPass - 5 ? "stage2_passed_interview" : "rejected_stage2";
        } else {
          finalStatus = stage2QuizScore >= minPass ? "ready_for_trading_sim" : "rejected_stage2";
        }
      }

      const antiCheat = evaluateAntiCheat(durationSec, Math.min(90, qIds.length * 8), limitSec, telemetry);
      const prevFlags = (cand.anti_cheat_flags && typeof cand.anti_cheat_flags === "object") ? cand.anti_cheat_flags : {};

      await db
        .from("recruitment_exam_sessions")
        .update({
          submitted_at: new Date().toISOString(),
          duration_sec: durationSec,
          tab_switches: antiCheat.tab_switches,
          copy_events: antiCheat.copy_events,
          paste_events: antiCheat.paste_events,
          integrity_flags: antiCheat.flags,
          status: "submitted",
        })
        .eq("id", sess.id);

      const { data: updated, error: uErr } = await db
        .from("recruitment_candidates")
        .update({
          stage2_quiz_score: stage2QuizScore,
          stage2_combined_score: combinedScore,
          stage2_answers: review.map(({ explanation: _e, ...rest }) => rest),
          stage2_session_id: sess.id,
          final_status: finalStatus,
          anti_cheat_flags: { ...prevFlags, stage2: antiCheat, critical_errors: catastrophicCount, critical_penalty_total: penaltyTotal },
          updated_at: new Date().toISOString(),
        })
        .eq("candidate_code", candCode)
        .select("*")
        .single();

      if (uErr) return jsonRes(req, { ok: false, error: uErr.message }, 500);

      return jsonRes(req, {
        ok: true,
        candidate: updated,
        raw_quiz_score: rawPct,
        critical_errors: catastrophicCount,
        critical_penalty_total: penaltyTotal,
        stage2_quiz_score: stage2QuizScore,
        stage2_combined_score: combinedScore,
        min_stage2_score: minPass,
        passed_stage2: stage2QuizScore >= minPass,
        requires_trading_sim: isTrading && stage2QuizScore >= minPass && existingSim === null,
        anti_cheat: { risk_level: antiCheat.risk_level, duration_sec: antiCheat.duration_sec },
        review,
      });
    }

    // 8. TRADING SIM SUBMIT (Preserved for Investment & Trading Divisions)
    if (req.method === "POST" && sub === "trading-sim/submit") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const candCode = b.candidate_code ? String(b.candidate_code).trim().toUpperCase() : null;
      const simScore = Math.max(0, Math.min(100, Math.round(Number(b.score ?? b.sim_score ?? 0))));

      const { data: run, error: rErr } = await db
        .from("trading_sim_runs")
        .insert({
          candidate_code: candCode,
          asset_symbol: String(b.asset_symbol || "BBCA.JK"),
          final_equity_idr: Number(b.final_equity_idr ?? b.ending_equity_idr ?? 100000000),
          return_pct: Number(b.return_pct || 0),
          max_drawdown_pct: Number(b.max_drawdown_pct || 0),
          score: simScore,
        })
        .select("*")
        .single();

      if (rErr) return jsonRes(req, { ok: false, error: rErr.message }, 500);

      let updatedCand: any = null;
      if (candCode) {
        const { data: cand } = await db.from("recruitment_candidates").select("*").eq("candidate_code", candCode).maybeSingle();
        if (cand && cand.assigned_track === "trading_sim" && cand.integrity_passed !== false) {
          const { data: divRow } = await db.from("recruitment_divisions").select("min_stage2_score").eq("code", cand.assigned_division_code).maybeSingle();
          const minPass = Number(divRow?.min_stage2_score || 75);
          const qScore = Number(cand.stage2_quiz_score ?? 0);
          const combined = cand.stage2_quiz_score !== null ? Math.round(qScore * 0.5 + simScore * 0.5) : simScore;
          const status = cand.stage2_quiz_score !== null
            ? (combined >= minPass && qScore >= minPass - 5 ? "stage2_passed_interview" : "rejected_stage2")
            : cand.final_status;
          const { data: u } = await db
            .from("recruitment_candidates")
            .update({
              stage2_sim_score: simScore,
              stage2_combined_score: combined,
              final_status: status,
              updated_at: new Date().toISOString(),
            })
            .eq("candidate_code", candCode)
            .select("*")
            .single();
          updatedCand = u;
        }
      }
      return jsonRes(req, { ok: true, run, candidate: updatedCand });
    }

    // 9. CANDIDATE SCORECARD LOOKUP
    if (req.method === "GET" && sub === "candidate") {
      const code = (url.searchParams.get("code") || "").trim().toUpperCase();
      if (!code) return jsonRes(req, { ok: false, error: "Parameter ?code=CAND-... wajib diisi." }, 400);
      const { data: cand, error } = await db
        .from("recruitment_candidates")
        .select("candidate_code, full_name, applicant_type, stage1_score, stage1_cluster_scores, primary_division_code, primary_division_status, assigned_division_code, assigned_track, waitlist_division_code, routing_note, stage2_quiz_score, stage2_sim_score, stage2_combined_score, final_status, integrity_passed, recommended_grade, competency_profile, created_at, updated_at")
        .eq("candidate_code", code)
        .maybeSingle();
      if (error || !cand) return jsonRes(req, { ok: false, error: `Kandidat '${code}' tidak ditemukan.` }, 404);
      const { data: divRow } = cand.assigned_division_code
        ? await db.from("recruitment_divisions").select("*").eq("code", cand.assigned_division_code).maybeSingle()
        : { data: null };
      return jsonRes(req, { ok: true, candidate: cand, assigned_division: divRow });
    }

    // 10. ADMIN HR ROUTES (SSO Pemilik / Manajemen ONLY)
    const ctx = await resolveSession(req);
    if (!ctx?.isAdmin) {
      return jsonRes(req, { ok: false, error: "Login Admin HR SSO (Pemilik/Manajemen) diperlukan." }, 401);
    }

    if (req.method === "GET" && sub === "admin/dashboard") {
      const [cRes, dRes] = await Promise.all([
        db.from("recruitment_candidates").select("*").order("created_at", { ascending: false }).limit(150),
        db.from("recruitment_divisions").select("*").order("code"),
      ]);
      return jsonRes(req, { ok: true, candidates: cRes.data || [], divisions: dRes.data || [] });
    }

    if (req.method === "POST" && sub === "admin/decision") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const code = String(b.candidate_code || "").trim().toUpperCase();
      const candId = String(b.candidate_id || "").trim();
      if (!code && !candId) return jsonRes(req, { ok: false, error: "candidate_code atau candidate_id wajib diisi." }, 400);
      const patch: Record<string, unknown> = {
        final_status: String(b.final_status || "hired"),
        hr_notes: b.hr_notes ? String(b.hr_notes) : null,
        reviewed_by: ctx.user.id,
        updated_at: new Date().toISOString(),
      };
      if (b.assigned_division_code) {
        const divCode = String(b.assigned_division_code).trim().toUpperCase();
        const { data: d } = await db.from("recruitment_divisions").select("code, stage2_track").eq("code", divCode).maybeSingle();
        if (d) {
          patch.assigned_division_code = d.code;
          patch.assigned_track = d.stage2_track;
        }
      }
      const q = db.from("recruitment_candidates").update(patch);
      const { data, error } = await (candId ? q.eq("id", candId) : q.eq("candidate_code", code)).select("*").single();
      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, candidate: data });
    }

    if (req.method === "POST" && sub === "admin/quota") {
      const b = await req.json().catch(() => ({})) as Record<string, unknown>;
      const code = String(b.code || "").trim().toUpperCase();
      if (!code) return jsonRes(req, { ok: false, error: "code divisi wajib diisi." }, 400);
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (b.quota_total !== undefined) patch.quota_total = Math.max(0, Number(b.quota_total));
      if (b.quota_filled !== undefined) patch.quota_filled = Math.max(0, Number(b.quota_filled));
      if (b.status !== undefined && ["open", "waitlist", "closed"].includes(String(b.status))) patch.status = String(b.status);
      if (b.min_stage1_score !== undefined) patch.min_stage1_score = Math.max(50, Math.min(95, Number(b.min_stage1_score)));
      if (b.min_stage2_score !== undefined) patch.min_stage2_score = Math.max(50, Math.min(95, Number(b.min_stage2_score)));
      const { data, error } = await db.from("recruitment_divisions").update(patch).eq("code", code).select("*").single();
      if (error) return jsonRes(req, { ok: false, error: error.message }, 500);
      return jsonRes(req, { ok: true, division: data });
    }

    return jsonRes(req, { ok: false, error: `Route /career tidak dikenal: ${req.method} /${sub}` }, 404);
  } catch (err) {
    return jsonRes(req, { ok: false, error: err instanceof Error ? err.message : "Internal career engine error" }, 500);
  }
});
