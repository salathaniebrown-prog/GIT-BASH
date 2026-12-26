import time
from rack03_autosync import init_rack03, sync_tick

init_rack03()
while True:
    sync_tick()
    time.sleep(2)
