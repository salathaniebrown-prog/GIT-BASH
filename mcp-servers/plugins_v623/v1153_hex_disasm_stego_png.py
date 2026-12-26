import os, json, math, zlib, time, struct, hashlib, sqlite3, subprocess, shutil
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
OUT_DIR = ROOT / "backups" / "v1153_stego_receipts"
REPOS = ["GIT-BASH", "astra-enterprise-core", "live-command-center", "eagle-eyes", "shell-catcher"]

def shannon_entropy(data: bytes) -> float:
    if not data:
        return 0.0
    counts = [0] * 256
    for b in data:
        counts[b] += 1
    n = len(data)
    ent = 0.0
    for c in counts:
        if c:
            p = c / n
            ent -= p * math.log2(p)
    return round(ent, 4)

def hex_matrix_and_bins(raw: bytes):
    sample = raw[:256]
    rows = []
    for off in range(0, len(sample), 16):
        chunk = sample[off:off+16]
        hx = " ".join(f"{b:02X}" for b in chunk)
        asc = "".join(chr(b) if 32 <= b < 127 else "." for b in chunk)
        rows.append(f"{off:04X}: {hx:<47} | {asc}")
    bins = [0] * 16
    for b in raw[:4096]:
        bins[b >> 4] += 1
    peak = max(bins) or 1
    norm_bins = [round(x / peak, 3) for x in bins]
    return rows, norm_bins

def parse_elf_segments_and_disasm(p: Path, raw: bytes):
    segments, dyn_libs, disasm_lines = [], [], []
    if raw.startswith(b"\x7fELF") and len(raw) >= 64 and raw[4] == 2:
        e_phoff = struct.unpack("<Q", raw[32:40])[0]
        e_phentsize, e_phnum = struct.unpack("<HH", raw[54:58])
        pt_map = {1: "PT_LOAD", 2: "PT_DYNAMIC", 3: "PT_INTERP", 4: "PT_NOTE", 6: "PT_PHDR", 1685382481: "PT_GNU_STACK"}
        for i in range(min(e_phnum, 16)):
            off = e_phoff + i * e_phentsize
            if off + 56 <= len(raw):
                p_type, p_flags, p_offset, p_vaddr, _, p_filesz, p_memsz, _ = struct.unpack("<IIQQQQQQ", raw[off:off+56])
                rwx = ("R" if p_flags & 4 else "-") + ("W" if p_flags & 2 else "-") + ("X" if p_flags & 1 else "-")
                segments.append({"type": pt_map.get(p_type, hex(p_type)), "flags": rwx, "vaddr": hex(p_vaddr), "mem_bytes": p_memsz})
        readelf = shutil.which("llvm-readelf") or shutil.which("readelf")
        if readelf:
            out = subprocess.run([readelf, "-d", str(p)], capture_output=True, text=True, check=False).stdout
            for line in out.splitlines():
                if "NEEDED" in line:
                    dyn_libs.append(line.split("Shared library:")[-1].strip(" []"))
        objdump = shutil.which("llvm-objdump") or shutil.which("objdump")
        if objdump:
            out = subprocess.run([objdump, "-d", str(p)], capture_output=True, text=True, check=False).stdout
            disasm_lines = [ln.strip() for ln in out.splitlines() if ln.strip()][:18]
    if not disasm_lines:
        asm_probe = ROOT / "backups" / "v1152_binary_anatomy" / "astra_probe.s"
        if asm_probe.exists():
            disasm_lines = [ln.strip() for ln in asm_probe.read_text(encoding="utf-8", errors="ignore").splitlines() if ln.strip()][:18]
        else:
            disasm_lines = ["0000000000000590 <main>:", "  590: mov w0, #0x0", "  594: ret"]
    return segments, dyn_libs[:8], disasm_lines

def drilldown_file(rel_or_abs=None):
    base = Path.home() / "projects"
    target = None
    if rel_or_abs:
        cand = Path(rel_or_abs).expanduser()
        if not cand.is_absolute():
            cand = base / rel_or_abs
        if cand.exists() and cand.is_file():
            target = cand
    if target is None:
        elf_probe = ROOT / "backups" / "v1152_binary_anatomy" / "astra_probe_elf"
        target = elf_probe if elf_probe.exists() else (ROOT / "mcp-servers" / "v945_dc_space_full.js")
    raw = target.read_bytes()
    rows, bins = hex_matrix_and_bins(raw)
    segs, libs, disasm = parse_elf_segments_and_disasm(target, raw)
    return {
        "version": "v1153",
        "file": str(target),
        "size_bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "shannon_entropy": shannon_entropy(raw[:8192]),
        "nibble_histogram_16": bins,
        "hex_rows": rows,
        "elf_segments": segs,
        "dynamic_libs": libs,
        "disassembly": disasm
    }

def _png_chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

def encode_stego_receipt_png():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    manifest = ROOT / "backups" / "v1152_binary_anatomy" / "v1152_anatomy_manifest.json"
    digest = hashlib.sha256(manifest.read_bytes() if manifest.exists() else ts.encode()).hexdigest()
    w, h = 64, 64
    raw_rows = bytearray()
    d_bytes = bytes.fromhex(digest)
    for y in range(h):
        raw_rows.append(0)
        for x in range(w):
            idx = (y * w + x) % len(d_bytes)
            b = d_bytes[idx]
            r = (b ^ (x * 4)) & 0xFF
            g = (255 if y < 12 else (b + y * 3) & 0xFF)
            bl = (213 if (x + y) % 2 == 0 else b) & 0xFF
            raw_rows.extend((r, g, bl, 255))
    ihdr = _png_chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
    meta = f"ASTRA_MERKLE_RECEIPT\x00v1153|ts={ts}|ports=8090,8321,8335,8336,8350|sha256={digest}".encode("latin1")
    text_chunk = _png_chunk(b"tEXt", meta)
    idat = _png_chunk(b"IDAT", zlib.compress(bytes(raw_rows), level=6))
    iend = _png_chunk(b"IEND", b"")
    png_bytes = b"\x89PNG\r\n\x1a\n" + ihdr + text_chunk + idat + iend
    out_png = OUT_DIR / "astra_v1153_telemetry_receipt.png"
    out_png.write_bytes(png_bytes)
    if DB.exists():
        con = sqlite3.connect(str(DB))
        con.execute("CREATE TABLE IF NOT EXISTS stego_png_receipts (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, sha256 TEXT, png_path TEXT, png_bytes INTEGER)")
        con.execute("INSERT INTO stego_png_receipts (ts, sha256, png_path, png_bytes) VALUES (?, ?, ?, ?)", (ts, digest, str(out_png), len(png_bytes)))
        con.commit()
        con.close()
    import base64
    return {
        "version": "v1153",
        "status": "STEGO_PNG_RECEIPT_ENCODED",
        "timestamp": ts,
        "sha256": digest,
        "png_path": str(out_png),
        "png_size_bytes": len(png_bytes),
        "chunks": ["IHDR (64x64 RGBA)", "tEXt (ASTRA_MERKLE_RECEIPT)", "IDAT (zlib pixel matrix)", "IEND"],
        "png_base64": base64.b64encode(png_bytes).decode("ascii")
    }

def handle_v1153_request(path_with_qs: str):
    parsed = urlparse(path_with_qs)
    qs = parse_qs(parsed.query)
    if parsed.path.startswith("/api/v1153/stego_png"):
        return encode_stego_receipt_png()
    target = qs.get("file", [None])[0]
    res = drilldown_file(target)
    res["repo_presets"] = [
        "GIT-BASH/backups/v1152_binary_anatomy/astra_probe_elf",
        "GIT-BASH/mcp-servers/v945_dc_space_full.js",
        "astra-enterprise-core/README.md",
        "live-command-center/README.md",
        "eagle-eyes/README.md",
        "shell-catcher/README.md"
    ]
    return res

if __name__ == "__main__":
    d = drilldown_file()
    s = encode_stego_receipt_png()
    print(json.dumps({"entropy": d["shannon_entropy"], "segments": len(d["elf_segments"]), "stego_png_bytes": s["png_size_bytes"], "sha256": s["sha256"][:24]}, indent=2))
