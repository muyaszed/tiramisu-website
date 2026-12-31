"""Cuts the layer photos out of their grey backgrounds and fits them to the
scroll animation's drawing (src/index.html, the #stackWrap group).

    python3 tools/cut_layers.py        (needs numpy and Pillow)
    node build.mjs

In:  tools/layer-photos/finger1.jpg, finger2.jpg, cream.jpg
     (each photographed at the angle of the site's drawing, on flat grey)
Out: src/images/layer-*.webp

The drawing uses one projection: a point u along the layer, v across it and
z up sits at x = u - v, y = -K * (u + v) - z. Each photo is bent onto the
size the layer needs, plane by plane (top, long side, short side), so its
upright sides stay upright.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
K = 0.270588
PX = 2.3                     # output pixels per drawing unit
rng = np.random.default_rng(7)


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cutout(name):
    """The photo as RGBA floats, background removed, at half size."""
    im = Image.open(ROOT / "tools/layer-photos" / name).convert("RGB")
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), axis=0)
    # the background and its shadow are neutral grey, the food never is
    chroma = a.max(2) - a.min(2)
    alpha = smooth(chroma, 9, 24)
    # dark or pale spots inside the food are not background: fill them
    solid = Image.fromarray(((alpha > 0.5) * 255).astype(np.uint8))
    solid = solid.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    ImageDraw.floodfill(solid, (0, 0), 128)
    inside = Image.fromarray(((np.asarray(solid) != 128) * 255).astype(np.uint8))
    core = np.asarray(inside.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1)))
    outer = np.asarray(inside.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)))
    alpha = np.maximum(alpha * (outer / 255), core / 255)
    # take the grey back out of the soft edge pixels
    rgb = (a - (1 - alpha[..., None]) * bg) / np.maximum(alpha[..., None], 0.05)
    return np.clip(rgb, 0, 255), alpha


def sample(rgb, alpha, x, y):
    """Bilinear lookup with premultiplied colour."""
    h, w = alpha.shape
    x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001)
    x0, y0 = x.astype(int), y.astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    p = np.dstack([rgb * alpha[..., None], alpha * 255])
    return ((p[y0, x0] * (1 - fx) + p[y0, x0 + 1] * fx) * (1 - fy)
            + (p[y0 + 1, x0] * (1 - fx) + p[y0 + 1, x0 + 1] * fx) * fy)


class Photo:
    """A cut-out photo that knows where its layer sits in the frame. L, W, H
    and r are the grey guide shape the photo was made to match."""

    def __init__(self, name, L, W, H, r):
        self.rgb, self.alpha = cutout(name)
        self.L, self.W, self.H = L, W, H
        a = np.linspace(0, 2 * np.pi, 721)
        cu = np.where(np.cos(a) > 0, L - r, r) + r * np.cos(a)
        cv = np.where(np.sin(a) > 0, W - r, r) + r * np.sin(a)
        xs, ys = cu - cv, -K * (cu + cv)
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min() - H, ys.max()
        w = (x1 - x0) * 1.16
        self.s = self.alpha.shape[1] / w
        self.ox, self.oy = (x0 + x1 - w) / 2, (y0 + y1 - w * 9 / 16) / 2

    def at(self, u, v, z):
        return sample(self.rgb, self.alpha,
                      (u - v - self.ox) * self.s, (-K * (u + v) - z - self.oy) * self.s)

    def fit(self, L, W, H, box, swap=False):
        """The layer redrawn L x W x H, in the drawing box (x0, y0, x1, y1)
        around the layer's bottom front corner at (0, 0)."""
        x0, y0, x1, y1 = box
        gx, gy = np.meshgrid(np.arange(x0, x1, 1 / PX), np.arange(y0, y1, 1 / PX))
        yt = gy + H                                   # height seen from the top plane
        u, v = (gx - yt / K) / 2, (-gx - yt / K) / 2
        side = np.where(gx >= 0, v < 0, u < 0)        # below the top's front edges
        su, sv = np.where(gx >= 0, gx, 0), np.where(gx >= 0, 0, -gx)
        z = -gy - K * (su + sv)
        U = np.where(side, su, u) * self.L / L
        V = np.where(side, sv, v) * self.W / W
        Z = np.where(side, z * self.H / H, self.H)
        out = self.at(U, V, Z)
        if swap:
            # trade the two halves of the middle, so this one has its own
            # pattern of pores and cracks; the rounded ends stay as they are
            half = self.L * 0.36
            right = smooth(U, self.L / 2 - 18, self.L / 2 + 18)[..., None]
            m = (smooth(U, 45, 80) * (1 - smooth(U, self.L - 80, self.L - 45)))[..., None]
            mid = self.at(U + half, V, Z) * (1 - right) + self.at(U - half, V, Z) * right
            out = out * (1 - m) + mid * m
            # and a fresh patch over the crack on the near end
            e = (1 - smooth(np.hypot((U - 42) / 30, (V - 34) / 24), 0.55, 1))[..., None] * ~side[..., None]
            out = out * (1 - e) + self.at(U + 95, V, Z) * e
            # the front finger lies against this one: a soft contact shadow
            near = np.where(side, 1, 1 - smooth(V, 2, 20)) * smooth(U, 25, 60)
            out[..., :3] *= (1 - 0.38 * near)[..., None]
        return out, (gx, gy, u, v, side)


def save(name, p, quality=80):
    a = p[..., 3:4]
    rgb = np.where(a > 0, p[..., :3] * 255 / np.maximum(a, 1), 0)
    out = Image.fromarray(np.clip(np.dstack([rgb, a]) + 0.5, 0, 255).astype(np.uint8), "RGBA")
    path = ROOT / "src/images" / name
    out.save(path, "WEBP", quality=quality, alpha_quality=90, method=6)
    print(f"{name}: {out.width}x{out.height}, {path.stat().st_size // 1024} KB")


def tone(p, gain):
    p = p.copy()
    p[..., :3] = np.minimum(p[..., :3] * np.array(gain), p[..., 3:4])
    return p


def noise(shape, cell):
    h, w = shape
    n = rng.random((max(2, int(h / cell)), max(2, int(w / cell)))).astype(np.float32)
    return np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC))


# ---- the two sponge fingers, used by layers 1 and 3 ----
SOAK = (0.80, 0.76, 0.74)                             # coffee soaked in
f1 = Photo("finger1.jpg", 344, 72, 28, 36)
f2 = Photo("finger2.jpg", 344, 72, 28, 36)
F_H, C_H = 40, 52                                      # layer heights, to fill the tub
FBOX = (-95, -170, 350, 12)
save("layer-finger1.webp", tone(f1.fit(336, 83, F_H, FBOX)[0], SOAK))
save("layer-finger2.webp", tone(f2.fit(336, 83, F_H, FBOX, swap=True)[0], np.array(SOAK) * 0.95))

# ---- the cream, used by layers 2 and 4 ----
cream = Photo("cream.jpg", 344, 148, 30, 24)
CBOX = (-190, -220, 360, 22)
c, (gx, gy, u, v, side) = cream.fit(340, 170, C_H, CBOX)
save("layer-cream.webp", c)

# ---- the cocoa: the same cream, dusted ----
alpha = c[..., 3] / 255
light = c[..., :3].mean(2) / np.maximum(alpha, 0.02) / 255
base = np.median(light[(alpha > 0.9) & ~side])
speck = rng.random(alpha.shape).astype(np.float32)
mott = 0.55 * noise(alpha.shape, 26) + 0.45 * noise(alpha.shape, 7)
shade = np.clip((light / base) ** 2.2, 0.35, 1.25) * (0.80 + 0.28 * mott + 0.22 * (speck - 0.5))
col = np.array([112, 60, 33]) * shade[..., None]
# solid on top, then thinning in streaks and specks down the sides
depth = np.where(side, gy + C_H + K * np.abs(gx), 0)   # units below the top edge
reach = 3 + 9 * noise((1, alpha.shape[1]), 9)[0] * noise((1, alpha.shape[1]), 31)[0]
cover = np.where(side, 1 - smooth(depth + 5 * (speck - 0.5), reach * 0.4, reach * 1.6), 1)
cover = cover * alpha
save("layer-cocoa.webp", np.dstack([np.clip(col, 0, 255) * cover[..., None], cover * 255]))

# ---- the other flavours, for the sideways flavour screens and the menu ----
# Same cream and fingers, so all three are drawn from the same real photos.


def topping(name, col, run, soft=0.4, hard=1.6, jag=6):
    """Lays a colour over the cream: solid on top, running down the sides by `run`."""
    a = c[..., 3] / 255
    edge = depth + jag * (speck - 0.5)
    cov = np.where(side, 1 - smooth(edge, run * soft, run * hard + 0.8), 1) * a
    save(name, np.dstack([np.clip(col, 0, 255) * cov[..., None], cov * 255]))


wide = alpha.shape[1]
lit = light / base
fine = noise(alpha.shape, 3)

# matcha: a thick, matte green dusting
g = np.clip(lit ** 2.0, 0.45, 1.2) * (0.80 + 0.26 * mott + 0.16 * (fine - 0.5) + 0.20 * (speck - 0.5))
topping("layer-matcha.webp", np.array([112, 134, 44]) * g[..., None], reach)

# blueberry compote: dark and glossy, with a few round drips
xs, drips = np.arange(wide), np.full(wide, 9.0)
for _ in range(26):
    at, half, far = rng.uniform(0, wide), rng.uniform(16, 34), rng.uniform(4, 17)
    drips = np.maximum(drips, 9 + far * np.sqrt(np.clip(1 - ((xs - at) / half) ** 2, 0, 1)))
drips = np.convolve(np.pad(drips, 6, "edge"), np.ones(13) / 13, "valid")
b = np.clip(lit ** 1.5, 0.5, 1.3) * (0.70 + 0.55 * noise(alpha.shape, 14))
rim = np.where(side, smooth(depth, drips - 7, drips - 2), 0)      # the thick lower edge catches less light
shine = smooth(lit * (0.86 + 0.3 * noise(alpha.shape, 10)), 1.04, 1.16) * 0.34
b = np.array([98, 32, 74]) * (b * (1 - 0.35 * rim))[..., None]
topping("layer-blueberry.webp", b * (1 - shine[..., None]) + np.array([255, 225, 245]) * shine[..., None], drips, 0.93, 1.0, 0)

# biscuit crumbs: small lumps, each lit from the upper left
hgt, tint = np.zeros(alpha.shape, np.float32), np.ones(alpha.shape, np.float32)
for _ in range(17000):
    r = rng.uniform(2.2, 4.5) if rng.random() < 0.80 else rng.uniform(5, 10)
    cx, cy = rng.uniform(0, wide), rng.uniform(0, alpha.shape[0])
    n = int(r) + 2
    y0, x0 = int(cy) - n, int(cx) - n
    if y0 < 0 or x0 < 0 or y0 + 2 * n >= alpha.shape[0] or x0 + 2 * n >= wide:
        continue
    yy, xx = np.mgrid[y0:y0 + 2 * n, x0:x0 + 2 * n]
    e = rng.uniform(-0.4, 0.4)
    q = 1 - ((xx - cx + e * (yy - cy)) / r) ** 2 - ((yy - cy) / (r * 0.72)) ** 2
    bump = np.sqrt(np.clip(q, 0, 1)) * r * 0.8 + rng.uniform(0, 1.5)
    patch = hgt[y0:y0 + 2 * n, x0:x0 + 2 * n]
    m = (q > 0) & (bump > patch)
    patch[m] = bump[m]
    tint[y0:y0 + 2 * n, x0:x0 + 2 * n][m] = rng.uniform(0.72, 1.18)
gy_, gx_ = np.gradient(hgt)
sh = np.clip(0.80 - 0.30 * (gx_ * 0.6 + gy_) * -1, 0.50, 1.3) * tint * np.clip(lit, 0.6, 1.15)
sh *= np.where(hgt < 0.6, 0.86, 1)
topping("layer-crumbs.webp", np.array([212, 142, 78]) * sh[..., None], reach * 1.3, jag=10)

# the Biscoff cream and its caramel biscuits, lighter than the soaked fingers
save("layer-cream-biscoff.webp", tone(c, (0.95, 0.80, 0.62)))
BISCUIT = (1.02, 0.80, 0.60)
save("layer-biscuit1.webp", tone(f1.fit(336, 83, F_H, FBOX)[0], BISCUIT))
save("layer-biscuit2.webp", tone(f2.fit(336, 83, F_H, FBOX, swap=True)[0], np.array(BISCUIT) * 0.95))
