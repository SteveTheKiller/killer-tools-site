"""Makes the small pictures for desktop screens: files of exactly the size they're shown at, and of twice that.

A browser that shrinks a large picture blurs it. The sizes are the ones in the page, as phones show them, and the
files come out at 85% of that, like everything on a desktop page (src/utils/real-sizes.ts). picture() in
src/utils/px.ts asks for them by name: kp-icon.png at 44px wide is kp-icon-37w.png and kp-icon-74w.png.

Run it after a picture or a size changes:  python scripts/small-pictures.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image

PUBLIC = Path(__file__).resolve().parent.parent / 'public'

WIDE = {
    'app-icon-512': (44, 92),
    'android-chrome-192x192': (38, 44),
    'brand/killersetup': (28, 38, 44),
    'brand/killersetup-icon': (30, 162),
    'brand/killersetup-wordmark-dark': (118, 126, 441),
    'brand/killersetup-wordmark-light': (118, 126, 441),
    'brand/killermcp-wordmark-dark': (370,),
    'brand/killermcp-wordmark-light': (370,),
    'brand/mcp': (21, 44, 162),
    **{f'brand/{app}-icon': (21, 30, 34, 44, 66) for app in ('kp', 'kn', 'ks', 'ksh', 'kd', 'kb', 'kst')},
    # The site's own name, in two lines in the menu
    **{f'brand/killertools-wordmark-stacked-{look}': (176,) for look in ('dark', 'light')},
}
HIGH = {
    f'brand/{app}-wordmark-{look}': (24.5, 26, 30, 50)
    for app in ('killerpdf', 'killernotes', 'killerscan', 'killershell', 'killendar', 'killerbench', 'killershot')
    for look in ('dark', 'light')
} | {
    # Only in the sidebar
    f'brand/killermcp-wordmark-{look}': (26,)
    for look in ('dark', 'light')
} | {
    # In the search
    f'brand/killersetup-wordmark-{look}': (30,)
    for look in ('dark', 'light')
} | {
    # In the top bar while the menu is closed
    f'brand/killertools-wordmark-{look}': (36,)
    for look in ('dark', 'light')
}
# Drawn by hand at these sizes, so they're never made here. A new icon brings its own.
BY_HAND = {'app-icon-512-37w','android-chrome-192x192-32w', 'android-chrome-192x192-37w'}


def real(size):
    """realSide() in src/utils/real-sizes.ts"""
    return int(size * .85 + .5 + 1e-9) if size < 300 else round(size * .85 / 2) * 2


def make(name, sizes, by):
    # Shrunk with the transparency multiplied in, or the edges pick up the color of the clear pixels.
    whole = Image.open(PUBLIC / f'{name}.png').convert('RGBA').convert('RGBa')
    for size in sizes:
        side = real(size)
        w, h = (side, round(whole.height * side / whole.width)) if by == 'w' else (round(whole.width * side / whole.height), side)
        for times in (1, 2):
            if f'{name}-{side * times}{by}' in BY_HAND:
                continue
            small =whole.resize((w * times, h * times), Image.Resampling.LANCZOS).convert('RGBA')
            small.save(PUBLIC / f'{name}-{side * times}{by}.png', optimize=True)


for picture, widths in WIDE.items():
    make(picture, widths, 'w')
for picture, heights in HIGH.items():
    make(picture, heights, 'h')
