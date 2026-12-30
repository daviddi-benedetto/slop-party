# Tiny SVG painter for our own logo files (paths, circles, ellipses, groups, clips, linear gradients): python3 -I raster.py in.svg out.png width [bg|clear] ; makes logo-1200.png without a browser.
import sys, re, math, xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageColor
SS = 3
def mat(t):
    M = np.eye(3)
    for n, a in re.findall(r'(\w+)\(([^)]*)\)', t or ''):
        v = [float(x) for x in re.findall(r'-?[\d.]+(?:e-?\d+)?', a)]; m = np.eye(3)
        if n == 'translate': m[0, 2] = v[0]; m[1, 2] = v[1] if len(v) > 1 else 0
        elif n == 'scale': m[0, 0] = v[0]; m[1, 1] = v[-1]
        elif n == 'rotate':
            c, s = math.cos(math.radians(v[0])), math.sin(math.radians(v[0])); m[:2, :2] = [[c, -s], [s, c]]
            if len(v) > 2: A = np.eye(3); A[:2, 2] = v[1:]; B = np.eye(3); B[:2, 2] = [-v[1], -v[2]]; m = A @ m @ B
        M = M @ m
    return M
def poly(d):
    out = []; cur = []; p = np.zeros(2); st = p; last = None
    for c, a in re.findall(r'([a-zA-Z])([^a-zA-Z]*)', d):
        v = [float(x) for x in re.findall(r'-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?', a)]; rel = c.islower(); C = c.upper(); step = {'M': 2, 'L': 2, 'C': 6, 'Q': 4, 'H': 1, 'V': 1, 'S': 4, 'Z': 0, 'T': 2, 'A': 7}[C]
        if C == 'Z': cur.append(st); out.append((np.array(cur), 1)); cur = []; p = st; continue
        for i in range(0, len(v), step):
            w = v[i:i + step]; b = p if rel else np.zeros(2)
            if C == 'M':
                if cur and len(cur) > 1: out.append((np.array(cur), 0))
                p = b + w; st = p; cur = [p]; C = 'L'; step = 2; last = None; continue
            if not cur: cur = [p]
            if C == 'L': q = b + w; cur.append(q)
            elif C == 'A':   # round arcs only
                q = b + w[5:]; m = (p + q) / 2; v2 = q - p; L = np.hypot(*v2); r = max(w[0], L / 2); n = np.array([-v2[1], v2[0]]) / (L + 1e-9); c0 = m + n * math.sqrt(max(0, r * r - L * L / 4)) * (1 if w[3] != w[4] else -1); a0, a1 = (math.atan2(*(z - c0)[::-1]) for z in (p, q))
                if w[4] and a1 < a0: a1 += 2 * math.pi
                if not w[4] and a1 > a0: a1 -= 2 * math.pi
                t = np.linspace(a0, a1, 30)[1:]; cur += list(c0 + r * np.c_[np.cos(t), np.sin(t)])
            elif C == 'H': q = np.array([w[0] + b[0], p[1]]); cur.append(q)
            elif C == 'V': q = np.array([p[0], w[0] + b[1]]); cur.append(q)
            else:
                pts = [b + w[j:j + 2] for j in range(0, len(w), 2)]
                if C == 'S': pts = [2 * p - last if last is not None else p] + pts
                if C == 'T': pts = [2 * p - last if last is not None else p] + pts
                last = pts[-2]; q = pts[-1]; t = np.linspace(0, 1, 15)[1:, None]
                cur += list((1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * pts[0] + 3 * t * t * (1 - t) * pts[1] + t ** 3 * q if len(pts) == 3 else (1 - t) ** 2 * p + 2 * t * (1 - t) * pts[0] + t * t * q)
            if C not in 'CSQT': last = None
            p = q
    if len(cur) > 1: out.append((np.array(cur), 0))
    return out
def render(svg, W, bg=None):
    r = ET.fromstring(re.sub(r'xmlns="[^"]*"', '', svg, count=1)); vb = [float(x) for x in r.get('viewBox').split()]; k = W * SS / vb[2]; w, h = W * SS, round(vb[3] * k)
    B = np.array([[k, 0, -vb[0] * k], [0, k, -vb[1] * k], [0, 0, 1]]); ids = {e.get('id'): e for e in r.iter() if e.get('id')}; im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    def pts(e):
        g = lambda n: float(e.get(n, 0))
        if e.tag == 'path': return poly(e.get('d'))
        if e.tag in ('circle', 'ellipse'): rx, ry = (g('r'),) * 2 if e.tag == 'circle' else (g('rx'), g('ry')); t = np.linspace(0, 2 * math.pi, 60); return [(np.c_[g('cx') + rx * np.cos(t), g('cy') + ry * np.sin(t)], 1)]
        if e.tag == 'rect': x, y, a, b = g('x'), g('y'), g('width'), g('height'); return [(np.array([[x, y], [x + a, y], [x + a, y + b], [x, y + b], [x, y]]), 1)]
        return []
    ap = lambda M, p: [tuple(v) for v in (p @ M[:2, :2].T + M[:2, 2])]
    def fillmask(e, M):
        m = Image.new('1', (w, h))
        for p, _ in pts(e):
            if len(p) > 2: t = Image.new('1', (w, h)); ImageDraw.Draw(t).polygon(ap(M, p), 1); m = ImageChops.logical_xor(m, t)
        return m.convert('L')
    def paint(mask, col, op, clip, M):
        nonlocal im
        if clip: mask = ImageChops.multiply(mask, clip)
        if op < 1: mask = mask.point(lambda v: int(v * op))
        if col.startswith('url'):
            g = ids[col[5:-1]]; f = lambda n, d: float(g.get(n, d)); a = M @ [f('x1', 0), f('y1', 0), 1]; b = M @ [f('x2', 0), f('y2', 0), 1]; Y, X = np.mgrid[0:h, 0:w]; d = (b - a)[:2]; t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (d @ d), 0, 1)
            st = [(float(s.get('offset', 0)), ImageColor.getrgb(s.get('stop-color'))[:3], float(s.get('stop-opacity', 1))) for s in g]; o = [s[0] for s in st]; src = Image.fromarray(np.dstack([np.interp(t, o, [s[1][i] for s in st]) for i in range(3)] + [np.full(t.shape, 255.)]).astype('uint8')); mask = ImageChops.multiply(mask, Image.fromarray((np.interp(t, o, [s[2] for s in st]) * 255).astype('uint8')))
        else: src = Image.new('RGBA', (w, h), ImageColor.getrgb(col)[:3] + (255,))
        src.putalpha(mask); im = Image.alpha_composite(im, src)
    def go(e, M, s, clip):
        if e.tag in ('defs', 'clipPath', 'linearGradient', 'style', 'title'): return
        s = {**s}; M = M @ mat(e.get('transform'))
        for n in ('fill', 'stroke', 'stroke-width', 'fill-opacity', 'stroke-opacity', 'stroke-linecap'):
            if e.get(n): s[n] = e.get(n)
        s['op'] = s.get('op', 1) * float(e.get('opacity', 1)); c = e.get('clip-path')
        if c:
            m = None
            for q in ids[c[5:-1]]: f = fillmask(q, M @ mat(q.get('transform'))); m = f if m is None else ImageChops.lighter(m, f)
            clip = ImageChops.multiply(clip, m) if clip else m
        if e.tag == 'use': go(ids[e.get('href')[1:]], M, s, clip); return
        if pts(e):
            if s.get('fill', '#000') != 'none': paint(fillmask(e, M), s.get('fill', '#000'), s['op'] * float(s.get('fill-opacity', 1)), clip, M)
            if s.get('stroke', 'none') != 'none':
                m = Image.new('L', (w, h)); d = ImageDraw.Draw(m); sw = float(s.get('stroke-width', 1)) * math.sqrt(abs(np.linalg.det(M[:2, :2])))
                for p, cl in pts(e):
                    q = ap(M, p); d.line(q, 255, max(1, round(sw)))
                    for i, (x, y) in enumerate(q):
                        if cl or s.get('stroke-linecap') == 'round' or 0 < i < len(q) - 1: d.ellipse((x - sw / 2, y - sw / 2, x + sw / 2, y + sw / 2), 255)
                paint(m, s['stroke'], s['op'] * float(s.get('stroke-opacity', 1)), clip, M)
        for q in e: go(q, M, s, clip)
    for e in r: go(e, B, {}, None)
    a = np.asarray(im, float); al = a[..., 3:] / 255; a = np.dstack([a[..., :3] * al, a[..., 3]]); H = h // SS; a = a[:H * SS].reshape(H, SS, W, SS, 4).mean((1, 3)); al = np.maximum(a[..., 3:], 1e-6) / 255
    return Image.fromarray(np.dstack([np.clip(a[..., :3] / al, 0, 255), a[..., 3]]).round().astype('uint8'), 'RGBA')
def sky(w, h):
    t = np.linspace(0, 1, h)[:, None, None]; return Image.fromarray(np.broadcast_to(np.array([79, 159, 224]) * (1 - t) + np.array([191, 227, 251]) * t, (h, w, 3)).astype('uint8')).convert('RGBA')
if __name__ == '__main__':
    o = render(open(sys.argv[1]).read(), int(sys.argv[3]))
    if len(sys.argv) > 4: b = sky(*o.size); b.alpha_composite(o); o = b.convert('RGB')
    o.save(sys.argv[2])
