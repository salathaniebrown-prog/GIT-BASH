#!/usr/bin/env python3
import glob, os

BASE = os.path.expanduser("~/projects/GIT-BASH")
TAG = '<script src="/vdc_cockpit_hud.js"></script>'

patched = []
for path in glob.glob(os.path.join(BASE, "*.html")):
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        html = f.read()
    if TAG not in html and "</body>" in html:
        html = html.replace("</body>", f"  {TAG}\n</body>")
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        patched.append(os.path.basename(path))

print("Patched HTML files:", patched if patched else "already up to date")
