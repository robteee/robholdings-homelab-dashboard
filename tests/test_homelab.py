"""Cross-platform tests for local configuration, checks, history and HTTP boundary."""
import importlib.util
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError
import socketserver

spec=importlib.util.spec_from_file_location("homelab", Path(__file__).resolve().parents[1]/"homelab-runtime"/"server.py")
hl=importlib.util.module_from_spec(spec)
spec.loader.exec_module(hl)

class HomeLabTests(unittest.TestCase):
    def test_default_config_and_safety(self):
        with tempfile.TemporaryDirectory() as tmp:
            file=Path(tmp)/"local"/"config.json"
            cfg=hl.load_config(file)
            self.assertTrue(all(s["check"] is None for s in cfg["services"]))
            original=file.read_text()
            self.assertEqual(hl.load_config(file), cfg)
            self.assertEqual(file.read_text(), original)
        for check in (
            {"type":"http","url":"http://example.com"},
            {"type":"http","url":"http://127.0.0.1:1234/?token=oops"},
            {"type":"tcp","host":"192.168.1.1","port":80},
            {"type":"tcp","host":"127.0.0.1","port":0},
            {"type":"http","url":"http://user:pass@127.0.0.1"},
        ):
            with self.assertRaises(ValueError): hl.validate_check(check)
        hl.validate_check({"type":"http","url":"http://127.0.0.1:8096/health"})
    def test_throughput_reset_ambiguity(self):
        nic=lambda rx,tx: [{"name":"Ethernet","rx_bytes":rx,"tx_bytes":tx}]
        first, prev=hl.throughput(nic(100,100),None,None,10)
        self.assertIsNone(first["rx_mbps"])
        second, prev=hl.throughput(nic(1000100,500100),None,prev,12)
        self.assertEqual((second["rx_mbps"],second["tx_mbps"]),(4,2))
        reset,_=hl.throughput(nic(3,3),None,prev,14)
        self.assertIsNone(reset["rx_mbps"])
        ambiguous,_=hl.throughput(nic(1,1)+[{"name":"Wi-Fi","rx_bytes":5,"tx_bytes":5}],None,None,15)
        self.assertIsNone(ambiguous["interface"])
    def test_event_transitions(self):
        with tempfile.TemporaryDirectory() as tmp:
            log=hl.EventLog(str(Path(tmp)/"events.db"))
            s=lambda state:[{"name":"Test","status":state}]
            self.assertEqual(log.update(s("healthy")),[])
            self.assertEqual(len(log.update(s("unreachable"))),1)
            self.assertEqual(len(log.update(s("unreachable"))),1)
            self.assertEqual(len(log.update(s("healthy"))),2)
            self.assertEqual(len(log.update(s("unconfigured"))),2)
            log.close()
    def test_loopback_tcp_probe(self):
        class Handler(socketserver.BaseRequestHandler):
            def handle(self): pass
        with socketserver.TCPServer(("127.0.0.1",0),Handler) as s:
            thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start()
            svc={"name":"Test","check":{"type":"tcp","host":"127.0.0.1","port":s.server_address[1]}}
            self.assertEqual(hl.probe(svc)["status"],"healthy")
            s.shutdown()
        self.assertEqual(hl.probe(svc)["status"],"unreachable")
    def test_http_boundary(self):
        with hl.ThreadingHTTPServer(("127.0.0.1",0),hl.BaseHTTPRequestHandler) as server:
            port=server.server_address[1]
            server.RequestHandlerClass=hl.handler_for(None,port)
            thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
            base=f"http://127.0.0.1:{port}"
            self.assertEqual(urlopen(base+"/").status,200)
            self.assertEqual(urlopen(base+"/dashboard/homelab/demo.json").status,200)
            for target in ("/api/v1/snapshot","/homelab-runtime/local/config.json","/dashboard/nginx-example/default.conf","/dashboard/homelab/../../LICENSE","/dashboard/index.html"):
                with self.assertRaises(HTTPError) as error:urlopen(base+target)
                self.assertEqual(error.exception.code,404)
            with self.assertRaises(HTTPError) as error:urlopen(Request(base+"/",headers={"Host":"evil.example"}))
            self.assertEqual(error.exception.code,403)
            with self.assertRaises(HTTPError) as error:urlopen(Request(base+"/api/v1/snapshot",data=b"{}"))
            self.assertEqual(error.exception.code,405)
            server.shutdown()
if __name__=="__main__":unittest.main()
