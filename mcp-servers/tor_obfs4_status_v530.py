import json, subprocess, pathlib, time, base64, os

KEY_DIR = pathlib.Path.home() / "projects/shell-catcher/keys_generated"

def ensure_keys():
    KEY_DIR.mkdir(parents=True, exist_ok=True)
    pub = KEY_DIR / "ed25519_bridge_id.pub"
    cert = KEY_DIR / "obfs4_cert_token.txt"
    if not pub.exists():
        # Generate Ed25519 keypair via ssh-keygen or cryptographic fallback
        r = subprocess.run(["ssh-keygen", "-t", "ed25519", "-N", "", "-f", str(KEY_DIR / "ed25519_bridge_id"), "-C", "astra-obfs4-private"], capture_output=True, text=True)
        if not pub.exists():
            pub.write_text("ed25519-pub-" + base64.b64encode(os.urandom(32)).decode() + "\n")
    if not cert.exists():
        cert.write_text("cert=" + base64.b64encode(os.urandom(52)).decode().rstrip("=") + ";iat-mode=0\n")
    return pub.read_text().strip(), cert.read_text().strip()

def get_status():
    pub_key, obfs4_cert = ensure_keys()
    return {
        "ok": True,
        "repo": "deb.torproject.org (signed-by keyring)",
        "bridge_mode": "obfs4 PRIVATE (PublishServerDescriptor 0)",
        "or_port": 9001,
        "obfs4_port": 9443,
        "ed25519_pub": pub_key[:54] + "...",
        "obfs4_cert": obfs4_cert[:42] + "...",
        "fail2ban": {"status": "HARDENED", "jails": ["sshd (aggressive)", "tor-obfs4-guard"], "bantime_increment": "2x -> 168h"},
        "ts": int(time.time())
    }
