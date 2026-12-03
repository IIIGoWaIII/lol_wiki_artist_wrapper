#!/usr/bin/env python3
"""
Builds data/similar.json, the index behind Find similar.

The vision tags live in data/tags.json, but a browser also needs to draw a
result: a title, the image, a thumbnail and a link back into the library. This
joins both and drops everything the matcher never reads, which takes the file
from 24 MB of tags to about 14 MB of index, or 1.5 MB gzipped.

The prompt is generated from the same vocabulary tag_images.py uses, so the copy
a visitor pastes into a chat cannot drift from the copy the local tagger sends.

  python build_similar.py
"""

from __future__ import annotations

import json
import os
import time

import boards
import tag_images

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
OUT_PATH = os.path.join(DATA_DIR, "similar.json")

# Facets the matcher reads, in the order every row stores them.
FACETS = (
    "place", "setting", "light", "weather", "people", "shot", "mood", "colors",
    "age", "expression", "head", "skin_tone", "gender",
)
LIST_FACETS = ("place", "light", "weather", "mood", "colors")
EMPTY = ("", "none", "unknown")
# A group of people is not a face to search for, but it is a valid record value.
QUERY_SKIP = {"age": ["mixed"], "gender": ["mixed"]}

# id, label, facet weights, weight of the group in the overall score.
GROUPS = [
    {"id": "light", "label": "Light", "weight": 1.0, "facets": [["light", 1.0], ["weather", 0.4]]},
    {"id": "face", "label": "Face & expression", "weight": 0.9, "facets": [
        ["expression", 1.0], ["head", 0.8], ["skin_tone", 0.6],
        ["gender", 0.5], ["age", 0.4],
    ]},
    {"id": "palette", "label": "Palette", "weight": 0.9, "facets": [["colors", 1.0]]},
    {"id": "framing", "label": "Composition", "weight": 0.7, "facets": [
        ["shot", 0.7], ["people", 0.5], ["setting", 0.4],
    ]},
    {"id": "scene", "label": "Scene", "weight": 0.6, "facets": [["place", 1.0]]},
    {"id": "mood", "label": "Mood", "weight": 0.6, "facets": [["mood", 0.9]]},
]
PER_SOURCE = 2
MIN_COVERAGE = 0.5


def _open(name: str) -> dict | None:
    try:
        with open(os.path.join(DATA_DIR, name), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError):
        return None


def _timecode(seconds, fallback: str) -> str:
    try:
        total = int(seconds)
    except (TypeError, ValueError):
        return fallback
    return f"{total // 3600}:{total % 3600 // 60:02d}:{total % 60:02d}"


def catalogue() -> dict[str, list]:
    """Key -> [label, image, thumb, source, library].

    Source is what the matcher caps on: two results per film, per champion, per
    source video, so one piece of work cannot fill a row. Library is the key the
    app needs to open the record in its own board.
    """
    out: dict[str, list] = {}
    for game, name in (("lol", "skins.json"), ("wr", "skins-wr.json"), ("lor", "skins-lor.json")):
        data = _open(name)
        if not data:
            continue
        for rec in data.get("skins", []):
            img = rec.get("img")
            if not img:
                continue
            out[f"skin:{game}:{rec['ch']}:{rec['s']}"] = [
                f"{rec['ch']} - {rec['s']}",
                img,
                rec.get("t") or img,
                f"champ:{game}:{rec['ch']}",
                game,
            ]

    ref = _open("reference.json") or {}
    films = ref.get("films") or []
    for item in ref.get("items", []):
        img = item.get("u")
        if not img:
            continue
        key = f"ref:{item['src']}:{item['id']}"
        if item["src"] == "film":
            group = films[item["f"]] if item.get("f") is not None and item["f"] < len(films) else {}
            out[key] = [
                group.get("t") or item["id"],
                img,
                item.get("th") or img,
                f"film:{item.get('f')}",
                "ref",
            ]
        else:
            out[key] = [
                item.get("t") or item["id"],
                img,
                item.get("th") or img,
                f"art:{item['id']}",
                "ref",
            ]

    for key, cfg in boards.BOARDS.items():
        data = _open(key + ".json") or {}
        for item in data.get("items", []):
            img = item.get("u")
            if not img:
                continue
            out[f"ref:{item['src']}:{item['id']}"] = [
                _timecode(item.get("ts"), item.get("name") or cfg["label"]),
                img,
                item.get("th") or img,
                f"video:{item.get('f')}",
                key,
            ]
    return out


def facets_of(row: dict) -> list[list[str]]:
    """One array per facet, uniformly, so the matcher does not branch on type."""
    out = []
    for facet in FACETS:
        if facet in LIST_FACETS:
            values = row.get(facet) or []
        else:
            value = row.get(facet)
            values = [value] if value else []
        clean = []
        for value in values:
            value = " ".join(str(value).lower().split())
            if value and value not in EMPTY:
                clean.append(value)
        out.append(clean)
    return out


def build() -> dict:
    tags = _open("tags.json") or {}
    rows = tags.get("items") or {}
    if not rows:
        raise SystemExit("data/tags.json is empty: run tag_images.py first")
    media = catalogue()

    items = {}
    for key, row in rows.items():
        info = media.get(key)
        if not info:
            continue
        items[key] = [facets_of(row), *info]

    return {
        "gen": time.strftime("%Y-%m-%d"),
        "tagged": len(items),
        "facets": list(FACETS),
        "list_facets": list(LIST_FACETS),
        "vocab": tag_images.VOCAB,
        "aliases": tag_images.ALIASES,
        "empty": list(EMPTY),
        "query_skip": QUERY_SKIP,
        "groups": GROUPS,
        "per_source": PER_SOURCE,
        "min_coverage": MIN_COVERAGE,
        "prompt": tag_images.single_prompt(),
        "items": items,
    }


def main() -> None:
    payload = build()
    # Keep the previous date when nothing but the date changed, so the daily
    # refresh only commits the index when the catalogue actually moved.
    old = _open("similar.json") or {}
    if old.get("gen") and {
        k: v for k, v in old.items() if k != "gen"
    } == {k: v for k, v in payload.items() if k != "gen"}:
        payload["gen"] = old["gen"]
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    size = os.path.getsize(OUT_PATH) / 1e6
    print(f"wrote {OUT_PATH}: {payload['tagged']:,} tagged records, {size:.1f} MB")


if __name__ == "__main__":
    main()
