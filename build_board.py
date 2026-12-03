#!/usr/bin/env python3
"""
Builds data/<board>.json, a still gallery cut from YouTube uploads.

Every record is one frame of a video, and the frame's position is part of the
record: `p` is the watch URL with a `&t=<seconds>` suffix, so the viewer can jump
back to the exact source frame.

Wukong also merges ImagineMore's anonymous preview window. That endpoint serves
five records per call and rejects pagination, so breadth comes from sort keys
and search terms. The paywalled rest is left alone.

Usage: python build_board.py phantom [--refresh]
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

import boards
import tagmerge

DATA_DIR = boards.DATA_DIR
USER_AGENT = "lol-wiki-reference-wrapper/1.0 (local artist tool)"
API = "https://imaginemore.art/api/catalog-preview/search"

VID_RE = re.compile(r"[?&]v=([\w-]+)")
T_RE = re.compile(r"[?&]t=(\d+)")

REFRESH = False
CACHE_DIR = ""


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


def harvest(cfg: dict) -> dict[int, dict]:
    """Every distinct ImagineMore record the anonymous preview window gives, keyed by id."""
    im = cfg.get("imaginemore")
    if not im:
        return {}
    found: dict[int, dict] = {}
    seen: set[str] = set()
    calls = 0
    for sort, search in itertools.product(im["sorts"], im["searches"]):
        params = {"library": im["library"], "attribute_filters": json.dumps({"name==": im["name"]}, separators=(",", ":"))}
        if sort:
            params["sort_by"] = sort
        if search:
            params["search"] = search
        data = http_json(API + "?" + urllib.parse.urlencode(params))
        calls += 1
        for rec in data.get("preview_assets") or []:
            name = rec.get("name") or ""
            if im["name"].lower() not in name.lower():
                continue
            key = rec.get("hash_") or str(rec.get("id"))
            if key in seen:
                continue
            seen.add(key)
            found[rec["id"]] = rec
        time.sleep(0.4)
    print(f"imagine more: {len(found)} distinct stills from {calls} preview calls")
    return found


def build_imaginemore(cfg: dict, records: dict[int, dict]) -> tuple[list[dict], list[dict]]:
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
    videos = cfg["imaginemore"]["videos"]
    groups: list[dict] = []
    items: list[dict] = []
    gidx = {vid: i for i, vid in enumerate(order)}
    for vid in order:
        meta = videos.get(vid, {"t": f"YouTube upload {vid}", "ch": "", "len": "", "up": ""})
        groups.append(
            {
                "t": meta["t"],
                "ch": meta["ch"],
                "len": meta["len"],
                "up": meta["up"],
                "vid": vid,
                "y": cfg["year"],
                "studio": cfg["studio"],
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
                    "name": (rec.get("name") or cfg["label"]).strip(),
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


def load_frames(path: str) -> tuple[list[dict], list[dict]]:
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


def note_for(cfg: dict, has_imagine: bool) -> str:
    source = "Local WebP frames were extracted at the recorded second"
    if has_imagine:
        source += "; ImagineMore stills stay on their CDN"
    return (
        "Frames from YouTube uploads. "
        + source
        + f". Studio and release year credited to {cfg['studio']} / {cfg['year']}."
    )


def write(cfg: dict, key: str, groups: list[dict], items: list[dict]) -> None:
    out_path = boards.data_path(key)
    sources = [["game", "Game stills", "frames from YouTube" + ("; local WebP and imaginemore.art" if cfg.get("imaginemore") else "")]]
    meta = {
        "gen": time.strftime("%Y-%m-%d"),
        "label": cfg["label"],
        "kind": "board",
        "note": note_for(cfg, bool(cfg.get("imaginemore"))),
        "counts": {"game": len(items)},
        "sources": sources,
    }
    os.makedirs(DATA_DIR, exist_ok=True)
    try:
        with open(out_path, encoding="utf-8") as f:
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
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    size = os.path.getsize(out_path) / 1e6
    print(f"wrote {out_path}: {len(items)} stills across {len(groups)} videos ({size:.2f} MB)")


def main():
    global REFRESH, CACHE_DIR
    ap = argparse.ArgumentParser(description="Build a game still board")
    ap.add_argument("board", choices=sorted(boards.BOARDS), help="board to build")
    ap.add_argument("--refresh", action="store_true", help="ignore the response cache and refetch")
    args = ap.parse_args()
    REFRESH = args.refresh
    cfg = boards.get(args.board)
    CACHE_DIR = os.path.join(boards.ROOT, ".cache", args.board)

    frame_groups, frame_items = load_frames(boards.frames_path(args.board))
    if cfg.get("imaginemore"):
        imagine_groups, imagine_items = build_imaginemore(cfg, harvest(cfg))
    else:
        imagine_groups, imagine_items = [], []
    # Extracted video frames lead the board; ImagineMore's stills are the second
    # set. `pri` lets the app keep that order when years tie.
    for g in frame_groups:
        g["pri"] = 0
        g.setdefault("studio", cfg["studio"])
    for g in imagine_groups:
        g["pri"] = 1
    offset = len(frame_groups)
    for it in imagine_items:
        it["f"] += offset
    seen = {it["id"] for it in frame_items}
    items = frame_items + [it for it in imagine_items if it["id"] not in seen]
    groups = frame_groups + imagine_groups
    apply_tags(items)
    write(cfg, args.board, groups, items)


if __name__ == "__main__":
    main()
