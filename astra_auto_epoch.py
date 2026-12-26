#!/usr/bin/env python3
import time, urllib.request

def tick():
    for url in (
        "http://localhost:8428/api/dc-crypto",
        "http://localhost:8414/api/tax/export?format=csv",
        "http://localhost:8414/api/tax/export?format=json",
    ):
        try:
            urllib.request.urlopen(url, timeout=5.0).read()
        except Exception:
            pass

if __name__ == "__main__":
    while True:
        tick()
        time.sleep(3600)
