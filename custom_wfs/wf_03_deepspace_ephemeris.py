import os, json
p = os.path.expanduser('~/projects/GIT-BASH/mcp-servers/greensboro_24h_passes.json')
if os.path.exists(p): print(open(p).read())
else: print('Awaiting v435_deepspace_bridge.py frame')
