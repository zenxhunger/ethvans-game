#!/usr/bin/env python3
"""Zero-dependency local dev server with Cache-Control: no-store so browser reloads always get fresh JS/CSS."""
import http.server
import sys

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    server = http.server.ThreadingHTTPServer(("127.0.0.1", port), NoCacheHandler)
    print(f"Serving Junk Food VS Healthy Stuff (no-cache) at http://127.0.0.1:{port}/", flush=True)
    server.serve_forever()
