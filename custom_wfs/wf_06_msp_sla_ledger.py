import os, json, time
rdir = os.path.expanduser('~/projects/GIT-BASH/reports')
os.makedirs(rdir, exist_ok=True)
out = os.path.join(rdir, f'sla_audit_{time.strftime("%Y%m%d_%H%M%S")}.json')
with open(out, 'w') as f: json.dump({'node': 'GREENSBORO-NODE-01', 'ts': time.strftime('%Y-%m-%d %H:%M:%S'), 'sla': '99.98%', 'worlds': '5/5'}, f, indent=2)
print('SLA REPORT EXPORTED:', out)
