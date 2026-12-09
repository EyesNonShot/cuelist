#!/usr/bin/env python3
"""Draws the app icon in the sizes the web app manifest and the phone home screens need.

The icon is a dark rounded square with a play triangle and a progress bar: what the app is, readable at 48 px.
Run with a Python that has Pillow (pip install pillow): python scripts/make-icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"

BACKGROUND = (17, 24, 39, 255)  # gray-900
TRIANGLE = (255, 255, 255, 255)
TRACK = (55, 65, 81, 255)  # gray-700
PROGRESS = (16, 185, 129, 255)  # emerald-500

SIZES = (512, 192, 180, 32)
SUPERSAMPLE = 4


def draw(size: int) -> Image.Image:
    pixels = size * SUPERSAMPLE
    image = Image.new("RGBA", (pixels, pixels), (0, 0, 0, 0))
    draw_ctx = ImageDraw.Draw(image)

    # Maskable icons get cropped by the launcher, so the artwork stays inside a safe margin.
    inset = pixels * 0.045
    draw_ctx.rounded_rectangle(
        [inset, inset, pixels - inset, pixels - inset],
        radius=pixels * 0.22,
        fill=BACKGROUND,
    )

    centre_x, centre_y = pixels / 2, pixels * 0.45
    width, height = pixels * 0.30, pixels * 0.36
    draw_ctx.polygon(
        [
            (centre_x - width / 2, centre_y - height / 2),
            (centre_x - width / 2, centre_y + height / 2),
            (centre_x + width / 2, centre_y),
        ],
        fill=TRIANGLE,
    )

    bar_top = pixels * 0.74
    bar_height = pixels * 0.075
    bar_left, bar_right = pixels * 0.22, pixels * 0.78
    radius = bar_height / 2
    draw_ctx.rounded_rectangle(
        [bar_left, bar_top, bar_right, bar_top + bar_height],
        radius=radius,
        fill=TRACK,
    )
    draw_ctx.rounded_rectangle(
        [bar_left, bar_top, bar_left + (bar_right - bar_left) * 0.62, bar_top + bar_height],
        radius=radius,
        fill=PROGRESS,
    )

    return image.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        path = OUT / f"icon-{size}.png"
        draw(size).save(path, optimize=True)
        print(f"{path}  {path.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
