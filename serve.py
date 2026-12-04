"""Loopback-only preview of the generated static site, with HTTP gzip negotiation."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlsplit
from functools import lru_cache
from io import BytesIO
import argparse
import gzip
import hashlib

ROOT = Path(__file__).resolve().parent / ".preview"
COMPRESSIBLE = {".html", ".js", ".mjs", ".css", ".json", ".svg", ".xml", ".txt"}

@lru_cache(maxsize=128)
def payload(path, modified, size, compressed):
    raw = Path(path).read_bytes()
    data = gzip.compress(raw, compresslevel=6, mtime=0) if compressed else raw
    return data, '"' + hashlib.sha256(data).hexdigest()[:24] + '"'

class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def list_directory(self, path):
        self.send_error(404, "Page not found")
        return None

    def _accepts_gzip(self):
        for token in self.headers.get("Accept-Encoding", "").split(","):
            name, *params = token.strip().lower().split(";")
            if name == "gzip" and not any(p.strip() in {"q=0", "q=0.0", "q=0.00", "q=0.000"} for p in params):
                return True
        return False

    def send_head(self):
        path = Path(self.translate_path(self.path))
        if path.is_dir():
            if not urlsplit(self.path).path.endswith("/"):
                return super().send_head()
            path = path / "index.html"
        if not path.is_file() or path.suffix.lower() not in COMPRESSIBLE:
            return super().send_head()
        try:
            stat = path.stat()
            compressed = self._accepts_gzip() and stat.st_size >= 256
            data, etag = payload(str(path), stat.st_mtime_ns, stat.st_size, compressed)
        except OSError:
            self.send_error(404, "Page not found")
            return None
        fresh = self.headers.get("If-None-Match") == etag
        self.send_response(304 if fresh else 200)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Vary", "Accept-Encoding")
        if compressed:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("ETag", etag)
        self.send_header("Last-Modified", self.date_time_string(stat.st_mtime))
        if path.parent.name == "assets" and path.name.startswith("app."):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            self.send_header("Cache-Control", "no-cache")
        if not fresh:
            self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return None if fresh else BytesIO(data)

if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--port", type=int, default=8765)
    args = cli.parse_args()
    if not (ROOT / "index.html").is_file():
        raise SystemExit("Run npm run build before starting the preview.")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), PreviewHandler)
    print(f"Preview (gzip enabled): http://127.0.0.1:{args.port}/", flush=True)
    server.serve_forever()
