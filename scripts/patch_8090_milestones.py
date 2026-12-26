import os

p = os.path.expanduser("~/projects/GIT-BASH/mcp-servers/forensic_8090.py")
s = open(p).read()

helper = '''
def render_q1_milestones():
    LT = chr(60)
    today = datetime.now(timezone.utc).date()
    items = list((
        ("JAN 06", date(2027, 1, 6), "NC IDEA Webinar", "/nc-grant"),
        ("JAN 19", date(2027, 1, 19), "Winston-Salem Session", "/nc-grant"),
        ("JAN 25", date(2027, 1, 25), "NC IDEA $50K Opens", "/nc-grant"),
        ("FEB 22", date(2027, 2, 22), "$50K Grant Deadline", "/nc-grant"),
        ("MAR 20", date(2027, 3, 20), "Sprint & Birthday Goal", "/demo-pack")
    ))
    next_hit = False
    cards = []
    for label, dt, desc, link in items:
        diff = (dt - today).days
        if diff < 0:
            tag, clr, brd = "DONE", "#64748b", "#1e293b"
        elif not next_hit:
            next_hit = True
            tag, clr, brd = f"NEXT ({diff}D)", "#fbbf24", "#fbbf24"
        else:
            tag, clr, brd = f"IN {diff}D", "#38bdf8", "#1e3a5f"
        cards.append(
            f"{LT}a href='{link}' style='text-decoration:none;background:#0f172a;border:1px solid {brd};border-radius:6px;padding:6px 8px;display:block'>"
            f"{LT}div style='display:flex;justify-content:space-between;font-size:10px;font-weight:800;color:{clr}'>"
            f"{LT}span>{label}{LT}/span>{LT}span>{tag}{LT}/span>{LT}/div>"
            f"{LT}div style='font-size:10px;color:#cbd5e1;margin-top:2px'>{desc}{LT}/div>"
            f"{LT}/a>"
        )
    return (
        f"{LT}div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:6px;margin-bottom:10px'>"
        + "".join(cards)
        + f"{LT}/div>"
    )
'''

if "def render_q1_milestones():" not in s:
    s = s.replace("def render_wrap(", helper + "\ndef render_wrap(", 1)

target = "        inner = (\n"
if target in s and "render_q1_milestones()" not in s:
    s = s.replace(target, target + "            render_q1_milestones() +\n", 1)

open(p, "w").write(s)
print("PATCHED forensic_8090.py WITH Q1 2027 MILESTONE TRACKER")
