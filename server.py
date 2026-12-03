#!/usr/bin/env python3
"""
LoL wiki reference wrapper - local static server.

Serves the static web app for local browsing (GitHub Pages hosts the same
app publicly).

Usage: python server.py [--port 8000] [--host 0.0.0.0]
"""

import argparse
import gzip
import socket
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB_DIR = ROOT / "web"
DATA_DIR = ROOT / "data"
# The only data files the page may fetch. An allowlist rather than a path check,
# so the build inputs (artwork_overrides.json) stay server-side.
DATA_FILES = ("skins.json", "skins-wr.json", "skins-lor.json", "reference.json", "wukong.json", "phantom.json", "dupes.json", "similar.json")

MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
}
# Text types are compressed on the fly: skins.json drops from 1.2 MB to 160 KB.
COMPRESSIBLE = {"text/html", "text/javascript", "text/css", "application/json", "image/svg+xml"}
MIN_GZIP = 1024


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------------
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/data/"):
            self._static(DATA_DIR, parsed.path[len("/data/"):], allowed=DATA_FILES)
            return
        self._static(WEB_DIR, parsed.path.lstrip("/"))

    def do_HEAD(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/data/"):
            self._static(
                DATA_DIR, parsed.path[len("/data/"):], allowed=DATA_FILES, head=True
            )
            return
        self._static(WEB_DIR, parsed.path.lstrip("/"), head=True)

    # ------------------------------------------------------------------
    def _send_headers(self, code=200, ctype="text/html", length=None, extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Access-Control-Allow-Origin", "*")
        if length is not None:
            self.send_header("Content-Length", str(length))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()

    def _not_found(self, head):
        body = b"not found"
        self._send_headers(404, "text/plain; charset=utf-8", len(body))
        if not head:
            self.wfile.write(body)

    def _static(self, root: Path, rel: str, allowed=None, head=False):
        rel = rel.lstrip("/")
        if not rel or rel.endswith("/"):
            rel += "index.html"
        try:
            path = (root / rel).resolve()
            path.relative_to(root)
        except (ValueError, OSError):
            self._not_found(head)
            return
        if allowed is not None and path.name not in allowed:
            self._not_found(head)
            return
        if not path.is_file():
            self._not_found(head)
            return

        ct = MIME.get(path.suffix.lower(), "application/octet-stream")
        stat = path.stat()
        etag = f'"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
        extra = {"ETag": etag, "Vary": "Accept-Encoding"}
        if etag in self.headers.get("If-None-Match", ""):
            self._send_headers(304, ct, extra=extra)
            return

        data = path.read_bytes()
        if (
            len(data) >= MIN_GZIP
            and ct.split(";")[0] in COMPRESSIBLE
            and "gzip" in self.headers.get("Accept-Encoding", "")
        ):
            data = gzip.compress(data, compresslevel=6)
            extra["Content-Encoding"] = "gzip"
        self._send_headers(200, ct, len(data), extra)
        if not head:
            self.wfile.write(data)

    # ------------------------------------------------------------------
    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.address_string(), fmt % args))


def lan_ips():
    ips = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:  # noqa: BLE001
        pass
    try:
        out = socket.gethostbyname_ex(socket.gethostname())[2]
        ips.update(out)
    except Exception:  # noqa: BLE001
        pass
    return sorted(ips)


def tailscale_ip():
    try:
        import subprocess

        r = subprocess.run(
            ["tailscale", "ip", "-4"], capture_output=True, text=True, timeout=8
        )
        if r.returncode == 0:
            return r.stdout.strip().splitlines()[0]
    except Exception:  # noqa: BLE001
        pass
    return None


def main():
    ap = argparse.ArgumentParser(description="LoL wiki reference wrapper")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="0.0.0.0")
    args = ap.parse_args()

    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    print("LoL reference wrapper running:")
    print(f"  local   : http://localhost:{args.port}")
    for ip in lan_ips():
        if ip != "127.0.0.1":
            print(f"  network : http://{ip}:{args.port}")
    ts = tailscale_ip()
    if ts:
        print(f"  tailscale: http://{ts}:{args.port}")
    print("Press Ctrl+C to stop.")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")


if __name__ == "__main__":
    main()
