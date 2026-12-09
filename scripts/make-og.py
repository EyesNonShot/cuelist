#!/usr/bin/env python3
"""Draws the social preview card (1200×630) for links shared in messengers and on social networks.

Reads the same brand.json the app uses, so the name and the description never drift apart.
Run with a Python that has Pillow (pip install pillow): python scripts/make-og.py
"""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og.png"
SHOT = ROOT / "docs" / "screenshots" / "setlist.png"

SIZE = (1200, 630)
BACKGROUND = (11, 18, 32)
PANEL = (17, 24, 39)
TEXT = (229, 231, 235)
MUTED = (156, 163, 175)
ACCENT = (16, 185, 129)

# Cyrillic has to render, so system fonts are preferred; the bundled Pillow font is the last resort.
REGULAR_CANDIDATES = [
    "C:/Windows/Fonts/segoeui.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]
BOLD_CANDIDATES = [
    "C:/Windows/Fonts/segoeuib.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]


def font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    for path in BOLD_CANDIDATES if bold else REGULAR_CANDIDATES:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default(size=size)


def wrap(text: str, ctx: ImageDraw.ImageDraw, f: ImageFont.ImageFont, width: int) -> list[str]:
    """Greedy word wrap: the card has room for three lines and no measuring library."""
    lines: list[str] = []
    current = ""

    for word in text.split():
        candidate = word if current == "" else f"{current} {word}"
        if ctx.textlength(candidate, font=f) <= width:
            current = candidate
            continue
        if current != "":
            lines.append(current)
        current = word

    if current != "":
        lines.append(current)

    return lines


def draw() -> Image.Image:
    brand = json.loads((ROOT / "brand.json").read_text(encoding="utf-8"))

    card = Image.new("RGB", SIZE, BACKGROUND)
    ctx = ImageDraw.Draw(card)

    # A panel behind everything, so the card does not look flat in a chat list.
    ctx.rounded_rectangle([24, 24, SIZE[0] - 24, SIZE[1] - 24], radius=28, fill=PANEL)

    # The phone screenshot on the right, keeping its proportions.
    phone_width = 0
    if SHOT.exists():
        shot = Image.open(SHOT).convert("RGB")
        height = 520
        phone_width = int(shot.width * height / shot.height)
        shot = shot.resize((phone_width, height), Image.LANCZOS)
        frame = Image.new("RGB", (phone_width + 16, height + 16), (38, 51, 74))
        frame.paste(shot, (8, 8))
        card.paste(frame, (SIZE[0] - 68 - phone_width, (SIZE[1] - height) // 2 - 8))

    icon_path = ROOT / "public" / "icons" / "icon-512.png"
    if icon_path.exists():
        icon = Image.open(icon_path).convert("RGBA").resize((104, 104), Image.LANCZOS)
        card.paste(icon, (72, 72), icon)

    left = 72
    title = font(64, bold=True)
    body = font(30)
    facts = font(25, bold=True)
    footer = font(22)

    # Nothing may run under the phone picture: measure instead of noticing it later in a chat window.
    column_right = SIZE[0] - 68 - phone_width - 24

    def draw_line(x: int, y: int, text: str, f: ImageFont.ImageFont, fill) -> None:
        overflow = x + ctx.textlength(text, font=f) - column_right
        if overflow > 0:
            raise SystemExit(f"the card text is {overflow:.0f} px too wide: {text!r}")
        ctx.text((x, y), text, font=f, fill=fill)

    draw_line(left, 208, brand["name"], title, TEXT)

    for index, line in enumerate(wrap(brand["description"], ctx, body, 560)[:3]):
        draw_line(left, 300 + index * 42, line, body, MUTED)

    draw_line(left, 470, "iPhone · iPad · Android · Wi-Fi", facts, ACCENT)
    draw_line(left, 528, "MIT · REAPER · без установки", footer, MUTED)

    return card


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    draw().save(OUT, optimize=True)
    print(f"{OUT}  {OUT.stat().st_size / 1024:.1f} KB  {SIZE[0]}x{SIZE[1]}")


if __name__ == "__main__":
    main()
