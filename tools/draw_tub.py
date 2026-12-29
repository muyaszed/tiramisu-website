"""Draws the tub, its cover and the paper label in the scroll animation
(src/index.html) from the real sizes, in centimetres.

    python3 tools/draw_tub.py
    node build.mjs

If the container or label changes, edit the sizes below and run it again.
The tiramisu itself is not redrawn: if the tub's height changes a lot, the
layer heights in tools/cut_layers.py, src/index.html and src/js/strata.js
need to follow so the layers still fill it.

The drawing uses one projection: a point u along the length, v across it and
z up sits at x = X0 + u - v, y = Y0 - K * (u + v) - z. Seen at that angle, a
centimetre of height is drawn ZUP times as long as a centimetre of length.
"""
from math import asin, cos, pi, sin, sqrt
from pathlib import Path
import re

# ---- real sizes, cm ----
TUB_L, TUB_W, TUB_H = 11.7, 6.1, 5.0     # outside, with the cover on
CORNER = 0.75                            # corner radius (a guess, not measured)
LABEL_ALONG, LABEL_AROUND = 10.16, 15.24 # 4 x 6 inch: 4 along the tub, 6 over it

# ---- the drawing ----
K = 0.270588
ZUP = sqrt(2) * cos(asin(K))
S = 368 / TUB_L                          # drawing units per cm
X0, Y0 = 255, 435.6
L, W, R = TUB_L * S, TUB_W * S, CORNER * S
TOP = TUB_H * S * ZUP
RIM = TOP - 8                            # the cover's lip sits above the wall

lab0, lab1 = L / 2 - LABEL_ALONG * S / 2, L / 2 + LABEL_ALONG * S / 2
lab_top = RIM + 2.5
drop = (LABEL_AROUND - TUB_W) / 2        # cm of label down each long side
lab_bot = max(0, lab_top - drop * S * ZUP)


def P(u, v, z=0):
    return X0 + u - v, Y0 - K * (u + v) - z


def pts(ps):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in ps)


# the outline seen from above, anticlockwise from the front corner's u side
def arc(cu, cv, a0, n=10):
    return [(cu + R * cos(a0 + pi / 2 * i / n), cv + R * sin(a0 + pi / 2 * i / n)) for i in range(n + 1)]


ring = arc(L - R, R, -pi / 2) + arc(L - R, W - R, 0) + arc(R, W - R, pi / 2) + arc(R, R, pi)
xs = [u - v for u, v in ring]
right, left = xs.index(max(xs)), xs.index(min(xs))
back = ring[right:left + 1]              # right end, round the back, left end
front = ring[left:] + ring[:right + 1]   # left end, round the front, right end


def at(line, z):
    return [P(u, v, z) for u, v in line]


def wall(line):
    return pts(at(line, RIM) + at(line[::-1], 0))


def line(p, stroke, w, extra=""):
    return (f'    <polyline points="{p}" fill="none" stroke="{stroke}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"{extra}/>')


def panel(corners, fill, shadow, dy):
    p = pts(corners)
    return (f'    <polygon points="{p}" fill="rgba(43,22,12,{shadow})" filter="url(#blur3)" transform="translate(5 {dy})"/>\n'
            f'    <polygon points="{p}" fill="url(#{fill})" stroke="rgba(120,100,80,.28)" stroke-width="1.1" stroke-linejoin="round"/>')


lid = pts(at(ring, RIM))
cx, cy = P(L / 2, W / 2, RIM)
glint = lambda u0, u1: pts([P(u0, 0, RIM - 14), P(u1, 0, RIM - 14), P(u1 - 46, 0, 12), P(u0 - 46, 0, 12)])
sheen = lambda u0, u1: pts([P(u0, 0, RIM), P(u1, 0, RIM), P(u1 - 60, W, RIM), P(u0 - 60, W, RIM)])

tub_back = "\n".join([
    f'    <polygon points="{wall(back)}" fill="rgba(196,222,230,.17)" stroke="rgba(110,135,145,.35)" stroke-width="1.2" stroke-linejoin="round"/>',
    f'    <polygon points="{pts(at(ring, 0))}" fill="rgba(226,240,242,.22)" stroke="rgba(110,135,145,.3)" stroke-width="1.2" stroke-linejoin="round"/>',
    line(pts(at(back, RIM)), "rgba(90,112,120,.4)", 13),
    line(pts(at(back, RIM)), "#e6eef0", 9),
    line(pts(at(back, RIM + 2.5)), "#ffffff", 2.4, ' opacity=".9"'),
])
tub_front = "\n".join([
    f'    <polygon points="{wall(front)}" fill="url(#tubWall)" stroke="rgba(110,135,145,.45)" stroke-width="1.2" stroke-linejoin="round"/>',
    '    <g clip-path="url(#tubFrontClip)">',
    f'      <polygon points="{glint(78, 110)}" fill="rgba(255,255,255,.20)"/>',
    f'      <polygon points="{glint(320, 342)}" fill="rgba(255,255,255,.16)"/>',
    f'      <polygon points="{pts(at(front, 12) + at(front[::-1], 0))}" fill="rgba(140,170,182,.12)"/>',
    "    </g>",
    line(pts(at(front, 1)), "rgba(90,112,120,.5)", 2.4),
    line(pts(at(front, RIM)), "rgba(90,112,120,.4)", 13),
    line(pts(at(front, RIM)), "#eef4f5", 9),
    line(pts(at(front, RIM + 2.5)), "#ffffff", 2.4, ' opacity=".95"'),
])
cover = "\n".join([
    f'    <polygon points="{lid}" fill="rgba(240,248,250,.20)" stroke="rgba(120,145,155,.55)" stroke-width="1.6" stroke-linejoin="round"/>',
    f'    <polygon points="{lid}" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2" stroke-linejoin="round" transform="translate({cx:.1f} {cy:.1f}) scale(.93 .86) translate({-cx:.1f} {-cy:.1f})"/>',
    f'    <g clip-path="url(#lidClip)"><polygon points="{sheen(60, 170)}" fill="rgba(255,255,255,.13)"/></g>',
    f'    <g clip-path="url(#lidClip)"><polygon points="{sheen(230, 290)}" fill="rgba(255,255,255,.10)"/></g>',
    line(pts(at(front, RIM)), "rgba(214,232,236,.75)", 15),
    line(pts(at(front, RIM + 2.5)), "#ffffff", 2.4, ' opacity=".9"'),
])
f0, f1 = P(lab0, 0, lab_top), P(lab1, 0, lab_top)
b0, b1 = P(lab0, W, lab_top), P(lab1, W, lab_top)
d0, d1 = P(lab0, 0, lab_bot), P(lab1, 0, lab_bot)
label = "\n".join([
    '    <g clip-path="url(#labelTopClip)">',
    panel([f0, f1, b1, b0], "sleeveTop", ".26", 7),
    f'    <line x1="{b0[0]:.1f}" y1="{b0[1]:.1f}" x2="{b1[0]:.1f}" y2="{b1[1]:.1f}" stroke="rgba(90,70,50,.16)" stroke-width="2"/>',
    "    </g>",
    '    <g clip-path="url(#labelFrontClip)">',
    panel([f0, f1, d1, d0], "sleeveFront", ".22", 6),
    f'    <line x1="{f0[0]:.1f}" y1="{f0[1] + 3:.1f}" x2="{f1[0]:.1f}" y2="{f1[1] + 3:.1f}" stroke="rgba(90,70,50,.20)" stroke-width="2.4"/>',
    "    </g>",
    '    <polyline id="labelEdge" points="" fill="none" stroke="rgba(120,100,80,.45)" stroke-width="2" opacity="0"/>',
])

page = Path(__file__).resolve().parent.parent / "src/index.html"
html = page.read_text()


def swap(pattern, new):
    global html
    html, n = re.subn(pattern, lambda m: m[1] + new + m[2], html, flags=re.S)
    assert n == 1, pattern


swap(r'(<g class="tub" id="tubBack" opacity="0">\n).*?(\n  </g>)', tub_back)
swap(r'(<g class="tub" id="tubFront" opacity="0">\n).*?(\n  </g>)', tub_front)
swap(r'(<g id="cover" opacity="0">\n).*?(\n  </g>)', cover)
# the scroll code reads the label's four fold lines from here
corner = lambda p: f"{p[0]:.1f},{p[1]:.1f}"
swap(r'(<g id="label" opacity="0")[^>]*(>)',
     f' data-back="{corner(b0)},{corner(b1)}" data-fold="{corner(f0)},{corner(f1)}" data-end="{corner(d0)},{corner(d1)}"')
swap(r'(<g id="label" [^>]*>\n).*?(\n  </g>)', label)
swap(r'(<clipPath id="lidClip"><polygon points=")[^"]*(")', lid)
swap(r'(<clipPath id="tubFrontClip"><polygon points=")[^"]*(")', wall(front))
page.write_text(html)
print(f"label: {TUB_W}cm over the top, {drop:.1f}cm down each long side of a {TUB_H}cm tub")
print(f"rim {RIM:.0f}, top of drawing {min(y for _, y in at(ring, RIM)) - 7:.0f}")
