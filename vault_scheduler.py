import subprocess, time, urllib.request

hours = 0
while True:
    time.sleep(3600)
    hours += 1
    try:
        subprocess.run(["/data/data/com.termux/files/home/projects/GIT-BASH/rotate_vault.sh"], check=False)
    except Exception:
        pass
    if hours % 24 == 0:
        try:
            urllib.request.urlopen("http://localhost:8414/api/tax/export", timeout=3)
        except Exception:
            pass
