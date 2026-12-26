import os, time, sqlite3
db = os.path.expanduser('~/projects/GIT-BASH/astra_v343_worlds.db')
con = sqlite3.connect(db, timeout=5)
cols = [r[1] for r in con.execute('PRAGMA table_info(v427_mission_bus)') if r[1] != 'id']
vals = [time.strftime('%Y-%m-%d %H:%M:%S') if c in ('ts','timestamp','created_at') else ('v436_TEMPLATE_BUS' if c in ('source','sender','origin','node','actor') else 'ALL-WORKFLOWS TEMPLATE SYNC NOMINAL') for c in cols]
con.execute(f"INSERT INTO v427_mission_bus ({','.join(cols)}) VALUES ({','.join('?' for _ in cols)})", vals)
con.commit()
con.close()
print('MISSION BUS DIRECTIVE POSTED')
