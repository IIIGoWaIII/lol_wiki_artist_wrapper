#!/usr/bin/env python3
"""
Builds data/wukong.json -- the Black Myth: Wukong still gallery.

Every record is one frame of a YouTube cutscene video, and the frame's position
is part of the record: `path` is the watch URL with a `&t=<seconds>` suffix, so
the viewer can jump back to the exact source frame. That provenance shape is
the idea taken from ImagineMore, not their images (those stay on their CDN).

ImagineMore's preview endpoint serves five records per call and rejects
pagination. Running it across a few `sort_by` values and search terms returns
the anonymous window: a floor, not the whole catalogue. The paywalled rest is
left alone.

Usage: python build_wukong.py [--refresh]
"""

from __future__ import annotations

import argparse
import hashlib
import itertools
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

import tagmerge

DATA_DIR = "data"
OUT_PATH = os.path.join(DATA_DIR, "wukong.json")
FRAMES_PATH = os.path.join(DATA_DIR, "wukong-frames.json")
CACHE_DIR = os.path.join(".cache", "wukong")
USER_AGENT = "lol-wiki-reference-wrapper/1.0 (local artist tool)"
API = "https://imaginemore.art/api/catalog-preview/search"
LIBRARY = "Game Art"
GAME = "Black Myth: Wukong"

# The preview endpoint ignores offset/page and 400s on them, so breadth comes
# from sort keys and search terms instead. Each call still caps at five rows.
SORTS = [None, "color:desc", "lighting:desc", "composition:desc", "subject:desc",
         "lighting:asc", "composition:asc", "subject:asc"]
SEARCHES = [None, "Wukong", "Black Myth", "monkey", "Journey to the West",
            "Wukong gameplay", "Wukong cutscene"]

# The API gives the game's studio and release year, not the video's. These three
# uploads are the ones the stills trace to, so their titles and clocks are
# recorded here rather than guessed.
VIDEOS = {
    "iv0FtPaZ2wo": {
        "t": "Black Myth Wukong Cutscenes Movie",
        "ch": "Just Game Cinnies",
        "len": "4h 29m",
        "up": "2025-03-11",
    },
    "pn_TAxebjl4": {
        "t": "The Beauty of Black Myth: Wukong",
        "ch": "DS Cinematics",
        "len": "4m 05s",
        "up": "2024-09-18",
    },
    "KOYi2YOozow": {
        "t": "The Beauty of Black Myth: Wukong | Flurdeh",
        "ch": "Flurdeh",
        "len": "3m 54s",
        "up": "2024-09-09",
    },
}

VID_RE = re.compile(r"[?&]v=([\w-]+)")
T_RE = re.compile(r"[?&]t=(\d+)")

REFRESH = False


def cache_path(url: str) -> str:
    name = hashlib.sha1(url.encode("utf-8")).hexdigest()[:20]
    return os.path.join(CACHE_DIR, name + ".json")


def http_json(url: str, retries: int = 4):
    cached = cache_path(url)
    if not REFRESH and os.path.exists(cached):
        with open(cached, encoding="utf-8") as f:
            return json.load(f)
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=45) as r:
                data = json.load(r)
            os.makedirs(CACHE_DIR, exist_ok=True)
            with open(cached, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
            return data
        except urllib.error.HTTPError as e:
            # A sort key the endpoint rejects is not worth retrying.
            if e.code == 400:
                return {}
            if attempt == retries - 1:
                raise
            time.sleep(3 * (attempt + 1))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            if attempt == retries - 1:
                raise
            print(f"  retry {attempt + 1}: {e}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    return {}


def harvest() -> dict[int, dict]:
    """Every distinct record the anonymous preview window gives, keyed by hash."""
    found: dict[int, dict] = {}
    seen: set[str] = set()
    calls = 0
    for sort, search in itertools.product(SORTS, SEARCHES):
        params = {"library": LIBRARY, "attribute_filters": json.dumps({"name==": GAME}, separators=(",", ":"))}
        if sort:
            params["sort_by"] = sort
        if search:
            params["search"] = search
        data = http_json(API + "?" + urllib.parse.urlencode(params))
        calls += 1
        for rec in data.get("preview_assets") or []:
            name = rec.get("name") or ""
            if "Wukong" not in name:
                continue
            key = rec.get("hash_") or str(rec.get("id"))
            if key in seen:
                continue
            seen.add(key)
            found[rec["id"]] = rec
        time.sleep(0.4)
    print(f"imagine more: {len(found)} distinct stills from {calls} preview calls")
    return found


def build(records: dict[int, dict]) -> tuple[list[dict], list[dict]]:
    by_video: dict[str, list[tuple[int, dict]]] = {}
    for rid, rec in records.items():
        path = rec.get("path") or ""
        m = VID_RE.search(path)
        if not m:
            print(f"  skip {rid}: no video id in {path!r}", file=sys.stderr)
            continue
        by_video.setdefault(m.group(1), []).append((rid, rec))

    # Biggest source first: that is the contact sheet a reader wants to read.
    order = sorted(by_video, key=lambda v: (-len(by_video[v]), v))
    groups: list[dict] = []
    items: list[dict] = []
    gidx = {vid: i for i, vid in enumerate(order)}
    for vid in order:
        meta = VIDEOS.get(vid, {"t": f"YouTube upload {vid}", "ch": "", "len": "", "up": ""})
        groups.append(
            {
                "t": meta["t"],
                "ch": meta["ch"],
                "len": meta["len"],
                "up": meta["up"],
                "vid": vid,
                "y": "2024",
                "u": f"https://www.youtube.com/watch?v={vid}",
            }
        )
        for rid, rec in sorted(by_video[vid], key=lambda pair: int(T_RE.search(pair[1]["path"]).group(1))):
            path = rec["path"]
            t = int(T_RE.search(path).group(1))
            db = rec.get("data_b") or {}
            items.append(
                {
                    "src": "game",
                    "f": gidx[vid],
                    "id": rec.get("hash_") or str(rid),
                    "name": (rec.get("name") or GAME).strip(),
                    "u": rec.get("imageUrlHighRes") or rec.get("imageUrl") or "",
                    "th": rec.get("imageUrl") or "",
                    "p": path,
                    "ts": t,
                    "y": (rec.get("date") or "").strip(),
                    "ar": round(float(rec.get("aspect_ratio") or 0), 2),
                    "blur": rec.get("blurhash") or "",
                    "c": (db.get("c") or [])[:5],
                    "col": db.get("sc") or None,
                }
            )
    return groups, items


def load_frames(path: str = FRAMES_PATH) -> tuple[list[dict], list[dict]]:
    """Stills extracted by extract_frames.py, if that pass has been run."""
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except (OSError, json.JSONDecodeError):
        return [], []
    return data.get("groups") or [], data.get("items") or []


def apply_tags(items: list[dict]) -> None:
    """Scene tags from tag_images.py survive a rebuild: they live in tags.json and
    are keyed the same way the reference board keys them."""
    scene = tagmerge.load()
    tagged = 0
    for it in items:
        tag = scene.get(f"ref:{it['src']}:{it['id']}")
        if tag:
            tagmerge.for_reference(it, tag)
            tagged += 1
    if tagged:
        print(f"scene tags: {tagged}/{len(items)} stills")


def write(groups: list[dict], items: list[dict]) -> None:
    meta = {
        "gen": time.strftime("%Y-%m-%d"),
        "label": GAME,
        "kind": "board",
        "note": "Frames from YouTube cutscene uploads. Local WebP frames were extracted at the recorded second; ImagineMore stills stay on their CDN. Studio and release year credited to Game Science / 2024.",
        "counts": {"game": len(items)},
        "sources": [["game", "Game stills", "frames from YouTube; local WebP and imaginemore.art"]],
    }
    os.makedirs(DATA_DIR, exist_ok=True)
    try:
        with open(OUT_PATH, encoding="utf-8") as f:
            old = json.load(f)
    except (OSError, json.JSONDecodeError):
        old = None
    if old and old.get("meta", {}).get("gen"):
        same = old.get("groups") == groups and old.get("items") == items and {
            k: v for k, v in old["meta"].items() if k != "gen"
        } == {k: v for k, v in meta.items() if k != "gen"}
        if same:
            meta["gen"] = old["meta"]["gen"]
    payload = {"meta": meta, "groups": groups, "items": items}
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    size = os.path.getsize(OUT_PATH) / 1e6
    print(f"wrote {OUT_PATH}: {len(items)} stills across {len(groups)} videos ({size:.2f} MB)")


def main():
    global REFRESH
    ap = argparse.ArgumentParser(description="Build the Black Myth: Wukong still gallery")
    ap.add_argument("--refresh", action="store_true", help="ignore the response cache and refetch")
    args = ap.parse_args()
    REFRESH = args.refresh
    frame_groups, frame_items = load_frames()
    imagine_groups, imagine_items = build(harvest())
    # The extracted cutscene frames lead the board; ImagineMore's stills are the
    # second set. `pri` lets the app keep that order when years tie.
    for g in frame_groups:
        g["pri"] = 0
    for g in imagine_groups:
        g["pri"] = 1
    offset = len(frame_groups)
    for it in imagine_items:
        it["f"] += offset
    seen = {it["id"] for it in frame_items}
    items = frame_items + [it for it in imagine_items if it["id"] not in seen]
    groups = frame_groups + imagine_groups
    apply_tags(items)
    write(groups, items)


if __name__ == "__main__":
    main()
