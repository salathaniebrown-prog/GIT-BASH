import base64, os, socket, ssl, struct

class RawWSSClient:
    def __init__(self, host="alstrasalathaniecomcenter.com", path="/ws", port=443):
        self.host, self.path, self.port = host, path, port
        self.sock = None

    def connect(self):
        self.close()
        raw = socket.create_connection((self.host, self.port), timeout=6.0)
        ctx = ssl.create_default_context()
        s = ctx.wrap_socket(raw, server_hostname=self.host)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET {self.path} HTTP/1.1\r\n"
            f"Host: {self.host}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        ).encode()
        s.sendall(req)
        resp = b""
        while b"\r\n\r\n" not in resp and len(resp) < 4096:
            chunk = s.recv(512)
            if not chunk:
                break
            resp += chunk
        if b"101 " not in resp:
            s.close()
            raise ConnectionError("WS upgrade failed")
        s.settimeout(4.0)
        self.sock = s

    def send_text(self, text):
        if not self.sock:
            self.connect()
        data = text.encode("utf-8")
        mask = os.urandom(4)
        length = len(data)
        if length < 126:
            hdr = bytes([0x81, 0x80 | length])
        elif length < 65536:
            hdr = bytes([0x81, 0xFE]) + struct.pack("!H", length)
        else:
            hdr = bytes([0x81, 0xFF]) + struct.pack("!Q", length)
        masked = bytes(b ^ mask[i & 3] for i, b in enumerate(data))
        self.sock.sendall(hdr + mask + masked)

    def close(self):
        if self.sock:
            try:
                self.sock.close()
            except Exception:
                pass
            self.sock = None
