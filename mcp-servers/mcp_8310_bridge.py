import http.server, socketserver, json, time

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"port": 8310, "status": "READY", "kev": 1814, "ts": int(time.time())}).encode())
    def log_message(self, *args): pass

with socketserver.ThreadingTCPServer(("127.0.0.1", 8310), Handler) as srv:
    srv.serve_forever()
