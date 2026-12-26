import os, json, struct, hashlib, sqlite3, subprocess, shutil
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
OUT_DIR = ROOT / "backups" / "v1152_binary_anatomy"

def inspect_file_bytes(target_path):
    p = Path(target_path).expanduser()
    if not p.exists() or not p.is_file():
        p = Path(shutil.which("python3") or "/data/data/com.termux/files/usr/bin/python3")
    raw = p.read_bytes()
    head = raw[:64]
    hex_dump = " ".join(f"{b:02X}" for b in head[:32])
    ascii_view = "".join(chr(b) if 32 <= b < 127 else "." for b in head[:32])
    utf8_ok = True
    try:
        raw[:512].decode("utf-8")
    except Exception:
        utf8_ok = False
    utf16_bom = head.startswith((b"\xff\xfe", b"\xfe\xff"))
    ftype = "PLAIN_TEXT_SCRIPT" if utf8_ok else "BINARY_DATA"
    elf_info = {}
    png_info = {}
    if head.startswith(b"\x7fELF") and len(head) >= 52:
        ftype = "LINUX_ELF_EXECUTABLE"
        ei_class = "64-bit" if head[4] == 2 else "32-bit"
        ei_data = "Little-Endian" if head[5] == 1 else "Big-Endian"
        e_type, e_machine = struct.unpack("<HH", head[16:20])
        e_entry = struct.unpack("<Q", head[24:32])[0] if head[4] == 2 else struct.unpack("<I", head[24:28])[0]
        elf_info = {
            "magic": "7F 45 4C 46",
            "class": ei_class,
            "endian": ei_data,
            "e_type": e_type,
            "e_machine": hex(e_machine),
            "entry_point": hex(e_entry),
            "syscall_loader": "execve() -> ld-android.so -> libc.so"
        }
    elif head.startswith(b"\x89PNG\r\n\x1a\n") and len(head) >= 29:
        ftype = "PNG_PORTABLE_NETWORK_GRAPHICS"
        w, h, bit_depth, color_type = struct.unpack(">IIBB", head[16:26])
        chunks = []
        pos = 8
        while pos + 8 <= len(raw) and len(chunks) < 12:
            clen, cname = struct.unpack(">I4s", raw[pos:pos+8])
            chunks.append({"chunk": cname.decode("latin1"), "bytes": clen})
            pos += 12 + clen
        png_info = {
            "signature": "89 50 4E 47 0D 0A 1A 0A",
            "width": w,
            "height": h,
            "bit_depth": bit_depth,
            "color_type": color_type,
            "chunks": chunks
        }
    return {
        "file": str(p),
        "size_bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest()[:24],
        "classification": ftype,
        "encoding": {"ascii_printable_head": ascii_view, "utf8_valid": utf8_ok, "utf16_bom": utf16_bom},
        "hex_head_32B": hex_dump,
        "elf_anatomy": elf_info,
        "png_anatomy": png_info
    }

def build_compile_pipeline_probe():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    c_src = OUT_DIR / "astra_probe.c"
    c_src.write_text('#include <unistd.h>\nint main(void){return 0;}\n', encoding="utf-8")
    cc = shutil.which("clang") or shutil.which("gcc")
    stages = ["1. High-Level C (.c UTF-8)", "2. Assembly (.s Mnemonics)", "3. Object Code (.o ELF Relocatable)", "4. Linked Executable (ELF + Dynamic .so)", "5. Kernel execve() -> CPU Fetch-Decode-Execute"]
    bin_report = {}
    if cc:
        s_out = OUT_DIR / "astra_probe.s"
        o_out = OUT_DIR / "astra_probe.o"
        e_out = OUT_DIR / "astra_probe_elf"
        subprocess.run([cc, "-S", str(c_src), "-o", str(s_out)], check=False)
        subprocess.run([cc, "-c", str(c_src), "-o", str(o_out)], check=False)
        subprocess.run([cc, str(c_src), "-o", str(e_out)], check=False)
        if e_out.exists():
            bin_report = inspect_file_bytes(e_out)
    png_sample = OUT_DIR / "astra_1x1_rgba.png"
    ihdr_data = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    ihdr = struct.pack(">I", 13) + b"IHDR" + ihdr_data + struct.pack(">I", 0x1F15C489)
    idat_raw = b"\x78\x9c\x63\x60\x00\x00\x00\x02\x00\x01"
    idat = struct.pack(">I", len(idat_raw)) + b"IDAT" + idat_raw + struct.pack(">I", 0x0A0201E2)
    iend = struct.pack(">I", 0) + b"IEND" + struct.pack(">I", 0xAE426082)
    png_sample.write_bytes(b"\x89PNG\r\n\x1a\n" + ihdr + idat + iend)
    return {
        "compiler": cc or "termux-clang-ready",
        "compilation_stages": stages,
        "compiled_elf": bin_report,
        "png_structure": inspect_file_bytes(png_sample),
        "script_mesh_sample": inspect_file_bytes(ROOT / "mcp-servers" / "v945_dc_space_full.js")
    }

def run_v1152(target=None):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    probe = build_compile_pipeline_probe()
    custom = inspect_file_bytes(target) if target else probe["compiled_elf"]
    report = {
        "version": "v1152",
        "status": "PERMANENT_BINARY_ELF_PNG_ACTIVE",
        "ports_bound":,
        "active_inspection": custom,
        "pipeline": probe
    }
    (OUT_DIR / "v1152_anatomy_manifest.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if DB.exists():
        con = sqlite3.connect(str(DB))
        con.execute("CREATE TABLE IF NOT EXISTS binary_anatomy_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, version TEXT, sha256 TEXT, summary TEXT)")
        con.execute("INSERT INTO binary_anatomy_ledger (version, sha256, summary) VALUES (?, ?, ?)", ("v1152", custom.get("sha256", "none"), json.dumps(report)[:1800]))
        con.commit()
        con.close()
    return report

if __name__ == "__main__":
    print(json.dumps(run_v1152(), indent=2))
