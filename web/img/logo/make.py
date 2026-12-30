# Moulds the logo's letters: Lilita One outlines (OFL) are fattened, bent and rounded, inflated like balloons, lit, and traced back into small vector shapes.
# python3 -I img/logo/make.py  -> the 'shapes' line in js/ui/logo.js; then export.mjs   (needs numpy and Pillow; only when you change a shape)
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); FONT = os.path.join(HERE, '../../fonts/LilitaOne.ttf')
S = 1.5   # pixels per unit

def blur(a, s): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(s * S)), float) / 255
def glyph(ch, h, quad=(0,) * 8, extra=None, pad=50):
    """The letter, cap height h, bent by quad (dx,dy of the corners tl, bl, br, tr, in units)."""
    f = ImageFont.truetype(FONT, int(h * S / .69)); x0, y0, x1, y1 = f.getbbox(ch); p = int(pad * S)
    im = Image.new('L', (x1 - x0 + 2 * p, y1 - y0 + 2 * p)); d = ImageDraw.Draw(im); d.text((p - x0, p - y0), ch, 255, font=f)
    if extra: extra(d, p, x1 - x0, y1 - y0)
    w, hh = im.size; q = [v * S for v in quad]
    im = im.transform(im.size, Image.QUAD, (0 - q[0], 0 - q[1], 0 - q[2], hh - q[3], w - q[4], hh - q[5], w - q[6], 0 - q[7]), Image.BICUBIC)
    return np.asarray(im, float) / 255
def fat(a, s=5, t=.33): return blur(a, s) - t          # round every corner and gain weight; the outline is where this is 0

def inflate(m, n=700):
    """Balloon height over the shape (Poisson), then flattened on top like moulded vinyl."""
    u = np.zeros_like(m); inside = m > 0; r = 1.0
    for _ in range(n):
        v = .25 * (np.roll(u, 1, 0) + np.roll(u, -1, 0) + np.roll(u, 1, 1) + np.roll(u, -1, 1)) + r * .25; u = np.where(inside, v, 0)
    return np.sqrt(u) / S
def light(m, k=1.0, flat=13., L=(-.38, -.72, .58)):
    h = inflate(m); h = flat * np.tanh(h / flat); h = np.asarray(Image.fromarray(h.astype('f4')).filter(ImageFilter.GaussianBlur(1.6 * S)) if False else h)
    g = h
    for _ in range(int(9 * S)): g = (g + np.roll(g, 1, 0) + np.roll(g, -1, 0) + np.roll(g, 1, 1) + np.roll(g, -1, 1)) / 5
    gy, gx = np.gradient(g * S); nx, ny = -gx * k, -gy * k; il = 1 / np.sqrt(nx * nx + ny * ny + 1); l = np.array(L) / np.linalg.norm(L)
    return (nx * l[0] + ny * l[1] + l[2]) * il - l[2]    # 0 = the flat top, + toward the light, - away

# ---- tracing: marching squares, then Schneider's curve fit ----
def loops(f):
    H, W = f.shape; seg = {}; s = f > 0
    ys, xs = np.nonzero((s[:-1, :-1] != s[1:, :-1]) | (s[:-1, :-1] != s[:-1, 1:]) | (s[:-1, :-1] != s[1:, 1:]))
    def pt(e):
        x, y, d = e; a = f[y, x]; b = f[y, x + 1] if d == 0 else f[y + 1, x]; t = a / (a - b); return (x + t, y) if d == 0 else (x, y + t)
    for y, x in zip(ys.tolist(), xs.tolist()):
        a, b, c, d = s[y, x], s[y, x + 1], s[y + 1, x + 1], s[y + 1, x]; T, R, B, L = (x, y, 0), (x + 1, y, 1), (x, y + 1, 0), (x, y, 1); k = a * 8 + b * 4 + c * 2 + d
        for p, q in {8: [(L, T)], 4: [(T, R)], 2: [(R, B)], 1: [(B, L)], 12: [(L, R)], 6: [(T, B)], 3: [(R, L)], 9: [(B, T)], 14: [(L, B)], 13: [(B, R)], 11: [(R, T)], 7: [(T, L)], 10: [(L, T), (R, B)], 5: [(T, R), (B, L)]}.get(k, []): seg[p] = q
    out = []
    while seg:
        st, e = seg.popitem(); l = [st]
        while e != st and e in seg: l.append(e); e = seg.pop(e)
        out.append(np.array([pt(e) for e in l]) / S)
    return out
def fit(P, t1, t2, err, out):
    n = len(P); d = np.linalg.norm(P[-1] - P[0])
    if n == 2: out.append((P[0] + t1 * d / 3, P[-1] + t2 * d / 3, P[-1])); return
    u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u /= u[-1]
    for it in range(4):
        b0, b1, b2, b3 = (1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3
        A1, A2 = b1[:, None] * t1, b2[:, None] * t2; C = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
        X = P - (b0 + b1)[:, None] * P[0] - (b2 + b3)[:, None] * P[-1]; x = [(A1 * X).sum(), (A2 * X).sum()]; D = np.linalg.det(C)
        a = [(x[0] * C[1, 1] - x[1] * C[0, 1]) / D, (C[0, 0] * x[1] - C[1, 0] * x[0]) / D] if abs(D) > 1e-9 else [0, 0]
        if min(a) < 1e-3 * d: a = [d / 3, d / 3]
        c1, c2 = P[0] + t1 * a[0], P[-1] + t2 * a[1]; Q = b0[:, None] * P[0] + b1[:, None] * c1 + b2[:, None] * c2 + b3[:, None] * P[-1]
        e = ((Q - P) ** 2).sum(1); i = int(e.argmax())
        if e[i] < err * err: out.append((c1, c2, P[-1])); return
        v, w = 1 - u, u; d1 = 3 * (v * v)[:, None] * (c1 - P[0]) + 6 * (v * w)[:, None] * (c2 - c1) + 3 * (w * w)[:, None] * (P[-1] - c2); d2 = 6 * v[:, None] * (c2 - 2 * c1 + P[0]) + 6 * w[:, None] * (P[-1] - 2 * c2 + c1)
        den = (d1 * d1).sum(1) + ((Q - P) * d2).sum(1); u = np.clip(np.where(abs(den) > 1e-9, u - ((Q - P) * d1).sum(1) / np.where(den == 0, 1, den), u), 0, 1)
    i = min(max(i, 1), n - 2); a, b = max(0, i - 4), min(n - 1, i + 4); t = P[a] - P[b]; t = t / (np.linalg.norm(t) + 1e-9)
    fit(P[:i + 1], t1, t, err, out); fit(P[i:], -t, t2, err, out)
def path(f, err=.45, small=40):
    d = ''; r = lambda v: ('%.1f' % v).rstrip('0').rstrip('.').replace('-0.', '-.') if abs(v) >= .05 else '0'
    for P in loops(f):
        x, y = P.T; area = abs((x * np.roll(y, 1) - y * np.roll(x, 1)).sum()) / 2
        if area < small or len(P) < 8: continue
        k = 5; q = np.roll(P, k, 0) - P; w = np.roll(P, -k, 0) - P; c = (q * w).sum(1) / (np.linalg.norm(q, axis=1) * np.linalg.norm(w, axis=1) + 1e-9); P = np.roll(P, -int(c.argmax()), 0); P = np.r_[P, P[:1]]
        t = P[1:5].mean(0) - P[-5:-1].mean(0); t /= np.linalg.norm(t) + 1e-9; o = []; fit(P, t, -t, err, o)
        cur = np.round(P[0], 1); d += 'M' + r(cur[0]) + ' ' + r(cur[1])
        for c1, c2, p in o: p = np.round(p, 1); d += 'c' + ' '.join(r(v) for v in np.r_[c1 - cur, c2 - cur, p - cur]); cur = p
        d += 'z'
    return d.replace(' -', '-')
def piece(m, tones=(.13, .30, -.16, -.40), rim=2.2, k=1.0, flat=13., **kw):
    """One moulded part: outline plus lit shapes: light, shine, shade, deep shade."""
    L = light(m, k, flat); inner = np.clip(blur((m > 0) * 1., rim) - .86, -1, 1); o = {'o': path(m, .5)}
    for n, t in zip(('l', 'h', 's', 'd'), tones): o[n] = path(np.minimum((L - t) if t > 0 else (t - L), inner * 2 if n in 'lh' else m * 3), .85)
    ys, xs = np.nonzero(m > 0); o['b'] = [round(float(v) / S) for v in (xs.min(), ys.min(), xs.max(), ys.max())]; return o

def grid(m): H, W = m.shape; return np.mgrid[0:H, 0:W] / S
def cap(m, drips, depth=20, over=7, x0=-1e9, x1=1e9, low=60):
    """Slime lying on a letter: follows the top edge, wavy below, with drips [(x, length, radius)]."""
    y, x = grid(m); on = m > 0; big = blur(on * 1., over) > .12; top = np.where(big.any(0), big.argmax(0), 1e6) / S
    near = blur(on * 1., 1) >= 0; a = big & (y < top[None] + depth + 5 * np.sin(x / 13.) + 3 * np.sin(x / 6.1 + 1)) & (x > x0) & (x < x1) & (y < top.min() + low + depth)
    for dx, ln, r in drips:
        j = min(m.shape[1] - 1, int(dx * S)); t = top[j] + depth * .4; a |= (np.hypot(x - dx, y - np.clip(y, t, t + ln)) < r * (.82 + .3 * np.clip((y - t) / ln, 0, 1)))
    return blur(a * 1., 3.2) - .46

def main():
    out = {}
    def add(n, m, **k): out[n] = piece(m, **k); return m
    def drip(n, m, d, **k): out[n]['c'] = piece(cap(m, d, **k), tones=(.10, .27, -.14, -.36), flat=9.)
    H = 230
    m = add('S', fat(glyph('S', H, (6, 0, -10, 4, 8, 6, 2, -6)))); drip('S', m, [(80, 50, 12), (116, 24, 9)], depth=27, x1=196, low=50)
    m = add('L', fat(glyph('L', H, (10, 0, 0, 0, 12, 8, 0, 0), lambda d, p, w, h: d.rounded_rectangle((p + w * .3, p + h * .73, p + w * 1.08, p + h), 20, 255))))
    m = add('P', fat(glyph('P', H, (-4, 4, 8, 0, -2, 0, 14, -8)))); drip('P', m, [(84, 26, 10), (118, 20, 10), (196, 54, 13)], depth=26)
    h = 214
    m = add('p', fat(glyph('P', h, (0, 0, 8, 0, 0, 0, 10, -6))))
    m = add('a', fat(glyph('A', h, (0, 0, -8, 0, 8, 0, 0, 0))))
    m = add('r', fat(glyph('R', h, (2, 0, 6, 0, 14, 4, 0, -4))))
    m = add('t', fat(glyph('T', h, (-6, 0, 6, 0, -6, 0, 6, -8))))
    m = add('y', fat(glyph('Y', h, (-8, -4, 6, 0, -6, 0, 10, -6)))); drip('y', m, [(200, 18, 10), (226, 44, 12)], depth=22, x0=182)
    # the guest of honour: a lump of slime shaped like an O, his open mouth is the hole
    y, x = np.mgrid[0:int(330 * S), 0:int(300 * S)] / S; cx, cy = 150, 160
    a = (np.hypot((x - cx) / 104, (y - cy) / np.where(y < cy, 116, 104)) < 1)
    for dx, dy, r in ((-80, 78, 30), (-36, 100, 28), (14, 96, 26), (62, 92, 33), (94, 62, 24)): a |= np.hypot(x - cx - dx, y - cy - dy) < r
    a |= np.hypot(x - cx + 36, y - np.clip(y, cy + 90, cy + 118)) < 17
    add('g', blur(a * 1., 6) - .45, flat=20.)
    # his hat, a bobble
    a = Image.new('L', (int(240 * S), int(230 * S))); d = ImageDraw.Draw(a); d.polygon([(v * S) for v in (120, 40, 56, 176, 88, 190, 152, 190, 184, 176)], 255); add('hat', fat(np.asarray(a, float) / 255, 5, .36), flat=14.)
    y, x = np.mgrid[0:int(100 * S), 0:int(100 * S)] / S; add('bob', 1 - np.hypot(x - 50, y - 50) / 22, flat=11.)
    L = os.path.join(HERE, '../../js/ui/logo.js')
    if os.path.exists(L): t = open(L).read(); open(L, 'w').write(re.sub(r'const P=.*?;//shapes', lambda _: 'const P=' + re.sub(r'"(\w+)":', r'\1:', json.dumps(out, separators=(',', ':'))).replace('"', "'") + ';//shapes', t, count=1))
main()
