#!/usr/bin/env python3
"""
Extracts a spread of stills from a long YouTube video and writes them as WebP
derivatives plus data/wukong-frames.json, the manifest build_wukong.py merges
into the board.

The video is four and a half hours long, so downloading all of it is wasteful
for a gallery that needs a hundred frames. Instead this asks yt-dlp for short
sections spread evenly across the runtime, pulls a few candidate frames from
each, keeps the sharpest, and drops near-identical stills with a dHash. A frame
that lands on a fade or a flat colour falls through to the next candidate in
the same section.

Each still keeps its provenance: the video id, the second it was taken from,
and a watch URL with `&t=` so the viewer can jump back to it.

Requires yt-dlp and ffmpeg on PATH.

Usage:
  python extract_frames.py --url https://www.youtube.com/watch?v=... --count 100
  python extract_frames.py --url ... --candidates 150 --height 1440
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
import shutil
import subprocess
import sys
import time

from PIL import Image, ImageFilter, ImageStat

ROOT = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(ROOT, "web")
DATA_DIR = os.path.join(ROOT, "data")
CACHE_DIR = os.path.join(ROOT, ".cache", "frames")
CACHE_JSON = os.path.join(CACHE_DIR, "accepted.json")
OUT_DIR = os.path.join(WEB_DIR, "wukong")
MANIFEST = os.path.join(DATA_DIR, "wukong-frames.json")
DEFAULT_URL = "https://www.youtube.com/watch?v=yaj9tLm3wlY"

GAME = "Black Myth: Wukong"
RELEASE_YEAR = "2024"
SECTION = 5.0  # seconds downloaded per candidate timestamp
OFFSETS = (0.8, 2.1, 3.4)  # candidate frames inside each section
DHASH_MIN = 9  # bits of difference before two frames count as distinct


def ytdlp() -> str:
    exe = os.environ.get("YTDLP") or shutil.which("yt-dlp")
    if not exe:
        raise SystemExit("yt-dlp not found on PATH (or set YTDLP=/path/to/yt-dlp)")
    return exe


def metadata(url: str) -> dict:
    proc = subprocess.run(
        [ytdlp(), "-J", "--no-warnings", url],
        capture_output=True, text=True, timeout=180,
    )
    if proc.returncode != 0:
        raise SystemExit(f"yt-dlp metadata failed: {proc.stderr[-400:]}")
    return json.loads(proc.stdout)


def candidate_times(duration: float, n: int) -> list[int]:
    """Evenly spaced with a seeded jitter, skipping the intro and the outro."""
    lo, hi = 75.0, duration - 75.0
    step = (hi - lo) / max(n - 1, 1)
    rng = random.Random(7)
    return [max(1, int(round(lo + i * step + rng.uniform(-0.18, 0.18) * step))) for i in range(n)]


def download(url: str, times: list[int], height: int) -> str:
    work = os.path.join(CACHE_DIR, "clips")
    os.makedirs(work, exist_ok=True)
    fmt = f"bestvideo[height<={height}][vcodec^=av01]/bestvideo[height<={height}]"
    cmd = [
        ytdlp(), "--no-warnings", "--no-overwrites", "-f", fmt,
        "-o", os.path.join(work, "clip-%(section_start)06d.%(ext)s"),
    ]
    for t in times:
        cmd += ["--download-sections", f"*{t}-{int(t + SECTION)}"]
    cmd.append(url)
    print(f"downloading {len(times)} sections at <={height}p", flush=True)
    proc = subprocess.run(cmd)
    if proc.returncode != 0:
        raise SystemExit(f"yt-dlp section download failed ({proc.returncode})")
    return work


def extract_candidates(clip: str, tmp: str) -> list[tuple[float, Image.Image]]:
    out = []
    for off in OFFSETS:
        path = os.path.join(tmp, f"f{int(off * 10):02d}.png")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-ss", str(off), "-i", clip, "-frames:v", "1", "-y", path],
            check=False,
        )
        if os.path.exists(path):
            try:
                out.append((off, Image.open(path).convert("RGB")))
            except OSError:
                pass
    return out


def quality(im: Image.Image) -> float | None:
    """Edge energy, with flat and blown-out frames rejected outright."""
    g = im.convert("L")
    mean = ImageStat.Stat(g).mean[0]
    if mean < 14 or mean > 243:
        return None
    var = ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0]
    return var if var >= 40 else None


def dhash(im: Image.Image) -> int:
    g = im.convert("L").resize((9, 8), Image.LANCZOS)
    px = list(g.getdata())
    bits = 0
    for y in range(8):
        row = y * 9
        for x in range(8):
            bits = (bits << 1) | (1 if px[row + x] > px[row + x + 1] else 0)
    return bits


def near(a: int, b: int) -> bool:
    return bin(a ^ b).count("1") <= DHASH_MIN


def save_webp(im: Image.Image, height: int) -> tuple[str, int, int]:
    if im.height > height:
        w = round(im.width * height / im.height)
        im = im.resize((w, height), Image.LANCZOS)
    os.makedirs(OUT_DIR, exist_ok=True)
    raw = im.tobytes()
    name = hashlib.sha1(raw).hexdigest()[:24] + ".webp"
    path = os.path.join(OUT_DIR, name)
    im.save(path, "WEBP", quality=80, method=6)
    return name, im.width, im.height


def read_cache() -> dict[int, dict]:
    try:
        with open(CACHE_JSON, encoding="utf-8") as f:
            raw = json.load(f)
    except (OSError, json.JSONDecodeError):
        return {}
    return {int(k): v for k, v in raw.items()}


def write_cache(done: dict[int, dict]) -> None:
    os.makedirs(CACHE_DIR, exist_ok=True)
    with open(CACHE_JSON, "w", encoding="utf-8") as f:
        json.dump({str(k): v for k, v in done.items()}, f, ensure_ascii=False, separators=(",", ":"))


def seed_cache(clips: list[tuple[int, str]], manifest: str, done: dict[int, dict]) -> dict[int, dict]:
    """A --reuse pass already wrote frames and a manifest; recover their dHashes
    so the next run skips those sections instead of decoding them again."""
    if done or not os.path.exists(manifest):
        return done
    with open(manifest, encoding="utf-8") as f:
        data = json.load(f)
    starts = [s for s, _ in clips]
    for it in data.get("items") or []:
        ts = it.get("ts")
        cand = [s for s in starts if s <= ts < s + SECTION]
        path = os.path.join(WEB_DIR, it.get("u") or "")
        if not cand or not os.path.exists(path):
            continue
        try:
            im = Image.open(path).convert("RGB")
        except OSError:
            continue
        done[cand[0]] = {"item": it, "h": dhash(im)}
    return done


def main():
    ap = argparse.ArgumentParser(description="Extract a spread of stills from a long video")
    ap.add_argument("--url", default=DEFAULT_URL)
    ap.add_argument("--count", type=int, default=100, help="unique stills to keep")
    ap.add_argument("--candidates", type=int, default=150, help="timestamp sections to try")
    ap.add_argument("--height", type=int, default=1440, help="download height and output height")
    ap.add_argument("--manifest", default=MANIFEST)
    ap.add_argument("--clean", action="store_true", help="delete cached clips first")
    ap.add_argument("--reuse", action="store_true", help="skip yt-dlp and reprocess cached clips")
    args = ap.parse_args()

    if args.clean:
        shutil.rmtree(os.path.join(CACHE_DIR, "clips"), ignore_errors=True)

    meta = metadata(args.url)
    duration = float(meta.get("duration") or 0)
    vid = meta.get("id") or ""
    if not duration or not vid:
        raise SystemExit("video metadata is missing id or duration")
    times = candidate_times(duration, args.candidates)
    print(f"{meta.get('title')} | {meta.get('channel')} | {duration / 60:.0f} min")
    print(f"candidates: {len(times)} sections, target {args.count} unique")

    work = os.path.join(CACHE_DIR, "clips")
    if args.reuse:
        if not os.path.isdir(work):
            raise SystemExit("--reuse set but no cached clips in " + work)
        print(f"reusing cached clips in {work}")
    else:
        work = download(args.url, times, args.height)
    tmp = os.path.join(CACHE_DIR, "frames")
    shutil.rmtree(tmp, ignore_errors=True)
    os.makedirs(tmp, exist_ok=True)

    # Map the section start back from the file name yt-dlp writes.
    clips = []
    for name in os.listdir(work):
        m = name.rsplit("-", 1)[-1].split(".")[0]
        if name.startswith("clip-") and m.isdigit() and name.lower().endswith((".mp4", ".webm", ".mkv")):
            clips.append((int(m), os.path.join(work, name)))
    clips.sort()

    done = seed_cache(clips, args.manifest, read_cache())
    write_cache(done)
    hashes = [v["h"] for v in done.values() if not v.get("skip")]
    todo = [c for c in clips if c[0] not in done]
    print(f"{len(done)} cached sections, {len(todo)} to process", flush=True)

    # Every candidate section is processed, so the sample spans the whole
    # runtime. `--count` is a floor, not a cap: stopping at 100 would cut off
    # the last third of a four-hour movie.
    for start, clip in clips:
        if start in done:
            continue
        best = None
        for off, im in extract_candidates(clip, tmp):
            q = quality(im)
            if q is not None and (best is None or q > best[0]):
                best = (q, off, im)
        if best is None:
            done[start] = {"skip": True}
            write_cache(done)
            continue
        _, off, im = best
        h = dhash(im)
        if any(near(h, seen) for seen in hashes):
            done[start] = {"skip": True}
            write_cache(done)
            continue
        hashes.append(h)
        name, width, height = save_webp(im, args.height)
        ts = int(round(start + off))
        item = {
            "src": "game",
            "f": 0,
            "id": name.split(".")[0],
            "name": GAME,
            "u": f"wukong/{name}",
            "th": f"wukong/{name}",
            "p": f"https://www.youtube.com/watch?v={vid}&t={ts}",
            "ts": ts,
            "y": RELEASE_YEAR,
            "ar": round(width / height, 2),
        }
        done[start] = {"item": item, "h": h}
        write_cache(done)
        print(f"  {len(hashes):3d} unique  {ts // 60}:{ts % 60:02d}  q={best[0]:.0f}", flush=True)

    entries = sorted((v for v in done.values() if not v.get("skip")), key=lambda v: v["item"]["ts"])
    accepted = [v["item"] for v in entries]
    skipped = sum(1 for v in done.values() if v.get("skip"))
    if len(accepted) < args.count:
        print(f"warning: only {len(accepted)} unique stills accepted from {len(clips)} sections", file=sys.stderr)

    up = str(meta.get("upload_date") or "")
    group = {
        "t": meta.get("title") or "YouTube upload",
        "ch": meta.get("channel") or "",
        "len": f"{int(duration // 3600)}h {int(duration % 3600 // 60):02d}m",
        "up": f"{up[:4]}-{up[4:6]}-{up[6:8]}" if len(up) == 8 else "",
        "vid": vid,
        "y": RELEASE_YEAR,
        "u": f"https://www.youtube.com/watch?v={vid}",
    }
    payload = {
        "meta": {
            "gen": time.strftime("%Y-%m-%d"),
            "label": GAME,
            "url": args.url,
            "count": len(accepted),
        },
        "groups": [group],
        "items": accepted,
    }
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(args.manifest, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    size = sum(os.path.getsize(os.path.join(OUT_DIR, it["u"].split("/")[-1])) for it in accepted)
    print(f"wrote {args.manifest}: {len(accepted)} stills, {size / 1e6:.1f} MB webp, {skipped} sections skipped")


if __name__ == "__main__":
    main()
