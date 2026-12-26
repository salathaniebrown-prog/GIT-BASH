import os, sqlite3
db = os.path.expanduser('~/projects/GIT-BASH/astra_v343_worlds.db')
con = sqlite3.connect(db)
cnt = con.execute('SELECT COUNT(*) FROM world_nodes').fetchone()[0]
print('WORLD_NODES ACTIVE:', cnt, '// 5/5 APEX TARGET')
con.close()
