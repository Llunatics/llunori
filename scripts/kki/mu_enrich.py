#!/usr/bin/env python3
"""
MangaUpdates enrichment for KKI archive entries and active catalog enrichment.

Uses the official MangaUpdates REST API v1 (https://api.mangaupdates.com/v1/series/{id})
as the primary source — avoiding HTML scraping 429 blocks that previously left
0/2,322 KKI archive entries enriched — while preserving backwards-compatible
CLI flags for scripts/sync-kki.py.

Capabilities:
1. Decodes modern base36 URLs (/series/<base36>/<slug>) and legacy ?id=<num>
   URLs into official API v1 series IDs via extract_mu_series_id().
2. Cleans BBCode/HTML markup from MangaUpdates descriptions.
3. Polite rate limiting with Retry-After backoff + 3-strike 429 circuit breaker.
4. Incremental saves every 25 entries.
5. Optional `--enrich-catalog` mode that also enriches src/data/kki-enrichment.json
   (active catalog series) with `muCover` and `muDescriptionEn` so books/series
   missing Gramedia covers or synopses automatically gain MangaUpdates data.
"""

import argparse
import hashlib
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import urllib.error
from pathlib import Path
from html import unescape

REPO = Path(__file__).resolve().parents[2]
KKI_DIR = REPO / "scripts" / "kki"
DATA_DIR = REPO / "src" / "data"
ARCHIVE_JSON = DATA_DIR / "kki-archive.json"
ENRICHMENT_JSON = DATA_DIR / "kki-enrichment.json"
TRANSLATION_CACHE = KKI_DIR / "kki-translations.json"

sys.path.insert(0, str(KKI_DIR))
from url_utils import sanitize_mu_url, extract_mu_series_id

API_BASE = "https://api.mangaupdates.com/v1/series"
API_UA = "Llunori-Catalog-Sync/1.0 (+https://github.com/Llunatics/nuvellite)"
HTML_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
           "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
DEFAULT_DELAY_S = 0.25
MAX_CONSECUTIVE_429 = 3


def clean_mu_description(raw: str | None) -> str | None:
    """Clean MangaUpdates API/HTML description text into plain readable prose."""
    if not raw or not isinstance(raw, str):
        return None
    text = unescape(raw)
    # Remove spoiler blocks and BBCode tags
    text = re.sub(r"\[spoiler\].*?\[/spoiler\]", "", text, flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r"\[url=[^\]]*\](.*?)\[/url\]", r"\1", text, flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r"\[/?(?:b|i|u|s|quote|center|hr|list|\*|color=[^\]]*|size=[^\]]*)\]", "", text, flags=re.IGNORECASE)
    text = re.sub(r"<br\s*/?>", "\n", text, flags=re.IGNORECASE)
    text = re.sub(r"<[^>]+>", "", text)
    # Strip Markdown links: drop trailing link-only lines like "[Official English](https://...)"
    # and convert inline "[text](https://...)" to plain "text"
    text = re.sub(r"\n\s*\[[^\]]+\]\(https?://[^)]+\)\s*$", "", text, flags=re.MULTILINE)
    text = re.sub(r"\[([^\]]+)\]\(https?://[^)]+\)", r"\1", text)
    # Remove trailing wiki/meta footnotes (e.g. "---\n**Links:**..." or "(Source: ...)")
    text = re.split(r"\n\s*(?:-{3,}|\*{2,}\s*(?:Links?|Notes?|Original|Webtoon|Awards?|Winner))", text, maxsplit=1, flags=re.IGNORECASE)[0]
    text = re.sub(r"\s*\((?:Source|From):[^)]*\)\s*$", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*\[[^\]]{1,40}\]\s*$", "", text)
    text = re.sub(r"\*{1,2}([^*\n]+)\*{1,2}", r"\1", text)
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(text) < 20:
        return None
    return text


def fetch_mu_api(series_id: int, timeout: int = 20) -> tuple[str, dict]:
    """
    Fetch cover + description from the official MangaUpdates API v1.
    Returns (status, payload):
      - ("ok", {"cover": str|None, "description_en": str|None})
      - ("blocked", {}) on persistent 429
      - ("not-found", {}) on 404
      - ("failed", {}) on other network/parse errors
    """
    url = f"{API_BASE}/{series_id}"
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": API_UA,
                "Accept": "application/json",
            })
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if resp.status != 200:
                    return ("failed", {})
                data = json.loads(resp.read().decode("utf-8", errors="replace"))
            img = (data.get("image") or {}).get("url") or {}
            cover = (img.get("original") or img.get("thumb") or "").strip() or None
            desc = clean_mu_description(data.get("description"))
            return ("ok", {"cover": cover, "description_en": desc})
        except urllib.error.HTTPError as e:
            if e.code == 429:
                retry_after = 0
                try:
                    retry_after = min(int(e.headers.get("Retry-After", "5")), 15)
                except Exception:
                    retry_after = 5
                if attempt == 0:
                    time.sleep(max(retry_after, 3))
                    continue
                return ("blocked", {})
            if e.code == 404:
                return ("not-found", {})
            return ("failed", {})
        except Exception:
            return ("failed", {})
    return ("failed", {})


def search_mu_api(title: str, timeout: int = 20) -> dict | None:
    """
    Search MangaUpdates API v1 by title for catalog series lacking a mangaupdatesUrl.
    Returns {"series_id": int, "url": str, "cover": str|None, "description_en": str|None}
    only on a high-confidence normalized title match.
    """
    clean_q = re.sub(r"\s*\((?:novel|manga|bind up|complete|edition)\)\s*", " ", title, flags=re.IGNORECASE).strip()
    if not clean_q or len(clean_q) < 3:
        return None
    body = json.dumps({"search": clean_q, "perpage": 5}).encode("utf-8")
    req = urllib.request.Request(
        f"{API_BASE}/search",
        data=body,
        method="POST",
        headers={
            "User-Agent": API_UA,
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="replace"))
    except Exception:
        return None

    def norm(s: str) -> str:
        return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()

    target = norm(clean_q)
    for item in data.get("results") or []:
        rec = item.get("record") or {}
        rec_title = norm(rec.get("title") or "")
        if not rec_title:
            continue
        if rec_title == target or target in rec_title or rec_title in target:
            sid = rec.get("series_id")
            if not sid:
                continue
            status, detail = fetch_mu_api(int(sid), timeout=timeout)
            if status == "ok" and (detail.get("cover") or detail.get("description_en")):
                return {
                    "series_id": int(sid),
                    "url": rec.get("url") or f"https://www.mangaupdates.com/series.html?id={sid}",
                    "cover": detail.get("cover"),
                    "description_en": detail.get("description_en"),
                }
    return None


def translate_id(text_en: str, cache: dict) -> str | None:
    key = hashlib.sha1(text_en.encode("utf-8")).hexdigest()[:16]
    if key in cache:
        return cache[key]["id"]

    sentences = re.split(r"(?<=[.!?])\s+", text_en)
    chunks, cur = [], ""
    for s in sentences:
        if len(cur) + len(s) + 1 > 400:
            if cur:
                chunks.append(cur)
            cur = s[:400]
        else:
            cur = (cur + " " + s).strip() if cur else s
    if cur:
        chunks.append(cur)

    out_parts = []
    try:
        for c in chunks:
            q = urllib.parse.quote(c)
            url = f"https://api.mymemory.translated.net/get?q={q}&langpair=en|id"
            req = urllib.request.Request(url, headers={"User-Agent": HTML_UA})
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if str(data.get("responseStatus")) != "200":
                raise RuntimeError(f"MyMemory status {data.get('responseStatus')}")
            translated = data["responseData"]["translatedText"]
            if "MYMEMORY WARNING" in translated or not translated.strip():
                raise RuntimeError("MyMemory quota warning/empty")
            out_parts.append(translated)
            time.sleep(1.0)
    except Exception as e:
        print(f"  translate skipped: {e}", file=sys.stderr)
        return None

    translated = " ".join(out_parts)
    cache[key] = {"en": text_en[:500], "id": translated,
                  "translatedAt": time.strftime("%Y-%m-%d")}
    return translated


def save_archive_state(archive, cache):
    with open(ARCHIVE_JSON, "w", encoding="utf-8") as f:
        json.dump(archive, f, ensure_ascii=False, indent=1)
    with open(TRANSLATION_CACHE, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False, indent=1)


def enrich_catalog_enrichment(cache: dict, delay: float, skip_translate: bool, limit: int = 0) -> int:
    """Enrich active catalog series in kki-enrichment.json with MU cover + description."""
    if not ENRICHMENT_JSON.exists():
        print("kki-enrichment.json not found — skipping catalog enrichment")
        return 0

    enrichment = json.load(open(ENRICHMENT_JSON, encoding="utf-8"))
    pending = []
    for sid, entry in enrichment.items():
        if not isinstance(entry, dict):
            continue
        mu_url = sanitize_mu_url(entry.get("mangaupdatesUrl"))
        if not mu_url:
            continue
        entry["mangaupdatesUrl"] = mu_url
        if entry.get("muCover") and entry.get("muDescriptionEn"):
            continue
        mu_id = extract_mu_series_id(mu_url)
        if mu_id:
            pending.append((sid, entry, mu_id))

    if limit:
        pending = pending[:limit]

    print(f"catalog enrichment pending: {len(pending)}", flush=True)
    ok = blocked = failed = consecutive_429 = 0

    for i, (sid, entry, mu_id) in enumerate(pending, 1):
        status, parsed = fetch_mu_api(mu_id)
        if status == "blocked":
            blocked += 1
            consecutive_429 += 1
            print(f"  [{i}/{len(pending)}] {sid} -> 429 blocked ({consecutive_429}/{MAX_CONSECUTIVE_429})", flush=True)
            if consecutive_429 >= MAX_CONSECUTIVE_429:
                print("  !! Circuit breaker triggered — stopping catalog MU enrichment gracefully.", flush=True)
                break
        elif status == "ok":
            consecutive_429 = 0
            if parsed.get("cover"):
                entry["muCover"] = parsed["cover"]
            if parsed.get("description_en"):
                entry["muDescriptionEn"] = parsed["description_en"]
                if not skip_translate and not entry.get("muDescriptionId"):
                    id_text = translate_id(parsed["description_en"], cache)
                    if id_text:
                        entry["muDescriptionId"] = id_text
            ok += 1
        else:
            consecutive_429 = 0
            failed += 1

        if i % 25 == 0:
            with open(ENRICHMENT_JSON, "w", encoding="utf-8") as f:
                json.dump(enrichment, f, ensure_ascii=False, indent=1)
            print(f"  ... catalog {i}/{len(pending)} (ok={ok} failed={failed})", flush=True)
        time.sleep(delay)

    with open(ENRICHMENT_JSON, "w", encoding="utf-8") as f:
        json.dump(enrichment, f, ensure_ascii=False, indent=1)
    with open(TRANSLATION_CACHE, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False, indent=1)
    print(f"catalog enrichment done: ok={ok} blocked={blocked} failed={failed}", flush=True)
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--retry-blocked", action="store_true")
    ap.add_argument("--retry-failed", action="store_true")
    ap.add_argument("--skip-translate", action="store_true")
    ap.add_argument("--delay", type=float, default=DEFAULT_DELAY_S)
    ap.add_argument("--enrich-catalog", action="store_true",
                    help="Also enrich src/data/kki-enrichment.json for active catalog series")
    ap.add_argument("--catalog-only", action="store_true",
                    help="Only enrich src/data/kki-enrichment.json (skip archive)")
    args = ap.parse_args()

    cache = json.load(open(TRANSLATION_CACHE, encoding="utf-8")) if TRANSLATION_CACHE.exists() else {}

    if args.enrich_catalog or args.catalog_only:
        enrich_catalog_enrichment(cache, args.delay, args.skip_translate, limit=args.limit if args.catalog_only else 0)
        if args.catalog_only:
            return 0

    if not ARCHIVE_JSON.exists():
        print("kki-archive.json not found — run build_archive.py first", file=sys.stderr)
        sys.exit(1)

    archive = json.load(open(ARCHIVE_JSON, encoding="utf-8"))

    pending = []
    invalid_cleaned = 0
    for e in archive:
        raw_url = e.get("mangaupdatesUrl")
        if not raw_url:
            continue
        clean_url = sanitize_mu_url(raw_url)
        if not clean_url:
            e["mangaupdatesUrl"] = None
            e["mu"] = {"status": "invalid-url", "fetchedAt": time.strftime("%Y-%m-%d")}
            invalid_cleaned += 1
            continue
        e["mangaupdatesUrl"] = clean_url
        mu = e.get("mu") or {}
        status = mu.get("status")
        if status == "ok" and mu.get("cover") and mu.get("descriptionEn"):
            continue
        if status == "invalid-url":
            continue
        if status == "blocked" and not args.retry_blocked:
            continue
        if status in ("fetch-failed", "parse-empty") and not args.retry_failed:
            continue
        mu_id = extract_mu_series_id(clean_url)
        if not mu_id:
            e["mu"] = {"status": "invalid-url", "fetchedAt": time.strftime("%Y-%m-%d")}
            invalid_cleaned += 1
            continue
        pending.append((e, mu_id))

    if invalid_cleaned:
        print(f"cleaned {invalid_cleaned} invalid MangaUpdates URLs")
        save_archive_state(archive, cache)

    if args.limit:
        pending = pending[:args.limit]
    elif not args.all:
        print(f"{len(pending)} pending. Use --limit N or --all.")
        return 0

    print(f"enriching {len(pending)} archive entries via MangaUpdates API v1...", flush=True)
    ok = blocked = failed = 0
    consecutive_429 = 0

    for i, (e, mu_id) in enumerate(pending, 1):
        status, parsed = fetch_mu_api(mu_id)
        if status == "blocked":
            e["mu"] = {"status": "blocked", "fetchedAt": time.strftime("%Y-%m-%d")}
            blocked += 1
            consecutive_429 += 1
            print(f"[{i}/{len(pending)}] {e['title'][:45]} -> 429 blocked ({consecutive_429}/{MAX_CONSECUTIVE_429})", flush=True)
            if consecutive_429 >= MAX_CONSECUTIVE_429:
                print("  !! Circuit breaker triggered (MangaUpdates API 429) — stopping MU step gracefully.", flush=True)
                break
        elif status != "ok":
            e["mu"] = {"status": "fetch-failed", "fetchedAt": time.strftime("%Y-%m-%d")}
            failed += 1
            consecutive_429 = 0
        else:
            consecutive_429 = 0
            existing_mu = e.get("mu") or {}
            mu = {"status": "ok", "fetchedAt": time.strftime("%Y-%m-%d")}
            cover = parsed.get("cover") or existing_mu.get("cover")
            desc_en = parsed.get("description_en") or existing_mu.get("descriptionEn")
            if cover:
                mu["cover"] = cover
            if desc_en:
                mu["descriptionEn"] = desc_en
                if existing_mu.get("descriptionId"):
                    mu["descriptionId"] = existing_mu["descriptionId"]
                elif not args.skip_translate:
                    id_text = translate_id(desc_en, cache)
                    if id_text:
                        mu["descriptionId"] = id_text
            if not cover and not desc_en:
                mu["status"] = "parse-empty"
                failed += 1
            else:
                ok += 1
            e["mu"] = mu

        if i % 25 == 0:
            save_archive_state(archive, cache)
            print(f"  ... archive {i}/{len(pending)} (ok={ok} failed={failed} blocked={blocked})", flush=True)
        time.sleep(args.delay)

    save_archive_state(archive, cache)
    print(f"done: ok={ok} blocked={blocked} failed={failed}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
