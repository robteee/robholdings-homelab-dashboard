"""HomeLab v0.1: loopback-only HTTP server and read-only Windows collector."""
from __future__ import annotations

import argparse
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import ip_address
import json
import mimetypes
from pathlib import Path
import platform
import socket
import sqlite3
import subprocess
import threading
import time
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener
import webbrowser

ROOT = Path(__file__).resolve().parent
WEB = ROOT.parent / "dashboard"
LOCAL = ROOT / "local"
VERSION = "0.1.0"
NETWORK_KEYS = ("isp", "access_equipment", "router_model", "router_firmware",
                "cgnat", "wan_address_type", "tailscale", "vpn", "tunnel",
                "router_revision", "router_telemetry", "dns_source", "firewall_source", "dns_resolver")
ASSETS = {
    "/dashboard/homelab/" : "homelab/index.html",
    "/dashboard/homelab/index.html": "homelab/index.html",
    **{"/dashboard/homelab/" + f: "homelab/" + f for f in (
        "style.css", "app.js", "demo.json", "assets/icon.svg", "assets/wordmark.svg",
        "assets/tokens.css", "assets/footer.css")},
    "/dashboard/js/lib/d3.v7.min.js": "js/lib/d3.v7.min.js",
    "/dashboard/js/lib/topojson-client.min.js": "js/lib/topojson-client.min.js",
    "/dashboard/data/world-110m.json": "data/world-110m.json",
}


def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def loopback(host):
    # Numeric loopback only; no DNS rebinding or proxy-mediated service checks.
    try:
        return ip_address(host).is_loopback
    except (TypeError, ValueError):
        return False


def validate_check(check):
    if check is None:
        return
    if not isinstance(check, dict):
        raise ValueError("service check must be null or an object")
    if check.get("type") == "tcp":
        if not loopback(check.get("host")) or type(check.get("port")) is not int or not 1 <= check["port"] <= 65535:
            raise ValueError("TCP check needs numeric loopback address and valid port")
    elif check.get("type") == "http":
        try:
            url = urlsplit(check["url"])
            _ = url.port
        except (KeyError, ValueError, TypeError):
            raise ValueError("HTTP check URL is invalid") from None
        if url.scheme not in ("http", "https") or not loopback(url.hostname) or url.username or url.password or url.fragment or url.query:
            raise ValueError("HTTP check needs HTTP(S) numeric loopback URL without credentials, query or fragment")
    else:
        raise ValueError("check type must be tcp or http")


def load_config(path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        # Exclusive create so later starts cannot overwrite existing configuration.
        try:
            with path.open("x", encoding="utf-8") as out:
                out.write((ROOT / "config.example.json").read_text(encoding="utf-8"))
        except FileExistsError:
            pass
    obj = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(obj, dict):
        raise ValueError("configuration must be an object")
    if type(obj.get("sample_interval_seconds")) is not int or not 10 <= obj["sample_interval_seconds"] <= 120:
        raise ValueError("sample rate must be 10–120 seconds")
    for key in ("host_label", "network_interface"):
        if obj.get(key) is not None and (not isinstance(obj[key], str) or not 1 <= len(obj[key]) <= 100):
            raise ValueError(f"invalid {key}")
    network = obj.get("network", {})
    if not isinstance(network, dict) or any(k not in NETWORK_KEYS for k in network):
        raise ValueError("invalid network inventory keys")
    if any(v is not None and (not isinstance(v, str) or len(v) > 150) for v in network.values()):
        raise ValueError("network inventory values must be short text or null")
    services = obj.get("services", [])
    if not isinstance(services, list) or len(services) > 24:
        raise ValueError("up to 24 services supported")
    seen = set()
    for service in services:
        if not isinstance(service, dict) or not isinstance(service.get("name"), str) or not 1 <= len(service["name"]) <= 80 or service["name"].casefold() in seen:
            raise ValueError("service names must be unique nonempty strings")
        seen.add(service["name"].casefold())
        validate_check(service.get("check"))
    return obj


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def probe(service):
    check = service.get("check")
    base = {"name": service["name"], "status": "unconfigured", "latency_ms": None,
            "checked_at": None, "method": "No endpoint", "scope": "Local"}
    if check is None:
        return base
    start = time.monotonic()
    base.update(method="HTTP GET" if check["type"] == "http" else "TCP connect")
    try:
        if check["type"] == "tcp":
            with socket.create_connection((check["host"], check["port"]), timeout=2):
                pass
        else:
            # No proxy, redirects, credentials or arbitrary remote URL.
            opener = build_opener(ProxyHandler({}), NoRedirect())
            with opener.open(check["url"], timeout=3) as response:
                if not 200 <= response.status < 300:
                    raise HTTPError(check["url"], response.status, "Non-2xx", {}, None)
        base["status"] = "healthy"
    except (OSError, ValueError):
        base["status"] = "unreachable"
    base.update(latency_ms=round((time.monotonic()-start)*1000), checked_at=stamp())
    return base


def collect_windows():
    if platform.system() != "Windows":
        return {}, "Windows collector requires a Windows host"
    try:
        # No ExecutionPolicy bypass or elevation. The script is read-only.
        proc = subprocess.run(
            ["powershell.exe", "-NoLogo", "-NoProfile", "-NonInteractive", "-File", str(ROOT / "collect-windows.ps1")],
            timeout=12, capture_output=True, encoding="utf-8", errors="replace",
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), check=True)
        raw = json.loads(proc.stdout)
        if not isinstance(raw, dict):
            raise ValueError("unexpected telemetry")
        return raw, None
    except (OSError, subprocess.SubprocessError, ValueError):
        return {}, "Windows telemetry unavailable; check PowerShell policy and collector locally"


def throughput(adapters, configured, previous, now):
    # Never sum tunnel and physical counters; only select a single physical NIC.
    names = [a.get("name") for a in adapters]
    chosen = next((a for a in adapters if a.get("name") == configured), None) if configured else (adapters[0] if len(adapters) == 1 else None)
    net = {"interface": chosen.get("name") if chosen else None, "candidates": names,
           "rx_mbps": None, "tx_mbps": None}
    if not chosen:
        return net, None
    try:
        rx, tx = int(chosen["rx_bytes"]), int(chosen["tx_bytes"])
    except (ValueError, TypeError, KeyError):
        return net, None
    current = (net["interface"], rx, tx, now)
    if previous and current[0] == previous[0] and now > previous[3] and rx >= previous[1] and tx >= previous[2]:
        dt = now - previous[3]
        net.update(rx_mbps=round((rx-previous[1])*8/dt/1e6, 2),
                   tx_mbps=round((tx-previous[2])*8/dt/1e6, 2))
    return net, current


class EventLog:
    def __init__(self, path):
        self.db = sqlite3.connect(path)
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS service_state(name TEXT PRIMARY KEY, status TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, at TEXT NOT NULL, service TEXT NOT NULL, before TEXT NOT NULL, after TEXT NOT NULL);
        """)
    def update(self, services):
        for s in services:
            name, status = s["name"], s["status"]
            previous = self.db.execute("SELECT status FROM service_state WHERE name=?", (name,)).fetchone()
            # Initial discovery and configuration changes are not outages.
            if previous and previous[0] != status and {previous[0], status} <= {"healthy", "unreachable"}:
                self.db.execute("INSERT INTO events(at,service,before,after) VALUES(?,?,?,?)", (stamp(), name, previous[0], status))
            self.db.execute("INSERT INTO service_state VALUES(?,?) ON CONFLICT(name) DO UPDATE SET status=excluded.status", (name, status))
        names = [s["name"] for s in services]
        if names:
            self.db.execute("DELETE FROM service_state WHERE name NOT IN (" + ",".join("?" for _ in names) + ")", names)
        else:
            self.db.execute("DELETE FROM service_state")
        self.db.execute("DELETE FROM events WHERE julianday(at)<julianday('now','-30 days')")
        self.db.execute("DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 2000)")
        self.db.commit()
        return [dict(zip(("at", "service", "before", "after"), row)) for row in self.db.execute("SELECT at,service,before,after FROM events ORDER BY id DESC LIMIT 100")]
    def close(self):
        self.db.close()


class Collector:
    def __init__(self, config, db_path):
        self.config, self.db_path = config, db_path
        self.lock = threading.Lock()
        self.stop = threading.Event()
        self.history = deque(maxlen=120)
        self.prev = None
        self.snapshot = self.base()
    def base(self):
        return {"version": VERSION, "mode": "live", "observed_at": None, "interval_seconds": self.config["sample_interval_seconds"],
                "host_label": self.config.get("host_label") or "Windows host", "collector_error": "Waiting for first observation",
                "system": {}, "network": {"inventory": self.config.get("network", {})}, "history": [],
                "services": [{"name": s["name"], "status": "unconfigured" if not s.get("check") else "unavailable",
                              "latency_ms": None, "method": "No endpoint" if not s.get("check") else "Pending", "scope": "Local",
                              "checked_at": None} for s in self.config.get("services", [])],
                "events": [], "traffic": {"source": None, "observations": []}}
    def run(self):
        log = None
        try:
            log = EventLog(self.db_path)
        except sqlite3.Error:
            pass
        try:
            while not self.stop.is_set():
                start = time.monotonic()
                raw, error = collect_windows()
                net, self.prev = throughput(raw.get("adapters") or [], self.config.get("network_interface"), self.prev, time.monotonic())
                with ThreadPoolExecutor(max_workers=6) as pool:
                    services = list(pool.map(probe, self.config.get("services", [])))
                at = stamp()
                memory = raw.get("memory") or {}
                total = memory.get("total_bytes") or 0
                memory_percent = round(100*memory["used_bytes"]/total, 1) if total > 0 else None
                gpu = raw.get("gpu") or {}
                self.history.append({"at": at, "cpu": raw.get("cpu_percent"), "ram": memory_percent, "gpu": gpu.get("utilization")})
                event_error = None
                try:
                    events = log.update(services) if log else []
                    if not log:
                        event_error = "Activity database unavailable"
                except sqlite3.Error:
                    events, event_error = [], "Activity database unavailable"
                snapshot = self.base()
                snapshot.update(observed_at=at, collector_error=error, event_error=event_error,
                                system={"cpu_percent": raw.get("cpu_percent"), "cpu_name": raw.get("cpu_name"),
                                        "uptime_seconds": raw.get("uptime_seconds"),
                                        "memory": memory, "gpu": gpu, "volumes": raw.get("volumes") or []},
                                network={**net, "inventory": self.config.get("network", {})},
                                services=services, events=events, history=list(self.history))
                with self.lock:
                    self.snapshot = snapshot
                self.stop.wait(max(1, self.config["sample_interval_seconds"] - (time.monotonic()-start)))
        finally:
            if log:
                log.close()
    def get(self):
        with self.lock:
            return self.snapshot


def handler_for(collector, port):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass  # Avoid recording private requests/access details.
        def send(self, status, body, content_type):
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
        def do_GET(self):
            if self.headers.get("Host") not in (f"127.0.0.1:{port}", f"localhost:{port}"):
                return self.send(403, b"Loopback host required", "text/plain")
            path = urlsplit(self.path).path
            if path == "/":
                self.send_response(302)
                self.send_header("Location", "/dashboard/homelab/")
                self.end_headers()
                return
            if path == "/api/v1/snapshot" and collector is not None:
                return self.send(200, json.dumps(collector.get(), allow_nan=False).encode(), "application/json")
            if path in ASSETS:
                try:
                    file = WEB / ASSETS[path]
                    return self.send(200, file.read_bytes(), mimetypes.guess_type(str(file))[0] or "application/octet-stream")
                except OSError:
                    pass
            self.send(404, b"Not found", "text/plain")
        do_HEAD = do_GET
        def do_POST(self):
            self.send(405, b"Read-only", "text/plain")
    return Handler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--demo", action="store_true", help="Serve synthetic preview; no collection or config creation")
    parser.add_argument("--open", action="store_true", help="Open default browser")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("port must be 1024–65535")
    collector = None
    if not args.demo:
        try:
            config = load_config(LOCAL / "config.json")
            collector = Collector(config, LOCAL / "events.sqlite3")
        except (OSError, ValueError) as exc:
            parser.exit(2, f"Invalid local configuration: {type(exc).__name__}. Check config.example.json and local/config.json.\n")
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler_for(collector, args.port))
    except OSError:
        parser.exit(2, "HomeLab could not bind the loopback port; stop the existing instance or use --port.\n")
    thread = threading.Thread(target=collector.run, daemon=True) if collector else None
    if thread:
        thread.start()
    url = f"http://127.0.0.1:{args.port}/dashboard/homelab/" + ("?demo=1" if args.demo else "")
    print(f"HomeLab {VERSION}: {url}\nPress Ctrl+C or close this window to stop.", flush=True)
    if args.open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        if collector:
            collector.stop.set()
            thread.join(timeout=2)

if __name__ == "__main__":
    main()
