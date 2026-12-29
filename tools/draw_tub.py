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
CORNER = 1.45                            # corner radius, read off the maker's photo
LID = 1.1                                # how far the lid comes down the sides
TAPER = 0.15                             # how much narrower each side is at the base
LABEL_ALONG, LABEL_AROUND = 10.16, 15.24 # 4 x 6 inch: 4 along the tub, 6 over it

# ---- the drawing ----
K = 0.270588
ZUP = sqrt(2) * cos(asin(K))
S = 368 / TUB_L                          # drawing units per cm
X0, Y0 = 255, 435.6
L, W, R = TUB_L * S, TUB_W * S, CORNER * S
TOP = TUB_H * S * ZUP
RIM = TOP - 8                            # the wall stops just under the lid
LEDGE = TOP - LID * S * ZUP              # where the lid's sides end

lab0, lab1 = L / 2 - LABEL_ALONG * S / 2, L / 2 + LABEL_ALONG * S / 2
lab_top = TOP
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
    """The outline at height z: the sides lean in a little towards the base."""
    t = TAPER * S * max(0, 1 - z / LEDGE)
    return [P(L / 2 + (u - L / 2) * (1 - 2 * t / L), W / 2 + (v - W / 2) * (1 - 2 * t / W), z) for u, v in line]


def wall(line, top=RIM, bottom=0):
    return pts(at(line, top) + (at(line, LEDGE)[-1:] if bottom < LEDGE < top else [])
               + at(line[::-1], bottom) + (at(line, LEDGE)[:1] if bottom < LEDGE < top else []))


def edge(ln, z, w=2.6):
    """A clear plastic edge: a soft dark line with a bright one on it."""
    p = pts(at(ln, z))
    return line(p, "rgba(70,90,98,.45)", w + 2.6) + "\n" + line(p, "rgba(236,245,247,.92)", w)


def line(p, stroke, w, extra=""):
    return (f'    <polyline points="{p}" fill="none" stroke="{stroke}" stroke-width="{w}" '
            f'stroke-linecap="round" stroke-linejoin="round"{extra}/>')


def panel(corners, fill, shadow, dy):
    p = pts(corners)
    return (f'    <polygon points="{p}" fill="rgba(43,22,12,{shadow})" filter="url(#blur3)" transform="translate(5 {dy})"/>\n'
            f'    <polygon points="{p}" fill="url(#{fill})" stroke="rgba(120,100,80,.28)" stroke-width="1.1" stroke-linejoin="round"/>')


lid = pts(at(ring, TOP))
glint = lambda u0, u1: pts([P(u0, 0, RIM), P(u1, 0, RIM), P(u1 - 46, 0, 12), P(u0 - 46, 0, 12)])
sheen = lambda u0, u1: pts([P(u0, 0, TOP), P(u1, 0, TOP), P(u1 - 60, W, TOP), P(u0 - 60, W, TOP)])

tub_back = "\n".join([
    f'    <polygon points="{wall(back)}" fill="rgba(196,222,230,.13)"/>',
    f'    <polygon points="{pts(at(ring, 0))}" fill="rgba(226,240,242,.16)" stroke="rgba(226,240,242,.35)" stroke-width="1.4" stroke-linejoin="round"/>',
    line(pts(at(back, LEDGE)), "rgba(226,240,242,.28)", 1.4),
    f'    <g class="tub-rim">\n{edge(back, RIM, 2.2)}\n    </g>',   # fades once the lid is on
])
tub_front = "\n".join([
    f'    <polygon points="{wall(front)}" fill="url(#tubWall)" stroke="rgba(200,220,226,.35)" stroke-width="1.2" stroke-linejoin="round"/>',
    '    <g clip-path="url(#tubFrontClip)">',
    f'      <polygon points="{glint(90, 116)}" fill="rgba(255,255,255,.16)"/>',
    f'      <polygon points="{glint(300, 316)}" fill="rgba(255,255,255,.12)"/>',
    f'      <polygon points="{pts(at(front, 9) + at(front[::-1], 0))}" fill="rgba(200,220,226,.16)"/>',
    "    </g>",
    line(pts(at(front, LEDGE)), "rgba(226,240,242,.40)", 1.6),
    edge(front, 1, 2.0),
    f'    <g class="tub-rim">\n{edge(front, RIM)}\n    </g>',
])
cover = "\n".join([
    # the lid's sides, behind and in front, then its flat top
    f'    <polygon points="{pts(at(front, TOP) + at(front[::-1], LEDGE))}" fill="rgba(236,246,249,.13)"/>',
    line(pts(at(back, LEDGE)), "rgba(226,240,242,.30)", 1.6),
    f'    <polygon points="{lid}" fill="rgba(240,248,250,.12)"/>',
    f'    <g clip-path="url(#lidClip)"><polygon points="{sheen(60, 170)}" fill="rgba(255,255,255,.11)"/></g>',
    f'    <g clip-path="url(#lidClip)"><polygon points="{sheen(230, 290)}" fill="rgba(255,255,255,.08)"/></g>',
    edge(front, LEDGE, 1.8),
    edge(back + front[1:], TOP),
])

# the label follows the rounded corners: it is wider than the flat of the side
def cross(u):
    """How far the outline's front edge is from the corner line at u."""
    d = max(0, R - u, u - (L - R))
    return R - sqrt(R * R - d * d)


us = [lab0 + (lab1 - lab0) * i / 48 for i in range(49)]
near, far = [(u, cross(u)) for u in us], [(u, W - cross(u)) for u in us]
fold, end, rear = at(near, lab_top), at(near, lab_bot), at(far, lab_top)
f0, f1, b0, b1, d0, d1 = fold[0], fold[-1], rear[0], rear[-1], end[0], end[-1]
label = "\n".join([
    '    <g clip-path="url(#labelTopClip)">',
    panel(fold + rear[::-1], "sleeveTop", ".26", 7),
    "    </g>",
    '    <g clip-path="url(#labelFrontClip)">',
    panel(fold + at(near, LEDGE)[-1:] + end[::-1] + at(near, LEDGE)[:1], "sleeveFront", ".22", 6),
    line(pts([(x, y + 1.5) for x, y in fold]), "rgba(90,70,50,.20)", 2.4),
    line(pts(at(near, LEDGE)), "rgba(90,70,50,.16)", 1.6),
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
print(f"rim {RIM:.0f}, top of drawing {min(y for _, y in at(ring, TOP)) - 3:.0f}")
