#!/usr/bin/env python3
"""Draws the app's mark as a picture for use as an avatar.

The app icon is a rounded square; an avatar is a circle. GitHub and Boosty crop to a circle, so here the background is
full-bleed — the circle then comes out solid — and the artwork is centred, with nothing important near the corners where
the circle cuts. The geometry and the colours mirror `scripts/make-icons.py` and `src/Components/UI/Logo.tsx`; if the
mark ever changes, all three places need the change.

Run with a Python that has Pillow (pip install pillow): python scripts/make-logo.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "docs" / "logo"

BACKGROUND = (17, 24, 39, 255)  # gray-900
TRIANGLE = (255, 255, 255, 255)
TRACK = (55, 65, 81, 255)  # gray-700
PROGRESS = (16, 185, 129, 255)  # emerald-500
PAGE = (243, 244, 246, 255)  # gray-100, only for the round preview

SIZE = 1024
SUPERSAMPLE = 2


def mark(ctx: ImageDraw.ImageDraw, pixels: int, *, centred: bool) -> None:
    """The play triangle over the progress bar, drawn into a square of `pixels`."""
    # On the icon the mark sits a little high, which reads well in a square; in a circle it reads better centred.
    shift = pixels * 0.042 if centred else 0.0

    centre_x, centre_y = pixels / 2, pixels * 0.45 - shift
    width, height = pixels * 0.30, pixels * 0.36
    ctx.polygon(
        [
            (centre_x - width / 2, centre_y - height / 2),
            (centre_x - width / 2, centre_y + height / 2),
            (centre_x + width / 2, centre_y),
        ],
        fill=TRIANGLE,
    )

    bar_top = pixels * 0.74 - shift
    bar_height = pixels * 0.075
    bar_left, bar_right = pixels * 0.22, pixels * 0.78
    radius = bar_height / 2
    ctx.rounded_rectangle([bar_left, bar_top, bar_right, bar_top + bar_height], radius=radius, fill=TRACK)
    ctx.rounded_rectangle(
        [bar_left, bar_top, bar_left + (bar_right - bar_left) * 0.62, bar_top + bar_height],
        radius=radius,
        fill=PROGRESS,
    )


def draw_avatar(size: int) -> Image.Image:
    """The mark on a full-bleed dark square: what to upload as an avatar."""
    pixels = size * SUPERSAMPLE
    image = Image.new("RGBA", (pixels, pixels), BACKGROUND)
    mark(ImageDraw.Draw(image), pixels, centred=True)
    return image.resize((size, size), Image.LANCZOS)


def draw_icon(size: int) -> Image.Image:
    """The app icon itself, for anywhere a square with rounded corners and transparency is wanted."""
    pixels = size * SUPERSAMPLE
    image = Image.new("RGBA", (pixels, pixels), (0, 0, 0, 0))
    ctx = ImageDraw.Draw(image)
    inset = pixels * 0.045
    ctx.rounded_rectangle([inset, inset, pixels - inset, pixels - inset], radius=pixels * 0.22, fill=BACKGROUND)
    mark(ctx, pixels, centred=False)
    return image.resize((size, size), Image.LANCZOS)


def draw_round_preview(size: int) -> Image.Image:
    """The avatar cut to a circle on a light background: the check that the crop takes nothing away."""
    avatar = draw_avatar(size)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    preview = Image.new("RGBA", (size, size), PAGE)
    preview.paste(avatar, (0, 0), mask)
    return preview


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, image in (
        ("avatar-1024.png", draw_avatar(SIZE)),
        ("icon-1024.png", draw_icon(SIZE)),
        ("avatar-round-512.png", draw_round_preview(512)),
    ):
        path = OUT / name
        image.save(path, optimize=True)
        print(f"{path}  {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
