import os

p = os.path.expanduser("~/projects/GIT-BASH/mcp-servers/forensic_8090.py")
s = open(p).read()

copy_helper = '''
def copy_js():
    LT = chr(60)
    return (
        f"{LT}script>"
        "function cpTxt(id,btn){"
        "var el=document.getElementById(id);if(!el)return;"
        "var t=el.innerText||el.textContent;"
        "if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t);}"
        "else{var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');document.body.removeChild(a);}"
        "var o=btn.innerText;btn.innerText='COPIED!';btn.style.background='#16a34a';btn.style.color='#fff';"
        "setTimeout(function(){btn.innerText=o;btn.style.background='#fbbf24';btn.style.color='#020617';},1400);"
        "}"
        f"{LT}/script>"
    )

def render_grant_cards(st):
    LT = chr(60)
    ans = st.get("executive_answers", {})
    cards = []
    for i, (k, v) in enumerate(ans.items()):
        cid = f"nc_ans_{i}"
        cards.append(
            f"{LT}div style='background:#0f172a;border:1px solid #1e3a5f;border-radius:8px;padding:10px;margin-bottom:8px'>"
            f"{LT}div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px'>"
            f"{LT}b style='color:#facc15;font-size:11px'>{k.upper()}{LT}/b>"
            f"{LT}button onclick=\\"cpTxt('{cid}',this)\\" style='background:#fbbf24;color:#020617;border:0;padding:4px 10px;border-radius:4px;font-weight:800;font-size:10px;cursor:pointer'>COPY TEXT{LT}/button>"
            f"{LT}/div>"
            f"{LT}div id='{cid}' style='font-size:12px;color:#e2e8f0;line-height:1.45'>{v}{LT}/div>"
            f"{LT}/div>"
        )
    all_txt = "\\n\\n".join(f"{k.upper()}: {v}" for k, v in ans.items())
    cards.append(f"{LT}pre id='nc_all_box' style='display:none'>{all_txt}{LT}/pre>")
    top = (
        f"{LT}div style='display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px'>"
        f"{LT}button onclick=\\"cpTxt('nc_all_box',this)\\" style='background:#fbbf24;color:#020617;border:0;padding:6px 12px;border-radius:6px;font-weight:800;font-size:11px;cursor:pointer'>COPY ALL 5 GRANT ANSWERS{LT}/button>"
        f"{LT}a href='/nc-grant.json' download='nc_idea_seed_50k_application.json' style='background:#0284c7;color:#fff;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:800;font-size:11px'>DOWNLOAD JSON{LT}/a>"
        f"{LT}/div>"
    )
    return top + "".join(cards) + copy_js()

def render_promo_cards(st):
    LT = chr(60)
    from marketing_promo_pulse import ANGLES
    cards = []
    for i, h in enumerate(ANGLES):
        cid = f"ad_hl_{i}"
        active = " (ACTIVE)" if h == st.get("active_headline") else ""
        cards.append(
            f"{LT}div style='background:#0f172a;border:1px solid #1e3a5f;border-radius:8px;padding:10px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px'>"
            f"{LT}div id='{cid}' style='font-size:12px;color:#34d399'>{h}{LT}/div>"
            f"{LT}button onclick=\\"cpTxt('{cid}',this)\\" style='background:#fbbf24;color:#020617;border:0;padding:5px 10px;border-radius:4px;font-weight:800;font-size:10px;white-space:nowrap;cursor:pointer'>COPY AD{active}{LT}/button>"
            f"{LT}/div>"
        )
    return "".join(cards) + f"{LT}pre style='background:#071124;border:1px solid #1e3a5f;padding:10px;border-radius:8px;font-size:11px;color:#94a3b8'>{json.dumps(st, indent=2)}{LT}/pre>" + copy_js()
'''

if "def copy_js():" not in s:
    s = s.replace("def render_wrap(", copy_helper + "\ndef render_wrap(", 1)

old_mkt = 'body = json.dumps(st, indent=2) if is_json else render_wrap("SIMULTANEOUS BUILD + GLOBAL MARKETING (:8090)", "#34d399", f"<pre>{json.dumps(st, indent=2)}</pre>")'
new_mkt = 'body = json.dumps(st, indent=2) if is_json else render_wrap("SIMULTANEOUS BUILD + GLOBAL MARKETING (:8090)", "#34d399", render_promo_cards(st))'
s = s.replace(old_mkt, new_mkt, 1)

old_nc_start = '        if u.path.startswith("/nc-grant"):'
if old_nc_start in s:
    idx = s.index(old_nc_start)
    end_idx = s.index("return\n", idx) + len("return\n")
    new_nc = (
        '        if u.path.startswith("/nc-grant"):\n'
        '            from nc_grant_pack import build_grant_package\n'
        '            st = build_grant_package()\n'
        '            body = json.dumps(st, indent=2) if is_json else render_wrap("NC IDEA SEED ($50K) APPLICATION PACKAGE (:8090)", "#facc15", render_grant_cards(st))\n'
        '            self._send(body, "application/json" if is_json else "text/html; charset=utf-8"); return\n'
    )
    s = s[:idx] + new_nc + s[end_idx:]

open(p, "w").write(s)
print("PATCHED forensic_8090.py WITH ONE-TAP COPY BUTTONS")
