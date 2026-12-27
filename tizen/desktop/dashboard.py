"""Serve a read-only, address-restricted subset of the PC dashboard."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address
import json
from pathlib import Path
import platform
import socket
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pc-plugin/omarchy-tv/lib"))
from omarchy_tv import webos
from tv_quota import meters


class Dashboard(ThreadingHTTPServer):
    def verify_request(self, request, address):
        return address[0] in (self.server_address[0], self.tv)


class Status(BaseHTTPRequestHandler):
    def headers_for_status(self, status):
        origin = self.headers.get("Origin")
        if origin and not webos.origin_ok(origin):
            self.send_error(403)
            return False
        if self.path.split("?")[0] not in ("/v1/status", "/status.json"):
            self.send_error(404)
            return False
        self.send_response(status)
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Cache-Control", "no-store")
        return True

    def do_OPTIONS(self):
        if self.headers_for_status(204):
            self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
            self.send_header("Access-Control-Allow-Private-Network", "true")
            self.end_headers()

    def do_GET(self):
        if not self.headers_for_status(200):
            return
        data = dict(version=webos.VERSION, host=socket.gethostname(),
                    kernel="Linux " + platform.release(), cpu=webos.cpu_percent(),
                    ram=webos.ram_percent(), uptimeSec=webos.uptime_seconds(),
                    theme=webos.current_theme_name(), palette=webos.ui.colors(),
                    hasWallpaper=False)
        if self.server.quotas:
            data["ai"] = meters()
        body = json.dumps(data).encode()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", type=IPv4Address, required=True)
    parser.add_argument("--tv", type=IPv4Address, required=True)
    parser.add_argument("--quotas", action="store_true")
    args = parser.parse_args()
    for addr in (args.bind, args.tv):
        if not addr.is_private or addr.is_unspecified or addr.is_reserved:
            parser.error("Use private unicast addresses")
    with Dashboard((str(args.bind), 8765), Status) as server:
        server.tv = str(args.tv)
        server.quotas = args.quotas
        server.serve_forever()
