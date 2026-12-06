import hashlib, json, os
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey
from cryptography.hazmat.primitives import serialization

BASE = Path.home() / "projects/GIT-BASH/mcp-servers"
PRIV_FILE = BASE / ".ed25519_private.pem"
PUB_FILE = BASE / "ed25519_public.pem"

def ensure_keys():
    if not PRIV_FILE.exists():
        priv = Ed25519PrivateKey.generate()
        PRIV_FILE.write_bytes(priv.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption(),
        ))
        os.chmod(PRIV_FILE, 0o600)
    priv = serialization.load_pem_private_key(PRIV_FILE.read_bytes(), password=None)
    pub_pem = priv.public_key().public_bytes(
        serialization.Encoding.PEM,
        serialization.PublicFormat.SubjectPublicKeyInfo,
    )
    if not PUB_FILE.exists():
        PUB_FILE.write_bytes(pub_pem)
    return priv, pub_pem.decode("utf-8")

def sign_payload(obj: dict) -> dict:
    priv, pub_pem = ensure_keys()
    clean = {k: v for k, v in obj.items() if k not in {"ed25519_sig", "ed25519_pub_fingerprint"}}
    canonical = json.dumps(clean, sort_keys=True).encode("utf-8")
    sig_hex = priv.sign(canonical).hex()
    fp = hashlib.sha256(pub_pem.encode("utf-8")).hexdigest()[:16]
    return {"ed25519_sig": sig_hex, "ed25519_pub_fingerprint": fp, "public_key_pem": pub_pem}

def verify_payload(obj: dict) -> dict:
    _, default_pub_pem = ensure_keys()
    sig_hex = obj.get("ed25519_sig", "")
    pub_pem = obj.get("public_key_pem", default_pub_pem)
    if not sig_hex:
        return {"verified": False, "err": "MISSING_SIG"}
    clean = {k: v for k, v in obj.items() if k not in {"ed25519_sig", "ed25519_pub_fingerprint", "public_key_pem"}}
    canonical = json.dumps(clean, sort_keys=True).encode("utf-8")
    try:
        pub = serialization.load_pem_public_key(pub_pem.encode("utf-8"))
        pub.verify(bytes.fromhex(sig_hex), canonical)
        return {
            "verified": True,
            "algorithm": "Ed25519",
            "fingerprint": hashlib.sha256(pub_pem.encode("utf-8")).hexdigest()[:16],
            "payload_sha256": hashlib.sha256(canonical).hexdigest(),
        }
    except Exception as exc:
        return {"verified": False, "err": str(exc)}

if __name__ == "__main__":
    s = sign_payload({"test": "GIT-BASH"})
    print(json.dumps(verify_payload({**{"test": "GIT-BASH"}, **s}), indent=2))
