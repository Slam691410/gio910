#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ron-6 final patch (idempoten) untuk site/ + github/.

1) Suntik guard interceptor snapshot (tools/gio_snapshot_guard.js) ke semua
   halaman HTML yang memakai fetch/XHR/rest/v1 atau bermarker speech/rw.
2) Edit string "kuota" HANYA pada daftar yang disetujui:
   - speech K_RULES + K_MSG (hanya file speech yang diizinkan)
   - index.html (di luar blok speech)
   - gio-db-sinkron.js, gio-dokumen-register.js, kai-ssot.js, go/index.html
3) Mirror site/assets/gio-snapshot.json -> github/assets/gio-snapshot.json
4) sw.js: tambah snapshot ke PRECACHE + bump CACHE_NAME suffix -> -snap1
"""
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
GITHUB = os.path.join(ROOT, "github")
GUARD_PATH = os.path.join(ROOT, "tools", "gio_snapshot_guard.js")
MARK = 'data-gio-snap="1"'

SPEECH_RULE_OLD = '[/HTTP\\s*402|Payment required|DEPLOYMENT_DISABLED/gi,"layanan data sedang nonaktif sementara (kuota/billing penyedia)"]'
SPEECH_RULE_NEW = '[/HTTP\\s*402|Payment required|DEPLOYMENT_DISABLED/gi,"layanan data sedang nonaktif sementara"]'
SPEECH_MSG_OLD = 'return "Layanan data sedang nonaktif sementara karena kuota/billing penyedia. Data tersimpan tetap bisa dibuka.";'
SPEECH_MSG_NEW = 'return "Layanan data sedang nonaktif sementara. Data tersimpan tetap bisa dibuka.";'
INDEX_402_OLD = 'if(/HTTP 402|Payment required/i.test(s))return "Layanan data sedang dinonaktifkan sementara oleh penyedia (kuota/billing). Coba lagi nanti.";'
INDEX_402_NEW = 'if(/HTTP 402|Payment required/i.test(s))return "Layanan data sedang dinonaktifkan sementara. Coba lagi nanti.";'

ASSET_KUOTA = {
    "assets/gio-db-sinkron.js": [
        ("(mis. kuota egress) -> isi statis tetap dipakai",
         "(mis. data live tidak terjangkau) -> isi statis tetap dipakai"),
        ('"DB aauk ● statis — sinkron menunggu kuota egress"',
         '"DB aauk ● statis — data live menunggu sinkron"'),
        ("data live menunggu sinkron DB aauk (kuota egress).",
         "data live menunggu sinkron DB aauk; snapshot statis tetap tersedia."),
    ],
    "assets/gio-dokumen-register.js": [
        ("(kuota/egress/offline)", "(offline)"),
    ],
    "assets/kai-ssot.js": [
        ("(mis. 402 kuota egress)", "(mis. data live tidak terjangkau)"),
    ],
}
GO_KUOTA_OLD = "Gagal (mis. kuota egress) -> daftar statis di atas tetap dipakai."
GO_KUOTA_NEW = "Gagal (mis. data live tidak terjangkau) -> daftar statis di atas tetap dipakai."

st = {"inject": 0, "skip_has": 0, "skip_stub": 0, "kuota_speech": 0,
      "kuota_index": 0, "kuota_asset": 0, "kuota_go": 0, "sw": 0,
      "odd": []}


def rd(p):
    with open(p, encoding="utf-8", errors="surrogateescape") as f:
        return f.read()


def wr(p, s):
    with open(p, "w", encoding="utf-8", errors="surrogateescape") as f:
        f.write(s)


def guard_snippet(guard_js):
    return "<script " + MARK + ">" + guard_js + "</script>"


def is_stub(s):
    return len(s) < 2000 and re.search(r'http-equiv=["\']?refresh', s[:1200], re.I)


def kuota_speech_allowed(p):
    rel = os.path.relpath(p, ROOT).replace("\\", "/")
    name = os.path.basename(rel)
    forbidden = {
        "kai-app.js", "kai-mitigasi-data.js", "kai-gas-templates.js",
        "kai-enhancements.js", "kendali.html", "pusat-kendali.html",
        "parameter.html", "rcos.html", "ekosistem.html",
    }
    if name in forbidden or "/kendali/" in rel:
        return False
    return True


def needs_guard(s):
    if "<!--gio-speech-v1-->" in s or "<!--gio-rw-v10-->" in s:
        return True
    return bool(re.search(r"\bfetch\s*\(|XMLHttpRequest|rest/v1", s))


def inject_guard(s, snippet):
    """Kembalikan (s_baru, ok)."""
    if MARK in s:
        st["skip_has"] += 1
        # Perbarui salinan inline jika sumber guard berubah; jangan duplikat.
        pat = re.compile(r'<script data-gio-snap="1">.*?</script>', re.S)
        ns, n = pat.subn(lambda _m: snippet, s, count=1)
        if n:
            return ns, True
        return s, True
    # 1) rw marker: tepat setelah script rw pertama
    i = s.find("<!--gio-rw-v10-->")
    if i > -1 and i < 5000:
        k = s.find("</script>", i)
        if k > -1:
            k += len("</script>")
            return s[:k] + snippet + s[k:], True
    # 2) speech marker (di dalam <head>)
    if "<!--gio-speech-v1-->" in s:
        m = re.search(r"<head\b[^>]*>", s[:4000], re.I)
        if m:
            return s[:m.end()] + snippet + s[m.end():], True
    # 3) <head> biasa
    m = re.search(r"<head\b[^>]*>", s[:6000], re.I)
    if m:
        return s[:m.end()] + snippet + s[m.end():], True
    # 4) <html> tanpa head
    m = re.search(r"<html\b[^>]*>", s[:2000], re.I)
    if m:
        return s[:m.end()] + snippet + s[m.end():], True
    return s, False


def main():
    guard_js = rd(GUARD_PATH).strip()
    snippet = guard_snippet(guard_js)

    for base in (SITE, GITHUB):
        for root, dirs, files in os.walk(base):
            dirs[:] = [d for d in dirs if d not in ("node_modules", "dist-vercel", ".git")]
            for fn in sorted(files):
                if not fn.endswith((".html", ".htm")):
                    continue
                p = os.path.join(root, fn)
                s = rd(p)
                orig = s

                # --- guard injection ---
                if is_stub(s):
                    st["skip_stub"] += 1
                elif needs_guard(s):
                    ns, ok = inject_guard(s, snippet)
                    if ok and ns != s:
                        s = ns
                        st["inject"] += 1
                    elif not ok:
                        st["odd"].append(p)
                # --- kuota strings ---
                if "<!--gio-speech-v1-->" in s and kuota_speech_allowed(p):
                    n0 = s.count(SPEECH_RULE_OLD) + s.count(SPEECH_MSG_OLD)
                    if n0:
                        s = s.replace(SPEECH_RULE_OLD, SPEECH_RULE_NEW).replace(SPEECH_MSG_OLD, SPEECH_MSG_NEW)
                        st["kuota_speech"] += 1
                if (os.path.basename(p) == "index.html"
                        and os.path.dirname(p) in (SITE, GITHUB)
                        and s.count(INDEX_402_OLD)):
                    s = s.replace(INDEX_402_OLD, INDEX_402_NEW)
                    st["kuota_index"] += 1
                if (os.path.basename(p) == "index.html"
                        and os.path.basename(os.path.dirname(p)) == "go"
                        and s.count(GO_KUOTA_OLD)):
                    s = s.replace(GO_KUOTA_OLD, GO_KUOTA_NEW)
                    st["kuota_go"] += 1

                if s != orig:
                    wr(p, s)

    # --- asset kuota ---
    for rel, reps in ASSET_KUOTA.items():
        for base in (SITE, GITHUB):
            p = os.path.join(base, rel)
            if not os.path.exists(p):
                continue
            s = rd(p)
            o = s
            for a, b in reps:
                s = s.replace(a, b)
            if s != o:
                wr(p, s)
                st["kuota_asset"] += 1

    # --- mirror snapshot + guard asset ---
    src = os.path.join(SITE, "assets", "gio-snapshot.json")
    dst = os.path.join(GITHUB, "assets", "gio-snapshot.json")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copyfile(src, dst)
    for base in (SITE, GITHUB):
        asset_dir = os.path.join(base, "assets")
        os.makedirs(asset_dir, exist_ok=True)
        shutil.copyfile(GUARD_PATH, os.path.join(asset_dir, "gio-fallback.js"))

    # --- sw.js ---
    OLD_CACHE = "gio910-rcos-v854-organisasi-20261230-speech1"
    NEW_CACHE = "gio910-rcos-v854-organisasi-20261230-snap1"
    for base, snap_url in ((SITE, "https://raw.githack.com/Slam691410/gio910/main/site/assets/gio-snapshot.json"),
                           (GITHUB, "/assets/gio-snapshot.json")):
        p = os.path.join(base, "sw.js")
        if not os.path.exists(p):
            continue
        s = rd(p)
        o = s
        s = s.replace(OLD_CACHE, NEW_CACHE)
        if snap_url not in s:
            m = re.search(r"const PRECACHE = \[(.*?)\];", s, re.S)
            if m:
                inner = m.group(1).rstrip()
                s = s[:m.start()] + "const PRECACHE = [" + inner + ", '" + snap_url + "'];" + s[m.end():]
        if s != o:
            wr(p, s)
            st["sw"] += 1

    print("inject:", st["inject"], "skip_has:", st["skip_has"], "skip_stub:", st["skip_stub"])
    print("kuota: speech", st["kuota_speech"], "index", st["kuota_index"],
          "asset", st["kuota_asset"], "go", st["kuota_go"])
    print("sw:", st["sw"], "snapshot mirrored:", os.path.getsize(dst))
    if st["odd"]:
        print("ODD (no anchor):", st["odd"])


if __name__ == "__main__":
    main()
