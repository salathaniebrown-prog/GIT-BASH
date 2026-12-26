import json, time, hashlib, sqlite3
from pathlib import Path

ROOT = Path.home() / "projects" / "GIT-BASH"
DB = ROOT / "astra_datalab.db"
OUT_DIR = ROOT / "backups" / "v1163_openusd_scenes"

def build_openusd_scene_layer() -> dict:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    usda_text = f'''#usda 1.0
(
    defaultPrim = "AstraSpatialCockpit"
    metersPerUnit = 1.0
    upAxis = "Y"
    doc = "ASTRA v1163 Unified Binary, cFS, Orbital Rad-Hard, Artemis Lunar & Michoud MAF OpenUSD Layer ({ts})"
)

def Xform "AstraSpatialCockpit" (
    kind = "assembly"
)
{{
    custom string astra:version = "v1163"
    custom string astra:timestamp = "{ts}"
    custom int[] astra:ports = [8090, 8321, 8335, 8336, 8350]

    def Xform "V1153_ByteEntropyMesh"
    {{
        double3 xformOp:translate = (-4.0, 0.2, 3.2)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        custom string layer:domain = "Hex_Nibble_Shannon_Entropy"
    }}

    def Xform "V1154_SixPhaseCompilerMesh"
    {{
        double3 xformOp:translate = (-3.2, 2.2, -2.5)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        custom string layer:domain = "AST_SSA_IR_ELF_PE_Pipeline"
    }}

    def Xform "V1155_MultiTargetWasmMesh"
    {{
        double3 xformOp:translate = (1.8, 2.3, 2.2)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        custom string layer:domain = "VM_ARM64_x86_WASM_Targets"
    }}

    def Xform "V1158_V1160_OrbitalRadHardCfsRing"
    {{
        double3 xformOp:translate = (0.0, 3.1, -1.8)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        custom string cpu:radhard = "Teledyne_e2v_LX2160_16xA72_ECC"
        custom double qpu:thermal_drift_k = 0.018
        custom string[] cfs:sb_apids = ["0x080", "0x084", "0x088"]
    }}

    def Xform "V1161_AIStudioDevBoardLattice"
    {{
        double3 xformOp:translate = (3.4, 1.4, -2.0)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        custom string board:id = "ASTRA-TERMUX-DEVBOARD-V1"
        custom int uart:baud = 921600
    }}

    def Xform "V1162_NOS3_Artemis_MichoudTwin"
    {{
        double3 xformOp:translate = (-3.4, 1.3, 1.8)
        uniform token[] xformOpOrder = ["xformOp:translate"]
        def Sphere "Artemis_Shackleton_Rim"
        {{
            double radius = 0.42
            custom double lunar:surface_temp_k = 112.4
            custom double lunar:solar_irradiance_wm2 = 1361.0
        }}
        def Cylinder "Michoud_MAF_FSW_CryoBarrel"
        {{
            double3 xformOp:translate = (1.1, 0.1, 0.0)
            uniform token[] xformOpOrder = ["xformOp:translate"]
            double radius = 0.24
            double height = 0.90
            custom double maf:fsw_weld_temp_c = 438.5
            custom int maf:spindle_rpm = 450
        }}
    }}
}}
'''
    usda_file = OUT_DIR / "astra_v1163_cockpit_layer.usda"
    usda_file.write_text(usda_text, encoding="utf-8")
    digest = hashlib.sha256(usda_text.encode("utf-8")).hexdigest()

    report = {
        "version": "v1163",
        "timestamp": ts,
        "status": "OPENUSD_SCENE_LAYER_EXPORTED",
        "usda_path": str(usda_file),
        "size_bytes": len(usda_text),
        "prim_count": 8,
        "sha256": digest,
        "usda_content": usda_text
    }
    if DB.exists():
        con = sqlite3.connect(str(DB))
        con.execute("CREATE TABLE IF NOT EXISTS openusd_scene_exports (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, usda_path TEXT, size_bytes INTEGER, sha256 TEXT)")
        con.execute("INSERT INTO openusd_scene_exports (ts, usda_path, size_bytes, sha256) VALUES (?, ?, ?, ?)", (ts, str(usda_file), len(usda_text), digest))
        con.commit()
        con.close()
    return report

def handle_v1163_request(path_with_qs: str) -> dict:
    return build_openusd_scene_layer()

if __name__ == "__main__":
    r = build_openusd_scene_layer()
    print(json.dumps({"version": r["version"], "usda_path": r["usda_path"], "bytes": r["size_bytes"], "prims": r["prim_count"], "sha256": r["sha256"][:24]}, indent=2))
