"""Serve the game locally without stale files.

Usage: python tools/serve.py [port]   (default 4100), then open http://127.0.0.1:4100

Plain `python -m http.server` lets the browser keep using old copies of the game's
JavaScript after an update. This server tells the browser to check for a newer file
every time (unchanged files still load from cache, so it stays fast).
"""
import functools, http.server, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoStaleHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4100
    handler = functools.partial(NoStaleHandler, directory=ROOT)
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as srv:
        print(f'The Budget Game: http://127.0.0.1:{port}')
        srv.serve_forever()
