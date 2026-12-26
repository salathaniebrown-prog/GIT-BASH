import socket, threading, importlib.util
from pathlib import Path

def _ber_len(n):
    if n < 0x80: return bytes([n])
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    return bytes([0x80 | len(b)]]) + b

def _tlv(tag, val):
    return bytes([tag]) + _ber_len(len(val)) + val

def _int(v):
    b = v.to_bytes(max(1, (v.bit_length() + 8) // 8), "big", signed=True)
    return _tlv(0x02, b)

def _oct(s):
    b = s.encode() if isinstance(s, str) else s
    return _tlv(0x04, b)

def _ldap_msg(msg_id, proto_op):
    return _tlv(0x30, _int(msg_id) + proto_op)

def _result_op(tag, code=0, dn="", diag=""):
    return _tlv(tag, bytes([0x0a, 0x01, code]) + _oct(dn) + _oct(diag))

def _search_entry(msg_id, dn, attrs):
    alist = b"".join(_tlv(0x30, _oct(k) + _tlv(0x31, _oct(v))) for k, v in attrs.items())
    return _ldap_msg(msg_id, _tlv(0x64, _oct(dn) + _tlv(0x30, alist)))

def _get_entries():
    spec = importlib.util.spec_from_file_location("ad1070", str(Path.home() / "projects/GIT-BASH/scripts/ad_identity_plane_v1070.py"))
    mod = importlib.util.module_from_spec((spec); spec.loader.exec_module(mod)
    return mod.ldap_search("ALL")["entries"]

def _handle_client(conn, addr):
    try:
        conn.settimeout(10)
        while True:
            hdr = conn.recv(2)
            if len(hdr) < 2 or hdr[0] != 0x30: break
            L = hdr[1]
            if L & 0x80:
                nb = L & 0x7f
                L = int.from_bytes(conn.recv(nb), "big")
            body = b""
            while len(body) < L:
                chunk = conn.recv(L - len(body))
                if not chunk: break
                body += chunk
            if len(body) < 3 or body[0] != 0x02: break
            id_len = body[1]
            msg_id = int.from_bytes(body[2:2+id_len], "big")
            op_tag = body[2+id_len]
            if op_tag == 0x60:
                conn.sendall(_ldap_msg(msg_id, _result_op(0x61, 0)))
            elif op_tag == 0x63:
                for e in _get_entries():
                    conn.sendall(_search_entry(msg_id, e["dn"], {"cn": e["cn"], "ou": e["ou"], "objectClass": e["class"], "servicePrincipalName": e["spn"], "site": e["site"]}))
                conn.sendall(_ldap_msg(msg_id, _result_op(0x65, 0)))
            elif op_tag == 0x42:
                break
            else:
                conn.sendall(_ldap_msg(msg_id, _result_op(0x78, 0)))
    except Exception:
        pass
    finally:
        conn.close()

def start_ldap_thread(port=3890):
    def _serve():
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        s.bind(("127.0.0.1", port))
        s.listen(32)
        while True:
            c, a = s.accept()
            threading.Thread(target=_handle_client, args=(c, a), daemon=True).start()
    t = threading.Thread(target=_serve, name="ldap_v3_3890", daemon=True)
    t.start()
    return t
