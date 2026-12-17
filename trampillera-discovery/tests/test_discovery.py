import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from unittest.mock import patch

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))
import discover
import app as discovery_app


class HLSHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/camera.m3u8":
            body = b"#EXTM3U\n#EXTINF:4.0,\nsegment.ts\n"
            self.send_response(200)
            self.send_header("Content-Type", "application/vnd.apple.mpegurl")
        elif self.path == "/segment.ts":
            body = b"fake-media-segment-bytes"
            self.send_response(200)
            self.send_header("Content-Type", "video/mp2t")
        else:
            body = b"not found"
            self.send_response(404)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_args):
        pass


class DiscoveryTests(unittest.TestCase):
    def test_private_subnet_allowed(self):
        self.assertEqual(str(discover.validate_subnet("192.168.10.0/24")), "192.168.10.0/24")

    def test_public_subnet_rejected(self):
        with self.assertRaises(ValueError):
            discover.validate_subnet("8.8.8.0/24")

    def test_oversized_subnet_rejected(self):
        with self.assertRaises(ValueError):
            discover.validate_subnet("10.0.0.0/8")

    def test_credentialed_url_rejected(self):
        with self.assertRaises(ValueError):
            discovery_app.safe_url("rtsp://admin:password@192.168.1.10/live")

    def test_hls_playlist_and_segment_verified(self):
        server = HTTPServer(("127.0.0.1", 0), HLSHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            url = f"http://127.0.0.1:{server.server_port}/camera.m3u8"
            status, note = discovery_app.probe_http(url)
            self.assertEqual(status, "LIVE")
            self.assertIn("first media segment", note)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_regular_web_page_not_marked_live(self):
        server = HTTPServer(("127.0.0.1", 0), HLSHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            status, _ = discovery_app.probe_http(f"http://127.0.0.1:{server.server_port}/")
            self.assertEqual(status, "OFFLINE")
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
