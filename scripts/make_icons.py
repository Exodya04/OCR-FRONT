"""Genera los iconos PNG de la PWA (mismo dibujo que public/favicon.svg).

Uso (con el venv del backend, que ya tiene Pillow):
    python web/scripts/make_icons.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[1] / "public"
INK, CARD, LINE, ACCENT = "#0f1115", "#262b35", "#444b5b", "#9fabff"


def draw(size: int, *, maskable: bool) -> Image.Image:
    scale = 8  # supermuestreo para bordes suaves
    s = size * scale
    img = Image.new("RGBA", (s, s), INK if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    u = s / 64
    if not maskable:
        d.rounded_rectangle((0, 0, s - 1, s - 1), radius=14 * u, fill=INK)
    # Los iconos "maskable" necesitan el dibujo dentro del 80 % central.
    k = 0.78 if maskable else 1.0
    o = (1 - k) * 32 * u

    def p(x: float) -> float:
        return o + x * u * k

    d.rounded_rectangle((p(15), p(21), p(49), p(43)), radius=3.5 * u * k, fill=CARD)
    d.rounded_rectangle((p(19), p(25), p(27), p(35)), radius=1.5 * u * k, fill=LINE)
    d.rounded_rectangle((p(30), p(26), p(45), p(28.6)), radius=1.3 * u * k, fill=LINE)
    d.rounded_rectangle((p(30), p(31), p(41), p(33.6)), radius=1.3 * u * k, fill=LINE)

    w = round(3.5 * u * k)
    r = 4 * u * k
    for (x, y, dx, dy) in ((9, 12, 1, 1), (55, 12, -1, 1), (55, 52, -1, -1), (9, 52, 1, -1)):
        cx, cy = p(x), p(y)
        # Esquina: dos tramos rectos y un arco.
        d.line((cx, cy + dy * (r + 0), cx, cy + dy * 10 * u * k), fill=ACCENT, width=w)
        d.line((cx + dx * r, cy, cx + dx * 10 * u * k, cy), fill=ACCENT, width=w)
        box = (min(cx, cx + 2 * dx * r), min(cy, cy + 2 * dy * r), max(cx, cx + 2 * dx * r), max(cy, cy + 2 * dy * r))
        start = {(1, 1): 180, (-1, 1): 270, (-1, -1): 0, (1, -1): 90}[(dx, dy)]
        d.arc(box, start, start + 90, fill=ACCENT, width=w)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    draw(192, maskable=False).save(PUBLIC / "pwa-192.png")
    draw(512, maskable=False).save(PUBLIC / "pwa-512.png")
    draw(512, maskable=True).save(PUBLIC / "pwa-maskable-512.png")
    draw(180, maskable=True).convert("RGB").save(PUBLIC / "apple-touch-icon.png")
    print(f"Iconos escritos en {PUBLIC}")


if __name__ == "__main__":
    main()
