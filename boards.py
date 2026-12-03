#!/usr/bin/env python3
"""
Game still boards: one catalogue of frames per game, grouped by the upload they
came from.

A board owns a slug, a label, the game's studio and release year, and (when it
has one) the url of the video its frames are cut from. build_board.py writes
`data/<slug>.json`; extract_frames.py writes the frames under
`web/<slug>/` and the manifest `data/<slug>-frames.json`.

Wukong also carries ImagineMore preview stills. That source is specific to the
board, so its search terms and the video metadata for uploads the API does not
describe live here beside it.
"""

from __future__ import annotations

import os

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
WEB_DIR = os.path.join(ROOT, "web")

BOARDS = {
    "wukong": {
        "label": "Black Myth: Wukong",
        "year": "2024",
        "studio": "Game Science",
        "video": "https://www.youtube.com/watch?v=yaj9tLm3wlY",
        "imaginemore": {
            "library": "Game Art",
            "name": "Black Myth: Wukong",
            # The preview endpoint ignores offset/page and 400s on them, so
            # breadth comes from sort keys and search terms. Each call caps at
            # five rows, so this is the anonymous window, not the catalogue.
            "sorts": [
                None, "color:desc", "lighting:desc", "composition:desc",
                "subject:desc", "lighting:asc", "composition:asc", "subject:asc",
            ],
            "searches": [
                None, "Wukong", "Black Myth", "monkey", "Journey to the West",
                "Wukong gameplay", "Wukong cutscene",
            ],
            # The API gives the game's studio and release year, not the video's.
            "videos": {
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
            },
        },
    },
    "phantom": {
        "label": "Phantom Blade Zero",
        "year": "2026",
        "studio": "S-GAME",
        "video": "https://www.youtube.com/watch?v=p7wumHl5naw",
    },
}


def get(key: str) -> dict:
    try:
        return BOARDS[key]
    except KeyError:
        raise SystemExit(f"unknown board {key!r}; pick one of {', '.join(sorted(BOARDS))}")


def data_path(key: str) -> str:
    return os.path.join(DATA_DIR, key + ".json")


def frames_path(key: str) -> str:
    return os.path.join(DATA_DIR, key + "-frames.json")


def frames_dir(key: str) -> str:
    return os.path.join(WEB_DIR, key)
