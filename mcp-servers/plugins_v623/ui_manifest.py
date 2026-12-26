from pathlib import Path

UI_PLUGIN_DIR = Path.home() / "projects" / "GIT-BASH" / "static" / "plugins_v623"

def get_state():
    UI_PLUGIN_DIR.mkdir(parents=True, exist_ok=True)
    scripts = [f"/static/plugins_v623/{p.name}" for p in sorted(UI_PLUGIN_DIR.glob("*.js"))]
    return {"ui_plugins": scripts}
