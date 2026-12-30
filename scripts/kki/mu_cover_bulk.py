#!/usr/bin/env python3
"""
Cover + description MangaUpdates bulk fetch for KKI archive entries via
the official MangaUpdates REST API v1 (https://api.mangaupdates.com/v1/series/{id}).

Upgraded from HTML scraping (which suffered 100% 429 blocks) to the public
API v1 while preserving CLI compatibility with scripts/sync-kki.py.
"""

import argparse
import json
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
KKI_DIR = REPO / "scripts" / "kki"
ARCHIVE_JSON = REPO / "src" / "data" / "kki-archive.json"

sys.path.insert(0, str(KKI_DIR))
from url_utils import sanitize_mu_url, extract_mu_series_id
from mu_enrich import fetch_mu_api

stop_event = threading.Event()
save_lock = threading.Lock()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--retry-blocked", action="store_true")
    ap.add_argument("--retry-failed", action="store_true")
    ap.add_argument("--fill-descriptions", action="store_true",
                    help="Also fetch entries that have a pranalaCover but still lack MU cover/description")
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--delay", type=float, default=0.35)
    args = ap.parse_args()

    entries = json.load(open(ARCHIVE_JSON, encoding="utf-8"))

    def needs_mu(e):
        mu = e.get("mu") or {}
        if mu.get("status") == "ok" and mu.get("cover") and mu.get("descriptionEn"):
            return False
        if not args.fill_descriptions and (mu.get("cover") or e.get("pranalaCover")):
            return False
        return True

    pending = []
    for e in entries:
        clean_url = sanitize_mu_url(e.get("mangaupdatesUrl"))
        if not clean_url:
            if e.get("mangaupdatesUrl"):
                e["mangaupdatesUrl"] = None
            continue
        e["mangaupdatesUrl"] = clean_url
        if not needs_mu(e):
            continue
        status = (e.get("mu") or {}).get("status")
        if status == "invalid-url":
            continue
        if status in ("fetch-failed", "parse-empty") and not args.retry_failed:
            continue
        if status == "blocked" and not args.retry_blocked:
            continue
        mu_id = extract_mu_series_id(clean_url)
        if not mu_id:
            continue
        pending.append((e, mu_id))

    if not args.all and args.limit:
        pending = pending[: args.limit]
    print(f"pending MU-API entries: {len(pending)}", flush=True)
    if not pending:
        return 0

    done = {"ok": 0, "miss": 0, "blocked": 0}
    counter = {"n": 0}

    def save():
        with save_lock:
            with open(ARCHIVE_JSON, "w", encoding="utf-8") as f:
                json.dump(entries, f, ensure_ascii=False, indent=1)

    def work(pair):
        e, mu_id = pair
        if stop_event.is_set():
            return
        status, parsed = fetch_mu_api(mu_id)
        if status == "blocked":
            stop_event.set()
            e["mu"] = {"status": "blocked", "fetchedAt": time.strftime("%Y-%m-%d")}
            done["blocked"] += 1
            print("  !! 429 from MangaUpdates API — stopping gracefully", flush=True)
            return
        mu = e.setdefault("mu", {})
        if status == "ok" and (parsed.get("cover") or parsed.get("description_en")):
            if parsed.get("cover"):
                mu["cover"] = parsed["cover"]
            if parsed.get("description_en"):
                mu["descriptionEn"] = parsed["description_en"]
            mu["status"] = "ok"
            done["ok"] += 1
        elif status == "ok":
            mu["status"] = "parse-empty"
            done["miss"] += 1
        else:
            mu["status"] = mu.get("status") or "fetch-failed"
            done["miss"] += 1
        mu["fetchedAt"] = time.strftime("%Y-%m-%d")
        with save_lock:
            counter["n"] += 1
            n = counter["n"]
        if n % 40 == 0:
            save()
            print(f"  ... {n}/{len(pending)} (ok={done['ok']} miss={done['miss']})", flush=True)
        time.sleep(args.delay)

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
        list(ex.map(work, pending))
    save()
    print(f"done: ok={done['ok']} miss={done['miss']} blocked={done['blocked']} of {len(pending)}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
