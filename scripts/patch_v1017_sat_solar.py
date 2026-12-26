import pathlib, py_compile

p = pathlib.Path.home() / "projects/GIT-BASH/mcp-servers/pc_gfx_compression_deck_8365.py"
src = p.read_text(encoding="utf-8")

helper = '''
def _sat_solar():
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("ss_mod", str(pathlib.Path.home() / "projects/shell-catcher/scripts/sat_solar_telemetry.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod.get_sat_solar_live()
    except Exception:
        return {"sat": {"link": "LOCKED"}, "solar": {"grid_yield_kw": 0}}
'''

if "_sat_solar" not in src:
    src = src.replace("def _htop():", helper + "\ndef _htop():", 1)
    src = src.replace('"htop": ht, "ports":', '"htop": ht, "sat_solar": _sat_solar(), "ports":', 1)

cards_html = '''<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
<div id="satCard" style="background:#0f172a;border:1px solid #1e3a5f;border-radius:8px;padding:8px;font-size:11px"><b style="color:#38bdf8">GLOBAL SATELLITE // GSO KA-BAND</b><div style="margin-top:4px;color:#cbd5e1">Syncing orbital pass...</div></div>
<div id="solCard" style="background:#0f172a;border:1px solid #3f2e10;border-radius:8px;padding:8px;font-size:11px"><b style="color:#fbbf24">SOLAR TELEMETRY // NOAA SWPC</b><div style="margin-top:4px;color:#cbd5e1">Syncing solar flux...</div></div></div>
<div id="portBadges"'''

ajax_add = '''const ss=d.sat_solar||{};const sat=ss.sat||{};const sol=ss.solar||{};const sc=document.getElementById('satCard');if(sc&&sat.constellation)sc.innerHTML=`<b style="color:#38bdf8">GLOBAL SATELLITE // ${sat.constellation}</b><div style="margin-top:4px;color:#cbd5e1">Elev: <b>${sat.gso_elev_deg}°</b> | Ka: <b>${sat.ka_ghz} GHz</b> | Doppler: <b>${sat.doppler_khz} kHz</b> | <b style="color:#4ade80">${sat.link}</b></div>`;const sl=document.getElementById('solCard');if(sl&&sol.noaa_f107_sfu)sl.innerHTML=`<b style="color:#fbbf24">SOLAR TELEMETRY // NOAA F10.7: ${sol.noaa_f107_sfu} SFU</b><div style="margin-top:4px;color:#cbd5e1">Irradiance: <b>${sol.irradiance_wm2} W/m²</b> | Array: <b style="color:#4ade80">${sol.grid_yield_kw} kW</b> (${sol.source})</div>`;const pb=document.getElementById('portBadges');'''

if 'id="satCard"' not in src:
    src = src.replace('<div id="portBadges"', cards_html, 1)
    src = src.replace("const pb=document.getElementById('portBadges');", ajax_add, 1)

p.write_text(src, encoding="utf-8")
py_compile.compile(str(p), doraise=True)
print("[✓] Wired Global Satellite & NOAA Solar Telemetry into :8365 AJAX stream")
