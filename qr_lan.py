import socket

def get_lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.168.1.1", 80))
        return s.getsockname()[0]
    except Exception:
        return "192.168.1.68"
    finally:
        s.close()

def make_qr(text):
    # Version 2-L (25x25) byte-mode QR encoder (up to 32 chars)
    data = text.encode("ascii")[:32]
    bits = [0,1,0,0] + [int(b) for b in f"{len(data):08b}"]
    for byte in data:
        bits += [int(b) for b in f"{byte:08b}"]
    bits += [0] * min(4, 272 - len(bits))
    while len(bits) % 8: bits.append(0)
    pad = [0xEC, 0x11]
    i = 0
    while len(bits) < 272:
        bits += [int(b) for b in f"{pad[i & 1]:08b}"]
        i += 1
    cw = [int("".join(str(b) for b in bits[k:k+8]), 2) for k in range(0, 272, 8)]

    # GF(256) Reed-Solomon ECC (10 EC codewords for V2-L)
    exp, log = [1]*512, [0]*256
    v = 1
    for idx in range(255):
        exp[idx] = v; log[v] = idx
        v = (v << 1) ^ (0x11D if v & 0x80 else 0)
    for idx in range(255, 512): exp[idx] = exp[idx - 255]
    mul = lambda a, b: 0 if (a == 0 or b == 0) else exp[log[a] + log[b]]
    gen = [1]
    for idx in range(10):
        ng = [0]*(len(gen)+1)
        for j, g in enumerate(gen):
            ng[j] ^= g
            ng[j+1] ^= mul(g, exp[idx])
        gen = ng
    rem = cw + [0]*10
    for idx in range(len(cw)):
        c = rem[idx]
        if c:
            for j in range(1, len(gen)):
                rem[idx+j] ^= mul(gen[j], c)
    full_bits = []
    for b in cw + rem[len(cw):]:
        full_bits += [int(x) for x in f"{b:08b}"]

    N = 25
    m = [[None]*N for _ in range(N)]
    def finder(r, c):
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                rr, cc = r+dr, c+dc
                if 0 <= rr < N and 0 <= cc < N:
                    m[rr][cc] = 1 if (0<=dr<=6 and 0<=dc<=6 and (dr in (0,6) or dc in (0,6) or (2<=dr<=4 and 2<=dc<=4))) else 0
    finder(0, 0); finder(0, N-7); finder(N-7, 0)
    for dr in range(-2, 3):
        for dc in range(-2, 3):
            m[18+dr][18+dc] = 1 if (max(abs(dr), abs(dc)) in (0, 2)) else 0
    for k in range(8, N-8):
        m[6][k] = m[k][6] = 1 if k % 2 == 0 else 0
    for k in range(9):
        if m[8][k] is None: m[8][k] = 0
        if m[k][8] is None: m[k][8] = 0
        if k < 8:
            m[8][N-1-k] = 0
            m[N-1-k][8] = 0
    m[N-8][8] = 1

    # Mask 0: (r + c) % 2 == 0 -> format info 0x77C4
    fmt = [int(b) for b in f"{0x77C4:015b}"]
    coords1 = [(8,0),(8,1),(8,2),(8,3),(8,4),(8,5),(8,7),(8,8),(7,8),(5,8),(4,8),(3,8),(2,8),(1,8),(0,8)]
    coords2 = [(N-1-k,8) for k in range(7)] + [(8,N-8+k) for k in range(8)]
    for idx, (r, c) in enumerate(coords1): m[r][c] = fmt[idx]
    for idx, (r, c) in enumerate(coords2): m[r][c] = fmt[idx]

    bi, up, col = 0, True, N-1
    while col > 0:
        if col == 6: col -= 1
        rows = range(N-1, -1, -1) if up else range(N)
        for r in rows:
            for dc in (0, -1):
                c = col + dc
                if m[r][c] is None:
                    bit = full_bits[bi] if bi < len(full_bits) else 0
                    bi += 1
                    m[r][c] = bit ^ (1 if (r + c) % 2 == 0 else 0)
        up = not up
        col -= 2

    # Quiet zone + Unicode half-block render
    q = [[0]*(N+4) for _ in range(2)] + [[0,0]+row+[0,0] for row in m] + [[0]*(N+4) for _ in range(2)]
    out = []
    for r in range(0, len(q), 2):
        line = ""
        for c in range(len(q[0])):
            t = q[r][c]
            b = q[r+1][c] if r+1 < len(q) else 0
            line += "█" if (t and b) else ("▀" if t else ("▄" if b else " "))
        out.append(line)
    return "\n".join(out)

ip = get_lan_ip()
url = f"http://{ip}:8323/robot"
print(f"\nSCAN TO OPEN 3D STEREOTACTIC VIEW:\n{url}\n")
print(make_qr(url))
