"""Makes the small pictures for desktop screens: files of exactly the size they're shown at, and of twice that.

A browser that shrinks a large picture blurs it. The sizes are the ones in the page, as phones show them, and the
files come out at 90% of that, like everything on a desktop page (SCALE in src/utils/real-sizes.ts). picture() in
src/utils/px.ts asks for them by name: kp-icon.png at 44px wide is kp-icon-40w.png and kp-icon-80w.png.

Run it after a picture or a size changes:  python scripts/small-pictures.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / 'public'

# Exposure's logos have white names, see picture() in src/utils/px.ts
LOOKS = ('dark', 'light', 'exposure')

WIDE = {
    'app-icon-512': (44,),
    'android-chrome-192x192': (38, 44),
    'brand/killersetup': (28, 38, 44),
    'brand/mcp': (44,),
    **{f'brand/{app}-icon': (44,) for app in ('kp', 'kn', 'ks', 'ksh', 'kd', 'kb', 'kst')},
    # At the top of their pages
    **{f'brand/killersetup-whole-{look}': (534,) for look in LOOKS},
    **{f'brand/killermcp-whole-{look}': (469,) for look in LOOKS},
    # The site's own logo, in two lines in the menu
    **{f'brand/killertools-whole-stacked-{look}': (240,) for look in LOOKS},
}
HIGH = {
    # In the cards, the sidebar, the search, and on the About page
    f'brand/{app}-whole-{look}': (32, 33, 39, 64)
    for app in ('killerpdf', 'killernotes', 'killerscan', 'killershell', 'killendar', 'killerbench', 'killershot')
    for look in LOOKS
} | {
    # Only in the sidebar
    f'brand/killermcp-whole-{look}': (33,)
    for look in LOOKS
} | {
    # On the front page, in the search, and in the top bar
    f'brand/killersetup-whole-{look}': (36, 39, 58)
    for look in LOOKS
} | {
    # In the top bar while the menu is closed
    f'brand/killertools-whole-{look}': (38,)
    for look in LOOKS
}
SCALE = .9


def real(size):
    """realSide() in src/utils/real-sizes.ts"""
    return int(size * SCALE + .5 + 1e-9) if size < 300 else int(size * SCALE / 2 + .5 + 1e-9) * 2


def make(name, sizes, by):
    # Shrunk with the transparency multiplied in, or the edges pick up the color of the clear pixels.
    whole = Image.open(PUBLIC / f'{name}.png').convert('RGBA').convert('RGBa')
    for size in sizes:
        side = real(size)
        w, h = (side, round(whole.height * side / whole.width)) if by == 'w' else (round(whole.width * side / whole.height), side)
        for times in (1, 2):
            small = whole.resize((w * times, h * times), Image.Resampling.LANCZOS).convert('RGBA')
            small.save(PUBLIC / f'{name}-{side * times}{by}.png', optimize=True)


for picture, widths in WIDE.items():
    make(picture, widths, 'w')
for picture, heights in HIGH.items():
    make(picture, heights, 'h')
